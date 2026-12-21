# Auréve Studio — Upgrade Progress & Architecture Tracker

> Single living source of truth across all priority stages and sub-agents.
> Last updated: 2026-12-14

---

## 1. Codebase & Route Audit Summary

| Route | Current State | Upgrade Scope |
|---|---|---|
| `/` (Home) | Curved WebGL2 hallway, 4-step How It Works, 3 Starting Directions | Slow/centralized hallway & focus motion (`GALLERY_MOTION`), real licensed photos (zero AI-looking images), interactive affordance, Polaroid/swivel desktop & 1-card swipe mobile sections, glassmorphism, full dark mode, fix `#focus=...` on mobile |
| `/visualise` (3D Studio) | 4 rooms (`living-01`, `kitchen-01`, `bedroom-01`, `dining-01`), theme set-dressing, 42-view capture, basic slot swapping | Unified `SceneDocument` + `CommandLayer` + `Catalog`, swap-everything (all 30+ categories), per-part material plausibility & custom colour, drag/rotate/resize/1cm nudge, opening drawers, 6 house types + synced 2D/3D floor plan, 4 clean actions (`Add`, `Style`, `Room`, `Ask AI`), single-open-panel discipline, grouped `My design`, upgraded area-grouped 42+ shots, before/after compare, fit-check warnings, autosave, full AI chat/voice/image-to-object/inspiration-to-room |
| `/designs` (Design Line) | Clothesline + 10-card direction grid | Redesign all lists (image-led, scannable, tactile on mobile & desktop) |
| `/contact` | Hero `auréve` + 4 HD chair cutouts + collapsible Studio Brief + inline bracket form | Full `100dvh` hero on desktop/tablet/mobile, true swap-in-place chair transitions, `"42 room views..."` pill matched in width & presence to `"Talk With Us →"` |
| `/aureve` | **Not yet created** | New page linked right before Contact: video walkthrough slot + Auréve Studio brand story |
| `/privacy`, `/terms`, `/credits` | Minimal placeholders | Full NDPA 2023 Privacy Policy (uploads, voice, AI, saved designs, bookings, third-party services), full Terms (incl. colour disclaimer), full Credits (licensed photography & asset attributions) |
| `/d/[id]` | Shared design page | Support v1 & v2 `SceneDocument`, snapshots, item summary, consultation CTA |
| Global Chrome (`Header`, `MobileNavDrawer`, `CommandPalette`, `Footer`) | Bookmark button still present; neat column mobile menu; tall footer with logo/columns/Calm mode; straight static flame | Remove bookmark button; add `/aureve` link; scattered editorial mobile menu; redesigned Search; compact glass/dark Footer with animated swaying fire rising out of footer + `"Inspired by Shutabug"` link; site-wide heavy glassmorphism & dark mode |

---

## 2. 8-Agent File-Ownership Architecture (Zero Overlapping Edits)

1. **Agent 1 — 3D Editing & Interactive Scene**: `components/configurator/Stage.tsx`, `components/configurator/stage/*`, `components/configurator/rooms/*`
2. **Agent 2 — Object Variants, Catalog & Deep Themes**: `lib/scene/catalog.ts`, `lib/rooms/*`, `lib/gallery/theme-collections.ts`
3. **Agent 3 — House Types & Synced 2D/3D Floor Plans**: `components/configurator/floorplan/*`, `lib/scene/floorplan.ts`
4. **Agent 4 — AI Design Assistant (Chat, Voice, Image-to-Object, Room-from-Photo)**: `app/api/ai/*`, `lib/ai/*`, `components/configurator/ai/*`, `tests/unit/ai-requests.test.ts`
5. **Agent 5 — Simplified Visualiser UI, Single-Panel Discipline & Grouped My Design**: `components/configurator/ConfiguratorShell.tsx`, `components/configurator/studio/*`, `components/configurator/DesignDrawer.tsx`, `components/configurator/RoomItemsList.tsx`
6. **Agent 6 — Home Gallery Motion, Real Licensed Photography, Lists, Search & Animated Sections**: `lib/motion/gallery-motion.ts`, `lib/gallery/curved-gallery-gl.ts`, `components/gallery/*`, `components/layout/CommandPalette.tsx`, `app/(marketing)/page.tsx`, `app/designs/page.tsx`
7. **Agent 7 — Glass Styling, Site-Wide Dark Mode, Nav, Scattered Mobile Menu, Fire Footer, Contact, `/aureve` & Legal**: `app/globals.css`, `components/ui/GlassSurface.tsx`, `components/layout/Header.tsx`, `components/layout/MobileNavDrawer.tsx`, `components/layout/Footer.tsx`, `components/marketing/ContactHeroShowcase.tsx`, `components/marketing/ConsultForm.tsx`, `app/(marketing)/contact/page.tsx`, `app/(marketing)/aureve/page.tsx`, `app/(marketing)/privacy/page.tsx`, `app/(marketing)/terms/page.tsx`, `app/credits/page.tsx`
8. **Agent 8 — Mobile QA, Performance, Autosave, Responsive Audit (360/390/768/1440/1920 px)**: `tests/e2e/*`, `scripts/check-budgets.ts`, `lib/design-session.ts`

---

## 3. Priority Stage Checklist

### Priority 0 — Foundation (Audit, Scene Document, Command Layer, Catalog & Motion Config)
- [x] Full codebase, route, dependency & `.env` audit
- [x] Centralized gallery & hallway motion timings (`lib/motion/gallery-motion.ts`)
- [x] Unified versioned `SceneDocument` (`v: 2`) + lossless v1 ↔ v2 bridge (`lib/scene/schema.ts`)
- [x] Data-driven swappable catalog (35 categories, 48+ variants, per-part material rules, 6 house types & floor plans) + Material Plausibility Engine (`lib/scene/catalog.ts`)
- [x] Spatial Intelligence & Fit-Check Engine (`lib/scene/spatial.ts`)
- [x] Unified Command Layer with atomic batch execution (`lib/scene/commands.ts`)
- [x] Foundation unit test suite (`tests/unit/scene-foundation.test.ts`)
- [x] Capture "Before" desktop & mobile baselines (360, 390, 768, 1440, 1920 px + `gallery-motion-before.webp`)
- [x] Present Priority 0 summary & proceed into Priority 1

### Priority 1 — Mobile Fixes, Overlapping Panels, Glass Styling, Dark Mode, Nav, Footer, Contact & Gallery Motion
- [x] Shared `GlassSurface` component + heavy glassmorphism tokens (with lighter blur on weak phones / over 3D canvas)
- [x] Site-wide Dark Mode across all routes (not just carousel)
- [x] Header: remove bookmark button, add `/aureve` before Contact, clean zero-wrap mobile header
- [x] Mobile menu: deliberate scattered/angled large-type editorial layout with scene hints
- [x] Footer: compact height, remove logo/description/disclaimer/Studio & Spaces/Calm mode, keep Privacy/Terms/Credits + copyright + `Made by Yemuel - 09064982841` + Abuja + `"Inspired by Shutabug"` + full-width `AURÉVE STUDIO` + animated swaying fire rising out of footer + reflective light-mode glass
- [x] Contact page: `100dvh` first section on all viewports, smooth swap-in-place chair replacement, `"42 room views..."` pill matched in size/width to `"Talk With Us →"`
- [x] Gallery motion upgrade (`curved-gallery-gl.ts` wired to `GALLERY_MOTION`: slow soft-start/gentle-settle focus zoom, strict single-card swipe/arrow lock, slower flowing hallway with instant touch response + before/after recording!)
- [x] Mobile `#focus=...` fix + non-overlapping visualiser panel manager (only 1 panel open at a time)
- [x] Real-browser QA at 360, 390, 768, 1440, 1920 px + screenshots for user sign-off

### Priority 2 — Swap-Everything, Direct 3D Editing, Simpler Controls, Deep Themes, Floor Plans & House Types
- [x] Wire `SceneDocument` + `CommandLayer` live into `/visualise` with autosave + before/after room compare
- [x] Swap-everything renderer + per-part colour (swatches + custom hex picker) + plausible material switcher + moving parts (bedside drawer open/close, curtains, fans)
- [x] Direct touch/mouse drag (synchronous capture-phase OrbitControls lock, floor/wall/ceiling planes, 5 cm grid & 12 cm wall snap, collision snap-back, 250 ms touch long-press lift), floor rotate grip ring, keyboard editing, exact 1 cm / % measurements & fit-check warnings
- [x] Simplified 4-action visualiser chrome (`Add`, `Style`, `Room`, `Ask AI` + `Undo`/`Redo`), grouped/collapsed `My design`, area-grouped 42+ shots, zero developer strings/scrollbars
- [x] 6 House Types + interactive synced 2D/3D Floor Plan editor
- [x] Deep collection curation (including blank-white Bespoke studio starter)
- [x] Real-browser QA at 360, 390, 768, 1440, 1920 px + screenshots for user sign-off (`priority-2-showcase.md`)

### Priority 3 — Real Licensed Photography, Lists, Search, `/aureve`, Section Animations & Legal Pages
- [ ] Replace all AI-generated gallery/How-It-Works/direction images with verified commercially licensed real photos (Unsplash/Pexels/Wikimedia) + full attribution log in `Credits`
- [ ] Obvious gallery scroll/drag/click interactive cue
- [ ] Redesign ALL lists (`/designs`, gallery List mode) to be image-led & tactile + luxury upload carousel UX
- [ ] Audit & redesign Search (`CommandPalette`)
- [ ] Build `/aureve` page (video slot + brand story)
- [ ] Upgrade Home "How it works" & "Starting directions": desktop Polaroid/swivel animations + mobile 1-card swipe carousel
- [ ] Full NDPA 2023 Privacy Policy, Terms (with colour disclaimer), and Credits pages
- [ ] Real-browser QA at 360, 390, 768, 1440, 1920 px + screenshots for user sign-off

### Priority 4 — AI Design Assistant (Chat, Voice, Image-to-Object, Inspiration-to-Room)
- [x] Server-side `/api/ai/design` (Vercel AI SDK `ai` v7 + `@ai-sdk/google`/`openai`/`anthropic`) + per-IP rate limiting + payload/token caps + honest `503 ai_not_configured`
- [x] Conversational chat & Web Speech voice UI (`en-NG` → `en-GB` editable transcript, `AiAssistantPanel.tsx`)
- [x] Client room tools (`add_object`, `remove_object`, `replace_object`, `move_object`, `rotate_object`, `resize_object`, `set_part_color`, `set_part_material`, `set_surface_material`, `apply_theme`, `set_lighting`, `set_viewpoint`, `toggle_moving_part`) + server `search_catalog`, grouped per-turn plan cards (`Keep` / `Undo` via single `dispatchBatch`)
- [ ] Image upload validation/EXIF stripping + swappable external image-to-3D adapter interface + image-to-object parametric builder & inspiration-to-room generator
- [ ] Expand AI test suite from 34 unit/route tests (`tests/unit/ai-tools.test.ts`) to 50+ end-to-end real-request tests once API key is provided
- [ ] Real-browser QA with live LLM responses + screenshots for user sign-off

---

## 4. Keys / Services Needed from User (for Priority 4 AI)
- **LLM & Vision API key** (server-side `.env.local` only — never exposed to browser):
  - `GEMINI_API_KEY` (recommended: supports chat, structured JSON outputs, and image/photo vision in one key) **or** `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`.
- **Optional external Image-to-3D GLB service** (behind a swappable adapter; parametric 3D construction works out-of-the-box with just the vision LLM key!):
  - `MESHY_API_KEY` or `TRIPO_API_KEY` (optional paid service if you later want photorealistic mesh generation beyond parametric 3D builds).
- **Legal review & business facts** (for Priority 3 legal pages):
  - Official legal entity name, registered Abuja street address, studio contact email, and data-protection contact email.
