# DESIGN.md: Visual System

How Auréve looks. Colour evidence and extracted assets: [BRAND-ASSETS.md](./BRAND-ASSETS.md). Patterns: [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md).
Motion: [MOTION.md](./MOTION.md). Components: [COMPONENTS.md](./COMPONENTS.md). Every hex and font here is `[SUGGESTED]` until the client approves a brand guide.

---

## 1. Design intent

The client's three words are the rubric (BRAND-ASSETS §2). Every screen must be defensible against all three:

| Principle | Means | Test |
|-----------|-------|------|
| **Regal** | Burgundy depth, gold detail, restrained purple accent. Confidence, not flash | "Would this look at home on a luxury hotel's stationery?" |
| **Architectural** | Arches, fine lines, spatial order, proportion | Does the arch/line language appear and organise the page? |
| **Editorial** | Magazine typography, generous whitespace, photography first | Could this page be spread in a luxury interiors publication? |

**Plus one product rule:** the *room* is the hero. UI never competes with the render; it frames it and steps aside.

**Anti-goals:** template interior-design look (beige grid + stock sofa), "game" chrome (badges, scores, neon), gold gradients everywhere,
purple as a dominant fill, centred-everything layouts, heavy drop shadows, bevelled/3D buttons (the logo's bevel is not a UI style).

## 2. Theme

Two surfaces, chosen by purpose, never mixed within a component:

| Surface | Where | Look |
|---------|-------|------|
| **Burgundy field** (`dark`) | Hero, header-over-hero, footer, CTA bands, loader, OG images | Deep burgundy with flowing-line texture, gold foil detailing, ivory text |
| **Ivory field** (`light`) | Editorial pages, About, Services, Journal, Portfolio, Process, FAQ, forms, **configurator panels** | Warm ivory/white, burgundy type, gold hairlines, purple accents |
| **Stage** (`neutral`) | Behind the 3D canvas | Colour-neutral warm grey (light) or near-black (dark) so surrounding colour never biases wall-colour judgement |

Default is ivory for content, burgundy for brand moments. A theme pack (Japandi, Luxury, …) only tints `--theme-accent`/`--theme-wash` **inside the stage frame and a thin mood band** (DECISIONS D-08).

## 3. Design tokens

### 3.1 Colour

```css
:root {
  /* brand */
  --burgundy-950:#2A000A; --burgundy-800:#4A0E1E; --burgundy-700:#58222D; --burgundy-600:#7A1F36;
  --gold-400:#D9A566; --gold-300:#E3C27A; --gold-700:#8A6A2A;
  --purple-700:#5B2A86; --purple-500:#7B4BA8;
  --ivory-50:#FAF7F2; --ivory-100:#F2ECE2; --white:#FFFFFF;
  --stage:#E9E5DF; --stage-dark:#1B1A19;
  --ink:#2B1A1F;           /* body text on light, warm near-black */
  --ink-muted:#6B5A5F;     /* ≥ 4.5:1 on ivory */
  /* semantic */
  --bg: var(--ivory-50);  --fg: var(--ink);
  --accent: var(--burgundy-800); --accent-ornament: var(--gold-400);
  --focus: var(--gold-700);            /* light surfaces */
  --success:#2F6B4F; --error:#9B1C2E;  /* never gold/purple for state */
  /* theme (scoped to [data-theme] on the stage wrapper only) */
  --theme-accent: var(--gold-400); --theme-wash: transparent;
}
[data-surface="dark"] { --bg: var(--burgundy-950); --fg: var(--ivory-50); --accent: var(--gold-300); --focus: var(--gold-300); }
```

| Pair | Ratio | Rule |
|------|------:|------|
| Ink on ivory | ≥ 14 : 1 | Body |
| Burgundy-800 on ivory | 14.3 : 1 | Headlines, links, buttons |
| Gold-300 on burgundy-800 | 8.9 : 1 | Small gold text on dark |
| Gold-400 on burgundy-800 | 6.4 : 1 | Large gold text on dark |
| Gold-700 on ivory | 4.7 : 1 | The **only** gold allowed as text on light |
| Gold-400 on white/ivory | 2.4-2.9 : 1 | **Ornament only** (hairlines, borders, icons paired with text) |
| Purple-700 on white | 9.9 : 1 | Accents, active states |

Purple usage: ≤ 10% of any screen; chips, active tab indicators, a section tint, small illustrations. Never a full panel fill.

### 3.2 Typography `[SUGGESTED]`

The brief asks for "elegant serif headings with a clean modern sans-serif". Logo wordmark is a high-contrast display serif; INTERIORS is a widely tracked small-caps serif.

| Role | Family | Use | Notes |
|------|--------|-----|-------|
| **Display** | **Cormorant Garamond** (500/600, italic 500) | Headlines, wordmark placeholder, tagline (italic), pull quotes | Has `É`; high contrast like the logo. Alternatives to review: Bodoni Moda, Playfair Display |
| **Label** | Display family in caps, tracking `0.22em` | Eyebrows, nav, "INTERIORS"-style descriptors | Echoes the logo's descriptor line |
| **Body/UI** | **Jost** (400/500) | Paragraphs, buttons, forms, pickers | Clean geometric sans; 16 px min |

Budget: 2 families, ≤ 5 files, ≤ 110 KB total, Latin + Latin-Ext subsets, `display: swap`, preload only the LCP face. If the client supplies licensed brand fonts, swap through CSS variables only.

```css
--font-display: "Cormorant Garamond", "Times New Roman", serif;
--font-body: "Jost", system-ui, sans-serif;
/* fluid scale */
--fs-hero: clamp(2.6rem, 7vw, 6.5rem);  --fs-h1: clamp(2.2rem, 5vw, 4.25rem);
--fs-h2: clamp(1.7rem, 3.2vw, 2.75rem); --fs-h3: 1.5rem;
--fs-body: 1.0625rem; --fs-small: .875rem; --fs-label: .75rem;
--lh-display: 1.04; --lh-body: 1.6; --tracking-label: .22em;
```

Rules: headings sentence case or all-caps by role (hero caps allowed, tracking +0.02em); italics only for the tagline and pull quotes; body ≤ 68 ch; numerals lining; `lang="en-NG"`.

### 3.3 Spacing and layout

8 px base; scale `4 8 12 16 24 32 48 64 96 128`. 12-column grid (desktop, 1440 max content 1280), 8 (tablet), 4 (mobile) with 16/24/32 px gutters.
**Editorial asymmetry:** content columns start at col 2 or 3, imagery bleeds to an edge; whitespace is a feature (section padding 96-160 px desktop, 64-96 mobile).
Safe areas: `env(safe-area-inset-*)` for notched phones; sticky bars account for them.

### 3.4 Shape, borders, elevation

- **Arch is the signature shape.** `--radius-arch: 999px 999px 0 0` (stadium top) for hero imagery windows, theme cards, hotspots, selection rings and the enter-room portal. All other radii are small: `--radius-sm: 4px`, `--radius-md: 8px`; buttons are pills.
- **Gold hairline** `1px solid color-mix(in srgb, var(--gold-400) 70%, transparent)` on dark; `1px` burgundy-at-20% on light. Double hairline (2 px gap) for emphasised frames (echoes the arch outlines).
- Elevation: almost none. One soft shadow `0 12px 40px rgb(42 0 10 / .18)` for floating sheets; no hard drop shadows, no bevels.
- Dividers: a gold hairline with a small star glyph (the logo's four-point star) at the centre, used sparingly.

### 3.5 Iconography

1.5 px stroke, rounded caps, 24 px grid, consistent with the hairline language. Custom icons for the configurator tools (walls, floor, curtains, rug, furniture, light, décor, camera). Lucide as a base set, restyled. **The four-point star** is the brand's "spark" for save-success and loader.

### 3.6 Cursor (desktop, pointer-fine)

Native cursor by default. In the 3D stage: a small gold ring that expands over interactive objects with a one-word label ("Change"), arch-outlined on hover. Hidden on touch.

## 4. Imagery rules

- **Photography:** architectural, natural light, distinctive contemporary interiors, real Abuja/Nigerian spaces when available. No stock-sofa-on-white. Warm colour grade, deep shadows, never oversaturated.
- **3D renders and snapshots** are first-class imagery: shown big, uncropped where possible, with a hairline frame; never over-sharpened.
- **Aspect:** arch-topped portrait windows (4:5) are the signature crop; wide 16:9 for rooms.
- **Overlays:** burgundy multiply gradient from the bottom ≤ 55% for text legibility; never a flat dark veil.
- **Alt text** per CONTENT §6; decorative pattern layers `aria-hidden`.
- Patterns: A1 flowing lines as backgrounds at 6-18% opacity; A2 arch outline as frames/dividers. Never both loud on one screen.

## 5. Component styling summary

| Component | Look |
|-----------|------|
| **Primary button** | Burgundy-800 pill, ivory text, gold hairline inner border; hover: gold fill sweep from bottom, text burgundy |
| **Secondary** | Transparent, burgundy (light) or ivory (dark) hairline pill |
| **Gold CTA on dark** | Gold-400 fill, burgundy-950 text |
| **Text link** | Burgundy, gold underline draws in on hover |
| **Chip (filter/theme)** | Hairline pill; selected: burgundy fill (light) or gold hairline + ivory text (dark); theme chips show their accent dot |
| **Swatch** | 44 px circle/rounded-square, 2 px ivory ring, selected: gold-700 ring + check; always paired with a text name |
| **Card** | Ivory-100, hairline, arch-top image window |
| **Input** | Underline-style fields on ivory, floating label (visual only), 16 px, gold-700 focus line + 2 px focus ring |
| **Sheet/panel (configurator)** | Ivory, 1 px hairline top, soft shadow, drag handle (gold hairline), no coloured fill |
| **Toast** | Ivory, hairline, star glyph, auto-dismiss 4 s, `aria-live` |
| **Selection ring (3D)** | Gold arch outline + label chip; not colour-only |
| **Skeleton** | Ivory-100 shimmer ≤ 1.2 s; in the stage, the panorama is the "skeleton" |

## 6. Page layouts (wireframes)

### 6.1 Home

```
┌──────────────────────────────────────────────────────────────────────────┐
│ AURÉVE  INTERIORS                         Visualise · Services · … ◉ Menu│  burgundy field, flowing-line bg (A1)
│                                                                          │
│   We design the                         ┌──────────────┐                 │
│   feeling of home.                      │   ╭──────╮   │  arch-topped    │
│   Your space. Your story.               │   │ room │   │  window with a  │
│   Your experience.                      │   │still │   │  slow-parallax  │
│                                         │   │ /pan │   │  panorama peek  │
│  [ Visualise your space ]  Request…     │   └──────┘   │  (not 3D)       │
│                                         └──────────────┘                 │
│  The Art of Living Beautifully.   ◌ scroll                               │
└──────────────────────────────────────────────────────────────────────────┘
```
The hero image window is a **pre-rendered still or short loop** of the living room, never the live 3D (AGENTS rule 11). Clicking the arch opens the theme picker.

**Below the hero (ivory field):** (1) *How it works* in four numbered arch tiles; (2) *Themes* as four large arch cards with mood images; (3) *The room, live*: a muted looping capture of a lighting change; (4) *Why Auréve* pull quote + services teaser (P2); (5) portfolio strip (hidden until real); (6) footer CTA on burgundy.

### 6.2 Visualise: desktop (≥ 1024 px)

```
┌ AURÉVE ─ Theme: Japandi ▾ ─ ○ Own ● Rent ─ ↶ ↷ ⟲ ── ☀ Daylight ▾ ── Save ▸ ┐
├──────────────────────────────────────────────────────────┬───────────────────┤
│                                                          │ Room items   (list)│
│                                                          │ ─────────────────  │
│                  3D STAGE (neutral surround)             │ Sofa      Ivory ▸ │
│                                                          │ Rug       Wool  ▸ │
│       ◠ Feature wall                                     │ Walls     Limew. ▸│
│      selection ring + label                              │ Curtains  Velvet▸ │
│                                                          │ Lighting  …       │
│                                                          │ ───── picker ──── │
│  [Entry] [Seating] [Window] [Media wall] [Corner]        │ swatch tray …     │
└──────────────────────────────────────────────────────────┴───────────────────┘
```
Panel 360-400 px ivory; stage fills the rest; viewpoint strip bottom-left; zoom/look hints bottom-right; "Describe design" and "Lighter mode" in a footer menu.

### 6.3 Visualise: mobile (portrait)

```
┌───────────────────────┐
│ ←  Japandi   ↶ ↷  ☀   │  slim overlay, auto-hides after 3 s idle
│                       │
│     3D STAGE          │  canvas keeps ≥ 55% of the viewport when a sheet is open
│       ◠ Sofa          │
│                       │
├───────────────────────┤  bottom sheet: snap points 96 px (peek) · 40% · 85%
│  ─── handle ───       │  while choosing, clamp at 45% so the room stays visible
│ Sofa · Fabric         │
│ ◯ ◯ ◯ ◯ ◯ ◯  →        │  swatch rail, horizontal
│ Items  Style Light Save│  bottom dock, 4 targets ≥ 56 px
└───────────────────────┘
```
One-thumb reach: all primary controls in the bottom 40%. Landscape: panel docks right at 320 px, canvas left.

### 6.4 Theme and ownership steps (before entering)

Full-screen ivory field. Four **arch cards** (Japandi/Wabi-Sabi, Contemporary Luxury, Personalised Lifestyle, Neutral), each a render still, name, one-liner. *Personalised Lifestyle* expands to interest chips (Music · Travel · Film · Art) and "Describe your own". Then "Own or rent?" as two large toggles. A single **Enter the room** button (gold on burgundy) opens the arch portal.

### 6.5 Summary / Save / Share

Bottom sheet or full-screen "design sheet" (A9): palette chips, snapshot of the current view (+ thumbnails of other viewpoints), item list grouped by zone, theme, notes. Actions: *Request a consultation* (primary), *Share* (WhatsApp, copy link, native share), *Download image*. The colour disclaimer is visible here.

### 6.6 Shared design `/d/[id]`

Same stage, locked to view-only until "Make this yours". Header shows "A design by a visitor" (no personal data), theme, and the consultation CTA.

### 6.7 About / Services / Process / Journal / FAQ (ivory editorial, A3)

Asymmetric columns; serif pull quotes; arch-topped photo windows; gold hairline dividers; process as a vertical timeline with arch nodes; journal cards 4:5 with burgundy label chips; FAQ as hairline accordions.

### 6.8 Portfolio (P2)

Filter chips (room, property type, style); project cards with arch window and before/after slider; project page = editorial scroll; P3 adds "Open in 3D".

### 6.9 Contact

Burgundy field with flowing lines: giant "Book a design consultation", the form on an ivory card, WhatsApp as a gold secondary, email, Maps (tap-to-load static image). If arriving from a design, a **design card** is pre-attached and visible.

### 6.10 Legal, 404, error

Ivory editorial. 404: an arch doorway "This room doesn't exist yet." with a link home and to Visualise.

### 6.11 Admin (functional, not decorative)

Neutral, high contrast, brand burgundy only in the top bar. Large tap targets; the enquiry screen is a three-block layout (contact · brief · design with embedded viewer).

## 7. Responsive rules

| Breakpoint | Behaviour |
|-----------|-----------|
| < 480 | Single column; bottom sheet; swatch rail; 3 columns max in grids; hero type scales to 2.6rem |
| 480-767 | Larger swatches, 2-column cards |
| 768-1023 | Panel as right drawer (320 px) in landscape; bottom sheet in portrait |
| ≥ 1024 | Side panel, hover affordances, pointer cursor ring, viewpoint strip |
| ≥ 1440 | Max content 1280; stage can go full-bleed |
Touch targets ≥ 44 px; never hover-only; sticky bars use safe-area insets; never `100vh` (use `svh/dvh`).

## 8. Voice and microcopy in UI

Warm, confident, refined (CONTENT §7). Examples: "Choose a theme to begin" · "Tap anything to change it" · "Saved. Your link is ready to share." Errors say what to do next. No jargon ("DesignState", "KTX2", "tier").

## 9. Design QA checklist

- [ ] Passes Regal, Architectural, Editorial on every screen
- [ ] Gold text only on burgundy/near-black; gold on light is ornament only
- [ ] Purple ≤ 10% of any screen; never a full panel fill
- [ ] Configurator panels are ivory/neutral; no burgundy or purple fills around the stage
- [ ] Arch shape used for windows/hotspots/portal; other radii small
- [ ] No bevels, gradients on UI, or heavy shadows
- [ ] AURÉVE written with the accent everywhere visible
- [ ] Every swatch has a text name; selection is not colour-only
- [ ] Mobile: room remains ≥ 55% visible with a sheet open; all primary actions reachable by thumb
- [ ] Photography and renders are uncropped, warm and unsaturated
- [ ] Contrast verified for every token pair above


---

## 10. Reference-derived UI direction (see INSPIRATION-ANALYSIS §6)

### 10.1 Gallery of Rooms (Home hero and theme picker)

```
┌ AURÉVE   ⌕ Search  ⌘K   ◐ Appearance   ♡ Saved   ◌ Account   [ My design • 0 ] ┐  hairline utility bar
│                                                                    ┌─────────┐ │
│      ╭─╮    ╭──╮     ╭────╮      ╭──────╮   ╭─────────────╮       │GALLERY|LIST│
│     ╭┤ │   ╭┤  │    ╭┤    │     ╭┤      │  ╭┤             │       └─────────┘ │  curved ivory wall,
│     ││ │   ││  │    ││    │     ││      │  ││  (large)    │   ┌ plate ┐         │  gold double-hairline
│     ╰┴─╯   ╰┴──╯    ╰┴────╯     ╰┴──────╯  ╰┴─────────────╯   │JAPANDI│         │  arch alcoves, warm
│        ·  polished burgundy-black floor, light pool ·          │3 rooms│         │  light pools; burgundy
│                       JAPANDI · WABI-SABI                       └───────┘   ◯ ◯    │  night above
│                        Enter the room →                  SCROLL OR DRAG TO WALK ROUND│
│  [ Newsletter card only after a save: bottom-left, never over the stage ]        │  CLICK A ROOM TO LOOK CLOSER
└────────────────────────────────────────────────────────────────────────────────────┘
```
Rules: **ivory walls** (`--ivory-50`/`--ivory-100`), **burgundy-950** void with faint A1 flow lines, **gold hairline double arch** around each alcove, **gold-tinted light pools**, **polished burgundy-black floor** with a soft reflection under the title. Foreground alcoves are large and cropped by the viewport edge (depth). Title in display serif caps (hero scale on desktop, `--fs-h1` on mobile); eyebrow in tracked caps; **Enter the room →** gold underline. Plates sit on the wall to the right of the alcoves. Hint microcopy ≥ 4.5:1.

### 10.2 Design Line (saved designs, compare, portfolio)

```
          MY DESIGNS                     GALLERY | LIST
 ──────────────╮ ────────────────────────────────────── ╭───────────
        ┌──┐  ╲╱     ┌────┐       ┌────┐      ┌──┐   ╲╱        gold hairline string,
        │  │ (clip)  │    │ tilt  │ ◂  │ ctr  │  │  (clip)     brass clips, snapshots
        └──┘         └────┘       └────┘      └──┘             tilt ≤ 6°, centre larger
  DESIGN 03 / 05 — Japandi · Rent · 5 Dec     ━━━━━━━──────────   SCROLL OR DRAG TO BROWSE
```
Snapshots with a 1 px ivory mat; centre card scaled 1.06 with a gold hairline; others 70% brightness; caption = theme · own/rent · date. **List mode**: editorial rows (thumbnail, theme, date, items, "Open"), hairline separators.

### 10.3 Utility bar (P2+)
Left: wordmark. Right: **Search with `Ctrl K` hint** (hairline pill) · **Appearance** (moon/sun: Ivory ↔ Burgundy night, affects the **stage surround and marketing hero only**) · **Saved** (bookmark → Design Line) · **Account** · **My design chip** (item count; opens the drawer). 1 px hairline underline; mobile: wordmark, search icon, My design chip, menu.

### 10.4 "Your design" drawer (blur and dim)
Right-hand drawer 400 px (full-width sheet on mobile): header "Your design", palette chips, items grouped by zone, theme, notes, the colour disclaimer; footer: **Request a design consultation** (primary), **WhatsApp**, **Share**. Backdrop blurred and dimmed (≈ 55%). **Empty state:** "Nothing in your room yet. Tap anything in the room to begin."

### 10.5 Item picker (desktop)
Two columns: **sticky preview** (render of the item, `1/3` counter, "See it in the room"), right column: display title, one-line "what you can change", **option chips** (finish, size, material; selected = ink outline), dependent rows revealed on selection, accordions (What you can change · Dimensions · Care), **Add to my design** button. "You may also like" row of tall arch cards below.

### 10.6 Forms and legal
Consultation form: **numbered sections** (01 About you, 02 Your space, 03 Your message) with underline fields, **sticky design card** on the right, consent and submit at the end. Legal pages: huge display title, **sticky numbered TOC** (current section highlighted) beside long-form text, hairline "Contact us" card.

### 10.7 Cursor and micro-labels
Pointer **chip** over selectable objects (ink pill, ivory tracked caps, 11 px). Hint lines in **tracked small caps (Jost 500, `0.18em`)** grey `--ink-muted` (≥ 4.5:1): "Scroll or drag to walk round / Click a room to look closer".

### 10.8 Empty states and microcopy tone
In character and warm: "Nothing in your room yet", "Nothing is on the line just now", "Your design is waiting". One line, one action.

### 10.9 Additional QA
- [ ] Gallery of Rooms never blocks the page or the 3D chunk on first paint (pre-rendered on Home)
- [ ] Every gallery, line and coverflow has a list equivalent and keyboard control
- [ ] No third-party artwork, names or copy from the reference
- [ ] Appearance toggle changes only the stage surround and marketing hero, never the materials in the room
