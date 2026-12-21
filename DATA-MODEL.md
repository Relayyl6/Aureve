# DATA-MODEL.md

D1 (SQLite) via Drizzle. Catalogue ids are **stable slugs/ids derived from the client's workbook**; designs use **unguessable 20-character Crockford base32 ids (100 bits)**; other rows use ULIDs. Timestamps are ISO-8601 UTC text.
Related: [ARCHITECTURE.md](./ARCHITECTURE.md) §4 · [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) · [MATERIALS-LIBRARY.md](./MATERIALS-LIBRARY.md) · [ASSET-PIPELINE.md](./ASSET-PIPELINE.md) · [ADMIN.md](./ADMIN.md) · [SECURITY.md](./SECURITY.md)

## 1. ER overview

```
rooms 1─* room_versions 1─* slots / surfaces / viewpoints
families 1─* items 1─* item_variants      items *─* themes (theme_items)
items *─1 assets (model)     materials *─1 assets (maps)     assets: licence record for every runtime file
designs *─1 room_versions    designs 1─* design_snapshots    designs 0..1─* enquiries
users (P2) 1─* designs       projects 1─* project_media      posts · faqs · pages_content
site_settings (singleton)    enquiries · admin_audit · events (append-only)
```

## 2. Drizzle schema (`lib/db/schema.ts`)

```ts
import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
const ts = (n: string) => text(n).notNull().default(sql`CURRENT_TIMESTAMP`);
const status = (n = "status") => text(n, { enum: ["draft", "published", "hidden"] }).notNull().default("draft");
const reversibility = text("reversibility", { enum: ["removable", "landlord-approval", "permanent"] });

/* ---------- rooms ---------- */
export const rooms = sqliteTable("rooms", {
  id: text("id").primaryKey(),                       // "living-01"
  name: text("name").notNull(), roomType: text("room_type").notNull(),   // living | bedroom | dining | office | apartment | commercial…
  wave: text("wave"),                                // P1 | P2a | …
  status: status(), createdAt: ts("created_at"),
});
export const roomVersions = sqliteTable("room_versions", {
  id: text("id").primaryKey(),                       // "living-01@3"
  roomId: text("room_id").notNull().references(() => rooms.id),
  version: integer("version").notNull(),
  manifestJson: text("manifest_json").notNull(),     // RoomPack (ARCHITECTURE §4.2), immutable once published
  shellAssetId: text("shell_asset_id"), panoramaAssetId: text("panorama_asset_id"),
  status: status(), publishedAt: text("published_at"),
}, (t) => ({ uq: uniqueIndex("room_version_uq").on(t.roomId, t.version) }));

/* ---------- catalogue (seeded from the client's workbook) ---------- */
export const families = sqliteTable("families", {
  id: text("id").primaryKey(),                       // "fam-sofa"
  name: text("name").notNull(), description: text("description"),
});
export const items = sqliteTable("items", {
  id: text("id").primaryKey(),                       // "itm_0002"  (itm_ + 4-digit workbook No.)
  slug: text("slug").notNull(),                      // "sofas-seating/three-seater-sofa" (frozen)
  sourceNo: integer("source_no").notNull(),          // workbook row No. (provenance)
  category: text("category").notNull(), name: text("name").notNull(),
  changeText: text("change_text").notNull(),         // client's "What the client can change"
  rooms: text("rooms").notNull(),                    // JSON string[]
  buildType: text("build_type", { enum: ["3d-model","soft-cloth","texture-only","model-light","plane-image","plane-texture"] }).notNull(),
  phase: integer("phase").notNull(),                 // client's 1|2|3
  wave: text("wave").notNull(),                      // P1 P2a P2b P2c P3a P3b  [PROPOSED]
  slotClass: text("slot_class").notNull(),           // [PROPOSED]
  reversibility: reversibility.notNull(),            // [PROPOSED] required to publish
  familyId: text("family_id").references(() => families.id),
  budgetClass: text("budget_class").notNull(),       // S40 M80 M120 L250 S150 T150 P150 I30
  themeTags: text("theme_tags").notNull().default("[]"),   // JSON
  flags: text("flags").notNull().default("[]"),            // IP-HIGH IP-WATCH CUL REL LOC
  clientDecision: text("client_decision", { enum: ["keep","remove","later"] }),   // workbook "Your decision"
  description: text("description"),                  // owner-written, public (never invented)
  dimsW: real("dims_w"), dimsD: real("dims_d"), dimsH: real("dims_h"),      // metres; validator ±3%
  modelAssetId: text("model_asset_id").references(() => assets.id),
  status: status(), createdAt: ts("created_at"), updatedAt: ts("updated_at"),
}, (t) => ({
  uq: uniqueIndex("items_source_no_uq").on(t.sourceNo),
  byWave: index("items_wave_idx").on(t.wave, t.status),
  bySlot: index("items_slot_idx").on(t.slotClass, t.status),
}));
export const itemVariants = sqliteTable("item_variants", {
  id: text("id").primaryKey(), itemId: text("item_id").notNull().references(() => items.id),
  label: text("label").notNull(), partsJson: text("parts_json").notNull(),   // {partId: materialId}
  sortOrder: integer("sort_order").notNull().default(0), status: status(),
});
export const itemParts = sqliteTable("item_parts", {
  id: text("id").primaryKey(), itemId: text("item_id").notNull().references(() => items.id),
  partId: text("part_id").notNull(), label: text("label").notNull(),
  allowedMaterialGroups: text("allowed_material_groups").notNull(),          // JSON
});
export const materials = sqliteTable("materials", {
  id: text("id").primaryKey(),                       // "mat_001"
  sourceNo: integer("source_no").notNull(), groupName: text("group_name").notNull(),
  name: text("name").notNull(), bestUsedOn: text("best_used_on").notNull(), themeFit: text("theme_fit").notNull(),
  kind: text("kind", { enum: ["pbr", "tint"] }).notNull(),
  baseColour: text("base_colour"), roughness: real("roughness"), metalness: real("metalness"),
  extrasJson: text("extras_json"), realSizeM: real("real_size_m"),
  mapsAssetId: text("maps_asset_id").references(() => assets.id),
  sortOrder: integer("sort_order").notNull().default(0), status: status(),
}, (t) => ({ uq: uniqueIndex("materials_source_no_uq").on(t.sourceNo) }));

/* ---------- themes ---------- */
export const themes = sqliteTable("themes", {
  id: text("id").primaryKey(),                       // japandi | contemporary-luxury | lifestyle-music | … | neutral
  parentId: text("parent_id"),                       // lifestyle-* → "personalised-lifestyle"
  name: text("name").notNull(), tagline: text("tagline"),
  accentHex: text("accent_hex"), washHex: text("wash_hex"),
  lightingPreset: text("lighting_preset").notNull().default("daylight"),
  moodAssetId: text("mood_asset_id"), copyJson: text("copy_json"),
  status: status(), sortOrder: integer("sort_order").notNull().default(0),
});
export const themeItems = sqliteTable("theme_items", {
  themeId: text("theme_id").notNull().references(() => themes.id),
  roomId: text("room_id").notNull(), slotId: text("slot_id").notNull(),
  itemId: text("item_id").references(() => items.id), variantId: text("variant_id"),
  materialId: text("material_id"), surfaceId: text("surface_id"), tint: text("tint"),
  weight: integer("weight").notNull().default(0),    // ordering of recommended swaps
});

/* ---------- assets: the licence ledger ---------- */
export const assets = sqliteTable("assets", {
  id: text("id").primaryKey(),
  kind: text("kind", { enum: ["glb","ktx2","hdr","panorama","image","video","font"] }).notNull(),
  r2Key: text("r2_key").notNull(), bucket: text("bucket", { enum: ["assets","sources"] }).notNull(),
  bytes: integer("bytes").notNull(), sha256: text("sha256").notNull(),
  licence: text("licence").notNull(),                // CC0 | CC-BY | commissioned | studio-owned | purchased | other
  sourceUrl: text("source_url"), author: text("author"),
  commercialUseOk: integer("commercial_use_ok", { mode: "boolean" }).notNull().default(false),
  attributionRequired: integer("attribution_required", { mode: "boolean" }).notNull().default(false),
  attributionText: text("attribution_text"), evidenceKey: text("evidence_key"),   // private proof (invoice, licence page PDF)
  validatorReport: text("validator_report"),         // JSON: size, tris, dims, naming, passes
  verifiedBy: text("verified_by"), verifiedAt: text("verified_at"),
  createdAt: ts("created_at"),
}, (t) => ({ uq: uniqueIndex("assets_key_uq").on(t.bucket, t.r2Key) }));

/* ---------- designs ---------- */
export const designs = sqliteTable("designs", {
  id: text("id").primaryKey(),                       // 20-char Crockford base32
  roomId: text("room_id").notNull(), roomVersion: integer("room_version").notNull(),
  themeId: text("theme_id").notNull(), mode: text("mode", { enum: ["owner","renter"] }).notNull(),
  stateJson: text("state_json").notNull(),           // DesignState (Zod-validated), ≤ 16 KB
  editTokenHash: text("edit_token_hash").notNull(),  // sha-256; token shown once
  ownerUserId: text("owner_user_id"),                // P2 claim
  title: text("title"), createdAt: ts("created_at"), updatedAt: ts("updated_at"), lastViewedAt: text("last_viewed_at"),
  expiresAt: text("expires_at"),                     // anonymous designs without an enquiry (retention Q23)
  ipHash: text("ip_hash"),
}, (t) => ({ byRoom: index("designs_room_idx").on(t.roomId, t.themeId, t.createdAt) }));
export const designSnapshots = sqliteTable("design_snapshots", {
  id: text("id").primaryKey(), designId: text("design_id").notNull().references(() => designs.id),
  viewpointId: text("viewpoint_id").notNull(), r2Key: text("r2_key").notNull(), width: integer("width"), height: integer("height"),
});

/* ---------- enquiries (append-only; personal data) ---------- */
export const enquiries = sqliteTable("enquiries", {
  id: text("id").primaryKey(),
  designId: text("design_id").references(() => designs.id),
  name: text("name").notNull(), email: text("email").notNull(), phone: text("phone"), whatsappOk: integer("whatsapp_ok", { mode: "boolean" }),
  propertyType: text("property_type"), ownership: text("ownership", { enum: ["own","rent","unsure"] }),
  city: text("city"), service: text("service"), message: text("message").notNull(), preferredTime: text("preferred_time"),
  lifestyleText: text("lifestyle_text"), source: text("source"), consentAt: text("consent_at").notNull(),
  emailStatus: text("email_status", { enum: ["pending","sent","failed"] }).notNull().default("pending"),
  status: text("status", { enum: ["new","contacted","booked","proposal","won","closed"] }).notNull().default("new"),
  internalNotes: text("internal_notes"), ipHash: text("ip_hash"), createdAt: ts("created_at"), handledAt: text("handled_at"),
}, (t) => ({ byStatus: index("enq_status_idx").on(t.status, t.createdAt) }));
export const bookings = sqliteTable("bookings", {                    // P2
  id: text("id").primaryKey(), enquiryId: text("enquiry_id").notNull().references(() => enquiries.id),
  requestedStart: text("requested_start").notNull(), tz: text("tz").notNull(), status: text("status", { enum: ["requested","confirmed","proposed","declined"] }).notNull(),
});

/* ---------- accounts (P2) ---------- */
export const users = sqliteTable("users", { id: text("id").primaryKey(), email: text("email").notNull(), createdAt: ts("created_at"), disabledAt: text("disabled_at") }, (t) => ({ uq: uniqueIndex("users_email_uq").on(t.email) }));

/* ---------- content (P2) ---------- */
export const projects = sqliteTable("projects", { id: text("id").primaryKey(), slug: text("slug").notNull(), title: text("title").notNull(), roomType: text("room_type"), propertyType: text("property_type"), style: text("style"), location: text("location"), summary: text("summary"), bodyMd: text("body_md"), coverMediaId: text("cover_media_id"), roomId: text("room_id"), status: status(), publishedAt: text("published_at") });
export const projectMedia = sqliteTable("project_media", { id: text("id").primaryKey(), projectId: text("project_id").notNull().references(() => projects.id), kind: text("kind", { enum: ["photo","render","before","after"] }).notNull(), r2Key: text("r2_key").notNull(), width: integer("width").notNull(), height: integer("height").notNull(), alt: text("alt").notNull(), thumbhash: text("thumbhash"), sortOrder: integer("sort_order").notNull().default(0) });
export const posts = sqliteTable("posts", { id: text("id").primaryKey(), slug: text("slug").notNull(), title: text("title").notNull(), excerpt: text("excerpt"), bodyMd: text("body_md").notNull(), coverMediaId: text("cover_media_id"), tags: text("tags"), status: status(), publishedAt: text("published_at") });
export const faqs = sqliteTable("faqs", { id: text("id").primaryKey(), question: text("question").notNull(), answer: text("answer").notNull(), sortOrder: integer("sort_order").notNull().default(0), status: status() });
export const pagesContent = sqliteTable("pages_content", { key: text("key").primaryKey(), valueMd: text("value_md").notNull(), updatedAt: ts("updated_at") });

export const siteSettings = sqliteTable("site_settings", {
  id: integer("id").primaryKey(),                    // always 1
  ownerName: text("owner_name"), contactEmail: text("contact_email"), phoneDisplay: text("phone_display"),
  whatsappE164: text("whatsapp_e164"), address: text("address"), mapsPlaceId: text("maps_place_id"),
  instagramUrl: text("instagram_url"), facebookUrl: text("facebook_url"), tiktokUrl: text("tiktok_url"), pinterestUrl: text("pinterest_url"), linkedinUrl: text("linkedin_url"), xUrl: text("x_url"),
  showPortfolio: integer("show_portfolio", { mode: "boolean" }).notNull().default(false),
  showJournal: integer("show_journal", { mode: "boolean" }).notNull().default(false),
  showShop: integer("show_shop", { mode: "boolean" }).notNull().default(false),
  acceptDesigns: integer("accept_designs", { mode: "boolean" }).notNull().default(true),   // abuse kill-switch
  accountsEnabled: integer("accounts_enabled", { mode: "boolean" }).notNull().default(false),
  consentText: text("consent_text"), designRetentionDays: integer("design_retention_days"),
  updatedAt: ts("updated_at"),
});
export const adminAudit = sqliteTable("admin_audit", { id: text("id").primaryKey(), actorEmail: text("actor_email").notNull(), action: text("action").notNull(), entityId: text("entity_id"), meta: text("meta"), createdAt: ts("created_at") });
export const events = sqliteTable("events", { id: text("id").primaryKey(), name: text("name").notNull(), designId: text("design_id"), propsJson: text("props_json"), createdAt: ts("created_at") });   // optional server-side funnel mirror, no personal data
```

## 3. Catalogue import (`lib/db/import-library.ts`)

Input: the client's **`AUREVE-Decor-Furnishing-Library.xlsx`** (sheets *Item Library*, *Materials & Finishes*) plus `data/items.seed.json` and `data/materials.seed.json` (our proposals).

1. Parse with a schema (header names asserted; unknown sheets ignored). **Expected counts: 1,164 items, 30 categories, 141 materials, 10 material groups.** A count mismatch fails the import and prints a diff.
2. For each workbook row: `id = itm_<No>`, `slug = <category-slug>/<item-slug>` (**frozen on first import, never regenerated**), `source_no = No`, client fields copied verbatim.
3. Merge our proposals **only into columns still holding the proposed value or null**; never overwrite a value an admin edited (`updated_by` in `admin_audit`).
4. Read the workbook's **`Your decision`** column (Keep / Remove / Later): `remove` → `status=hidden`, `later` → stays `draft`; blank → "we decide".
5. **Status on import:** everything `draft`. Publishing needs: model asset **validated**, licence verified, dimensions present, `reversibility` set, and the item being in a published room wave.
6. Re-imports are **additive and diffed**: new rows are added, changed client text is flagged for review, removed rows are hidden not deleted.
7. Report: rows per wave, per reversibility, per flag, rows missing `family`/`dims`, orphan categories.

**Seed size:** ~600 KB JSON for items, ~40 KB for materials; imported through a batched D1 transaction (≤ 100 rows per statement batch).

## 4. Invariants (enforced in code, covered by unit tests)

1. An item is `published` only if: `reversibility` set, `modelAssetId` set (unless `buildType` is texture/plane with its own assets), asset `verifiedAt` not null, `commercialUseOk` true, dims within ±3% of the GLB bounding box, and its wave's room is published.
2. A material is `published` only if its maps asset is verified (tints need none) and its group is valid.
3. A design's `stateJson` validates against `DesignState` **and** the catalogue (ids exist and are published, slot/part/surface rules respected, renter mode excludes `permanent`).
4. A theme is `published` only if every referenced item/material is published, the contrast checks pass (UI 3:1, text 4.5:1), and the default fill produces a valid design.
5. `rooms.status = published` requires a published `room_version` whose manifest passes the scene-graph validator.
6. `designs.id` and `edit_token` come from a CSPRNG; the token is stored only as a hash.
7. `enquiries` are append-only except `status`, `internal_notes`, `emailStatus`, `handledAt`.
8. Runtime assets are immutable; replacing creates a new row and key; old keys are deleted only after dependants are repointed.
9. `site_settings` has exactly one row (`id=1`).
10. Anonymous designs with no enquiry expire at `expires_at` (cron).

## 5. Zod schemas (`lib/validators/*`)

`DesignState` is in ARCHITECTURE §4.1. Others:

```ts
export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(200),
  phone: z.string().trim().max(30).optional(), whatsappOk: z.boolean().optional(),
  propertyType: z.enum(["apartment","house","villa","office","shop","other"]).optional(),
  ownership: z.enum(["own","rent","unsure"]).optional(), city: z.string().trim().max(80).optional(),
  service: z.string().trim().max(80).optional(), message: z.string().trim().min(10).max(4000),
  preferredTime: z.string().max(80).optional(), lifestyleText: z.string().trim().max(280).optional(),
  designId: z.string().regex(/^[0-9A-HJKMNP-TV-Z]{20}$/).optional(),
  consent: z.literal(true), website: z.string().max(0).optional(), turnstileToken: z.string().min(1),
});
export const itemUpdateSchema = z.object({
  description: z.string().trim().max(500).nullable().optional(),
  reversibility: z.enum(["removable","landlord-approval","permanent"]).optional(),
  themeTags: z.array(z.enum(["japandi","luxury","music","travel","film","art"])).optional(),
  status: z.enum(["draft","published","hidden"]).optional(), familyId: z.string().nullable().optional(),
});
export const publishItemGuard = z.object({ reversibility: z.string().min(1), modelAssetId: z.string().min(1), verifiedAt: z.string().min(1), commercialUseOk: z.literal(true) });
export const themeSchema = z.object({ name: z.string().min(2).max(60), tagline: z.string().max(120).optional(),
  accentHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(), lightingPreset: z.enum(["daylight","golden","evening","night"]) });
export const designCreateSchema = z.object({ state: DesignState, title: z.string().max(80).optional() });
```

## 6. DTOs

```ts
export type CatalogueItemDTO = { id: string; name: string; category: string; changeText: string; slotClass: string; reversibility: "removable"|"landlord-approval"|"permanent";
  dimsM?: {w:number;d:number;h:number}; glb: string|null; bytes: number; variants: VariantDTO[]; parts: PartDTO[]; themeFit: string[]; description?: string; };
export type DesignDTO = { id: string; state: DesignState; snapshots: {viewpointId:string;url:string}[]; roomVersion: number };
```
Public DTOs **never** include licence evidence, `sourceUrl`, internal notes, flags, `clientDecision`, `ipHash` or hidden/draft rows.

## 7. Seed

- **Production:** `site_settings(id=1)` with toggles false; the **catalogue import** (all 1,164 items and 141 materials as `draft`/`hidden` per client decisions); themes: Neutral published once the spike passes, others draft.
- **Development:** a greybox room, 12 flat-colour placeholder items labelled `[PLACEHOLDER]`; refused in production.

## 8. Migrations

`drizzle-kit generate` → SQL in `/drizzle` → `wrangler d1 migrations apply`. Forward-only; destructive changes use add → backfill → drop. Local dev uses `--local`. Catalogue imports are **not** migrations (they are idempotent scripts).

## 9. Backups and retention

D1 Time Travel + weekly Cron export of `items`, `materials`, `themes`, `theme_items`, `assets`, `projects`, `posts`, `faqs`, `site_settings` (and `enquiries`, encrypted) to private R2 `backups/`. Source files and licence evidence live in the private `aureve-sources` bucket with versioning. Retention: anonymous designs `[PLACEHOLDER: 12 months]`; enquiries per the privacy notice; events 13 months aggregated. Restore runbook in [DEPLOYMENT.md](./DEPLOYMENT.md) §9.
