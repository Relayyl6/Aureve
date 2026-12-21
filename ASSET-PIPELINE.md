# ASSET-PIPELINE.md: From STL and Source Files to Fast, Licensed, Realistic Web Assets

How a model, material, room or image becomes something a mid-range Android can load in seconds and the studio can legally ship.
Related: [ARCHITECTURE.md](./ARCHITECTURE.md) §5-8 · [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) · [MATERIALS-LIBRARY.md](./MATERIALS-LIBRARY.md) · [DATA-MODEL.md](./DATA-MODEL.md) · [SECURITY.md](./SECURITY.md) · [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md)

> Commands and flags change between versions of Blender, `gltf-transform`, KTX-Software and `three`. Treat the steps as **intent**; confirm against the installed versions' docs.

---

## 1. Principles

1. **GLB is the runtime format; STL is only ever an input shape.** STL has no UVs, materials, textures or hierarchy; converting it is an *art task*, not a file rename.
2. **Realism is baked, not computed.** Room light is baked offline (ARCHITECTURE §6); models carry good PBR materials and clean contact shadows.
3. **Scale is truth.** 1 unit = 1 m; every asset's bounding box must match its stated dimensions within ±3%.
4. **Budgets are gates** (ITEM-LIBRARY §5): S40 · M80 · M120 · L250 · S150 · T150 · P150 · I30 (KB, delivered).
5. **No licence, no ship.** Every runtime file has a verified row in `assets` (DATA-MODEL §2).
6. **Originals are sacred.** Source files and licence evidence stay in the private bucket forever; runtime files are derived and replaceable.
7. **Brand-neutral by default.** Electronics, instruments and objects are modelled as **generic forms with no logos, trade dress or recognisable branded silhouettes** (ITEM-LIBRARY flags IP-HIGH/IP-WATCH).
8. **Automate the checks, not the taste.** Validators enforce numbers; an art director approves look.

## 2. Buckets and keys

| Bucket | Visibility | Contains | Served via |
|--------|-----------|----------|-----------|
| `aureve-assets` | Public via `assets.<domain>` (custom domain, not `r2.dev`) | Runtime GLB, KTX2, WebP/AVIF, panoramas, snapshots, fonts | Cloudflare CDN, `immutable` |
| `aureve-sources` | **Private** (versioned) | Original downloads, `.blend`, STL/FBX/OBJ, texture sources, bake settings, **licence evidence PDFs/receipts**, backups | Never public; studio-only signed download |

Keys (immutable, content-hashed):

```
assets:   rooms/{roomId}/v{n}/shell-{hash8}.glb
          rooms/{roomId}/v{n}/lm-{daylight|ceiling|lamps}-{hash8}.ktx2
          rooms/{roomId}/v{n}/panorama-{hash8}.avif|.webp
          items/{itm_id}/{hash8}.glb
          materials/{mat_id}/{albedo|normal|orm}-{hash8}.ktx2
          designs/{designId}/{viewpointId}-{hash8}.webp
sources:  items/{itm_id}/source/{originalname}   rooms/{roomId}/blend/{name}.blend   licences/{assetId}.pdf
```
Cache: `public, max-age=31536000, immutable`. Replacing an asset writes **new keys**; old keys are deleted only after dependants are repointed.

## 3. Conventions per asset type

### 3.1 Item GLB
- Origin at floor-centre-back of the footprint, +Y up, metres; single root `item__{itm_id}`; re-skinnable parts named `part__{partId}` (e.g. `part__upholstery`, `part__legs`, `part__top`).
- `extras.aureve = { id, dimsM:{w,d,h}, family, parts:[{id,allowedMaterialGroups}], licenceAssetId }`.
- Soft items (curtains, throws, cushions): baked folds via normal + AO; morph targets `open`/`closed` for curtains; **no cloth simulation**.
- Lamps: separate emissive mesh `emit__shade`; light is baked or a cheap emissive glow, never a dynamic light on T2.
- Triangles: S40 ≤ 4k · M80 ≤ 8k · M120 ≤ 12k · L250 ≤ 25k · S150 (cloth) ≤ 10k. (Starting figures; the spike tunes them.)
- Textures embedded as **KTX2**; max 1k (hero 2k on T1 only); packed **ORM** (occlusion/roughness/metalness); shared atlas for small décor sets.
- Contact-shadow decal: a separate 128 px baked greyscale plane `shadow__{slot}` per footprint (optional).

### 3.2 Room shell GLB
- Walls, floor, ceiling, openings, built-in fixtures as **`surf__*`** meshes (separate meshes per re-skinnable surface), **second UV set (UV2) for lightmaps** with no overlap and 4-8 px padding.
- Empty transforms `slot__*`, `vp__*`; proxy meshes `hs__*`; marker nodes `lm__*`; names per ARCHITECTURE §5.
- Real dimensions from the capture (CLIENT-QUESTIONNAIRE §E); ceiling height, window sizes, door heights exact.

### 3.3 Lightmaps (per room, per light group)
- Bake **irradiance on white albedo** in Cycles, one group at a time (`daylight` sun + sky + openings; `ceiling` cove + pendants + downlights; `lamps` table/floor lamps). Denoise; 2k (T1), 1k (T2).
- Store in a format that avoids banding (UASTC KTX2 or high-quality WebP fallback; **decide in the spike**); normalise exposure and store a per-group scale constant in the manifest.
- Verify additivity: `daylight + ceiling + lamps` at full weights must match a combined bake within a tolerance.
- **Never bake albedo into the lightmap** (colour changes would look wrong); **never bake furniture into the shell** (swaps would leave ghosts). Furniture is lit by IBL + contact shadows.

### 3.4 Materials (see MATERIALS-LIBRARY)
- PBR set `albedo` (sRGB), `normal` (linear), `orm` (linear) at 1k; ≤ 150 KB per set; `realSizeM` stored in the manifest; metal finishes and colour families are **parameters, not textures**.
- Hero materials get a **physical reference sample photographed beside a grey card**, matched by eye on a calibrated display.

### 3.5 Panorama
- Render the room from the `entry` viewpoint at the *default theme and lighting* (Cycles, equirect 4096×2048 → delivered 2048×1024, AVIF ≤ 250 KB with WebP fallback). One per theme default is ideal (4 × 250 KB, lazy). Used for the loader, T3 mode and the Home hero peek.
- Its camera orientation matches the first 3D viewpoint so the crossfade never jumps.

### 3.6 Snapshots
Captured client-side at 1280×800 and 600×400 (WebP q 0.85), per viewpoint, uploaded by presigned PUT; used for the consult email, OG images and the design sheet.

## 4. The pipeline

```
 SOURCE  (purchase / CC0 / commission / studio-made / STL shape)
   │  store untouched in aureve-sources + licence evidence
   ▼
 PREP    Blender: import → real-scale check → clean topology → UVs → part naming → PBR assign
   │     decimate to the item's budget class → bake AO/contact shadow → set origin
   ▼
 EXPORT  glTF 2.0 (GLB), Y-up, metres, extras.aureve
   ▼
 OPTIMISE gltf-transform: dedup → prune → weld → simplify → resize textures → ktx2 (ETC1S colour, UASTC normals)
   │     → meshopt (or draco) → quantise
   ▼
 VALIDATE gltf-validator + custom: naming, dims ±3%, budget class, triangle cap, textures ≤ cap, no external refs, licence row
   ▼
 REVIEW  art director: look vs reference, scale in-room, materials, shadow
   ▼
 PUBLISH CI script → R2 aureve-assets (hash name) → `assets` row (verified) → catalogue item = published candidate
```

Illustrative commands (verify flags per installed version):

```bash
gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress ktx2 --texture-size 1024
gltf-transform inspect out.glb          # triangles, textures, bytes
npx gltf-validator out.glb              # spec validity
pnpm asset:validate out.glb --class M120 --dims 2.1x0.95x0.85   # our custom checks
```

## 5. STL intake SOP (the spreadsheet's own concern)

STL carries **shape only** (triangles in one mesh): no colour, UVs, materials, textures or parts. Accepting STL means:

1. Import to Blender; set unit scale to metres; **confirm real size** against the item's dimensions (STLs are frequently in mm).
2. Check manifold, flip normals, remove internal faces, merge by distance.
3. **Retopologise or decimate** to the budget class (STL scan/print meshes are often 100k-1M tris); keep silhouette and bevels.
4. **Split into parts** (upholstery / legs / top / metal) so materials can change.
5. **Unwrap UVs** and bake a normal map from the high-poly source if detail matters.
6. Assign PBR materials; set the origin; run the standard export and validators.
Prefer asking suppliers for **GLB/glTF/FBX with textures and PBR** over STL. Reserve STL for 3D-printable or scan-derived shapes.

## 6. Licensing and sourcing

| Source type | Allowed? | Record in `assets` |
|-------------|----------|--------------------|
| CC0 (e.g. public-domain model/material libraries) | ✅ default | `CC0`, source URL, author if given, retrieval date |
| CC-BY | ✅ with credit | `attribution_required=true`, attribution text shown on a Credits page |
| **Commissioned** (named 3D artist, written transfer/licence) | ✅ preferred for hero and heritage pieces | Contract in `evidence_key`, scope = web + marketing + resale of configurator output |
| Purchased with a commercial licence | ✅ if the licence permits web/real-time use and **redistribution inside an application** | Receipt + licence PDF; check "no redistribution of the model file" clauses (a browser downloads the GLB!) |
| Studio-made | ✅ | `studio-owned`, creator, date |
| Free marketplace downloads | ⚠️ per asset | Many forbid commercial or in-app redistribution; verify, store the page PDF |
| **Scraped, ripped from games/brand catalogues, designer-brand replicas** | ❌ never | n/a |
| AI-generated 3D | ⚠️ not for hero or branded items; licence and authorship unclear | Treat as unverified until counsel clears |

**Browser reality:** anything delivered to the browser can be downloaded. Licences that forbid redistributing the *model file* are therefore incompatible with a web configurator unless they explicitly allow real-time application use. Check this for every purchased model.

### Sourcing plan by wave (computed from the library)

| Wave | Rows | Mesh rows (3D + soft + M+L) | Rows already in a family | Flat/texture rows | Strategy |
|------|-----:|---------------------------:|-------------------------:|------------------:|----------|
| **P1** | 61 | **50** (≈ 40 distinct meshes after 21 families) | 31 | 11 (TEX 7, IMG 3, PLN 1) | Commission the shell + hero sofa/sectional/curtains/rug/lamps; CC0/purchased for décor; studio-made generics for TV/AC/soundbar |
| **P2a** bedroom + dining | 190 | 189 | 139 (23 families) | 1 | Families first: bed, headboard, wardrobe, drawers, dining table/chair/stool, bedding set |
| **P2b** office + apartment | 59 | 56 | 5 | 3 | Mostly standalone office items; apartment reuses P1 + P2a |
| **P2c** living depth & drops | 634 | 525 | 192 (28 families) | 109 (TEX 53, IMG 34, PLN 22) | Continuous drops by theme (Japandi pack, Luxury pack, Music pack…), materials-first |
| **P3a** commercial + short-let | 56 | 53 | 0 | 3 | Commission a commercial room kit; staging pack as a preset |
| **P3b** kitchen/bath/kids/outdoor/smart | 164 | 161 | 2 | 3 | Fixture kits; lowest configurability value per mesh |
| **All** | **1,164** | **1,034** | 369 | 130 | **≈ 700 distinct meshes at best**: a rolling programme, not a phase |

### Priority within each wave
1. Items that **define the silhouette** of the room (sofa, bed, dining table, curtains, rug, lighting).
2. **Surfaces and materials** (cheapest per perceived choice).
3. Hero décor that carries a theme (see THEMES.md).
4. Long-tail props last.

## 7. The validator (`pnpm asset:validate`) rejects when…

- extension or magic bytes are not GLB; external URIs present; multiple scenes
- unit scale ≠ metres or dims differ from stated by > 3%
- node names break the scene-graph contract (missing `item__`, `part__`, or required `extras.aureve`)
- file bytes exceed the class budget; triangles exceed the class cap; any texture > the class cap; non-KTX2 textures present
- materials lack `occlusionRoughnessMetallic` where required; vertex colours present unexpectedly
- room pack missing UV2, lightmaps, slots, viewpoints, panorama, or lightmap additivity check fails
- no `assets` row, `commercial_use_ok` false, or `verified_at` null
- file name is not content-hashed
Output is stored as `validator_report` and shown on the asset card in admin.

## 8. Upload and intake (admin)

P1-P2: **studio-only** pipeline via CI (`pnpm asset:publish`). P3: admin **Model intake**: the owner uploads a GLB → presigned PUT to a **quarantine prefix** → validator job → on pass, a *Draft* item with a report; the studio verifies the licence and approves. No file becomes public without a verified licence row.

## 9. Delete and replace

| Action | Behaviour |
|--------|-----------|
| Hide item | `status=hidden`; asset stays |
| Replace model | New asset row + key; item repointed; old key deleted after the row update succeeds; designs referencing the item still render with the new model (dimension change triggers a re-validation notice) |
| Withdraw a licence (vendor request) | Item hidden, designs referencing it fall back to the slot default with a notice, asset removed from public bucket, source retained |
| Orphan reaper (cron) | Deletes `aureve-assets` keys with no `assets` row after 24 h |

## 10. Cost and quota watch

| Resource | Watch | Mitigation |
|----------|-------|-----------|
| R2 storage | Whole library of GLB/KTX2 is small (low GB) but sources and bakes are large | Versioned private bucket with lifecycle rules for old bakes |
| R2 operations | Reads absorbed by CDN | Immutable keys |
| Egress | R2 egress is free; CDN covers delivery | n/a |
| Artist time | The real cost | Families, materials-first, commission only heroes |

## 11. Failure modes

| Failure | Handling |
|---------|----------|
| Validator fails | Item stays draft with a plain-language report |
| Missing/failed GLB at runtime | Slot reverts to previous/default item; non-blocking notice |
| Decoder (Meshopt/KTX2) fails | Fallback to uncompressed low-LOD export per item (build both), then T3 |
| Lightmap load fails | Shell uses ambient + IBL only (flat but valid); warn and offer lighter mode |
| Licence found invalid after launch | Withdrawal procedure (§9) |

## 12. Acceptance

- [ ] A fixture STL (millimetres, 400k tris) goes through §5 into a valid M120 GLB, correct size, with parts
- [ ] Validator rejects: wrong scale, 2k texture in an M120 item, missing licence row, un-hashed filename
- [ ] A P1 item set (50 meshes) totals within the P1 budget in ITEM-LIBRARY §5
- [ ] Room pack lightmap additivity check passes; changing preset never reloads textures
- [ ] Public URL of anything in `aureve-sources` returns 403/404
- [ ] Withdrawal drill: hide an item and confirm saved designs still render
