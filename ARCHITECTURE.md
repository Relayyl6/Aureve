# ARCHITECTURE.md

Related: [AGENTS.md](./AGENTS.md) · [DECISIONS.md](./DECISIONS.md) · [ADMIN.md](./ADMIN.md) · [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md) · DATA-MODEL.md · ASSET-PIPELINE.md · SECURITY.md · DEPLOYMENT.md

## 1. System overview

```
                      ┌────────────────────────────────────────────────────────────┐
 Visitor ───────────▶ │ Cloudflare edge (DNS, TLS, WAF, cache, Web Analytics)       │
 (phone / PC)         │                                                            │
                      │  ┌──────────────────────────────────────────────────────┐  │
                      │  │ Worker: Next.js via OpenNext                         │  │
                      │  │  • marketing pages (static + revalidated)            │  │
                      │  │  • /visualise  → shell only; 3D chunk loads on intent │  │
                      │  │  • /d/[id]     → shared design viewer                │  │
                      │  │  • /api/*      → designs, snapshots, enquiries       │  │
                      │  │  • /admin/*    → owner dashboard (auth)              │  │
                      │  └───┬───────────────┬──────────────┬───────────────────┘  │
                      │      │ D1 binding    │ R2 bindings  │ secrets              │
                      │  ┌───▼────┐   ┌──────▼──────┐   ┌───▼──────────────────┐   │
                      │  │  D1    │   │ R2 public    │   │ Resend · Turnstile   │   │
                      │  │ SQLite │   │ aureve-assets│   │ Auth provider        │   │
                      │  │        │   │ R2 private   │   └──────────────────────┘   │
                      │  └────────┘   │ aureve-sources│                             │
                      │               └──────┬───────┘                              │
                      │  assets.<domain> ────┘ immutable, content-hashed GLB/KTX2/WebP│
                      └────────────────────────────────────────────────────────────┘

 In the browser (client-only, dynamic import, after user intent):
 ┌───────────────────────────── Configurator ─────────────────────────────────────┐
 │  Zustand DesignState store  ◀──────────────┐                                   │
 │        │                                    │ selectors / actions               │
 │        ▼                                    │                                   │
 │  R3F Canvas (frameloop="demand")      UI: theme picker · bottom sheet · Room    │
 │   shell + lightmap groups + slots       items list (a11y) · toolbar · summary   │
 │   surfaces · items · camera rig         save / share / consult / WhatsApp       │
 │        ▲                                    ▲                                   │
 │        └──────── RoomPack + ThemePack + Catalogue (fetched JSON) ──────────────┘│
 └────────────────────────────────────────────────────────────────────────────────┘
 Owner (admin) ── browser ──presigned PUT──▶ R2 (snapshots, later: validated model intake)
```

## 2. Technology decisions (summary; reasons in DECISIONS.md §4)

| Layer | Choice |
|-------|--------|
| Framework | Next.js App Router + TypeScript strict |
| Runtime/host | Cloudflare Workers via `@opennextjs/cloudflare` (OpenNext) |
| 3D | three.js + React Three Fiber + drei (client-only chunk) |
| State | Zustand (`DesignState`), Zod schemas as the single contract |
| DB | D1 + Drizzle ORM + drizzle-kit migrations |
| Object storage | R2: `aureve-assets` (runtime, public via custom domain), `aureve-sources` (private originals, `.blend`, licence evidence) |
| Asset tooling | Blender, `gltf-transform`, `gltf-validator`, KTX-Software (`toktx`), Meshopt |
| Auth | Admin: Clerk or Auth.js, single-owner allowlist. P2: client accounts, separate role |
| Email | Resend |
| Bot protection | Cloudflare Turnstile + rate limiting |
| Animation | Motion for React (UI) + in-loop camera tweens (3D) |
| Styling | Tailwind v4 + CSS variables |
| Forms | React Hook Form + Zod |
| Tests | Vitest, Playwright (WebGL), axe, Lighthouse CI, custom asset/frame budget checks |
| Analytics | Cloudflare Web Analytics (cookieless) + custom events |

> **Fallback hosting path:** if OpenNext/Workers limits block a needed Next.js feature, deploy to Vercel and keep
> R2 (S3 API) + Turso/Neon for data. Only `lib/db` and `lib/storage` adapters change. Keep both behind interfaces (§4.5).
> GLB/KTX2 never go through the application server in either path.

## 3. Repository structure

```
/
├─ app/
│  ├─ (marketing)/
│  │  ├─ page.tsx                         # Home (no three.js)
│  │  ├─ about/ services/ portfolio/ process/ journal/ faqs/ contact/
│  │  ├─ shop/                            # hidden until P3
│  │  ├─ privacy/ terms/
│  │  └─ layout.tsx                       # header/footer, page transitions
│  ├─ visualise/page.tsx                  # configurator shell; dynamic-imports the 3D chunk
│  ├─ d/[id]/page.tsx                     # shared-design viewer (+ OG image route)
│  ├─ admin/ …                            # see ADMIN.md
│  ├─ api/
│  │  ├─ designs/route.ts                 # POST create / PATCH update (edit token)
│  │  ├─ designs/[id]/route.ts            # GET read
│  │  ├─ designs/[id]/snapshots/presign/route.ts
│  │  ├─ enquiries/route.ts               # POST consultation request
│  │  ├─ catalogue/route.ts               # GET published catalogue manifest (cacheable)
│  │  ├─ admin/…                          # CRUD, all requireAdmin()
│  │  └─ health/route.ts
│  ├─ sitemap.ts robots.ts manifest.ts opengraph-image.tsx
│  └─ not-found.tsx error.tsx globals.css layout.tsx providers.tsx
├─ components/
│  ├─ layout/ motion/ home/ marketing/ ui/ admin/
│  └─ configurator/
│     ├─ ConfiguratorShell.tsx            # lazy boundary, tier decision, a11y wrapper
│     ├─ Stage.tsx                        # <Canvas frameloop="demand">
│     ├─ scene/  Shell.tsx SlotMount.tsx SurfaceMesh.tsx LightGroups.tsx CameraRig.tsx Hotspots.tsx
│     ├─ panels/ ThemePicker.tsx OwnerRenterToggle.tsx PickerSheet.tsx SwatchTray.tsx ItemCarousel.tsx
│     ├─ a11y/   RoomItemsList.tsx LiveAnnouncer.tsx
│     └─ actions/ SaveShare.tsx ConsultForm.tsx DesignSummary.tsx WhatsAppButton.tsx
├─ lib/
│  ├─ site-config.ts design-tokens.ts whatsapp.ts
│  ├─ motion/ (tokens.ts variants.ts hooks.ts)
│  ├─ configurator/                       # the ONLY place that imports three.js
│  │  ├─ schema.ts                        # Zod: DesignState, RoomPack, ThemePack, CatalogueItem
│  │  ├─ store.ts                         # Zustand store, undo/redo, selectors
│  │  ├─ validate.ts                      # server+client design validation (shared)
│  │  ├─ tier.ts                          # device tier detection + adaptive quality
│  │  ├─ loader.ts                        # GLTF/KTX2/Meshopt setup, LRU cache, prefetch
│  │  ├─ materials.ts                     # PBR factory, real-world UV scale, tint
│  │  ├─ lighting.ts                      # additive lightmap shader + presets
│  │  ├─ camera.ts                        # viewpoints, easing, look controls
│  │  ├─ snapshot.ts                      # per-viewpoint canvas capture
│  │  └─ bom.ts                           # DesignState → bill of materials
│  ├─ db/ (schema.ts client.ts queries.ts seed.ts import-library.ts)
│  ├─ storage/ (r2.ts presign.ts keys.ts loader.ts)
│  ├─ auth/ (admin.ts: requireAdmin())
│  ├─ validators/ (design.ts enquiry.ts item.ts material.ts theme.ts settings.ts)
│  ├─ email/ (resend.ts templates.tsx)
│  └─ seo/ (jsonld.ts metadata.ts)
├─ assets-src/                            # pipeline inputs (git-ignored large files; manifests committed)
│  ├─ rooms/living-room-01/ (blend refs, bake settings, slot map)
│  ├─ items/ catalogue manifests (per item: licence, dims, families)
│  └─ tools/ (optimise.ts validate.ts ktx2.sh bake-notes.md)
├─ data/ (items.seed.json items.seed.csv materials.seed.json)   # catalogue seeds from the client's workbook
├─ brand/ (logo crops, pattern refs, brand-tokens.json)         # see BRAND-ASSETS.md; ref-* never shipped
├─ drizzle/ tests/ (unit e2e fixtures budgets) docs/
├─ open-next.config.ts wrangler.jsonc next.config.ts drizzle.config.ts .env.example
```

## 4. Key contracts

### 4.1 `DesignState` (versioned, serialisable, allowlisted)

```ts
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const DesignState = z.object({
  v: z.literal(1),
  roomId: z.string(),                 // e.g. "room_living_01"
  roomVersion: z.number().int(),      // pack version the design was made on
  themeId: z.string(),                // "japandi" | "contemporary-luxury" | "lifestyle-music" | "neutral" | …
  mode: z.enum(["owner", "renter"]),
  lifestyle: z.object({
    interestIds: z.array(z.string()).max(4),
    freeText: z.string().max(280).optional(),   // stored for the studio, never auto-interpreted in P1
  }).optional(),
  surfaces: z.record(z.string(), z.object({     // keyed by surface id: wall_main, wall_feature, floor, ceiling
    materialId: z.string(),
    tint: hex.optional(),
    uvScaleM: z.number().positive().optional(), // real-world repeat size in metres
  })),
  slots: z.record(z.string(), z.object({        // keyed by slot id: sofa_main, rug, coffee_table, …
    itemId: z.string().nullable(),
    variantId: z.string().optional(),
    parts: z.record(z.string(), z.object({      // keyed by part id: upholstery, legs, cushion_a, …
      materialId: z.string(),
      tint: hex.optional(),
    })).optional(),
    layoutPreset: z.string().optional(),
  })),
  lighting: z.object({
    preset: z.enum(["daylight", "golden", "evening", "night"]),
    groups: z.record(z.string(), z.object({ on: z.boolean(), level: z.number().min(0).max(1) })).optional(),
  }),
  camera: z.object({ viewpointId: z.string(), yaw: z.number(), pitch: z.number() }),
  meta: z.object({ createdWith: z.string(), notes: z.string().max(500).optional() }).optional(),
});
```

**Server validation (`validate.ts`)**, shared with the client: every id exists and is `published`; every item is
allowed in its slot (category, footprint); every material is allowed on its surface/part; `mode: "renter"` rejects
items/materials classed `permanent`; payload ≤ 16 KB; unknown keys stripped; version migrated via `v`.
Invalid designs are rejected with a typed error and never rendered.

### 4.2 Room pack manifest (what the 3D artist delivers + what the code reads)

```ts
export const RoomPack = z.object({
  id: z.string(), version: z.number().int(), name: z.string(),
  shell: z.object({ glb: z.string(), bytes: z.number() }),
  panorama: z.object({ webp: z.string(), avif: z.string().optional(), bytes: z.number() }),  // preview + T3
  lightGroups: z.array(z.object({
    id: z.enum(["daylight", "ceiling", "lamps"]),
    lightmap: z.string(), bytes: z.number(),                   // KTX2, irradiance only
    defaultColour: hex, defaultIntensity: z.number(),
  })),
  presets: z.array(z.object({                                   // lighting presets = weights over groups
    id: z.enum(["daylight", "golden", "evening", "night"]),
    weights: z.record(z.string(), z.object({ intensity: z.number(), colour: hex })),
    envMap: z.string().optional(),
  })),
  surfaces: z.array(z.object({ id: z.string(), label: z.string(), mesh: z.string(),
    allowedGroups: z.array(z.string()), reversibility: Reversibility, uvScaleM: z.number() })),
  slots: z.array(z.object({
    id: z.string(), label: z.string(), anchor: z.string(),      // node name "slot__sofa_main"
    categories: z.array(z.string()),
    footprintM: z.object({ w: z.number(), d: z.number(), h: z.number() }),
    layoutPresets: z.array(z.string()).optional(),
    contactShadow: z.string().optional(),
  })),
  viewpoints: z.array(z.object({ id: z.string(), label: z.string(), node: z.string(),
    fovPortrait: z.number(), fovLandscape: z.number() })),
  hotspots: z.array(z.object({ id: z.string(), target: z.enum(["slot", "surface"]), ref: z.string(), node: z.string() })),
});
```

### 4.3 Catalogue item and material (seeded from the client's spreadsheet)

```ts
const Reversibility = z.enum(["removable", "landlord-approval", "permanent"]);

export const CatalogueItem = z.object({
  id: z.string(),                       // frozen slug: "sofas-seating/three-seater-sofa"
  sourceNo: z.number().int(),           // row "No." in the client's library (provenance)
  category: z.string(), name: z.string(),
  family: z.string().optional(),        // parametric family id
  slotCategories: z.array(z.string()),
  rooms: z.array(z.string()),
  buildType: z.enum(["3d-model","soft-cloth","texture-only","model-light","plane-image","plane-texture"]),
  phase: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  reversibility: Reversibility,
  dimsM: z.object({ w: z.number(), d: z.number(), h: z.number() }),
  glb: z.string().nullable(),           // content-hashed R2 key
  bytes: z.number(),
  variants: z.array(z.object({ id: z.string(), label: z.string(), parts: z.record(z.string(), z.string()) })),
  parts: z.array(z.object({ id: z.string(), label: z.string(), allowedMaterialGroups: z.array(z.string()) })),
  themeFit: z.array(z.string()),
  status: z.enum(["draft", "published", "hidden"]),
  assetId: z.string().nullable(),       // → assets (licence record)
});

export const Material = z.object({
  id: z.string(), sourceNo: z.number().int(), group: z.string(), name: z.string(),
  bestUsedOn: z.array(z.string()), themeFit: z.array(z.string()),
  baseColour: hex.optional(), maps: z.object({ albedo: z.string().optional(), normal: z.string().optional(),
    orm: z.string().optional() }), realSizeM: z.number().optional(),
  physical: z.object({ roughness: z.number(), metalness: z.number(), sheen: z.number().optional(), clearcoat: z.number().optional() }),
  reversibility: Reversibility, status: z.enum(["draft","published","hidden"]), assetId: z.string().nullable(),
});
```

**Import:** `lib/db/import-library.ts` reads the client's `.xlsx`, assigns **frozen slugs** (never regenerated on re-import),
keeps `sourceNo` for provenance, and flags rows where `reversibility`, `slot`, `family` or `dimsM` are missing.
A re-import is *additive and diffed*: it never overwrites admin edits.

### 4.4 Core tables (full DDL in DATA-MODEL.md)

| Table | Purpose |
|-------|---------|
| `rooms`, `room_versions` | Room pack manifests, versioned and immutable once published |
| `slots`, `surfaces` | (denormalised from manifest for admin and validation) |
| `items`, `item_variants`, `item_parts`, `families` | Catalogue |
| `materials` | Materials & finishes |
| `themes`, `theme_defaults` | Theme packs: palette, accent tokens, default fill, copy |
| `assets` | **Every runtime file with its licence record**: `key, kind, bytes, sha256, licence, source_url, author, commercial_use_ok, attribution_required, evidence_key, verified_by, verified_at` |
| `designs` | `id (short, ≥96 bits), state_json, room_id, room_version, theme_id, mode, edit_token_hash, owner_user_id?, created_at` |
| `design_snapshots` | `design_id, viewpoint_id, r2_key` |
| `enquiries` | `id, design_id?, name, email, phone, whatsapp_ok, property_type, ownership, location, budget_band?, timeline?, message, source, consent_at, email_status, status, assigned_note, created_at` |
| `bookings` (P2) | `enquiry_id, requested_slot, status` |
| `users` (P2) | Client accounts |
| `projects`, `project_media` | Portfolio (rooms, property type, style, before/after, 3D link in P3) |
| `posts`, `faqs`, `pages_content` | Journal, FAQs, editable copy |
| `site_settings` | Contact details, socials, toggles |
| `admin_audit` | Every mutation |
| `events` (optional) | Server-side funnel mirror for owner dashboards |

### 4.5 Ports and adapters

```ts
export interface DesignRepo {
  create(state: DesignState, ctx: { ip: string }): Promise<{ id: string; editToken: string }>;
  update(id: string, editToken: string, state: DesignState): Promise<void>;
  get(id: string): Promise<DesignDTO | null>;
  attachSnapshots(id: string, keys: SnapshotKey[]): Promise<void>;
}
export interface CatalogueRepo {
  manifest(roomId: string): Promise<{ items: CatalogueItem[]; materials: Material[]; themes: ThemePack[] }>;
}
export interface MediaStorage {
  presignPut(key: string, contentType: string, bytes: number, bucket: "assets"|"sources"): Promise<{ url: string; headers: Record<string,string> }>;
  publicUrl(key: string): string;
  delete(keys: { bucket: "assets"|"sources"; key: string }[]): Promise<void>;
}
```

Swapping D1 → Postgres or R2 → another S3-compatible store touches only adapters.

## 5. Scene-graph contract (the 3D artist ↔ code interface)

Every room GLB follows these node/mesh naming and metadata rules. A validator rejects a pack that violates them.

| Prefix | Meaning | Required metadata (glTF `extras.aureve`) |
|--------|---------|------------------------------------------|
| `slot__<id>` | Empty transform where an item mounts (position, rotation, facing) | `footprintM`, `categories`, `contactShadow` |
| `surf__<id>` | Re-skinnable shell mesh | `uvScaleM`, `reversibility`, `uv2` (lightmap UV) present |
| `lm__<group>` | Marker for lightmap group | `groupId` |
| `vp__<id>` | Camera anchor (position, look-at) | `label`, `fovPortrait`, `fovLandscape` |
| `hs__<id>` | Invisible hit proxy (simplified mesh) | `target`, `ref` |
| `col__*` | (P2) collision proxies | |

Item GLBs: origin at **floor-centre-back** of the footprint, +Y up, **metres**, single root node `item__<id>`, parts
named `part__<id>` (re-skinnable), `extras.aureve = { id, dimsM, family, parts, licenceAssetId }`. Soft items (curtains)
may include morph targets `open` / `closed`.

**Hit testing:** raycast against `hs__*` proxies and item bounding meshes, not the full render geometry. Highlight by
a thin inverted-hull outline or a gold emissive pulse; **no OutlinePass on mobile**.

## 6. Rendering and realism toolkit (what is allowed)

| Technique | T1 | T2 | T3 | Notes |
|-----------|----|----|----|-------|
| Baked lightmaps (3 additive groups, irradiance-only, KTX2) | ✅ | ✅ (2 groups: daylight + ceiling; lamps only on interaction) | n/a | Colour = lightmap × albedo × weight |
| Image-based lighting (tiny env map, SH probe) | ✅ 128-256 px | ✅ SH-only | n/a | Per lighting preset |
| Contact-shadow decals | ✅ | ✅ | n/a | Baked per slot footprint |
| One real-time soft shadow (window light) | ✅ | ❌ | n/a | PCF, 1024 map |
| PBR maps (albedo, normal, ORM) | 2k hero / 1k default | 1k hero / 512 default | n/a | KTX2/ETC1S or UASTC for normals |
| Sheen/clearcoat | ✅ | ✅ (hero only) | n/a | Velvet, lacquer, stone |
| Anti-aliasing | SMAA/MSAA | FXAA or none, DPR ≤ 1.5 | n/a | |
| Bloom on emissive lamps | subtle | ❌ | n/a | |
| Real-time GI / SSR / SSAO / path tracing | ❌ | ❌ | n/a | Banned |
| Panorama (equirect or cube, AVIF/WebP) | preview | preview | **the experience** | Drag-to-look; pins on swappable zones link to the consult CTA |

**Lighting shader:** a small `onBeforeCompile` patch on `MeshStandardMaterial` adds
`Σ_g (lightmap_g(uv2) · colour_g · intensity_g)` to indirect diffuse. A lighting preset is a set of
`(colour, intensity)` pairs; changing preset animates uniforms over ~500 ms with no texture reload.

**Scale rules:** world units are metres; ceiling height and window sizes come from the real room; textures are mapped by
`realSizeM`; furniture dims are enforced by the asset validator (3% tolerance).

**Update latency path:** `store action → selector → ref mutation (material uniform/map) → invalidate()`. Colour and
tint changes never re-mount React components or clone geometry.

## 7. Interaction model, loading and tiers

### 7.1 State machine (UI)

```
Arrive → ThemePick → OwnershipPick (own / rent) → Entering (panorama preview) → Exploring
Exploring ⇄ Selecting(slot|surface) ⇄ Choosing(picker open) → Exploring
Exploring → Summary → { Save → Share | Consult | WhatsApp }
Any state → Reset / Undo / Redo / Lighter mode / Help
```

### 7.2 Loading sequence (target timings on 1.5 Mbps / 300 ms RTT)

| t | Happens |
|---|---------|
| 0 s | Visitor presses *Visualise Your Space*; theme + ownership steps run while the next steps preload |
| ≤ 2.5 s | **Panorama preview** (≤ 250 KB AVIF/WebP) is draggable with a hint "Preparing your room…" |
| background | Dynamic import of configurator chunk; tier decision; Meshopt/KTX2 decoders (cached) |
| ≤ 12 s | **Shell + 2 lightmap groups + 5-6 hero items** (≤ 2.2 MB incl. decoders) → crossfade panorama → 3D; interaction enabled |
| after | Remaining items by priority (theme defaults first, then likely swaps), then `lamps` lightmap |
| idle | Prefetch next-likely item swaps (neighbours in the picker), LRU cache cap |

### 7.3 Tier selection (`tier.ts`)

Signals: WebGL2 availability, `detect-gpu` tier, `navigator.deviceMemory` (where available), `hardwareConcurrency`,
`navigator.connection.saveData`/`effectiveType`, `prefers-reduced-motion`, and a **live frame-time monitor** that
steps quality down (texture tier → DPR → effects) when the first 60 frames exceed budget. A visible **"Lighter mode"**
switch lets the visitor choose T2/T3 themselves. Context loss → handled in §12.

## 8. Assets: formats and pipeline (summary; full: ASSET-PIPELINE.md)

| Stage | Tool | Output |
|-------|------|--------|
| Source | Library downloads, commissions, studio models | Stored untouched in `aureve-sources` with licence evidence |
| Prep | Blender | Real-scale check, clean topology, UVs, material slots, part naming, contact-shadow bake |
| Light bake (rooms) | Blender Cycles | Irradiance-only lightmaps per light group (white albedo) |
| Optimise | `gltf-transform` (dedup, prune, weld, simplify, Meshopt/Draco, KTX2) | Mobile-budget GLB |
| Validate | `gltf-validator` + custom (naming, dims ±3%, budgets, licence) | Pass/fail report |
| Publish | CI script → R2 `aureve-assets` with content-hash filename | Immutable URL + `assets` row |

**STL:** accepted only as an *input shape*. It has no UVs, materials or textures; conversion is a manual art step, not a
file rename. Prefer GLB/glTF/FBX at source. **Per-asset targets:** typical item ≤ 120 KB, hero ≤ 250 KB,
shell ≤ 450 KB, lightmap ≤ 300 KB each, panorama ≤ 250 KB. **Phase 1 total** ≈ ≤ 10 MB streamed.

## 9. Data flow summaries

**Marketing read:** server component → D1 (cached by tag) → static HTML. No 3D code.

**Enter room:** `/visualise` → theme/ownership → panorama → dynamic import → fetch `/api/catalogue?room=…` (cacheable
JSON) → load shell/lightmaps/hero items from `assets.<domain>` → render.

**Change something:** UI event → store action → `DesignState` mutated → scene reads via selectors → `invalidate()` →
frame. Item swap: prefetched GLB → mount at slot anchor → LRU-dispose the old one.

**Save:** `POST /api/designs` (Zod + `validate.ts`) → row + `edit_token` (returned once) → URL `/d/<id>`; snapshots
rendered client-side per viewpoint → presigned PUT to R2 → `attachSnapshots`.

**Consultation:** form → Turnstile verify → Zod parse → **insert `enquiries` (with `design_id`) first** → Resend email to
the studio (design link + snapshot + BOM) and an acknowledgement to the visitor → update `email_status` → respond.
Email failure returns success if the row saved and flags `email_status='failed'` in admin.

**WhatsApp:** `https://wa.me/<E164>?text=<encoded: greeting + design link + theme + room>`; the number comes from
`site_settings` and the button is hidden if null.

**Shared view `/d/[id]`:** read-only viewer of the same room with the saved state, a "Make this yours" button
(forks to a new design), and the consult CTA.

## 10. Rendering and caching strategy

| Route | Strategy | Revalidation |
|-------|----------|--------------|
| `/`, `/about`, `/services`, `/process`, `/faqs`, `/portfolio`, `/journal(/[slug])` | Static + tagged data cache | `revalidateTag` from admin mutations |
| `/visualise` | Static shell; **all 3D client-side** | n/a |
| `/d/[id]` | Dynamic read with short edge cache; OG image generated from a snapshot | n/a |
| `/api/catalogue` | Edge-cacheable JSON, `s-maxage` + tag purge on publish | `catalogue` tag |
| `/admin/**`, mutating `/api/**` | Dynamic, `no-store` | n/a |
| GLB/KTX2/WebP/AVIF at `assets.<domain>` | CDN, `immutable`, 1 year, content-hashed | New upload = new key |

Cache tags: `catalogue`, `themes`, `rooms`, `projects`, `posts`, `settings`. Pages must degrade to **empty states**,
never crash, when a table is empty.

## 11. Environment and bindings

| Name | Where | Secret? |
|------|-------|---------|
| `DB` (D1) | wrangler | – |
| `ASSETS_PUBLIC` / `SOURCES_PRIVATE` (R2) | wrangler | – |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | secrets (presign) | ✅ |
| `ASSETS_BASE_URL` | var (e.g. `https://assets.<domain>`) | – |
| Auth provider keys (Clerk or Auth.js) | secrets / public | ✅ / – |
| `ADMIN_ALLOWLIST` | secret | ✅ |
| `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | secrets/vars | ✅ |
| `TURNSTILE_SECRET_KEY` · `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | secret · public | ✅ · – |
| `NEXT_PUBLIC_SITE_URL` | var | – |
| `WHATSAPP_E164` | `site_settings` (not env) | – |
| `FEATURE_*` (e.g. `FEATURE_ACCOUNTS`, `FEATURE_BOOKING`) | vars | – |

## 12. Error handling and observability

- **WebGL context loss:** listen for `webglcontextlost`; show a calm message, preserve `DesignState` in memory and
  `sessionStorage`, attempt restore, and on repeat failure drop to T2 then T3. Never lose the visitor's work.
- **Asset fetch failures:** retry with backoff; per-item failure falls back to the slot's previous/default item with a
  non-blocking notice; shell failure → panorama mode.
- **Invalid or outdated shared design (room version changed):** migrate where possible, otherwise open with the nearest
  valid design and tell the visitor what changed.
- Structured JSON logs; Workers Logs enabled; no personal data in logs.
- Client-side performance beacon (sampled): tier, time-to-panorama, time-to-interactive, p50/p5 frame time, memory
  warnings, context-loss count. Feeds the dashboard in ACCESSIBILITY-PERFORMANCE §7.
- `/api/health` checks `select 1`.

## 13. Constraints to remember

- Workers have CPU and body-size limits: **images, GLBs and snapshots never transit the Worker**; direct-to-R2 presigned PUT.
- No server-side 3D or image processing; all heavy work is offline (pipeline) or in the browser.
- No Node-only APIs in route handlers unless OpenNext's Node compatibility is confirmed for that call.
- D1 is SQLite: fine for single-owner admin and moderate public writes; rate-limit `POST /api/designs`.
- The worker bundle must stay small: three.js lives in a client chunk, never in the server bundle.
- iOS Safari has stricter memory ceilings than Chrome on Android: test on older iPhones early (ACCESSIBILITY-PERFORMANCE §6).
