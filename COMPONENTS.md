# COMPONENTS.md: Component Inventory

Each entry: purpose · props · motion · a11y · acceptance. Visual rules: [DESIGN.md](./DESIGN.md) §5. Motion: [MOTION.md](./MOTION.md). Server components by default; ⚡ = client component; 🧊 = loads three.js (only under `components/configurator/`, always behind `next/dynamic` `ssr:false`).

---

## 1. Layout

| Component | Purpose | Notes |
|-----------|---------|-------|
| `RootLayout` | Fonts, providers, header/footer, skip links | Providers: LazyMotion, MotionConfig, Lenis ⚡ (not on `/visualise`, `/d/*`) |
| `Header` ⚡ | Wordmark, nav, CTA, menu trigger | Hide-on-scroll; burgundy/ivory variants; `layoutId` underline |
| `MenuOverlay` ⚡ | Full-screen nav | Focus trap, Esc, Lenis stop |
| `Footer` | Giant CTA, columns, legal | Renders only existing contacts/socials |
| `PageTransition` ⚡ | Curtain / view-transition wrapper | Reduced motion → fade |
| `FlowBackground` ⚡ | A1 flowing lines | Paused off-screen/reduced; static on T2 |
| `Wordmark` | AURÉVE placeholder SVG built from the display font; swaps to the vector logo | Accent is real text/glyph |

## 2. Motion primitives (`components/motion/`)
`Reveal`, `MaskLines`, `ArchReveal`, `Parallax`, `GoldRule`, `CountUp`, `ScrollLit`, `SheetDrag`: behaviour in MOTION §5. All ⚡; each accepts `disabled` and honours reduced motion internally.

## 3. Imagery

### `Photo` (wrapper around `next/image` with the R2/Cloudflare loader)
```ts
type PhotoProps = { image: ImageDTO; sizes: string; priority?: boolean; arch?: boolean; className?: string };
```
Blur-up from `thumbhash`, explicit aspect box (zero CLS), `alt` required for published images (lint test), `arch` applies the stadium-top mask.

### `ArchWindow`
Arch-masked container for image/video/panorama peek; optional gold double hairline; used on Home, theme cards, services, journal.

## 4. Marketing

| Component | Props | Behaviour |
|-----------|-------|-----------|
| `HeroArch` ⚡ | `still`, `headline`, `subline`, `cta` | Burgundy hero, A1 bg, arch window with slow parallax; **no three.js** |
| `HowItWorks` | `steps[4]` | Numbered arch tiles |
| `ThemeCards` ⚡ | `themes[]`, `onSelect` | Arch cards; `aria-checked` radio group; used on Home and in the picker |
| `LightingLoop` | `src`, `poster` | Muted looping capture of a lighting change; pauses off-screen; static under reduced motion/Save-Data |
| `ServiceList` | `services[]` | Verbatim list, anchored blocks |
| `ProcessTimeline` ⚡ | `steps[]` | Arch nodes fill on scroll; hidden until content |
| `PortfolioGrid` / `ProjectPage` / `BeforeAfter` ⚡ | | Filters with `layout` animation (≤ 36); slider keyboard operable |
| `JournalCard`, `Prose` | | MDX/markdown renderer with editorial styles |
| `FAQAccordion` ⚡ | `items[]` | Hairline accordion, `FAQPage` JSON-LD |
| `ConsultForm` ⚡ | `design?` | RHF + Zod; honeypot; Turnstile; design card; three CTAs; success/error |
| `WhatsAppButton` | `designUrl?` | Uses `lib/whatsapp.ts`; hidden when number null |
| `SocialLinks` | | Renders only non-null links, accessible names, `rel="me noopener"` |
| `MapsTap` ⚡ | `placeId` | Static image; loads the embed only on tap |

## 5. Configurator (`components/configurator/`)

### 5.1 Shell and stage
| Component | Purpose | Notes |
|-----------|---------|-------|
| `ConfiguratorShell` ⚡ | Flow state machine, tier decision, a11y wrapper, lazy boundary | Owns `DesignState` store provider |
| `Stage` 🧊 ⚡ | `<Canvas frameloop="demand">`, tone mapping, colour management, DPR cap | `role="img"` + label; context-loss handlers |
| `PanoramaView` ⚡ | Draggable equirect/cube preview; T3 experience | Pins link to consult |
| `EnterPortal` ⚡ | Arch portal transition | Skippable; reduced → fade |
| `Loader` ⚡ | Star + hairline progress | No spinner |

### 5.2 Scene (🧊)
| Component | Purpose |
|-----------|---------|
| `Shell` | Loads the room GLB, binds `surf__*`, `slot__*`, `vp__*`, `hs__*` nodes |
| `LightGroups` | Additive lightmap shader patch; presets; lamp emissives |
| `SlotMount` | Mounts an item at a slot anchor; swap transition; LRU dispose; contact-shadow decal |
| `SurfaceMesh` | Applies material, tint, real-world UV scale to a surface |
| `PartMaterial` | Applies material/tint to an item part (upholstery, legs…) |
| `Hotspots` | Raycast proxies, hover/selection ring (arch outline) + label |
| `CameraRig` | Viewpoints, glide, look-around, zoom limits, gyro opt-in |
| `Snapshotter` | Per-viewpoint capture for save/share/enquiry |
| `PerfMonitor` | Frame-time sampling, tier step-down, RUM beacon |

### 5.3 Panels and controls
| Component | Notes |
|-----------|-------|
| `ThemePicker` ⚡ | Four arch cards + interest chips + "describe your own" (≤ 280 chars) |
| `OwnerRenterToggle` ⚡ | `aria-pressed`, explains effect in text |
| `PickerSheet` ⚡ | Bottom sheet (mobile, snaps 96 px/40%/85%, clamp 45% while choosing) / side panel (desktop) |
| `ItemCarousel` ⚡ | Variants within the slot; shows name, "what you can change" line, landlord tag; prefetches neighbours |
| `SwatchTray` ⚡ | Roving tabindex; text names; real-world scale hint for patterns |
| `MaterialPicker` ⚡ | Grouped by the 10 material groups; filtered by part/surface rules |
| `LightingControl` ⚡ | Preset chips + time-of-day scrubber + lamp toggles |
| `Toolbar` ⚡ | Undo, redo, reset, compare, theme, own/rent, lighter mode, help; auto-hide on idle |
| `RoomItemsList` ⚡ | **Accessible parallel UI**: every slot/surface with its current choice; drives the same store |
| `LiveAnnouncer` ⚡ | Polite live region for changes, save, errors, tier shifts |
| `CompareSlider` ⚡ | Wipe between start and now |
| `DesignSheet` ⚡ | Palette chips + snapshot + BOM grouped by zone + disclaimer; print/export-ready |
| `SaveShare` ⚡ | Save, copy link, native share, WhatsApp, download image |
| `CoachMarks` ⚡ | 3 steps, dismissible, remembered |
| `LighterModeSwitch` ⚡ | Manual T2/T3 choice |

## 5.4 Reference-derived components (INSPIRATION-ANALYSIS §4)

| Component | R | Purpose | Notes |
|-----------|---|---------|-------|
| `GalleryOfRoomsHero` | R1 | **Pre-rendered** gallery loop/panorama, arch window, CSS parallax; CTA | Home; **no three.js** |
| `GalleryOfRooms` 🧊 ⚡ | R1, R2, R4 | Live curved gallery of theme alcoves; arrows/drag/scroll; pull-back, wipe, title swap; fly-in on select | Loads after intent; T1/T2; `frameloop="demand"` |
| `GalleryCoverflowFallback` ⚡ | R15 | T3/mobile-lite 2D arch-card coverflow of themes | Keyboard arrows, list equivalent |
| `TitlePlate` | R1 | Theme name + "n rooms" plate and bottom title with ghost-in | Reads camera settle state |
| `GlassWipe` ⚡ | R2 | Pre-blurred panorama sweep layer | No `backdrop-filter` on T2 |
| `PointerChip` ⚡ | R3 | Cursor-following action pill | Desktop only; label per target |
| `Placard` | R4 | Name + current finish near a framed object | Fades in after fly-in |
| `DesignLine` ⚡ | R6 | Clothesline rail: string, clips, snapshots, tilt, centre emphasis, index/progress | DOM/CSS; used for saved designs, compare (≤ 5), before/after |
| `ViewToggle` ⚡ | R7 | `GALLERY \| LIST` pill | `aria-pressed`; remembers choice |
| `DesignList` | R7 | Editorial list view of designs/projects | Default under reduced motion |
| `ScrollDistortImage` ⚡ | R8 | Subtle RGB-split reveal | T1 only; list/portfolio only |
| `DesignDrawer` ⚡ | R10, R11 | "Your design" drawer with blur/dim, optimistic content | Focus trap, Esc, `aria-modal` |
| `Backdrop` ⚡ | R10 | Blur + dim layer (pre-blurred image on T2) | |
| `QrHandoff` ⚡ | R16 | Modal with QR "Continue on your phone" (P1); "See it in your home" AR (P3) | Real-size GLB/USDZ in P3 |
| `CommandPalette` ⚡ | R12 | `Ctrl/Cmd K` search across themes, items, materials, pages | Grouped results, keyboard first |
| `UtilityBar` ⚡ | R19 | Search, Appearance, Saved, Account, My design chip | Hairline, collapses on mobile |
| `AppearanceToggle` ⚡ | | Ivory ↔ Burgundy night for the stage surround and marketing hero | Never changes room materials |
| `Coverflow` ⚡ | R15 | CSS 3D carousel (≤ 7 visible) | Portfolio highlights, interest chooser |
| `RouteTransition` ⚡ | R13 | Dim → swap → blur-to-sharp | Desktop; fade on reduced motion |
| `PointerTrail` ⚡ | R13 | Optional gold hairline trail | Off for reduced motion/touch/T2 |
| `NumberedSection` + `StickySummary` | R17 | Numbered form sections and sticky design card | Consultation form |
| `StickyToc` ⚡ | R17 | Numbered table of contents with scroll-spy | Legal pages |
| `EmptyState` | R18 | Line-drawn arch wall, display line, one action | All empty states |
| `SplitNameHero`, `LogoRing` ⚡ | R14 | Founder hero and press ring | **Hidden until real content** |
| `StickyMediaLayout` | R9 | Sticky preview + option chips + accordions | Item picker, shop (P3) |
| `OptionChips` ⚡ | R9 | Hairline chips with dependent rows | `radiogroup` semantics |

## 6. UI atoms
`PillButton`, `GoldButton`, `TextLink` (underline draw), `Eyebrow` (tracked caps), `Chip`, `Swatch`, `Tabs`, `Dialog`, `Sheet`, `Toast`, `Skeleton`, `VisuallyHidden`, `Field` (floating label, error), `Select`, `Toggle`, `GoldRule` (hairline + star), `ArchFrame`, `StarGlyph`.

## 7. Admin (`components/admin/*`)
| Component | Notes |
|-----------|-------|
| `EnquiryList` / `EnquiryDetail` ⚡ | Pipeline, WhatsApp button, notes, status |
| `DesignViewer` 🧊 ⚡ | Read-only embedded viewer opened on the saved viewpoint; snapshot tabs; open full screen |
| `BomTable` | Items/materials grouped by zone; copy/print |
| `CatalogueTable` ⚡ | Filter by category, wave, status, reversibility, flags; inline edit of safe fields |
| `ItemEditor` ⚡ | Reversibility (required), theme fit, variants, status publish guard, model/licence card |
| `MaterialGrid` ⚡ | Swatches by group, hide/feature |
| `ThemeEditor` ⚡ | Palette, default fill, lighting, copy, contrast check, live preview |
| `ProjectEditor`, `PostEditor`, `FaqEditor`, `SettingsForm` ⚡ | Content CRUD |
| `LicenceBadge`, `ValidationReport` | Asset status and validator output |
| `ConfirmDialog` ⚡ | Delete with plain-language consequence |

## 8. Cross-cutting acceptance criteria

- No component hard-codes colours, fonts, durations or easings (tokens only).
- Every interactive component is keyboard operable with a visible focus ring (2 px, offset 3 px; gold-700 on light, gold-300 on dark).
- Every ⚡ component documents its reduced-motion behaviour in a header comment and has a test.
- **Only `components/configurator/**` and `lib/configurator/**` may import `three`, `@react-three/*`**; an ESLint rule and a bundle test enforce it.
- Props validated by TypeScript; external data validated with Zod before reaching components.
- Components never fetch their own data; pages/server components or the store pass DTOs down.
- Every 3D interaction has an equivalent in `RoomItemsList` (a11y test enumerates slots and surfaces from the room manifest).
- Swatches and chips always render a text name.
