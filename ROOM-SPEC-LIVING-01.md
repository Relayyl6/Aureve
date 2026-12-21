# ROOM-SPEC-LIVING-01.md: The Phase 1 Living Room

The single room that ships in Phase 1. It is the contract between the 3D artist, the catalogue and the code. All 61 Phase 1 library rows are placed here.
Related: [ARCHITECTURE.md](./ARCHITECTURE.md) §4.2, §5, §6 · [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) · [MATERIALS-LIBRARY.md](./MATERIALS-LIBRARY.md) · [THEMES.md](./THEMES.md) · [ASSET-PIPELINE.md](./ASSET-PIPELINE.md)

> Dimensions, window positions and finishes are `[PROPOSED]` for a **showroom-style Abuja living room** (CLIENT-QUESTIONNAIRE #21 option b). If the client supplies a real project room (option a), replace §2 with the capture and re-bake.

---

## 1. Design intent

A believable, warmly lit Abuja living room: a seating group facing a media wall, one wall of glazing, enough empty wall for colour and art to carry a theme, and an architectural ceiling. It must read as *a real, beautifully lit interior* (CLIENT-SPEC C1-C11, N7) under all four lighting presets and all four themes.

## 2. Shell `[PROPOSED]`

| Property | Value |
|----------|-------|
| Plan | Rectangle ~ **5.4 m × 4.2 m**, open to a suggested dining zone on one short side (not modelled in P1) |
| Ceiling height | **2.9 m** |
| Windows | One **floor-to-ceiling window** (3.0 m wide) on the long wall facing the seating; one **casement** (1.2 × 1.4 m) on the short wall; both **fixed openings in P1** (see §3 note) |
| Door | One interior door on the short wall, left of the media wall |
| Orientation | Main window faces north-east (soft morning, gentle afternoon); bake uses Abuja latitude (~9°N) |
| Walls | `wall_main` (3 walls), `wall_feature` (media wall) |
| Floor | `floor` (default hardwood; porcelain tile alternate) + `skirting` (11 cm) |
| Ceiling | `ceiling` with two **geometry variants** (§3) |
| Existing details | Split A/C above the window wall, ceiling downlight grid, pendant over the coffee table |

## 3. Important engineering constraint: what can change without a re-bake

Because the light is baked, **anything that changes geometry or openings changes the bake.**

| Change | Handled by |
|--------|------------|
| Wall/floor/ceiling **colour, finish, material** | Runtime: albedo × lightmap (free) |
| Furniture swap | Runtime: items are lit by IBL + contact shadows |
| Lighting presets | Runtime: weights over the 3 baked layers |
| **Ceiling design** (`plain` vs `POP tray + cove`) | **Two ceiling mesh variants, each with its own `ceiling` lightmap** (+ ≤ 300 KB on demand) |
| **Window type** (casement vs floor-to-ceiling), door position | **Fixed in P1.** Library rows 543/546 appear as *frame finish and colour only*. A second opening configuration would need its own daylight bake (P2 option) |
| Fluted panelling (row 494) | Rendered as **normal/height map on `wall_feature`**, not extra geometry (spike confirms; falls back to a real mesh if it looks flat) |
| Skirting (row 455) | Part of the shell; **material only** in P1 |

## 4. Light groups and presets

| Group | Contains | Lightmap |
|-------|----------|---------|
| `daylight` | sun + sky through the two openings | `lm-daylight` |
| `ceiling` | downlights, cove (tray variant), pendant | `lm-ceiling-plain`, `lm-ceiling-tray` |
| `lamps` | table lamp, floor lamp | `lm-lamps` |

| Preset | daylight | ceiling | lamps | Colour (daylight / ceiling / lamps) `[PROPOSED]` | Environment |
|--------|---------:|--------:|------:|--------------------------------------------------|-------------|
| **Daylight** | 1.00 | 0.00 | 0.00 | `#FFFFFF` neutral sky | midday sky probe |
| **Golden hour** | 0.55 | 0.20 | 0.25 | `#FFD9A8` / `#FFE6C4` / `#FFD08A` | low warm sun probe |
| **Warm evening** (client's phrase) | 0.08 | 0.60 | 0.85 | `#7F9BC8` dusk / `#FFE0B0` / `#FFC878` | dusk probe |
| **Night** | 0.00 | 0.35 | 0.90 | n/a / `#FFDDAA` / `#FFC070` | night probe |

Individual toggles (visitor): downlights, cove, pendant (all `ceiling` weights split by shader mask), table lamp, floor lamp. Probes are tiny pre-filtered maps (≤ 30 KB each) or spherical harmonics.

## 5. Slots, surfaces, viewpoints

### 5.1 Surfaces

| Surface id | Label | Accepts (rows) | Reversibility | Notes |
|------------|-------|----------------|---------------|-------|
| `wall_main` | Walls | 460 Matte paint · 464 Limewash · 482 Peel-and-stick wallpaper · colour families | L (paint/lime) · R (peel-and-stick) | Real-world repeat for wallpaper |
| `wall_feature` | Feature wall | 471 Accent feature wall · 494 Fluted wood panelling · 482 · 464 | L · **P** (panelling) | Panelling hidden in renter mode |
| `floor` | Flooring | 437 Hardwood · 443 Porcelain tile | **P** | Wood species/tile pattern from material groups; tile adds a cheap reflection cue |
| `skirting` | Skirting | 455 Skirting board | **P** | Material only |
| `ceiling` | Ceiling | 527 Ceiling paint colour · 511 POP ceiling design (variants `plain`, `tray + cove`) | L (colour) · **P** (design) | Variant swaps mesh + ceiling lightmap |

### 5.2 Slots

| Slot id | Label | Accepts (rows) | Footprint (m, W×D×H) | Notes |
|---------|-------|----------------|---------------------|-------|
| `sofa_main` | Sofa | 2 Three-seater · 4 L-shaped sectional | up to 3.2 × 1.7 × 0.95 | Layout presets: `three-seater`, `sectional-left`, `sectional-right` |
| `chair_a` / `chair_b` | Chairs | 13 Accent chair · 14 Armchair | 0.85 × 0.85 × 0.9 | Either slot may be empty |
| `footrest` | Pouf / ottoman | 31 Pouf · 32 Ottoman | 0.6 × 0.6 × 0.45 | |
| `coffee_table` | Coffee table | 42 Rectangular · 43 Round | up to 1.3 × 0.7 × 0.45 | |
| `side_a` / `side_b` | Side tables | 51 Side table | 0.5 × 0.5 × 0.55 | Lamp mounts on top |
| `console` | Console | 58 Console table | 1.2 × 0.35 × 0.8 | Behind sofa or on entry wall (layout preset) |
| `media_unit` | Media console | 206 Media console | 1.8 × 0.45 × 0.5 | |
| `tv` | Television | 289 TV 55" (on console) · 292 Wall-mounted TV | 1.23 × 0.08 × 0.72 | Variant selects mounting; soundbar attaches |
| `soundbar` | Soundbar | 293 Soundbar | 0.95 × 0.1 × 0.07 | |
| `bookshelf` | Bookshelf | 195 Bookshelf | 0.9 × 0.35 × 2.0 | 992 Books fill it |
| `shelf_a` / `shelf_b` | Floating shelves | 198 Floating shelf | 0.9 × 0.22 × 0.04 | Decor mounts on top |
| `ac` | Air conditioner | 321 Split A/C | 0.9 × 0.2 × 0.3 | Fixed location, finish white/graphite |
| `pendant` | Pendant | 345 Pendant light | Ø0.5 × 0.6 | Family `fam-pendant` |
| `downlights` | Downlights | 352 Recessed downlights | grid | Toggle only (ceiling group) |
| `cove` | Cove lighting | 355 Cove LED strip | perimeter | Only in `tray + cove` ceiling |
| `lamp_table` | Table lamp | 361 Table lamp | Ø0.35 × 0.55 | On `side_a`/`side_b` |
| `lamp_floor` | Floor lamp | 362 Floor lamp | Ø0.4 × 1.6 | |
| `curtain_sheer` | Sheer curtains | 385 Sheer curtains | window wall | Morph `open/closed` |
| `curtain_drape` | Drapes | 387 Velvet curtains | window wall | Layered over sheers |
| `curtain_rod` | Rod | 394 Curtain rod | window wall | Finish: metal group |
| `rug` | Rug | 415 Large area rug | up to 3.0 × 2.0 | Real-world pattern scale |
| `art_main` | Main art | 576 Framed art print · 580 Abstract painting | 1.0 × 0.04 × 0.7 | Image plane (I30) |
| `gallery` | Gallery wall | 587 Gallery wall set | 1.6 × 0.04 × 1.0 | Image plane |
| `clock` | Wall clock | 616 Wall clock | Ø0.4 | |
| `mirror` | Mirror | 618 Round mirror | Ø0.8 | Cheap fake reflection (probe), no planar mirror |
| `decor_coffee` / `decor_console` / `decor_shelf` | Decor | 636 Abstract sculpture · 657 Decorative bowl · 662 Stacked books | ≤ 0.35 | S40 props |
| `vase_floor` / `vase_table` | Vases | 713 Floor vase · 714 Table vase (+ 744 Pampas grass as filler) | Ø0.3 × 0.9 / Ø0.15 × 0.3 | |
| `plant_a` / `plant_b` | Plants | 760 Fiddle leaf fig · 761 Monstera | Ø0.7 × 1.7 | Alpha-cutout leaves (cap cost) |
| `planter` / `stand` | Planter/stand | 807 Ceramic planter · 812 Plant stand | Ø0.35 | Part of the plant slot group |
| `scent` | Scent | 974 Scented candle · 982 Reed diffuser | ≤ 0.15 | |
| `frames` | Photo frames | 994 Family photo frames | ≤ 0.2 | Frames show a neutral placeholder image, never real people |
| `cushions_sofa` | Cushions | 169 Square scatter · 170 Lumbar | 0.45 | 2-4 instances on the sofa |
| `throw_sofa` | Throw | 185 Knitted throw blanket | draped | Baked fold mesh |
| `door` | Interior door | 530 Interior door | 0.9 × 2.1 | Colour/finish/handle only (L) |
| `window_frames` | Window frames | 543 Casement · 546 Floor-to-ceiling | fixed | **Frame finish/colour only** (P1) |

### 5.3 Viewpoints (camera height 1.5 m)

| Id | Label | Looks at | Used for |
|----|-------|----------|----------|
| `entry` | Entry | The whole room from the door | Panorama default, first impression |
| `seating` | Seating | Sofa group and media wall | Furniture, rug, art |
| `window` | Window | The glazing and curtains | Curtains, light presets |
| `media` | Media wall | Feature wall, console, TV, shelves | Wall colour, feature wall, décor |
| `corner` | Corner | Diagonal across the room, ceiling in frame | Ceiling and lighting |

## 6. Phase 1 build sheet: all 61 rows

`Re-skin parts` lists the part ids a visitor can restyle with materials from the stated groups (MATERIALS-LIBRARY §2). **Rev** R/L/P (ITEM-LIBRARY §3); **Budget** per ITEM-LIBRARY §5. **FI** = in the first-interactive set (≈ 2.2 MB).

| No. | Item | Slot(s) | Re-skin parts → material groups | Rev | Budget | FI |
|---:|------|---------|---------------------------------|:---:|:------:|:--:|
| 2 | Three-seater sofa | sofa_main | upholstery → Upholstery, Leather, Heritage, Colour · legs → Wood, Metal | R | L250 | ✅ |
| 4 | L-shaped sectional sofa | sofa_main (preset) | same as above | R | L250 | |
| 13 | Accent chair | chair_a/b | upholstery · legs | R | M120 | |
| 14 | Armchair | chair_a/b | upholstery · legs | R | M120 | |
| 31 | Pouf | footrest | cover → Upholstery, Leather, Heritage | R | M120 | |
| 32 | Ottoman | footrest | upholstery · legs | R | M120 | |
| 42 | Rectangular coffee table | coffee_table | top → Wood, Stone, Glass · frame → Metal, Wood | R | M120 | ✅ |
| 43 | Round coffee table | coffee_table | top · base | R | M120 | |
| 51 | Side table | side_a/b | top → Wood, Stone, Glass, Metal | R | M120 | |
| 58 | Console table | console | top · frame | R | M120 | |
| 169 | Square scatter cushion | cushions_sofa | cover → Upholstery, Heritage, Colour | R | S150 | |
| 170 | Lumbar cushion | cushions_sofa | cover | R | S150 | |
| 185 | Knitted throw blanket | throw_sofa | fabric → Upholstery, Colour | R | S150 | |
| 195 | Bookshelf | bookshelf | frame → Wood, Metal | R | L250 | |
| 198 | Floating shelf | shelf_a/b | board → Wood, Stone · bracket hidden | L | M120 | |
| 206 | Media console | media_unit | body → Wood, Paint · top · handles → Metal | R | M120 | |
| 289 | Television (55 inch) | tv (on console) | none (generic, no logo) | R | M120 | |
| 292 | Wall-mounted TV | tv (wall) | none | L | M120 | |
| 293 | Soundbar | soundbar | none (generic) | R | M120 | |
| 321 | Split air conditioner | ac | finish → Paint (white/graphite) only | L | M120 | |
| 345 | Pendant light | pendant | shade → Glass, Ceramics, Metal · cord | L | M80 | ✅ |
| 352 | Recessed downlights | downlights | toggle only | P | M80 | |
| 355 | Cove lighting (LED strip) | cove | colour temperature only | P | M80 | |
| 361 | Table lamp | lamp_table | base → Ceramics, Metal, Glass · shade → Upholstery | R | M80 | |
| 362 | Floor lamp | lamp_floor | body → Metal, Wood · shade | R | M80 | ✅ |
| 385 | Sheer curtains | curtain_sheer | fabric → Upholstery (sheers), Colour | R | S150 | ✅ |
| 387 | Velvet curtains | curtain_drape | fabric → Upholstery (velvet), Colour, Heritage | R | S150 | ✅ |
| 394 | Curtain rod | curtain_rod | finish → Metal, Wood | L | S150 | |
| 415 | Large area rug | rug | pattern → Upholstery (wool, jute), Heritage, Colour | R | P150 | ✅ |
| 437 | Hardwood flooring | floor | species/finish → Wood | P | T150 | ✅ |
| 443 | Porcelain tile flooring | floor | tile → Stone and tile | P | T150 | |
| 455 | Skirting board | skirting | finish → Paint, Wood | P | S40 | |
| 460 | Matte paint | wall_main | colour → Paint, Colour families | L | T150 | ✅ |
| 464 | Limewash finish | wall_main/feature | colour → Paint (limewash), Colour | L | T150 | |
| 471 | Accent feature wall | wall_feature | colour/finish → Paint, Stone, Wood | L | T150 | |
| 482 | Peel-and-stick wallpaper | wall_main/feature | pattern → (wallpaper set) | R | T150 | |
| 494 | Fluted wood panelling | wall_feature | wood → Wood finishes | P | M120 | |
| 511 | POP ceiling design | ceiling (variant) | plain / tray + cove | P | M120 | |
| 527 | Ceiling paint colour | ceiling | colour → Paint, Colour | L | T150 | |
| 530 | Interior door | door | colour/finish/handle → Paint, Wood, Metal | L | M120 | |
| 543 | Casement window | window_frames | frame finish/colour only | P | M120 | |
| 546 | Floor-to-ceiling window | window_frames | frame finish/colour only | P | M120 | |
| 576 | Framed art print | art_main | frame → Wood, Metal · image from the art set | L | I30 | |
| 580 | Abstract painting | art_main | image from the art set | L | I30 | |
| 587 | Gallery wall set | gallery | frames → Wood, Metal · images from the art set | L | I30 | |
| 616 | Wall clock | clock | face/frame → Metal, Wood | L | S40 | |
| 618 | Round mirror | mirror | frame → Metal, Wood | L | M120 | |
| 636 | Abstract sculpture | decor_* | material → Ceramics, Stone, Metal, Glass | R | S40 | |
| 657 | Decorative bowl | decor_* | material → Ceramics, Wood, Glass, Metal | R | S40 | |
| 662 | Stacked decorative books | decor_* | cover colours → Colour families | R | S40 | |
| 713 | Floor vase | vase_floor | material → Ceramics, Glass | R | S40 | |
| 714 | Table vase | vase_table | material → Ceramics, Glass | R | S40 | |
| 744 | Pampas grass | vase filler | dried-flower colour → Colour (neutral set) | R | S40 | |
| 760 | Fiddle leaf fig | plant_a/b | planter pairing only | R | M120 | |
| 761 | Monstera | plant_a/b | planter pairing only | R | M120 | |
| 807 | Ceramic planter | planter | glaze → Ceramics, Colour | R | S40 | |
| 812 | Plant stand | stand | material → Wood, Metal | R | S40 | |
| 974 | Scented candle | scent | vessel → Ceramics, Glass, Metal | R | S40 | |
| 982 | Reed diffuser | scent | vessel → Ceramics, Glass | R | S40 | |
| 992 | Books (shelved) | bookshelf fill | spine colour sets | R | S40 | |
| 994 | Family photo frames | frames | frame → Wood, Metal; **neutral placeholder photos** | R | S40 | |

Totals: 61 rows · R 37 · L 15 · P 9 · mesh rows 50 · surfaces/planes 11.

## 7. First-interactive set (≤ 2.2 MB incl. decoders)

Shell 450 KB + `lm-daylight` + `lm-ceiling-plain` ≈ 600 KB + sofa 250 + rug 150 + curtains 300 (sheer + velvet) + coffee table 120 + floor lamp 80 + pendant 80 + flooring/paint materials (shared 150) + probes 30 + decoders ~300 → **≈ 2.5 MB worst case; the spike must trim to ≤ 2.2 MB** (options: 512 px textures for the first paint, lazy pendant, one curtain layer first). Everything else streams by theme-default priority, then likely swaps.

## 8. Accessibility list (`RoomItemsList` source)

Generated from this manifest: **Walls · Feature wall · Floor · Skirting · Ceiling · Sofa · Chairs · Pouf/Ottoman · Coffee table · Side tables · Console · Media console · TV · Soundbar · Bookshelf · Shelves · Air conditioner · Pendant · Downlights · Cove · Table lamp · Floor lamp · Sheer curtains · Drapes · Rod · Rug · Art · Gallery wall · Clock · Mirror · Decor · Vases · Plants · Scent · Photo frames · Cushions · Throw · Door · Window frames.** Each row shows the current choice and opens the same picker.

## 9. Acceptance

- [ ] Manifest passes the scene-graph validator; all 61 rows resolve to a slot/surface or are documented as fixed
- [ ] Additivity: preset weights reproduce a combined bake within tolerance; no texture reload on preset change
- [ ] Wall colour change under all four presets looks believable (no baked-colour ghosting)
- [ ] Ceiling variant swap loads ≤ 300 KB and completes ≤ 1.5 s on 1.5 Mbps (after first load)
- [ ] Renter mode: 9 `P` rows' pickers hidden, objects present; 15 `L` rows tagged
- [ ] Every default theme fill (THEMES.md) renders a valid, attractive room in all four presets
- [ ] No branded logos or real faces in any TV, art or frame content
- [ ] Reference-device frame rate ≥ 30 fps p50 in all five viewpoints
