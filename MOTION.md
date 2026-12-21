# MOTION.md: The Animation System

Auréve is meant to feel **choreographed and calm**, like a luxury interiors film, not busy. Two engines share one set of values:

- **Site and panels:** Motion for React (`motion/react`, formerly Framer Motion) with `LazyMotion` + the lightweight `m` component; optional Lenis smooth scroll on marketing pages only.
- **3D scene:** camera, lighting, material and object transitions run **inside the React Three Fiber render loop** (no React state per frame), using the same easing curves and durations.

Related: [DESIGN.md](./DESIGN.md) · [PAGES.md](./PAGES.md) · [COMPONENTS.md](./COMPONENTS.md) · [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md) · [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md)

> **Provenance.** §1-§10 derive from the client's brief, the brand patterns and configurator practice. **§11-§13 are derived from the client's reference screen recording**, analysed frame by frame in [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md) (durations ±0.4 s; retune in the browser). The four Instagram reels are still unseen (OPEN-QUESTIONS Q30); items marked **[HYPOTHESIS]** that the video did not settle remain hypotheses.
> Verify import paths and APIs against the **installed** `motion`, `three` and R3F versions (AGENTS §3).

---

## 1. Philosophy: "slow luxury, instant response"

1. **Two speeds.** *Atmosphere is slow* (page reveals, lighting changes, camera moves: 0.6-1.2 s). *Feedback is instant* (a tap shows a response within 100 ms: selection ring, swatch press, colour change).
2. **Nothing pops.** Text, images, lines and panels enter; but entrances are quiet (fade + 16-24 px rise, no bounce).
3. **One hero motion per screen**, at most two supporting.
4. **The arch is the transition.** The enter-room portal, theme cards, hotspots and the loader all use arch geometry.
5. **Light is the star.** The most beautiful motion in the product is a lighting change: daylight → golden → warm evening.
6. **Consistent physics.** One easing family, five durations, two springs. No ad-hoc values.
7. **Respect the visitor.** Reduced motion, low power, slow networks and touch each have defined behaviour (§3).
8. **Never move the thing being judged.** While a visitor compares colours, nothing else in the room animates (no idle sway, no breathing light).

## 2. Motion tokens (`lib/motion/tokens.ts`: the only place values live)

```ts
export const ease = {
  outExpo:    [0.16, 1, 0.3, 1],   // entrances, reveals (default)
  inOutQuart: [0.76, 0, 0.24, 1],  // portal, sheet snaps, wipes
  outQuint:   [0.22, 1, 0.36, 1],  // hovers, small feedback
  inOutSine:  [0.37, 0, 0.63, 1],  // lighting, camera glide
  linear:     [0, 0, 1, 1],        // scroll-linked values
} as const;

export const dur = { xs: 0.15, sm: 0.3, md: 0.6, lg: 0.9, xl: 1.4 } as const;

export const spring = {
  soft:   { type: "spring", stiffness: 120, damping: 22, mass: 0.9 }, // cursor ring, floating labels
  snappy: { type: "spring", stiffness: 420, damping: 34 },            // buttons, toggles, chips
  sheet:  { type: "spring", stiffness: 300, damping: 36 },            // bottom sheet drag release
} as const;

export const stagger = { chars: 0.018, words: 0.06, items: 0.07, cards: 0.1 } as const;
export const viewport = { once: true, margin: "0px 0px -12% 0px", amount: 0.2 } as const;
```

3D values live beside them (`lib/configurator/camera.ts`): `camera.moveMs = 800`, `camera.ease = inOutSine`, `lighting.fadeMs = 700`, `material.fadeMs = 220`, `swap.inMs = 260`, `swap.outMs = 180`.

Provider (client): `<LazyMotion features={domMax}><MotionConfig reducedMotion="user" transition={{ ease: ease.outExpo }}>…`. Lenis is mounted by `dynamic(..., {ssr:false})` and **disabled on `/visualise` and `/d/*`** (it fights canvas and sheet drags).

## 3. Fallback and performance rules (every effect)

| Condition | Detection | Behaviour |
|-----------|-----------|-----------|
| **Reduced motion** | `useReducedMotion()` + `prefers-reduced-motion` + the "Calm mode" toggle | No parallax, no flowing-line drift, no idle sway. Entrances = 150 ms fades. **Camera moves = instant cuts**; lighting preset = ≤ 150 ms crossfade or instant; portal = fade; sheet snaps instantly |
| **Touch / coarse pointer** | `(hover: none), (pointer: coarse)` | No cursor ring, no hover reveals; selection by tap; parallax amplitude ×0.6 |
| **Tier T2** | `tier.ts` | Lighting crossfade kept, but **no bloom, no soft shadows**, camera glide 600 ms; object swap = quick opacity |
| **Tier T3 (panorama)** | `tier.ts` | Panorama drag + pin pulse only; no 3D transitions |
| **Low-power/Save-Data** | `deviceMemory ≤ 4`, `saveData` | Lite motion: no flowing-line drift, no marquee, springs → tweens |
| **No JS** | SSR | Content visible; initial hidden states applied by JS, never CSS `opacity:0` |
| **Tab hidden / off-screen** | `visibilitychange`, `useInView` | Pause drift, loops and render loop (`frameloop="demand"` already idles) |

**Hard performance rules**

- Animate **transform, opacity, clip-path** on the page; in the scene animate **transforms, uniforms, morph targets**. Never `width/height/top/left/margin`.
- **The canvas renders on demand.** A tween calls `invalidate()` each frame **only while it runs**, then stops.
- **No React state per frame.** Tweens write to refs/uniforms; React state changes only at start/end.
- One easing for all simultaneous camera and light moves so they feel like one gesture.
- Max 8 moving DOM image layers on mobile, 12 on desktop. Background flow lines: one SVG/canvas, ≤ 15% opacity, paused when off-screen.
- Large blurs: use pre-blurred small images, never CSS-blur a large image each frame.
- **INP < 200 ms**: a tap starts the tween and returns; no animation work in handlers.
- Target 60 fps desktop, **≥ 30 fps p50 on the reference Android** during any transition (ACCESSIBILITY-PERFORMANCE §1.2).

## 4. Global systems

### 4.1 Smooth scroll (marketing pages)
Lenis `lerp 0.1`, native momentum on touch (`syncTouch: false`), off for reduced motion and on configurator routes; `useLenis().stop()` while menus/dialogs are open.

### 4.2 Page transitions
Preferred: View Transitions API where available (cross-fade + slight blur, named transition for a theme card → configurator). Fallback: `app/template.tsx` enter animation + a burgundy curtain wipe (`clip-path`, `inOutQuart`, 0.5 s) triggered by a `TransitionLink`. Reduced motion: 150 ms fade. Do **not** depend on `AnimatePresence` exit across App Router navigations.

### 4.3 The arch portal (enter the room) `[PROPOSED]`
**Sequence (1.4 s total, skippable):** ivory theme screen → selected theme card's arch window **scales up to fill the viewport** (`clip-path: inset(...) round 999px 999px 0 0` → `inset(0)`, 0.9 s, `inOutQuart`) revealing the **panorama**; the arch outline (gold hairline) fades out; hint "Drag to look around" fades in. The 3D scene then **crossfades over the panorama (0.6 s)** when ready, with the same camera orientation (no jump). Reduced motion: 150 ms fade.

### 4.4 Loader
The logo's **four-point star** pulses once per second (scale 0.9→1.05, opacity 0.7→1) over the panorama with a thin gold hairline arch drawing around it as progress. Never a spinner. Max 12 s, then an honest message and a lighter-mode offer.

### 4.5 Header
Hides on scroll-down, returns on scroll-up (16 px threshold, `dur.sm`). Over burgundy heroes: transparent with ivory text; over ivory: burgundy text. Active link: gold underline with a shared `layoutId` slide. Disabled inside the configurator (it has its own toolbar).

### 4.6 Menu overlay
Burgundy panel `clip-path: inset(0 0 100% 0)` → `inset(0)` (`inOutQuart`, 0.6 s); links rise from `y:110%` in masks, `stagger.items`; hamburger morphs to ✕. Focus trapped, Esc closes.

### 4.7 Buttons and links
Pill fill sweeps up from the bottom on hover (gold on burgundy), arrow nudges 6 px; press `scale .97` (`spring.snappy`). Links: gold underline draws left→right on enter, right→left on leave. Desktop only: a *magnetic* effect (≤ 6 px) on the Home CTA.

### 4.8 Background flow (A1)
One SVG of 40-50 hairline curves; slow phase drift (≥ 40 s per loop) via a single `requestAnimationFrame` throttled to 30 fps; static under reduced motion, T2/T3, mobile Save-Data, and when off-screen.

## 5. Reveal primitives (`components/motion/*`)

| Primitive | Behaviour | Defaults |
|-----------|-----------|----------|
| `<Reveal>` | Fade + `y: 20 → 0` on entering viewport | `dur.md`, `outExpo`, once |
| `<MaskLines>` | Headline lines rise from a mask, per line | `stagger.words` |
| `<ArchReveal>` | Image reveals through an arch `clip-path` that opens upward | `dur.lg`, `inOutQuart` |
| `<Parallax>` | Layer moves ±8% over scroll via `useScroll`/`useTransform` | disabled on touch/reduced |
| `<GoldRule>` | Hairline draws from centre outward, star fades in | `dur.md` |
| `<CountUp>` | Numerals count to value | Hidden until real stats |
| `<ScrollLit>` | Text brightens word by word with scroll | Editorial pages only; full text always in DOM |
| `<SheetDrag>` | Bottom sheet drag with snap points and velocity | `spring.sheet` |

## 6. The configurator choreography (3D)

### 6.1 Selecting an object
**Tap/click** → within 100 ms: gold **arch-outline selection ring** fades in around the object's bounds (`dur.xs`), a label chip rises beside it ("Sofa · Change"), the picker sheet/panel opens (`spring.sheet`), the camera **eases a small dolly + yaw** toward the object (`≤ 0.8 s`, `inOutSine`, capped so the object is framed and the room stays visible). On desktop hover: ring at 40% opacity and the cursor ring grows. Deselect: reverse in 180 ms. **[HYPOTHESIS H1, H2, H6]**

### 6.2 Changing a material or colour
Instant response. The new albedo/tint **cross-fades in the material over 220 ms** (shader uniform `mix`, both maps bound briefly; no re-mount). Swatch press: `scale .96` then a gold check. **[HYPOTHESIS H3]** Colour changes on walls are the hardest to judge: during a wall change **nothing else animates** (§1.8).

### 6.3 Swapping an item
Out: current item `opacity 1→0` + `scale 1→0.98` + contact shadow fades (180 ms). In: new item `0→1` + `0.98→1` + contact shadow fades up (260 ms, `outExpo`), mounted at the same slot anchor. If the model must be fetched: a soft **shimmering gold silhouette** (the slot footprint outline) shows for ≤ 1.5 s; failure falls back to the previous item with a quiet toast. **[HYPOTHESIS H4]**

### 6.4 Lighting presets
`lighting.fadeMs = 700` with `inOutSine`: the three baked layers' **weights and colours interpolate together**, the environment light rotates/tints, lamp emissives glow up (a lamp "turns on" as a fade, never a flash), and the page's stage-surround tint shifts subtly. Daylight → golden hour → warm evening → night. Includes a *scrub* mode: a slim time-of-day slider drives the same weights continuously. **[HYPOTHESIS H5]**

### 6.5 Viewpoints
Buttons or hotspot taps start a **camera glide** (`0.8 s`, `inOutSine`): position and look-at interpolate along a gentle arc, FOV eases between portrait/landscape-tuned values, a faint **motion blur is NOT used** (cost), and the selected-object ring is cleared. Auto-look-around (idle sway) is **off**; look-around is drag/gyro only.

### 6.6 Look-around
Inertial drag with damping (`0.1`), pitch clamped ±40°, yaw free or clamped by room. Pinch/scroll zoom limited to FOV 40-75°. Device-motion look is opt-in, smoothed with a low-pass filter.

### 6.7 Compare with start / undo / reset
**Compare** = a draggable vertical wipe between the original and current room (both rendered via a stencil/scissor split on desktop, cross-fade on T2). Undo/redo animate with the same 220/260 ms transitions. Reset: 400 ms global cross-fade. **[HYPOTHESIS H9]**

### 6.8 Renter/owner toggle
Hidden permanent pickers fade out (150 ms) and the list reflows with a `layout` animation (cap 36 items; no layout animation beyond that).

### 6.9 Save and share
Save → the four-point star **sparkles once** at the Save button (scale 0.6→1.2→1, opacity, 600 ms) and the toast appears; the **design sheet** slides up as a card (`ArchReveal` on the snapshot, palette chips stagger `stagger.items`). Share: native sheet, no custom animation. **[HYPOTHESIS H10]**

### 6.10 Panorama mode (T3)
Drag the panorama with inertia; **pins** (arch-outline rings) pulse slowly (2.4 s) and open a small card ("Make this yours →" to consultation). No 3D transitions.

## 7. Site page choreography

| Page | Hero motion | Support |
|------|-------------|---------|
| Home | Hero arch window parallax (panorama peek drifts ±4%) + headline `MaskLines` + A1 flow drift | `Reveal` on sections; theme cards `ArchReveal` stagger `cards`; looping lighting capture muted |
| Theme step | Cards lift 6 px on hover/focus, arch outline brightens | Selected card pre-scales 1.02 before the portal |
| About / Services / Process | Editorial `ScrollLit` pull quote | Process timeline nodes (arches) fill as you scroll |
| Journal / Portfolio | Card `ArchReveal` | Filter chips animate with `layout` (≤ 36 items) |
| Contact | Giant headline `MaskLines`; form fields underline-draw | Design card slides in from the right if attached |
| 404 | Arch doorway opens a crack | Link fades in |
| Admin | None (functional); toasts and focus only | |

## 8. Effect → accessibility mapping

| Effect | Risk | Mitigation |
|--------|------|-----------|
| Camera glide, portal | Vestibular | Cuts/fade under reduced motion; no parallax inside the stage; no rapid FOV change |
| Lighting fade | Flash/brightness | ≥ 700 ms fades, no flashes; night mode keeps contrast ≥ 3:1 for UI |
| Flow-line drift | Distraction | Off for reduced motion, ≤ 15% opacity, pauses off-screen |
| Selection ring | Colour-only | Ring + text label chip |
| Swatch crossfade | None | Text name announced via live region |
| Sheet drag | Motor | Button equivalents (expand/collapse), keyboard operable |
| Sparkle | Flashing | One 600 ms scale/opacity pulse, never repeated |

## 9. Build order for motion (so the app stays shippable)

1. Tokens + provider + reduced-motion plumbing. 2. Instant feedback (selection ring, swatch press, material fade). 3. Camera glide + lighting fade (the "wow" that defines the product). 4. Sheet and panel choreography. 5. Portal + loader. 6. Marketing reveals. 7. Flow background, magnetic CTA, compare wipe. Anything below step 5 is cut first if the frame budget fails on the reference Android.

## 10. Animation acceptance checklist

- [ ] Every ⚡ component documents and tests its reduced-motion behaviour
- [ ] No transition exceeds `dur.xl` except the portal (1.4 s, skippable)
- [ ] Selection feedback ≤ 100 ms; material change ≤ 100 ms to first visible change
- [ ] Canvas idles (0 frames) 1 s after a tween ends
- [ ] No React re-render per animation frame (profiled)
- [ ] ≥ 30 fps p50 on the reference Android during camera + lighting transitions
- [ ] Lenis off on `/visualise` and `/d/*`
- [ ] Reduced-motion run of the full configurator flow passes in Playwright
- [ ] All **[HYPOTHESIS]** items resolved against the reels or consciously kept


---

## 11. Reference-derived choreography (from INSPIRATION-ANALYSIS §3-§5)

Additional tokens (`lib/motion/tokens.ts`):

```ts
export const gallery = {
  moveMs: 2200, titleSwapAt: 0.25,           // title swaps at ~25% of the move
  pullBack: 1.28,                             // camera distance multiplier at the midpoint (+28%)
  wipeMs: 800, settleMs: 1200,
  flyInMs: 900, placardDelayMs: 600,
} as const;
export const line   = { tiltMaxDeg: 6, tiltFromVelocity: 0.012, enterStaggerMs: 100, enterMs: 600 } as const;
export const route  = { dimMs: 350, revealMs: 600, blurPx: 12, startOpacity: 0.4 } as const;
export const drawer = { openMs: 350, blurPx: 10, dim: 0.55, populateDelayMs: 300 } as const;
export const modal  = { openMs: 250, blurPx: 14, dim: 0.7 } as const;
export const menu   = { dropMs: 150, rise: 6 } as const;
export const coverflow = { swapMs: 500, rotateDeg: 60, visible: 7 } as const;
```

### 11.1 Gallery of Rooms: next/previous theme (R1, R2)
| t (s) | What happens |
|------:|--------------|
| 0 | Arrow/drag/scroll starts a camera tween along the curve (`inOutSine`); arrows stay active (queue one more) |
| 0.25×move | **Title cross-fades** to the next theme (old blurs to 0, new rises from 12 px, ≈ 0.6 s) |
| 0.5-0.75×move | **Glass wipe**: a pre-blurred panorama of the incoming theme sweeps across the viewport at ≈ 35% opacity |
| 0.5×move | **Pull-back peak**: camera dolly back by `pullBack` and FOV widens a few degrees so the whole curve is visible |
| 0.75-1.0×move | **Push-in** and settle (`outExpo`), plate on the wall sharpens first, bottom title follows |
Mobile/T2: `moveMs` 1400, no glass wipe (cross-fade only), pull-back 1.15. Reduced motion: cut with a 150 ms fade, no pull-back.
**Idle**: ±1.5° yaw drift (pointer-follow on desktop, slow sine on touch) while the gallery is idle; **stops while any picker is open**; off in reduced motion.

### 11.2 Pointer chip (R3) and fly-in to frame (R4)
- **Chip**: 28 px pill, `--ink` fill, ivory text 11 px tracked caps ("CHANGE", "OPEN THE ROOM", "ENTER"), follows the pointer with `spring.soft`; label per target; hides on touch.
- **Fly-in** (`gallery.flyInMs`): dolly + yaw to frame the target (object ≈ 45-55% of the viewport), the surroundings foreshortened; the **placard** (name + current finish, display serif, small) fades in after `placardDelayMs`; the picker opens in parallel. Tap outside or Esc reverses.

### 11.3 Enter the room (R5)
Selected theme alcove fly-in → **ivory/burgundy fade ≤ 0.5 s** with the **star glyph as a progress dot** (bottom-centre, 8 px, pulse) → arch portal (§4.3) → panorama → live room. Black/burgundy hold only as long as loading requires (target ≤ 0.35 s when assets are cached).

### 11.4 The Design Line (R6) and Gallery | List (R7)
- **Entrance**: snapshots hang in from the right, `line.enterMs` 600 ms, fading 20% → 100% while sliding left, stagger `line.enterStaggerMs`; the string draws in first (SVG `stroke-dashoffset`, 400 ms).
- **Scroll/drag**: translate the rail; **tilt = clamp(velocity × tiltFromVelocity, ±tiltMaxDeg)** with a damped pendulum (`spring.soft`); the centred card scales to 1.06 and brightens; the rest dim to 70%.
- **Index/progress**: "DESIGN 03 / 05" bottom-left with a 1 px progress line; mono-style hint bottom-right.
- **Toggle to List**: cross-fade + 24 px upward re-layout, rows reveal with `Reveal` (stagger 60 ms); image reveals may use the **subtle RGB-split** (≤ 2 px, ≤ 250 ms) on T1 only.
- Reduced motion: rail uses no tilt, snaps instantly; list is the default.

### 11.5 Route transition (R13)
Marketing routes: **dim 350 ms** (`outQuint`) → content swaps → **blur-to-sharp reveal 600 ms** (blur 12 px → 0, opacity 40% → 100%, headline words staggered 40 ms). Desktop only, optional **pointer trail**: a 1 px gold hairline following the pointer with ≈ 160 ms lag, fading over 600 ms, ≤ 24 points, canvas 2D, off for reduced motion/touch/T2.

### 11.6 Drawer, modal, dropdown (R10-R12)
- **Drawer** ("Your design"): slides from the right `drawer.openMs`; the page behind gets a **pre-rendered blur** (T2) or `backdrop-filter: blur(10px)` (T1) + dim 0.55; **optimistic**: shows the skeleton line "Gathering your design…" for ≈ 300 ms then rows appear with a 400 ms highlight flash; close × and Esc; focus trapped.
- **Modal** (QR hand-off, consult confirmation): fade + 0.97 → 1 scale `modal.openMs`, backdrop blur/dim.
- **Dropdowns** (search palette, help): fade + 6 px slide `menu.dropMs`.
- **Command palette** (`Ctrl/Cmd K`): centred panel, arrow keys, grouped results (Themes · Items · Materials · Pages), highlighted match, `Enter` jumps (selects slot / opens picker / navigates).

### 11.7 Coverflow (R15)
CSS `perspective: 1200px`; centre card `rotateY(0)` scale 1; neighbours `rotateY(±coverflow.rotateDeg)` with `translateZ` recession, overlap 35%, ≤ 7 visible; swap `coverflow.swapMs` (rotate + scale + slide, `inOutQuart`); arrows + keyboard + drag; reduced motion: no rotation, simple slide.

### 11.8 Sticky-media item page (R9)
Preview column `position: sticky`; option chips update the preview with a 220 ms cross-fade; selecting a finish that has dependants (e.g. frame colour) **reveals the dependent row with a 200 ms height/opacity reveal**; accordions 250 ms; add-to-design button shows a pressed state (≈ 150 ms light fill) then the drawer opens.

### 11.9 Empty states (R18)
Hairline line-drawn illustration (an empty arch wall) fades in over ≈ 800 ms, then display line, one sentence, one link. Copy in CONTENT §3.8.

## 12. Effects → accessibility and fallback (additions)

| Effect | Risk | Mitigation |
|--------|------|-----------|
| Gallery pull-back and wipe | Vestibular | Cuts under reduced motion; wipe off on T2; idle drift off |
| Design Line tilt | Vestibular | Off under reduced motion; list is the default |
| RGB-split | Flicker/colour truth | T1 only, ≤ 2 px, ≤ 250 ms, never on room/swatches |
| Pointer trail | Distraction | Optional; off by default for reduced motion/touch/T2 |
| Backdrop blur | Frame cost | Pre-blurred images on T2; T1 only for live blur |
| Route black | Perceived slowness | ≤ 0.35 s; none when cached |

## 13. Build order for the reference-derived motion

1. Pointer chip + fly-in/placard (inside the room). 2. Design Line + Gallery|List (DOM). 3. Drawer + modal + command palette. 4. Route transition. 5. Gallery of Rooms pre-rendered hero (Home). 6. Live gallery with pull-back/wipe. 7. Coverflow. 8. Pointer trail and RGB-split (last; cut first if frame budget fails).
