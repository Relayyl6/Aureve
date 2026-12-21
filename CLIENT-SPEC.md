# CLIENT-SPEC.md: Derived Specification

Source tags: **[CLIENT]** client's own words (Brief v3 / Brand Identity and Product Development Brief / logo / spreadsheet) ·
**[DEV]** developer direction · **[SUGGESTED]** unapproved proposal · **[PROPOSED]** a recommended answer to a client question
(see [DECISIONS.md](./DECISIONS.md)), pending her confirmation.
Related: [AGENTS.md](./AGENTS.md) · [DECISIONS.md](./DECISIONS.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [CLIENT-QUESTIONNAIRE.md](./CLIENT-QUESTIONNAIRE.md)

---

## 1. Who the client is

| Fact | Value | Tag |
|------|-------|-----|
| Company | **Auréve Studio**: boutique interior design and spatial styling company | [CLIENT] |
| Base | Abuja, Nigeria | [CLIENT] |
| Clients | Residential and commercial | [CLIENT] |
| Philosophy | "We design the feeling of home." | [CLIENT] |
| Tagline | "The Art of Living Beautifully." | [CLIENT] (logo) |
| Core message | "Your space. Your story. Your experience." | [CLIENT] |
| Brand voice | Warm, confident, refined, thoughtful, welcoming | [CLIENT] |
| Logo | Supplied as a raster: gold monogram "A" with an arch doorway and a flowing swash, wordmark AURÉVE, descriptor INTERIORS, on burgundy. Vector master not yet received | [CLIENT] (needs vector, see AGENTS §9) |
| Audience | Owners **and renters**: homeowners, new homeowners, newlyweds, families, young professionals, property investors, developers, **diaspora Nigerians** | [CLIENT] |
| Owner name, phone, WhatsApp, email, address, socials | **Not supplied** | `[PLACEHOLDER]`, see CLIENT-QUESTIONNAIRE |
| Launch date / budget | Not set. Wants a staged breakdown (stages, timeline, deliverables, budget) before committing | [CLIENT] |

## 2. The problem to solve [CLIENT]

1. **Differentiate.** The site must not look like a generic interior design template. It should feel luxurious,
   artistic, contemporary, regal and timeless.
2. **Let people experience a space.** A visitor opens a 3D room, stands inside it, points at the curtains, walls,
   floor or furniture, and changes them. Every choice updates immediately. (The "car configurator" idea, applied
   to interiors.)
3. **Turn a design into a client.** The finished look is saved, shared or sent to Auréve as **"Save Your Design /
   Request a Design Consultation"**, with WhatsApp for direct enquiries.
4. **Be the business hub.** Digital showroom, portfolio, acquisition platform, consultation booking, and later a shop.
5. **Start small, prove it.** Phase 1 is deliberately one living room, to test the concept before the full build.

**Explicit anti-goal [CLIENT]:** "not an ordinary furniture arrangement game." The target is as close to
visualising a real interior as practical: realistic dimensions, proportions, lighting, materials and textures.

## 3. Requirements

### 3.1 Functional: the configurator

| ID | Requirement | Phase | Tag |
|----|-------------|-------|-----|
| C1 | Home hero is a refined interior scene with the tagline; purpose clear at once; primary CTA "Visualise Your Space" | 1 | [CLIENT] |
| C2 | **Theme picker** before entering: Japandi / Wabi-Sabi, Contemporary Luxury, Personalised Lifestyle, Neutral (no theme). Themes load as separate packs, new ones addable without a rebuild | 1 | [CLIENT] |
| C3 | **First-person 3D room**: viewer stands inside a realistic interior, looks around (drag / device motion), jumps between 3-5 named viewpoints | 1 | [CLIENT] + [DEV] navigation approach |
| C4 | **Tap or click any customisable object** to select it; clear highlight; a picker opens (bottom sheet on phone, side panel on desktop) | 1 | [CLIENT] |
| C5 | Change **colour, fabric, pattern, material, finish** on the selected object; swatches use real catalogue materials | 1 | [CLIENT] |
| C6 | Change **surfaces**: wall colour, wallpaper, wall finish, accent/feature wall, flooring | 1 | [CLIENT] |
| C7 | Change **soft furnishings**: curtains and window treatments, rugs, cushions, throws | 1 | [CLIENT] |
| C8 | **Swap furniture** within a slot (sofa style, accent chair, coffee table, side tables, media console, shelving) | 1 | [CLIENT] |
| C9 | **Lighting presets**: daylight, golden hour, evening, night; individual lamps/cove/pendant on-off | 1 | [CLIENT] ("warm evening light") |
| C10 | **Decor**: artwork, mirrors, plants, vases, sculptures, accessories | 1 | [CLIENT] |
| C11 | Every change appears **immediately** (target ≤ 100 ms for material/colour; ≤ 400 ms for a preloaded item swap) | 1 | [CLIENT] "instantly" |
| C12 | **Undo / redo / reset**, "compare with start" toggle | 1 | [SUGGESTED] |
| C13 | **Save** a design (anonymous in P1, unguessable link) | 1 | [CLIENT] |
| C14 | **Share**: copy link, WhatsApp, native share sheet, download a snapshot image | 1 | [CLIENT] |
| C15 | **Request a Design Consultation** with the design attached; form pre-filled with room, theme, property type, owner/renter, the client's own choices | 1 | [CLIENT] |
| C16 | **WhatsApp** button with the design link pre-written into the message | 1 | [CLIENT] |
| C17 | **Renter mode**: show only removable/temporary changes, flag borderline ones, hide permanent ones | 1 | [CLIENT] + [PROPOSED] D-06 |
| C18 | **Design summary / BOM**: list of every item, material and finish in the design (feeds the consultation and, later, the shop) | 1 | [SUGGESTED] |
| C19 | **Personalised Lifestyle**: choose from defined interests (music, travel, film, art), expressed as colour, mood, pattern, generic objects | 1 | [CLIENT] + [PROPOSED] D-07 |
| C20 | **Accessible parallel UI**: every 3D interaction reachable from a keyboard-operable "Room items" list | 1 | [DEV] (WCAG) |
| C21 | User accounts, saved-designs library, edit later on any device | 2 | [CLIENT] |
| C22 | More rooms: bedrooms and dining areas first, then home office, open-plan apartments; commercial spaces later | 2-3 | [CLIENT] + [PROPOSED] D-04 |
| C23 | Improved sharing (rich link preview with the design's own snapshot) | 2 | [CLIENT] |
| C24 | Booking: preferred date/time, owner confirms | 2 | [CLIENT] |
| C25 | Items link to real purchasable products; order or enquire | 3 | [CLIENT] |
| C26 | Interactive portfolio: completed projects as 3D rooms or before-and-after | 3 | [CLIENT] |
| C27 | Optional AR "place in my room" for individual items | 3+ | [SUGGESTED], evaluate only if the client asks |

### 3.2 Functional: the website

| ID | Requirement | Phase | Tag |
|----|-------------|-------|-----|
| S1 | **Home**: introduce brand, attract clients, open configurator | 1 | [CLIENT] |
| S2 | **Contact / Book a Consultation**: enquiry form, WhatsApp, email, Google Maps (tap-to-load) | 1 (form+WhatsApp), 2 (booking, Maps) | [CLIENT] |
| S3 | **About Us**: story, philosophy, approach | 2 | [CLIENT] |
| S4 | **Services**: residential and commercial interiors, consultations and design packages, 2D/3D visualisation, space planning and styling, furniture and decor sourcing, project management, property staging and short-let furnishing | 2 | [CLIENT] (list verbatim) |
| S5 | **Portfolio**: completed and conceptual projects, filter by room, property type, style, before/after | 2 | [CLIENT] |
| S6 | **Our Process**: how Auréve works with clients | 2 | [CLIENT] |
| S7 | **Journal**: interior tips, inspiration, design education | 2 | [CLIENT] |
| S8 | **FAQs** | 2 | [CLIENT] |
| S9 | **Shop / Collections**: furniture, art, decor | 3 | [CLIENT] |
| S10 | WhatsApp and Instagram integration | 1 / 2 | [CLIENT] |
| S11 | SEO for interior-design searches in Abuja and other target markets | 1 foundations, 2 full | [CLIENT] |
| S12 | Analytics for visitors, enquiries and configurator funnel | 1 | [CLIENT] |
| S13 | Smooth animation and elegant transitions; fully responsive phone/tablet/desktop | 1 | [CLIENT] |

### 3.3 Functional: admin (see [ADMIN.md](./ADMIN.md))

Content, rooms, products, enquiries, saved designs, portfolio, journal, FAQs, settings. Phase-staged: P1 minimal
(enquiries, saved designs, settings), P2 full content/products/materials/themes, P3 model intake. [CLIENT]
asked for "an admin dashboard for managing content, rooms, products and enquiries".

### 3.4 Explicitly not required in v1

No shop checkout, no payment, no free-form furniture dragging/arranging, no AR, no AI image generation, no
multi-user studio roles, no walkthrough of a full house, no client proofing portal, no live chat widget (WhatsApp
covers it). Each can be a later extension (§10).

### 3.5 Non-functional

| ID | Requirement |
|----|-------------|
| N1 | **Mobile-first and low-bandwidth-aware.** Majority of visitors on mid-range Android over variable data; diaspora visitors on fast links |
| N2 | **Lighthouse mobile ≥ 90** on every non-3D page; the configurator route is measured by its own budgets ([ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md)) |
| N3 | **3D runs ≥ 30 fps p50** on the reference mid-range Android; ≥ 60 fps on desktop and recent iPhone |
| N4 | **First interactive room ≤ 12 s on 1.5 Mbps / 300 ms RTT**, with a navigable panorama visible within ~2.5 s |
| N5 | **WCAG 2.2 AA** for all UI; documented accessible equivalent for the canvas; full `prefers-reduced-motion` support |
| N6 | **Graceful tiers**: no visitor ever sees a blank canvas or a crash. Worst case is panorama mode plus a consultation CTA |
| N7 | **Realism**: real dimensions, proportions, lighting, textures, material response (see ARCHITECTURE §6) |
| N8 | **Brand protection**: identity stays fixed across themes |
| N9 | **Owner autonomy**: owner can handle enquiries, products, materials and content herself; rooms/models are studio-assisted |
| N10 | **Data protection**: NDPA-aligned handling of enquiry data; unguessable share links |

## 4. The library [CLIENT]: what the spreadsheet actually says

`AUREVE-Decor-Furnishing-Library.xlsx`, Version 1, 3 Dec 2026.

| Metric | Value |
|--------|------:|
| Items in Item Library | **1,164** across **30 categories** |
| Materials & Finishes | **141** across 10 groups (upholstery fabrics 20, wood 19, stone/tile 19, ceramics & other 18, colour families 17, metal 14, paint & wall-finish looks 10, African & heritage textiles 9, glass/mirror 8, leather 7) |
| Theme fit of materials | Any 107 · Contemporary Luxury 15 · Japandi/Wabi-Sabi 10 · Personalised Lifestyle 9 |
| **Phase 1** | **61 items** (living room only) |
| Phase 2 | 883 items |
| Phase 3 | 220 items |
| Client decisions filled in (`Your decision`) | **0 of 1,164** |

**Build types, whole library:** 3D model 895 · Soft/cloth 92 · Texture/material only 63 · Model + light 47 ·
Flat plane + image 44 · Flat plane + texture 23. About one in nine items needs no 3D model at all.

**Build types, Phase 1 (61):** 3D model 39 · Texture/material only 7 · Soft/cloth 6 · Model + light 5 · Flat plane +
image 3 · Flat plane + texture 1. That is **about 50 modelled objects** plus ~11 surface/texture/flat-plane items:
a tractable first set.

**Phase 1 composition (what makes one living room feel complete):**

| Category | P1 items |
|----------|----------|
| Sofas & Seating (6) | Three-seater sofa, L-shaped sectional, accent chair, armchair, pouf, ottoman |
| Tables (4) | Rectangular coffee table, round coffee table, side table, console table |
| Storage & Shelving (3) | Bookshelf, floating shelf, media console |
| Wall Finishes & Paint (5) | Matte paint, limewash, accent feature wall, peel-and-stick wallpaper (renter-friendly), fluted wood panelling |
| Flooring (3) | Hardwood, porcelain tile, skirting board |
| Ceilings & Mouldings (2) | POP ceiling design, ceiling paint colour |
| Window Treatments (3) | Sheer curtains, velvet curtains, curtain rod |
| Doors, Windows & Architecture (3) | Interior door, casement window, floor-to-ceiling window |
| Lighting (5) | Pendant, recessed downlights, cove LED strip, table lamp, floor lamp |
| Rugs & Mats (1) | Large area rug |
| Cushions & Throws (3) | Square scatter cushion, lumbar cushion, knitted throw |
| Wall Art & Mirrors (5) | Framed print, abstract painting, gallery wall set, wall clock, round mirror |
| Plants & Planters (4) | Fiddle leaf fig, monstera, ceramic planter, plant stand |
| Vases & Flowers (3) | Floor vase, table vase, pampas grass |
| Sculptures & Ornaments (3) | Abstract sculpture, decorative bowl, stacked decorative books |
| Electronics (4) | 55" TV, wall-mounted TV, soundbar, split air conditioner |
| Scents & Ambience (2) | Scented candle, reed diffuser |
| Books/Personal (2) | Shelved books, family photo frames |

**The full classified catalogue** is in [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) (all 1,164 rows) and [MATERIALS-LIBRARY.md](./MATERIALS-LIBRARY.md) (all 141 materials), with machine-readable seeds in `data/`. Extracted brand assets: [BRAND-ASSETS.md](./BRAND-ASSETS.md).

**Findings the build must respect** (details and decisions in [DECISIONS.md](./DECISIONS.md)):

1. **The library is a wish list of 1,164 rows, not a modelling plan.** Many rows are variants of one object
   (two/three/four-seater sofa). Build **parametric families** (one sofa family with width/arm/leg options) plus
   materials, rather than 895 separate meshes.
2. **No `reversibility` field** exists, yet renter mode needs it (removable / landlord-approval / permanent).
   Add it to the schema and ask the client to tag Phase 1 first.
3. **Phase conflict:** the brief puts offices, apartments and commercial spaces in Phase 2; the library puts
   Commercial & Hospitality (44), Short-let & Staging (12), Kitchen (50) and Bathroom (46) in Phase 3. Resolution:
   [PROPOSED] D-04.
4. **Phase 2 has 883 items.** That is a menu, not a commitment. It must be split into P2a/P2b/P2c by room.
5. **Cultural items** (Ife head, Benin bronze, Nok figure, Yoruba mask, Adire, Aso-oke/Kente, calabash) are Phase 2
   and carry licensing and sensitivity considerations (AGENTS rule 17).
6. **Phase 1 contains TVs and a split AC.** They are not "designable" but make a Nigerian living room believable.
   Keep them as fixed or lightly variable objects, not heavily re-skinnable.
7. **STL:** the sheet itself says STL carries shape only. Runtime format is GLB. See ARCHITECTURE §8.

## 5. Brand direction

### 5.1 Rules [CLIENT]

| Element | Rule |
|---------|------|
| **Burgundy** | The strong identifying colour. Luxury, depth, confidence, sophistication |
| **White** | Balance and breathing space. Purity, clarity, timelessness |
| **Royal purple** | Distinctive accents. Creativity, individuality, distinction |
| **Gold** | Fine detailing, borders, typography, selected elements. Prestige and refinement |
| **Typography** | Elegant serif headings, clean sans-serif body |
| **Layout and imagery** | Minimalist but artistic, generous whitespace, high-quality architectural photography, distinctive contemporary interiors, 3D visualisations |
| **Motion** | Smooth animations, elegant transitions |
| **Creative direction (design tool brief, supplied as inspiration)** | Regal (burgundy, royal purple, gold) · Architectural (arches, elegant lines, spatial details) · Editorial (typography, layouts and photography like a luxury interiors publication) |
| **Patterns (inspiration only)** | Fine flowing gold lines (architectural curves, arches, movement of fabric); arch motif as "the doorway into a dream space" |

### 5.2 Sampled and proposed tokens [SUGGESTED]

Sampled from the supplied logo image; the supplied picture is heavily rendered, so these are starting values to be
refined in DESIGN.md and approved by the client.

| Token | Hex | Basis |
|-------|-----|-------|
| `--burgundy-950` | `#2A000A` | logo backdrop (sampled ≈ `#2E000A`) |
| `--burgundy-800` | `#4A0E1E` | proposed deep brand burgundy |
| `--burgundy-600` | `#7A1F36` | proposed lighter burgundy for hovers/fills |
| `--gold-400` | `#D9A566` | sampled gold midtone (≈ `#DDA86F`); highlights ≈ `#F4C285`, shadows ≈ `#C28B54` |
| `--gold-700` | `#8A6A2A` | proposed text-safe dark gold for light surfaces |
| `--purple-700` | `#5B2A86` | proposed royal purple (not sampled; no purple appears in the logo) |
| `--ivory-50` | `#FAF7F2` | proposed warm white canvas |
| `--white` | `#FFFFFF` | |
| `--stage-neutral` | `#E9E5DF` (light) / `#1B1A19` (dark) | proposed configurator surround, deliberately colour-neutral |

### 5.3 Contrast facts (calculated, WCAG relative luminance)

| Foreground on background | Ratio | Verdict |
|--------------------------|------:|---------|
| `#C9A25B` gold on `#FFFFFF` | 2.39 : 1 | **Fails.** Decoration only |
| `#B08D45` gold on `#FAF7F2` | 2.91 : 1 | **Fails** for text |
| `#8A6A2A` dark gold on `#FAF7F2` | 4.71 : 1 | Passes AA text |
| `#7A5B1E` on `#FFFFFF` | 6.28 : 1 | Passes |
| `#C9A25B` gold on `#4A0E1E` burgundy | 6.41 : 1 | Passes |
| `#E3C27A` light gold on `#4A0E1E` | 8.93 : 1 | Passes (preferred for small text) |
| `#4A0E1E` burgundy on `#FAF7F2` | 14.32 : 1 | Passes AAA |
| `#4A0E1E` burgundy on `#FFFFFF` | 15.30 : 1 | Passes AAA |
| `#5B2A86` purple on `#FFFFFF` | 9.90 : 1 | Passes AAA |

**Rule:** gold text lives on burgundy/near-black; on white and ivory, text is burgundy or purple and gold is a
hairline, border or ornament.

### 5.4 One design decision to confirm [PROPOSED] D-08

The first brief let the whole site change colours and fonts per interest. With a defined palette we apply a
tighter rule: **Auréve identity fixed; the theme changes the room, accents, imagery and mood around it.**

### 5.5 Where burgundy lives, where it does not

| Zone | Treatment |
|------|-----------|
| Hero, footer, section dividers, primary CTAs | Burgundy with gold detailing |
| Editorial pages (About, Journal, Services, Process) | Ivory/white canvas, burgundy type, gold hairlines, purple accents, architectural photography |
| **Configurator stage and panels** | Neutral surround, ivory panels, gold hairline selection rings, theme accent chips; no large burgundy/purple fills |
| Admin | Neutral, high-contrast, brand colour only in the header |

## 6. Inspiration and references

| Reference | Status |
|-----------|--------|
| Brand-direction screenshots (signature pattern, arch motif, editorial layouts, business cards, letterheads, proposal templates, packaging, Instagram templates, mood boards and 3D-render presentation boards) | Received. Used as *direction* only; mock-up brand names inside are not Auréve's |
| Mood-board and "3D renderings" presentation boards | Informs the **design summary / shareable design sheet** layout (C18, C23) |
| 4 Instagram links and a Google Drive screen recording supplied as platform inspiration | **Not yet analysed** (both require login; the video file itself must be uploaded to the chat). Automated access to Instagram is blocked. Needed: the videos as files or screen recordings. Then: frame extraction at fixed intervals, shot-by-shot interaction and animation analysis in INSPIRATION-ANALYSIS.md |
| "Car configurator" analogy | [CLIENT]. Interpreted as: pick a model, change parts, see the object update instantly, end in an enquiry |

## 7. Phases [CLIENT] with build detail [DEV]

| Phase | What clients get | Purpose |
|-------|------------------|---------|
| **1. Prototype** | One fully functional living room; ~61 customisable furniture/decor/surface items; 3 themes + neutral; colour and material customisation; save and share; consultation request; WhatsApp contact; Home + Contact pages; minimal admin; analytics | Test the concept, get feedback |
| **2. Launch** | More rooms (bedroom, dining first; then home office, open-plan apartment); more items, finishes, themes; user accounts and saved designs; consultation **and booking**; improved sharing; **full nine-page site**; full admin; SEO, analytics, Maps, Instagram | Introduce publicly, generate enquiries |
| **3. Growth** | Commercial and hospitality spaces, kitchen/bath, expanded catalogue, **real products for purchase**, shop, more themes, interactive 3D portfolio, partnerships | Turn designs into sales |

Staging, effort sizing and dependencies: [DECISIONS.md](./DECISIONS.md) §5 and ROADMAP.md.

## 8. Customisation model (what is controllable)

| Layer | Client controls | Example |
|-------|-----------------|---------|
| Room | Which space | Living room first |
| Surfaces | Wall colours, wallpapers, finishes, flooring, ceiling | Matte burgundy walls, oak floor |
| Soft furnishings | Curtains, rugs, cushions, throws | Velvet curtains in forest green |
| Furniture | Sofas, chairs, tables, storage | L-shaped sectional in bouclé |
| Decor and lighting | Lighting, art, mirrors, accessories | Warm evening light, statement mirror |
| Theme | The story the design tells | Japandi |
| Site accents | Accent colours/imagery/mood around the room | Theme colours inside Auréve identity |

A theme is a **starting point**: it sets palette, materials, decor and mood; the client changes any of it.

## 9. Acceptance: the client's "done" for Phase 1

1. On a mid-range Android phone over typical Nigerian mobile data, a visitor taps **Visualise Your Space**, sees a
   navigable room within seconds, and can change walls, curtains, rug, sofa and lighting with instant response.
2. The room looks like a real, well-lit interior, not a game or a diagram.
3. She can pick any of the three themes or neutral, and two people picking the same theme can end with different rooms.
4. A visitor can save the design, share it on WhatsApp, and send it to Auréve; **she sees the design in her admin**
   with a snapshot, the item/material list, and the visitor's details.
5. The site looks unmistakably Auréve and not like a template.
6. Renter mode removes permanent changes.
7. It works with no account, no install.
8. She can **open the prototype on her own phone from a link** and get to a design in under two minutes.
9. Performance and accessibility gates in ACCESSIBILITY-PERFORMANCE.md are green.

## 10. Planned extensions (not in v1)

| Extension | Trigger |
|-----------|---------|
| Shop with checkout (Paystack/Flutterwave, naira + diaspora currencies) | Phase 3, catalogue priced and sourced |
| Free-placement mode (move/rotate within snap zones) | Client asks after prototype feedback |
| AR "see this item in my room" via GLB/USDZ | Client asks |
| AI-assisted Personalised Lifestyle (free text mapped to nearest preset from the library, never generating assets) | After D-07 outcome |
| Photo-to-room (visitor uploads a room photo for a flat-lay concept) | Later |
| Designer collaboration mode (live shared session) | Later |
| Multi-language (Hausa, Yoruba, Igbo, French) | Client asks |
