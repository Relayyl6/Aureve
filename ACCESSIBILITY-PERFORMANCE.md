# ACCESSIBILITY-PERFORMANCE.md

Budgets and rules that keep a heavy 3D experience usable, fast and inclusive. All numbers are **starting budgets**; the
Phase 1.0 spike validates or revises them with measurements (DECISIONS §6).
Related: [ARCHITECTURE.md](./ARCHITECTURE.md) §6-8 · [AGENTS.md](./AGENTS.md) rules 9-15 · MOTION.md · TESTING.md

---

## 1. Performance budgets

### 1.1 Marketing pages (everything except the configurator)

Measured on **Lighthouse mobile, simulated Slow 4G, 4× CPU slowdown**, and verified on the reference Android.

| Metric | Target | Notes |
|--------|--------|-------|
| LCP | ≤ 2.5 s (Home), ≤ 2.0 s (others) | Home LCP = hero image/poster, never the 3D canvas |
| INP | ≤ 200 ms | |
| CLS | ≤ 0.05 | Reserve every image's aspect ratio |
| TBT | ≤ 200 ms | |
| Lighthouse Performance | ≥ 90 (all), ≥ 85 Home allowed if documented | |
| A11y / Best Practices / SEO | ≥ 95 / ≥ 95 / 100 | |
| JS first load, Home (gzip) | **≤ 150 KB**, **zero three.js** | Motion + Lenis (if used) lazy |
| Fonts | ≤ 3 families, ≤ 6 files, ≤ 120 KB, `display: swap`, subset to Latin + Latin-Ext (**É is required**) | Preload only the LCP face |
| Above-the-fold image bytes (Home, mobile) | ≤ 300 KB | AVIF/WebP, `sizes` set |

### 1.2 Configurator (`/visualise`, `/d/[id]`)

| Metric | Target | Notes |
|--------|--------|-------|
| Route shell JS (before 3D) | ≤ 90 KB gzip | Theme picker UI only |
| 3D chunk (three tree-shaken + R3F + drei subset + app) | **≤ 450 KB gzip**, loaded on intent only | Track with `size-limit` |
| **Panorama preview visible** | **≤ 2.5 s** on 1.5 Mbps / 300 ms RTT | ≤ 250 KB AVIF/WebP |
| **First interactive 3D room** | **≤ 12 s** on 1.5 Mbps; **≤ 5 s** on 10 Mbps | ≤ 2.2 MB incl. decoders |
| Total Phase 1 room payload | ≤ 10 MB streamed progressively | Shell + 3 lightmaps + ~61 items + themes |
| Frame rate (looking around) | **≥ 30 fps p50 / ≥ 24 fps p5** on reference Android; ≥ 60 fps desktop | |
| Material/colour change → visible | **≤ 100 ms** | Uniform/map swap, no remount |
| Item swap → visible | **≤ 400 ms** preloaded; skeleton ≤ 1.5 s if fetched | Prefetch neighbours |
| UI INP in panels | ≤ 200 ms | Pickers never wait on the GPU |
| Memory | No tab crash after 40 changes; JS heap and GPU textures LRU-capped | |
| Idle | Canvas renders **nothing** when untouched (`frameloop="demand"`) | Battery/thermals |

### 1.3 Scene budgets (T2 mobile / T1 desktop)

| Item | T2 mobile | T1 desktop |
|------|----------:|-----------:|
| Visible triangles | ≤ 150 k | ≤ 600 k |
| Draw calls | ≤ 120 | ≤ 400 |
| Resident GPU texture memory | ≤ 256 MB (KTX2 keeps textures compressed on GPU) | ≤ 768 MB |
| Max DPR | 1.5 | 2 |
| Dynamic lights | 0 (baked + IBL) | ≤ 1 shadowed |
| Per-item delivery | typical ≤ 120 KB, hero ≤ 250 KB | same files, higher texture tier |
| Texture sizes | 512 default, 1k hero | 1k default, 2k hero |
| Lightmap | 1k-2k, ≤ 300 KB KTX2 each | 2k, ≤ 300 KB each |

## 2. Loading strategy

- **Never block the site on 3D.** The marketing site is plain static HTML; `/visualise` is a static shell that imports 3D on intent.
- **Panorama first.** The visitor is *in* the room in about two seconds, dragging the panorama, while the 3D room streams.
  Crossfade when ready; keep the panorama as T3 and as the loading mask.
- **Order of bytes:** theme-picker UI → panorama → decoders (Meshopt/KTX2, cached) → shell → daylight + ceiling lightmaps →
  theme-default hero items → rest by priority → lamps lightmap on first lamp interaction or idle.
- **Prefetch with intent:** when the picker for a slot opens, prefetch the first 3 items and the 4 most likely
  swatch textures. Prefetch only on `effectiveType` ≥ 3g and `!saveData`.
- **Save-Data / slow links:** skip the cinematic hero, offer T2 by default, ask "Load the interactive room (≈ 2 MB)?" before
  downloading 3D, and keep the panorama experience one tap away.
- **Cache:** content-hashed, `immutable` GLB/KTX2/WebP/AVIF on a custom R2 domain; a repeat visit loads the room almost instantly.
- **Decode off the main thread:** Meshopt/Draco and KTX2 transcoders in workers; never decode on the UI thread during interaction.
- **Dispose properly:** swapping an item disposes geometry/material/texture (LRU capped) to protect low-memory devices.
- **Lazy by theme:** only the active theme pack's assets download; others fetch on switch.
- **Preconnect** to `assets.<domain>`; no third-party origins on first paint (Turnstile/auth load only where used; Maps is tap-to-load).
- **Network reality:** test on a **~1.5 Mbps / 300 ms RTT** profile and a 10 Mbps profile. Diaspora visitors are on fast links:
  do not cap their quality; detect and let T1 shine.

## 3. Device tiers and graceful degradation

| Tier | Who | Experience |
|------|-----|------------|
| **T1 Full** | Desktop, recent iPhone/iPad, flagship Android | Full 3D, 2k hero textures, one soft shadow, SMAA, bloom on lamps, DPR ≤ 2 |
| **T2 Reduced** | Mid-range Android (the reference class), older iPhones, Save-Data | Full interaction, baked light (2 groups), 1k hero / 512 default textures, FXAA, DPR ≤ 1.5, no real-time shadow/bloom |
| **T3 Panorama** | No WebGL2, very low memory, repeated context loss, failed first-60-frame budget, or user chooses "Lighter mode" | Draggable panorama with pins ("Make this yours") → consultation request; static theme gallery. **Never a blank screen** |

**Tier is decided** by WebGL2 + GPU class + memory/cores hints + network hints, **then enforced** by a live frame-time
monitor that steps quality down once (texture tier → DPR → effects) and, if still under budget, moves down a tier and says
so kindly ("We've switched to a lighter view so it stays smooth."). The visitor can always switch tiers manually.

## 4. Accessibility (WCAG 2.2 AA)

### 4.1 General

| Area | Requirement |
|------|-------------|
| Structure | Landmarks (`header/nav/main/footer`), one `h1`, logical headings, skip link |
| Keyboard | Everything operable; visible 2 px focus ring in `--gold-700` on light, `--gold-400` on dark (offset 3 px); no traps; menus/dialogs trap **and** release focus |
| Focus management | Opening a picker/dialog moves focus in; closing restores to the trigger |
| Images | Meaningful `alt` for portfolio photography (required to publish); decorative images `alt=""` |
| Colour | Text ≥ 4.5:1, large text/UI ≥ 3:1. **Gold text on white/ivory is banned** (2.4-2.9:1). Gold text only on burgundy/near-black. Verified token table in CLIENT-SPEC §5.3 |
| Motion | `prefers-reduced-motion` honoured everywhere; a visible "Reduce motion" toggle; no flashing; no auto-playing media > 5 s without pause |
| Targets | ≥ 44 × 44 px; ≥ 8 px between adjacent targets (swatches included) |
| Forms | Real `<label>`s, `aria-describedby` errors, `aria-live="polite"` status, correct `autocomplete`, 16 px inputs |
| Language | `lang="en-NG"`; the accent in "Auréve" is real text, not an image |
| Zoom/reflow | 200% zoom and 320 px width without horizontal scroll (panels reflow; the canvas scales) |
| Text resizing | `rem` type, no fixed-height text containers |
| Audit | `axe` zero serious/critical on Home, Visualise (each state), Shared design, Contact, About, Admin |

### 4.2 The 3D canvas (the hard part)

A canvas is invisible to assistive tech. The rule: **every capability of the 3D room exists in a parallel, fully
accessible interface that drives the same `DesignState`.**

| Need | Implementation |
|------|----------------|
| Name and purpose | Canvas has `role="img"` plus a concise `aria-label` ("Interactive living room. Use the Room items list to change it."), and a visible button "Skip the 3D view and use the list" |
| **Room items list** | A real, keyboard-first list of slots and surfaces ("Sofa", "Rug", "Feature wall", "Curtains"…). Selecting one opens the same picker. Equivalent to tapping the object |
| Pickers | `radiogroup`/`listbox` semantics, roving tabindex, arrow keys, `aria-checked`, visible selected state beyond colour |
| Announcements | A polite live region announces changes ("Sofa changed to Ivory bouclé"), saved, shared, errors, tier changes |
| Camera/viewpoints | Buttons ("Seating view", "Window view"); keyboard arrow keys rotate; `+/-` zoom; Esc exits modes |
| Selection highlight | Not colour alone: gold ring + label chip with text |
| Pointer gestures | Every drag/pinch has a single-pointer alternative (buttons/arrow keys); no path-based gestures required |
| Device motion | Optional, off by default; never required |
| Time limits | None |
| **Describe the room** | A "Describe this design" disclosure generated from the BOM in plain language |
| Focus visibility on canvas | When a slot is selected via list, the canvas shows its highlight and the camera eases there (instant cut under reduced motion) |
| Colour-only choices | Every swatch has a text name ("Burgundy velvet") and a pattern/material label, not only a coloured dot |
| Reduced motion | Camera moves become cuts; lighting preset changes crossfade over ≤ 150 ms or switch instantly; no parallax; no idle camera sway |
| Seizure safety | No flashing >3/sec; lamp "turn on" is a fade, never a flash |
| Screen-reader testing | VoiceOver iOS, TalkBack Android, NVDA/JAWS + keyboard-only, in every release |

### 4.2b Gallery, line, coverflow, drawer (reference-derived)

| Widget | Requirement |
|--------|-------------|
| Gallery of Rooms | Canvas `role="img"` with label; **a list of themes (radio group) is the primary accessible control**; arrows and keyboard move the camera; Enter on a theme = Enter the room; hints ≥ 4.5:1 |
| Design Line | Each snapshot a button with name ("Design 3 of 5, Japandi, rent"); arrow keys move the centre; **List is the default under reduced motion** and one tab-stop away otherwise |
| Coverflow | `role="listbox"`/carousel pattern, arrow keys, visible focus on the centre card, off-screen cards `aria-hidden` |
| Pointer chip | Decorative duplicate of an accessible name; never the only label |
| Drawer/modal | `aria-modal`, focus trap, Esc, focus returns to the trigger; background `inert`; blur is visual only |
| Command palette | `role="dialog"` + combobox semantics, results announced, Esc closes |
| Route transition | Never traps focus or hides content from AT; reduced motion = fade |

### 4.3 Custom widgets

| Widget | Pattern |
|--------|---------|
| Theme picker | Radio cards with names and descriptions, `aria-checked`, keyboard arrows |
| Owner/renter | Toggle with `aria-pressed` + label ("I rent"), explains the effect in text |
| Swatch tray | Roving tabindex; names read aloud; selected state has a check mark |
| Bottom sheet | `role="dialog"` non-modal on desktop, modal on small screens; drag handle has a button equivalent; Esc closes |
| Undo/redo | Buttons with accessible names; `Ctrl/Cmd+Z` alternatives |
| Share | Native share sheet where available, copy-link fallback with announced success |
| Consultation form | Standard form rules; design summary read before submit |

## 5. Reduced-motion and "calm mode" implementation

Single source: `useReducedMotion()` + `<MotionConfig reducedMotion="user">` for the site, and a shared `motionLevel`
(`full | reduced | none`) read by `lib/configurator/camera.ts` and `lighting.ts`. CSS animations are wrapped in
`@media (prefers-reduced-motion: reduce)`. A visible **"Calm mode"** toggle in the footer and the configurator toolbar
sets the same flag, persisted, for people whose OS setting is off. Each animated component documents and tests its
substitute (MOTION.md).

## 6. Device matrix to test manually

| Device class | Why |
|--------------|-----|
| **Reference Android** (low-to-mid, 3-4 GB RAM; Tecno/Infinix/Samsung-A class, Chrome, whichever physical devices are on hand: record model, RAM, Chrome version) | Likely majority of Nigerian visitors; gates are judged here |
| Older mid-range Android (2-3 GB RAM) | Memory cliff and T3 triggering |
| iPhone Safari (current and two versions back; at least one older model) | WebGL memory ceilings, no `deviceMemory`, 100vh quirks, motion permission flow |
| iPad Safari | Hybrid pointer/touch |
| Desktop Chrome / Safari / Firefox / Edge (integrated GPU laptop) | T1 and pointer effects |
| Slow network (3G/4G throttle) and offline mid-session | Real-world connectivity, resume behaviour |
| Screen readers + keyboard-only | §4.2 |
| 200% zoom, 320 px, high-contrast / forced colours | Reflow and focus visibility |

## 7. Monitoring

- **Real-user Core Web Vitals** via Cloudflare Web Analytics for marketing pages.
- **Configurator RUM beacon** (sampled, no personal data): `tier`, `time_to_panorama`, `time_to_interactive`,
  `fps_p50`, `fps_p5`, `context_loss_count`, `memory_warning`, `payload_bytes`, `device_class` (coarse), `network_class`.
  Dashboard: tier distribution, TTI percentiles by network, abandonment before first change.
- **Funnel events** (cookieless): `visualise_click` → `theme_selected` → `room_ready` → `first_change` → `changes≥5` →
  `design_saved` → `design_shared` → `consult_requested` → `whatsapp_clicked`.
- **Lighthouse CI** on every PR (marketing pages) + **asset and bundle budget checks** (`size-limit`, GLB/KTX2 byte
  budgets, validator) → failures block merge.
- **Frame-budget test in CI:** Playwright with software WebGL runs a scripted interaction and asserts draw calls,
  triangles and texture memory budgets (not fps, which is only meaningful on hardware).
- Monthly manual run on the reference Android and an older iPhone.

## 8. Regression traps (watch these)

- **Gallery of Rooms on Home** importing three.js or loading live WebGL before intent: Home must use the pre-rendered loop.
- `backdrop-filter` on large layers on T2: use pre-blurred images.
- Idle camera drift continuing while a picker is open (breaks colour judgement).
- Design Line tilt/inertia without a reduced-motion bypass.
- Pointer trail canvas running on touch or under reduced motion.

- Importing three.js (or anything in `lib/configurator/`) from a server component or marketing page → **bundle explodes**.
- Letting React re-render the scene on every state change (remounting meshes) instead of mutating uniforms/maps via refs.
- Leaving `frameloop="always"` on: battery drain, thermal throttling, and fps collapse after 2 minutes.
- Uncapped DPR on high-density phones (3×) → 9× pixels.
- Uncompressed textures (PNG/JPEG in GLB): GPU memory explodes; use KTX2 and check **GPU** memory, not only file size.
- Not disposing replaced items/materials → slow memory leak → iOS tab kill after 15-20 changes.
- Environment maps larger than needed (a 2k HDRI in the bundle); use tiny pre-filtered maps or SH.
- Realtime shadows "just on the sofa" on T2: one shadowed light can double frame cost.
- Lightmap UV2 islands bleeding, or lightmaps baked **with** albedo (colour changes then look wrong). Bake **irradiance on white**.
- Meshes without lightmap UVs added late to the shell.
- Texture scale in UV space instead of metres (tiles look the wrong size).
- Colour-managed pipeline mismatch: textures in sRGB, lightmaps/normals in linear, tone mapping consistent between bake preview and runtime.
- `position: sticky` + `overflow: hidden` ancestors breaking sticky pickers; iOS 100vh: use `100svh/dvh`.
- Lenis (or any smooth-scroll) capturing wheel/touch **inside** the canvas or sheet: stop it on configurator entry.
- A bottom sheet covering more than ~45% of the portrait viewport: the room disappears; clamp height, allow collapse.
- iOS gesture conflicts: page scroll vs canvas drag; use `touch-action` correctly and a clear "look" vs "scroll" affordance.
- Device-motion permission requested without a user gesture (iOS fails silently).
- Using `localStorage` for the edit token without fallback when storage is blocked; always try/catch and allow re-claim by email in P2.
- Share-link previews that expose a design to crawlers when the owner wanted private (add `noindex` on `/d/*`, indexable gallery pages are separate).
- Colour disclaimers missing at save/consult time ("Colours on screen vary; samples available").
