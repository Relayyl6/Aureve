import { sqliteTable, text, integer, real, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const ts = (n: string) => text(n).notNull().default(sql`CURRENT_TIMESTAMP`);
const status = (n = "status") =>
  text(n, { enum: ["draft", "published", "hidden"] })
    .notNull()
    .default("draft");
const reversibility = text("reversibility", {
  enum: ["removable", "landlord-approval", "permanent"],
});

/* ---------- rooms ---------- */
export const rooms = sqliteTable("rooms", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  roomType: text("room_type").notNull(),
  wave: text("wave"),
  status: status(),
  createdAt: ts("created_at"),
});

export const roomVersions = sqliteTable(
  "room_versions",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => rooms.id),
    version: integer("version").notNull(),
    manifestJson: text("manifest_json").notNull(),
    shellAssetId: text("shell_asset_id"),
    panoramaAssetId: text("panorama_asset_id"),
    status: status(),
    publishedAt: text("published_at"),
  },
  (t) => [uniqueIndex("room_version_uq").on(t.roomId, t.version)],
);

/* ---------- catalogue (seeded from the client's workbook) ---------- */
export const families = sqliteTable("families", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
});

export const assets = sqliteTable(
  "assets",
  {
    id: text("id").primaryKey(),
    kind: text("kind", {
      enum: ["glb", "ktx2", "hdr", "panorama", "image", "video", "font"],
    }).notNull(),
    r2Key: text("r2_key").notNull(),
    bucket: text("bucket", { enum: ["assets", "sources"] }).notNull(),
    bytes: integer("bytes").notNull(),
    sha256: text("sha256").notNull(),
    licence: text("licence").notNull(),
    sourceUrl: text("source_url"),
    author: text("author"),
    commercialUseOk: integer("commercial_use_ok", { mode: "boolean" }).notNull().default(false),
    attributionRequired: integer("attribution_required", { mode: "boolean" })
      .notNull()
      .default(false),
    attributionText: text("attribution_text"),
    evidenceKey: text("evidence_key"),
    validatorReport: text("validator_report"),
    verifiedBy: text("verified_by"),
    verifiedAt: text("verified_at"),
    createdAt: ts("created_at"),
  },
  (t) => [uniqueIndex("assets_key_uq").on(t.bucket, t.r2Key)],
);

export const items = sqliteTable(
  "items",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    sourceNo: integer("source_no").notNull(),
    category: text("category").notNull(),
    name: text("name").notNull(),
    changeText: text("change_text").notNull(),
    rooms: text("rooms").notNull(),
    buildType: text("build_type", {
      enum: ["3d-model", "soft-cloth", "texture-only", "model-light", "plane-image", "plane-texture"],
    }).notNull(),
    phase: integer("phase").notNull(),
    wave: text("wave").notNull(),
    slotClass: text("slot_class").notNull(),
    reversibility: reversibility.notNull(),
    familyId: text("family_id").references(() => families.id),
    budgetClass: text("budget_class").notNull(),
    themeTags: text("theme_tags").notNull().default("[]"),
    flags: text("flags").notNull().default("[]"),
    clientDecision: text("client_decision", { enum: ["keep", "remove", "later"] }),
    description: text("description"),
    dimsW: real("dims_w"),
    dimsD: real("dims_d"),
    dimsH: real("dims_h"),
    modelAssetId: text("model_asset_id").references(() => assets.id),
    status: status(),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
  },
  (t) => [
    uniqueIndex("items_source_no_uq").on(t.sourceNo),
    index("items_wave_idx").on(t.wave, t.status),
    index("items_slot_idx").on(t.slotClass, t.status),
  ],
);

export const itemVariants = sqliteTable("item_variants", {
  id: text("id").primaryKey(),
  itemId: text("item_id")
    .notNull()
    .references(() => items.id),
  label: text("label").notNull(),
  partsJson: text("parts_json").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  status: status(),
});

export const itemParts = sqliteTable("item_parts", {
  id: text("id").primaryKey(),
  itemId: text("item_id")
    .notNull()
    .references(() => items.id),
  partId: text("part_id").notNull(),
  label: text("label").notNull(),
  allowedMaterialGroups: text("allowed_material_groups").notNull(),
});

export const materials = sqliteTable(
  "materials",
  {
    id: text("id").primaryKey(),
    sourceNo: integer("source_no").notNull(),
    groupName: text("group_name").notNull(),
    name: text("name").notNull(),
    bestUsedOn: text("best_used_on").notNull(),
    themeFit: text("theme_fit").notNull(),
    kind: text("kind", { enum: ["pbr", "tint"] }).notNull(),
    baseColour: text("base_colour"),
    roughness: real("roughness"),
    metalness: real("metalness"),
    extrasJson: text("extras_json"),
    realSizeM: real("real_size_m"),
    mapsAssetId: text("maps_asset_id").references(() => assets.id),
    sortOrder: integer("sort_order").notNull().default(0),
    status: status(),
  },
  (t) => [uniqueIndex("materials_source_no_uq").on(t.sourceNo)],
);

/* ---------- themes ---------- */
export const themes = sqliteTable("themes", {
  id: text("id").primaryKey(),
  parentId: text("parent_id"),
  name: text("name").notNull(),
  tagline: text("tagline"),
  accentHex: text("accent_hex"),
  washHex: text("wash_hex"),
  lightingPreset: text("lighting_preset").notNull().default("daylight"),
  moodAssetId: text("mood_asset_id"),
  copyJson: text("copy_json"),
  status: status(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const themeItems = sqliteTable("theme_items", {
  themeId: text("theme_id")
    .notNull()
    .references(() => themes.id),
  roomId: text("room_id").notNull(),
  slotId: text("slot_id").notNull(),
  itemId: text("item_id").references(() => items.id),
  variantId: text("variant_id"),
  materialId: text("material_id"),
  surfaceId: text("surface_id"),
  tint: text("tint"),
  weight: integer("weight").notNull().default(0),
});

/* ---------- designs ---------- */
export const designs = sqliteTable(
  "designs",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id").notNull(),
    roomVersion: integer("room_version").notNull(),
    themeId: text("theme_id").notNull(),
    mode: text("mode", { enum: ["owner", "renter"] }).notNull(),
    stateJson: text("state_json").notNull(),
    editTokenHash: text("edit_token_hash").notNull(),
    ownerUserId: text("owner_user_id"),
    title: text("title"),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
    lastViewedAt: text("last_viewed_at"),
    expiresAt: text("expires_at"),
    ipHash: text("ip_hash"),
  },
  (t) => [index("designs_room_idx").on(t.roomId, t.themeId, t.createdAt)],
);

export const designSnapshots = sqliteTable("design_snapshots", {
  id: text("id").primaryKey(),
  designId: text("design_id")
    .notNull()
    .references(() => designs.id),
  viewpointId: text("viewpoint_id").notNull(),
  r2Key: text("r2_key").notNull(),
  width: integer("width"),
  height: integer("height"),
});

/* ---------- enquiries (append-only; personal data) ---------- */
export const enquiries = sqliteTable(
  "enquiries",
  {
    id: text("id").primaryKey(),
    designId: text("design_id").references(() => designs.id),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    whatsappOk: integer("whatsapp_ok", { mode: "boolean" }),
    propertyType: text("property_type"),
    ownership: text("ownership", { enum: ["own", "rent", "unsure"] }),
    city: text("city"),
    service: text("service"),
    message: text("message").notNull(),
    preferredTime: text("preferred_time"),
    lifestyleText: text("lifestyle_text"),
    source: text("source"),
    consentAt: text("consent_at").notNull(),
    emailStatus: text("email_status", { enum: ["pending", "sent", "failed"] })
      .notNull()
      .default("pending"),
    status: text("status", { enum: ["new", "contacted", "booked", "proposal", "won", "closed"] })
      .notNull()
      .default("new"),
    internalNotes: text("internal_notes"),
    ipHash: text("ip_hash"),
    createdAt: ts("created_at"),
    handledAt: text("handled_at"),
  },
  (t) => [index("enq_status_idx").on(t.status, t.createdAt)],
);

export const bookings = sqliteTable("bookings", {
  id: text("id").primaryKey(),
  enquiryId: text("enquiry_id")
    .notNull()
    .references(() => enquiries.id),
  requestedStart: text("requested_start").notNull(),
  tz: text("tz").notNull(),
  status: text("status", { enum: ["requested", "confirmed", "proposed", "declined"] }).notNull(),
});

/* ---------- accounts (P2) ---------- */
export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    email: text("email").notNull(),
    createdAt: ts("created_at"),
    disabledAt: text("disabled_at"),
  },
  (t) => [uniqueIndex("users_email_uq").on(t.email)],
);

/* ---------- content (P2) ---------- */
export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  roomType: text("room_type"),
  propertyType: text("property_type"),
  style: text("style"),
  location: text("location"),
  summary: text("summary"),
  bodyMd: text("body_md"),
  coverMediaId: text("cover_media_id"),
  roomId: text("room_id"),
  status: status(),
  publishedAt: text("published_at"),
});

export const projectMedia = sqliteTable("project_media", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id),
  kind: text("kind", { enum: ["photo", "render", "before", "after"] }).notNull(),
  r2Key: text("r2_key").notNull(),
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  alt: text("alt").notNull(),
  thumbhash: text("thumbhash"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull(),
  title: text("title").notNull(),
  excerpt: text("excerpt"),
  bodyMd: text("body_md").notNull(),
  coverMediaId: text("cover_media_id"),
  tags: text("tags"),
  status: status(),
  publishedAt: text("published_at"),
});

export const faqs = sqliteTable("faqs", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  status: status(),
});

export const pagesContent = sqliteTable("pages_content", {
  key: text("key").primaryKey(),
  valueMd: text("value_md").notNull(),
  updatedAt: ts("updated_at"),
});

export const siteSettings = sqliteTable("site_settings", {
  id: integer("id").primaryKey(),
  ownerName: text("owner_name"),
  contactEmail: text("contact_email"),
  phoneDisplay: text("phone_display"),
  whatsappE164: text("whatsapp_e164"),
  address: text("address"),
  mapsPlaceId: text("maps_place_id"),
  instagramUrl: text("instagram_url"),
  facebookUrl: text("facebook_url"),
  tiktokUrl: text("tiktok_url"),
  pinterestUrl: text("pinterest_url"),
  linkedinUrl: text("linkedin_url"),
  xUrl: text("x_url"),
  showPortfolio: integer("show_portfolio", { mode: "boolean" }).notNull().default(false),
  showJournal: integer("show_journal", { mode: "boolean" }).notNull().default(false),
  showShop: integer("show_shop", { mode: "boolean" }).notNull().default(false),
  acceptDesigns: integer("accept_designs", { mode: "boolean" }).notNull().default(true),
  accountsEnabled: integer("accounts_enabled", { mode: "boolean" }).notNull().default(false),
  consentText: text("consent_text"),
  designRetentionDays: integer("design_retention_days"),
  updatedAt: ts("updated_at"),
});

export const adminAudit = sqliteTable("admin_audit", {
  id: text("id").primaryKey(),
  actorEmail: text("actor_email").notNull(),
  action: text("action").notNull(),
  entityId: text("entity_id"),
  meta: text("meta"),
  createdAt: ts("created_at"),
});

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  designId: text("design_id"),
  propsJson: text("props_json"),
  createdAt: ts("created_at"),
});
