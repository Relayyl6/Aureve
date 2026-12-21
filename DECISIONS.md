# DECISIONS.md: The Route Forward, Open Questions Answered, Technical ADRs

Status key: **[PROPOSED]** recommended, awaiting client confirmation · **[DEV]** technical, developer-owned ·
**[OPEN]** cannot be decided without client input.
Related: [CLIENT-SPEC.md](./CLIENT-SPEC.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [ADMIN.md](./ADMIN.md) · [CLIENT-QUESTIONNAIRE.md](./CLIENT-QUESTIONNAIRE.md)

---

## 1. The recommendation in one page

**Build a spike first, then the prototype around what the spike proves.** The whole project's risk is one question:
*can a browser show a living room that looks real, respond instantly to taps, and do it on a mid-range Android over
Nigerian mobile data?* Everything else (nine pages, admin, SEO, booking) is ordinary web work with known cost.
So we answer the hard question in weeks, with numbers, before spending on breadth.

**The platform in six decisions:**

| # | Decision | Why |
|---|----------|-----|
| 1 | **A real-time 3D configurator in the browser** (three.js via React Three Fiber), not pre-rendered images, not a SaaS embed | Brand control, instant response, own catalogue, no per-seat fees. Pre-rendered stays as the fallback tier |
| 2 | **Realism through baked light + PBR materials, not heavy real-time effects** | The only approach that gives magazine-quality light on a phone GPU. Details in T-02 |
| 3 | **"Stand and look" navigation with 3-5 jump points**, not free walking | Free walking is clumsy on touch, needs collision work, and exposes unfinished geometry. Jump points frame the best views |
| 4 | **Slot-based customisation**, not free furniture placement | It is what makes it a configurator and not "an ordinary furniture arrangement game", and it guarantees every combination looks designed |
| 5 | **Fixed Auréve identity; themes change the room and a small accent zone** | Protects the brand; makes the experience personal |
| 6 | **Save → share → consult is the product's spine** | The configurator exists to produce a *qualified lead with a visual brief*. The admin shows her the design, the item list and the contact |

**Order of work:** (1.0) Spike → (1.1) Prototype = Phase 1 → (2) Launch in sub-stages by room → (3) Growth.

**What we do not do:** model 1,164 items; build all nine pages first; build a full house; let visitors drag
furniture; use official film/band/brand artwork; ship STL files; accept any model without a licence record.

---

## 2. Answers to the seven open questions

Each answer is a recommendation. Confirming = replying "agree" (see CLIENT-QUESTIONNAIRE).

### D-01 · Launch date and budget ceiling (Q1) [PROPOSED]

**Propose both; do not wait for her to set them.** We cannot responsibly state a price in a document without scoping
the 3D art, but we can fix the *structure*:

| Stage | Commercial shape | Planning range* |
|-------|------------------|-----------------|
| 1.0 Spike | **Fixed fee**, small, time-boxed. Output: working demo on her phone + measured numbers + go/no-go | 2-3 weeks |
| 1.1 Prototype (rest of Phase 1) | **Fixed fee**, scoped from the spike's real numbers | +4-6 weeks |
| 2 Launch | Priced **per room pack and per workstream** (site, admin, accounts, booking), not as one lump | 14-20 weeks in sub-stages |
| 3 Growth | Time-and-materials or per-feature | Rolling |

\*Planning ranges for a small team (one full-stack/3D-capable developer, one part-time 3D environment artist, one
part-time UI designer) with prompt client feedback. They are not a quote and will be replaced by the costed
proposal the brief asks for.

**Cost lines the proposal must show separately** so nothing is hidden: 3D room shell and light bakes (artist),
model sourcing/licences/commissions, material scans or purchases, development, design, domain, hosting (small until
traffic grows), email/analytics tools, and a monthly maintenance/retainer option.

**Launch recommendation:** a **soft launch of Phase 1** to an invited audience (clients, Instagram followers,
diaspora contacts) for feedback, then public launch with Phase 2. A public launch of one room can look thin; a
private one is a feature.

### D-02 · The route forward (decision summary) [PROPOSED]

See §1. Gate the whole programme on the spike's results (§6).

### D-03 · Build vs buy [DEV]

| Option | Pros | Cons | Verdict |
|--------|------|------|---------|
| **Custom build (R3F)** | Full brand control; own catalogue and Nigerian/heritage items; no per-seat fees; one codebase; tuned for mobile data; owns the lead data | Needs a 3D artist and discipline on assets; longer to first demo | **Recommended** |
| Hosted room-planner SaaS (Planner-style tools, Coohom-style, etc.) | Fast to demo | Looks like their product; limited custom catalogue; recurring fees; latency and bandwidth you do not control; weak fit for "feels like Auréve"; lead data lives elsewhere | Reject as the core. Acceptable only as a throw-away concept test |
| Product-configurator vendors (Cylindo/Threekit-style) | Excellent single-product visuals | Designed for one product on a white background, not a lived-in room; per-view pricing | Reject |
| Pre-rendered image combos | Photoreal | Combinatorial explosion; every change is a render; no "walk in" | Use only for hero and Tier 3 fallback |
| Unity/Unreal WebGL/pixel streaming | Highest realism | Huge downloads, poor mobile browser support, streaming needs server GPUs and fast links | Reject for this audience |
| Spline/no-code 3D | Fast, pretty | Hard to drive from a catalogue and `DesignState`; weak asset budgets | Reject |

*(Product names are from the developer's general knowledge and should be re-checked before being quoted to the client.)*

### D-04 · Rooms, phases and where offices, apartments and commercial fall (Q5) [PROPOSED]

The brief and library disagree (offices/apartments/commercial in Phase 2 vs Commercial 44, Short-let 12, Kitchen 50,
Bathroom 46 in Phase 3). Resolution:

| Stage | Rooms | Reasoning |
|-------|-------|-----------|
| **P1** | Living room | As briefed |
| **P2a** | **Bedroom**, **Dining area** | As briefed; both reuse most living-room materials, lighting and soft furnishings |
| **P2b** | **Home office**, then **Open-plan apartment** | Home Office is Phase 2 in the library (46 items). An *apartment* is a **room type**, a studio/open-plan shell combining living + sleeping + dining that reuses P1 + P2a items. It does not need kitchen/bath items to be useful |
| **P3a** | **Commercial: reception/lounge, boutique/retail, office**; **Short-let staging pack** | 44 + 12 library items, different slot logic (counters, display, signage), different audience. The *service* (staging, short-let furnishing) is sold from day one on the Services page; only the interactive version is later |
| **P3b** | Kitchen, bathroom, kids, outdoor | Heavy fixed-fixture categories; low configurability value vs cost |

**Short-let apartments need their own furniture set: yes**, as a *Staging pack* (a preset collection of durable,
neutral, photogenic items) layered on the apartment shell, not a separate room.

### D-05 · Library triage and parametric families [PROPOSED]

1. **Treat the 1,164 rows as an inventory of ideas.** Phase 1's 61 are the only commitment.
2. **Collapse rows into families.** Sofa family (two/three/four-seater, L-shaped, U-shaped), coffee-table family
   (rectangular/round/oval), curtain family (sheer/velvet/blackout over one rod and panel system). Fewer meshes,
   more materials, same perceived choice. The spike measures how many of the 61 collapse.
3. **Keep real dimensions per variant.** A "four-seater" is a different width, not a scaled three-seater.
4. **Add three columns to the spreadsheet and schema:** `reversibility` (removable / landlord-approval / permanent),
   `family`, `slot`.
5. **The client's `Your decision` column drives priority.** Until filled, "we decide" applies (the sheet says so).
6. **Never model what a material can express.** 130 rows (11%) are textures/flat images by design.
7. **Per-item delivery budget is tighter than the sheet's.** The sheet allows "under about 1 MB each" as a sourcing
   ceiling. Delivered mobile assets target **≤ 120 KB typical, ≤ 250 KB hero** after optimisation, otherwise 60 items
   cannot load in time. See ACCESSIBILITY-PERFORMANCE §2.

### D-06 · Renter-friendly options (Q4) [PROPOSED]

**Do not simply hide permanent items. Classify them.**

| Class | Examples | Owner mode | Renter mode |
|-------|----------|------------|-------------|
| `removable` | Rugs, curtains and rods, cushions, throws, lamps, plants, art on easels, furniture, peel-and-stick wallpaper, clip-on/LED strip lighting, freestanding mirrors | Shown | Shown, promoted first |
| `landlord-approval` | Paint, limewash, hung art and mirrors, shelves, wall-mounted TV, curtain rods drilled in | Shown | Shown with a quiet **"Check with your landlord"** tag |
| `permanent` | Flooring replacement, tiles, POP ceiling, fluted wood panelling, built-in joinery, window changes, cove lighting built into ceiling | Shown | **Hidden**, with one line: "Some permanent options are hidden in renter mode. Switch to owner mode to see them." |

The visitor chooses **"I own / I rent"** at the theme step and can flip it any time. Renter mode never blocks the
consultation request; Auréve's team can still advise on landlord conversations. This needs the `reversibility`
column (D-05) and is enforced both in the UI and in server-side `DesignState` validation.

### D-07 · Personalised Lifestyle (Q3) [PROPOSED]

- **Phase 1:** the client picks from **defined interests**: *Music, Travel, Film, Art* (the four named in the
  brief). Each is a theme pack: palette, pattern, mood, generic decor objects, copy. Example: Music → vinyl
  corner, warm amber lighting, textured acoustic-panel feature wall; Travel → map-style wall, woven textiles, global
  objects; Film → cinema-style dark palette, velvet, sconce lighting, framed-still-style abstract art; Art → gallery
  wall, plinth sculptures, track lighting.
- **A "Describe your own" text box** is offered, stored on the enquiry, and read by Auréve's team. It does **not**
  auto-generate anything in P1.
- **Official artwork and names: none.** No film titles, band names, posters, logos, album covers or characters.
  Interests are "inspired by" via colour, pattern, mood and generic objects. If the client later wants official
  artwork (a specific band, club, brand), that is a **per-licence, per-item** agreement handled outside the
  configurator.
- **Phase 2 option:** free-text → nearest preset from the existing library using a constrained classifier. It
  chooses from what exists; it never invents assets.

### D-08 · Identity fixed, theme changes the room (Q2) [PROPOSED]

**Agree.** Concretely:

| Fixed forever | Changes with theme |
|---------------|--------------------|
| Logo and lockups | Room materials, decor and default slot fill |
| Typography | Lighting preset default |
| Burgundy / white / purple / gold system | **Accent tokens** (chips, selection ring tint, section tint) *inside the stage frame and a thin "mood band"* |
| Layout, spacing, motion language | Mood imagery and one line of theme copy |
| Nav, footer, CTAs | Swatch ordering and recommended palettes |

Implementation: CSS custom properties `--theme-accent`, `--theme-wash` scoped to `[data-theme]` on the stage
wrapper only. Contrast-checked at theme-pack build time; a theme that fails 3:1 for UI or 4.5:1 for text cannot be
published.

### D-09 · Who adds rooms and theme packs after launch (Q6) [PROPOSED]

| Content | Owner self-serve (admin) | Studio/developer |
|---------|--------------------------|------------------|
| Products, prices (P3), names, descriptions, availability | ✅ | |
| Materials and swatches (using existing textures), colour families | ✅ | |
| **Theme presets** built from existing items/materials (palette, default fill, copy, imagery) | ✅ | |
| Portfolio, journal, FAQ, process, services copy, enquiries, bookings | ✅ | |
| New **room shell** (modelling, UVs, light bakes, slot setup) | | ✅ per-room price |
| New **3D item models** | ✅ upload to Draft with automatic validation (P3) | ✅ approve and publish |
| New theme requiring new models | | ✅ |

Rationale: the brief says her dashboard will cover products, materials and enquiries; building rooms is specialist
work. The validator-gated model intake makes P3 self-service safe.

### D-10 · Brand name and the accent (Q7) [PROPOSED]

- **Visible name: AURÉVE** (display), **Auréve** (sentence case), everywhere: logo, headings, meta titles, OG images,
  email signatures.
- **Domain, handles, URL slugs, filenames, email addresses: ASCII `aureve`.** Accented domains (IDN) and handles
  are poorly supported across email, WhatsApp previews, Instagram and printing; the accent is a typographic
  feature, not an identifier.
- Register the plain `aureve` handle on the channels she plans to use, and check availability before any print run.
  Also check the Nigerian trademark position before using ™/® (not legal advice; she should consult an IP lawyer).
- **STUDIO vs INTERIORS:** her brief names the company *Auréve Studio*; the supplied logo reads *AURÉVE INTERIORS*;
  the brand tool recommended STUDIO as parent and INTERIORS as the interior identity. Default for the site:
  **company name "Auréve Studio" in copy and legal text; the logo descriptor stays as supplied until she says
  otherwise.** Ask the designer for a vector with both descriptors. `[OPEN]` for her final call.

### D-11 · The "Gallery of Rooms" as the front door and theme picker (from the reference video) [PROPOSED]

**Context.** The client's reference recording (INSPIRATION-ANALYSIS) is a curved, arch-alcoved 3D gallery with a camera on a rail, pointer-chip labels, fly-in framing, a clothesline collection view, a Gallery|List toggle, a blur-and-dim drawer and an AR/QR hand-off. It matches Auréve's arch language and the "stand-and-look" decision (T-03).
**Decision.** Adopt it as the **visual and interaction direction**, adapted to Auréve's identity:
1. **Gallery of Rooms**: an ivory, curved gallery whose **gold-hairline arch alcoves frame theme rooms**; burgundy-950 night above, polished burgundy-black floor, warm light pools; plate = theme name + "n rooms"; CTA *Enter the room →*.
2. **Where it lives:** Home hero = **pre-rendered loop/panorama** (no three.js, AGENTS rule 11); theme step in `/visualise` = **live WebGL gallery after intent** (T1/T2) with a **2D arch-card coverflow** for T3.
3. **Design Line** (clothesline pattern) for saved designs, compare (≤ 5), portfolio before/after; **Gallery | List** toggle everywhere a collection is shown.
4. **Camera choreography** = pull-back → pan → push-in (R2) for theme and viewpoint moves; **fly-in to frame** (R4) + placard when an object is selected; **pointer chip** (R3).
5. **"Your design" drawer** (blur-and-dim, optimistic), **command palette** (`Ctrl/Cmd K`), **numbered forms with sticky summary**, **numbered sticky TOC** for legal pages, in-character **empty states**.
6. **Phase 3:** QR/AR "See it in your home" and desktop → phone continue.
**Rejected/restricted:** the newsletter pop-up timing/overlap, long black route gaps, RGB-split outside portfolio/list reveals, cursor trail as a core cue, continuous scene sway inside the room, low-contrast hints (INSPIRATION-ANALYSIS §6.8).
**Consequences.** Home needs one extra pre-rendered asset set (gallery loop + 7 theme panoramas, already needed); the live gallery is a small scene (≈ 10-20 textured planes, baked light) within the room's budget approach; every gallery/line/coverflow needs a list equivalent for accessibility. **Confirm with the client** (Q33).

---

## 3. Source conflicts and gaps found (all resolved or logged)

| # | Conflict / gap | Resolution |
|---|----------------|------------|
| 1 | Brief: offices/apartments/commercial in Phase 2. Library: Commercial, Short-let, Kitchen, Bathroom in Phase 3 | D-04 |
| 2 | Brief: renter-friendly options. Library: one item mentions "renter-friendly"; no field | D-05, D-06 |
| 3 | Brief: "under about 1 MB each". Delivery needs far less | D-05 #7 |
| 4 | Logo reads INTERIORS; brief says Studio | D-10, `[OPEN]` |
| 5 | Brand colours: brief says white + burgundy + purple + gold; logo contains no purple and uses a very dark burgundy | Tokens proposed in CLIENT-SPEC §5.2; client to approve |
| 6 | Logo raster includes a ™ | AGENTS rule 7 |
| 7 | Library `Your decision` empty | Treat as "we decide"; ask for edits to P1 first |
| 8 | Cultural items in Phase 2 | AGENTS rule 17 |
| 9 | Brief wants "as close to a real interior as possible" and phone support | The tension is real. Resolution is T-02 + tiers + the spike gate |
| 10 | Brief Phase 1 lists "save and share" but also says accounts are Phase 2 | Anonymous designs with unguessable links in P1; claim-to-account in P2 (T-06) |
| 11 | Instagram inspiration not machine-readable | The client's screen recording was received and analysed (INSPIRATION-ANALYSIS); the four Instagram reels remain unseen (Q30) |
| 12 | No owner name, contact details, socials, address | Questionnaire items 1-4 |

---

## 4. Technical ADRs

### T-01 · 3D engine: three.js via React Three Fiber [DEV]

**Context.** Needs: glTF/PBR, on-demand rendering, mobile performance, React/Next.js integration, a catalogue-driven
scene that mirrors a state object, and a large talent pool.
**Decision.** three.js with `@react-three/fiber` + `@react-three/drei`, loaded dynamically on the configurator route.
**Alternatives.**

| Engine | Strengths | Why not primary |
|--------|-----------|-----------------|
| Babylon.js | Strong PBR, inspector, built-in features, excellent glTF support | Larger bundle; weaker React declarative model; smaller community for this stack |
| PlayCanvas | Editor, strong mobile performance | Editor-centric workflow; harder to drive from a code-first `DesignState`; hosting/editor dependency |
| `<model-viewer>` | Trivial for single objects | Single-model; not a navigable room |
| Raw three.js | No abstraction | More boilerplate for the same result; R3F gives the declarative sync to state |

**Consequences.** Must discipline React re-renders (state → scene via refs/selectors, not re-mounting), pin three.js,
and keep all three.js imports behind a dynamic client boundary.

### T-02 · Realism strategy: bake the light, keep materials physical [DEV]

The brief demands realistic light, materials and proportions. A phone cannot compute global illumination live. The
approach used by serious web configurators:

1. **Shell lighting is baked in Blender** (Cycles) as **lightmaps with white albedo** (irradiance only). At runtime the
   lightmap is multiplied by whatever albedo/colour the client picks, so changing a wall from ivory to burgundy keeps
   believable shading. (Colour bleeding from the old colour is lost; accepted.)
2. **One lightmap per light group**, sum them additively in the shader (light transport is linear):
   `daylight`, `ceiling` (cove, pendants, downlights), `lamps` (table/floor). The client's "evening / golden / night"
   presets are just different **intensity and colour weights** on the same three baked layers. No re-bake, no
   extra download beyond the groups the active preset needs.
3. **Furniture is lit by an image-based light** (a tiny pre-filtered environment map from the room itself) plus **baked
   contact shadows** (soft AO decal beneath each slot). That grounds objects without dynamic shadow maps.
4. **PBR materials:** `MeshStandardMaterial`/`MeshPhysicalMaterial` with roughness/normal maps, `sheen` for velvet,
   clearcoat for lacquer and stone, **texture scale in real-world units** (a 60 cm tile is 60 cm).
5. **Cloth:** curtains and throws use baked folds (normal + AO) with optional morph targets (open/closed). No cloth
   simulation.
6. **Allowed real-time extras on T1 only:** one soft directional shadow for a window light, FXAA/SMAA, subtle bloom
   on emissive lamps. **Banned:** real-time GI, SSR, path tracing, SSAO on mobile.

**Cost to design:** a baked layer must be re-baked if the shell geometry changes; furniture changes do not re-bake
the shell. **Risk:** furniture too large for its slot casts no shadow on neighbours; mitigated by contact-shadow decals
and slot footprint limits.

### T-03 · Navigation: stand-and-look with jump points [DEV]

Drag/touch to look; **optional device-motion look-around** (iOS requires a user-gesture permission); 3-5 **viewpoints**
(`entry`, `seating`, `window`, `media wall`, `corner`) with a 600-900 ms eased camera move; desktop gets optional WASD
in P2 once collision exists. Vertical FOV ~65° portrait, ~55° landscape/desktop. Camera height 1.45-1.55 m.
Reduced-motion: instant cuts. **Why:** framed views guarantee the best-looking angles, avoid clipping through walls,
and are operable with one thumb.

### T-04 · Slot-based customisation [DEV]

The room pack defines **slots** (`sofa_main`, `coffee_table`, `rug`, `media_console`…) with allowed categories,
footprint limits and anchor transform, and **surfaces** (`wall_main`, `wall_feature`, `floor`, `ceiling`…). Swapping
an item scales nothing: the item must fit the slot footprint, enforced at catalogue-publish time. **Layout presets**
(e.g. sectional-left / sectional-right / two-seater + chairs) switch groups of slots. Free dragging is a later
extension.

### T-05 · Asset format and pipeline: GLB, not STL [DEV]

STL has geometry only: no materials, UVs or textures. Runtime = **GLB** with **Meshopt** (or Draco) geometry and
**KTX2/Basis** textures. STL can be an *input* for converting purchased/commissioned shapes, but every item must go
through: import → real-scale check → clean topology → UV → material assignment → decimate to mobile budget → bake
contact shadow → export GLB → `gltf-transform optimize` → `gltf-validator` → licence record → R2. If the client can
choose the download format, ask for GLB/glTF/FBX. Detail in ASSET-PIPELINE.md.

### T-06 · Persistence and sharing [DEV]

`DesignState` (versioned JSON, Zod-validated, allowlisted ids) is stored in D1 under an unguessable short id; share
links are `/d/<id>`. P1: anonymous, with a device-held edit token (hashed server-side). P2: accounts claim designs
by token. A canvas **snapshot per viewpoint** is uploaded to R2 and used for the consultation attachment and, in P2,
rich link previews. Designs carry no personal data.

### T-07 · Hosting: Cloudflare Workers via OpenNext, R2, D1 [DEV]

Edge presence in West Africa, no egress fees for GLB/KTX2 delivery from R2, near-zero cost at launch scale, one
vendor for CDN + storage + DB + WAF. Fallback: Vercel + R2 + Turso/Neon if OpenNext blocks a feature. Large assets
are served from R2 via a custom domain (`assets.<domain>`) with `Cache-Control: public, max-age=31536000, immutable`
(content-hashed filenames). **No GLB ever passes through the Worker.**

### T-08 · Device tiers and adaptive quality [DEV]

T1 (full), T2 (reduced), T3 (panorama mode). Decided by GPU classification at load, `deviceMemory`/cores hints,
network hints (`saveData`, `effectiveType`), and a live frame-time monitor that steps down quality (DPR, texture
tier, effects) within the first seconds. A user switch "Lighter mode" is always available. Detail in
ACCESSIBILITY-PERFORMANCE §3.

### T-09 · Theme packs as data [DEV]

A theme pack is JSON plus assets: palette, accent tokens, material presets, default slot fill, lighting preset,
mood imagery, copy. Loaded lazily. Adding a pack requires no code release (D-09). Validated against the catalogue
(every referenced item/material must exist and be published; contrast checks pass).

### T-11 · Gallery, line and coverflow technology [DEV]

Gallery of Rooms (live): one curved mesh + alcove masks + ≤ 8 theme panoramas (KTX2 512-1k), baked light, `frameloop="demand"`. **Design Line** and **coverflow** are **DOM/CSS** (transform, rotate, `perspective`, one SVG string), not WebGL. **Glass-wipe** layers use pre-blurred panorama images (no `backdrop-filter` on T2). Drawers/modals may use `backdrop-filter` on T1 only.

### T-10 · Animation split [DEV]

Site and panels: Motion for React with tokens in `lib/motion/`. Camera and scene transitions: inside the R3F render
loop with the eased `lib/configurator/camera.ts`. Never animate layout properties on the page; in the scene, animate
transforms, uniforms and morph targets only. All motion honours reduced-motion.

---

## 5. Staging with exit gates

| Stage | Contents | Exit gate (all must pass) |
|-------|----------|---------------------------|
| **1.0 Spike** | One shell with 3 baked light groups; ~12 hero items; 3 viewpoints; wall/sofa/curtain/rug/lighting changes; panorama preview; tiering; `DesignState`; save/share stub | See §6. Client sign-off on **look** (screens + phone recording) |
| **1.1 Prototype** | ~61 items; 3 themes + neutral; renter mode; consultation + WhatsApp; Home + Contact; minimal admin (enquiries, designs, settings); analytics; privacy | Phase 1 acceptance (CLIENT-SPEC §9) |
| **2a Launch core** | Bedroom + dining room packs; accounts; booking; nine-page site; admin v2 | Per-room perf gates; axe zero serious |
| **2b** | Home office, open-plan apartment; more themes; rich share previews | |
| **3** | Commercial packs, shop, real products, 3D portfolio, model intake | Catalogue priced and sourced |

## 6. Spike gates (the go/no-go)

Measured on the **reference device** (a physical low-to-mid Android; candidates in the Tecno / Infinix / Samsung A
class; choose actual devices on hand and record model, RAM, Chrome version) and one recent iPhone, over throttled
network.

| Gate | Pass |
|------|------|
| Panorama preview visible | ≤ 2.5 s on 1.5 Mbps / 300 ms RTT |
| First interactive 3D room | ≤ 12 s on 1.5 Mbps; ≤ 5 s on 10 Mbps |
| Interactive payload (incl. decoders) | ≤ 2.2 MB |
| Frame rate while looking around | ≥ 30 fps p50, ≥ 24 fps p5 on the reference Android |
| Material/colour change latency | ≤ 100 ms to visible change |
| Item swap latency | ≤ 400 ms (preloaded), skeleton ≤ 1.5 s (fetched) |
| Thermal/battery | No throttling cliff in a 5-minute session; canvas idles when untouched |
| Memory | No tab crash after 40 item/material changes (LRU disposal works) |
| Look | Client agrees the room reads as "a real, beautifully lit interior" in a side-by-side with a reference photo |

**If a gate fails:** (1) reduce texture tier and DPR for T2; (2) cut hero-item polygons; (3) remove the lamp light
group on T2; (4) move that device class to T3 panorama mode. **If the *look* fails on T1** the programme pauses
for an art-direction reset before more money is spent. That is exactly what the spike is for.

## 7. Risk register (top eight)

| # | Risk | Likelihood | Impact | Mitigation |
|---|------|-----------|--------|------------|
| 1 | Realism vs mobile performance | High | High | Baked light, tiers, spike gate, panorama fallback |
| 2 | 3D art throughput (shell + ~50 models + bakes) | High | High | Parametric families, CC0/commissioned sourcing, one hero room |
| 3 | Licence contamination (a scraped or non-commercial model ships) | Medium | High | `assets` licence table + CI gate + private evidence storage |
| 4 | Scope creep from 1,164-row library | High | Medium | D-05; only P1 is a commitment |
| 5 | Client decisions late (library, themes, logo vector, reference images) | High | Medium | Questionnaire with defaults ("reply *agree*"); blocking items called out |
| 6 | Colour fidelity (screens differ; clients buy on what they saw) | Medium | Medium | Disclaimer at save time; physical samples via consultation; calibrated swatch library |
| 7 | iOS Safari memory limits kill heavy tabs | Medium | High | Texture tiers, LRU disposal, KTX2, test early on older iPhones |
| 8 | Brand dilution by themes | Medium | Medium | D-08, contrast checks on theme publish |

## 8. What would change these recommendations

- The spike shows T2 cannot hold 30 fps with believable light → switch the default experience to a **photoreal
  pre-rendered 360° + masked recolour** approach (bounded combinations) and keep real-time 3D as T1 only.
- The client wants fully free-form furniture arrangement → T-04 is revisited and a collision/snapping layer is
  scoped as a separate stage.
- Real product purchasing becomes the near-term priority → bring catalogue pricing, sourcing and checkout forward
  of room breadth.
