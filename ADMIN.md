# ADMIN.md: Studio Dashboard

The owner is a designer running a business, not a developer. The admin has one job: **turn visitors' designs into
clients and keep the catalogue and content current without calling a developer**. It is bigger than a photo-CRUD
admin because the brief asks for "content, rooms, products and enquiries", but it is staged so Phase 1 ships almost
nothing beyond enquiries and saved designs.

Related: [ARCHITECTURE.md](./ARCHITECTURE.md) §4 · [DECISIONS.md](./DECISIONS.md) D-05, D-09 · DATA-MODEL.md · SECURITY.md · DESIGN.md

---

## 1. Scope by phase

| Area | P1 | P2 | P3 | Notes |
|------|:--:|:--:|:--:|-------|
| **Enquiries** (consultation requests) with the attached 3D design | ✅ | ✅ | ✅ | The most important screen |
| **Saved designs** browser (read-only, with snapshots and BOM) | ✅ | ✅ | ✅ | |
| **Settings** (contact, WhatsApp, socials, availability text, toggles) | ✅ | ✅ | ✅ | |
| **Products / catalogue** (names, descriptions, status, family, reversibility, theme fit) | read-only | ✅ | ✅ | Models themselves are studio-delivered in P1-P2 |
| **Materials & finishes** | read-only | ✅ | ✅ | |
| **Themes** (presets from existing items/materials, copy, imagery) | – | ✅ | ✅ | D-09 |
| **Rooms** (status, viewpoints preview, version history; no modelling) | – | read-only | read-only | New rooms are studio work |
| **Portfolio** projects (before/after, filters) | – | ✅ | ✅ (3D link) | |
| **Journal**, **FAQs**, **Process/Services/About copy** | – | ✅ | ✅ | |
| **Bookings** (calendar of requested consultations) | – | ✅ | ✅ | |
| **Shop**: prices, stock, orders | – | – | ✅ | |
| **Model intake** (upload GLB → automatic validation → draft) | – | – | ✅ | Studio approves |
| **Users** (client accounts: view/disable) | – | ✅ | ✅ | |
| Analytics | link out | link out | link out | Use Cloudflare/Plausible UI; one funnel card in-app |

**Out of scope:** page builder, multi-user roles beyond owner + studio-developer, in-admin 3D modelling, email
campaigns, accounting, CRM beyond a light pipeline.

## 2. Access

- Route group `/admin/**`, **noindex**, disallowed in robots.
- Auth provider session required; `requireAdmin()` re-validates on **every** route handler and server action:
  signed in **and** email ∈ `ADMIN_ALLOWLIST` (owner's email, collected in CLIENT-QUESTIONNAIRE #1; **no default**).
- Two roles: `owner` (everything) and `studio` (developer/3D artist: Rooms, Model intake, asset review, no
  enquiry contact details unless the owner grants).
- Middleware gate is a convenience only; **server-side checks are the security boundary.**
- Session 7 days; sign-out always visible; optional second layer `[SUGGESTED]`: Cloudflare Access policy on `/admin*`.
- Enquiry data is personal data: admin views are not indexed, not cached, and contact fields are masked in audit logs.

## 3. Information architecture

```
/admin                         Today (enquiries needing action · new designs · quick stats)
  /admin/enquiries             Pipeline: New · Contacted · Consultation booked · Proposal · Won · Closed
  /admin/enquiries/[id]        Enquiry detail with 3D design viewer, BOM, snapshots, notes, WhatsApp button
  /admin/designs               Saved designs (filter: room, theme, owner/renter, date, has enquiry)
  /admin/catalogue             Items (filter by category/room/phase/status/reversibility/family)
  /admin/catalogue/[id]        Item editor
  /admin/materials             Materials & finishes
  /admin/themes                Theme packs
  /admin/rooms                 Rooms & versions (P2 read-only)
  /admin/portfolio             Projects
  /admin/journal   /admin/faqs /admin/pages
  /admin/bookings              (P2)
  /admin/settings              Contact · WhatsApp · socials · consultation availability · feature toggles
```
Persistent top bar: `Auréve admin` · `View site ↗` · `Sign out`. Mobile: bottom tab bar (Enquiries · Designs ·
Catalogue · Settings) with *More*.

## 4. Screens

### 4.1 Today
Cards: **Needs a reply** (enquiries older than 24 h not marked contacted), **New designs today**, **This week**: designs
saved → shared → consultations requested (the funnel), and a "top rooms/themes" strip. No charts that need explaining.

### 4.2 Enquiry detail (the money screen)
| Block | Content |
|-------|---------|
| Header | Name, status chip, received time, **email status** (`sent / failed`), source |
| Contact | Email (mailto), phone, **WhatsApp button** (prefilled: "Hello {name}, thank you for your Auréve design…"), preferred contact |
| Brief | Property type, owner/renter, location (city/area), timeline, budget band (if collected), message, Personalised Lifestyle free-text |
| **Design** | Embedded **read-only 3D viewer** (same engine, same room version) opening on the visitor's saved viewpoint; viewpoint tabs with the **snapshots**; **Open in 3D** full screen; **Download snapshots** (zip) |
| **BOM** | Items, variants, materials, finishes (names + source numbers from the library), grouped by room zone; copy/print; later: price sheet |
| Notes | Private internal notes, timeline of status changes |
| Actions | Move status, **Create a refined concept** (opens a duplicate design in studio mode, P2), mark handled |

### 4.3 Saved designs
Grid of snapshot tiles (theme chip, owner/renter chip, "has enquiry" dot). Read-only. Useful as market research:
"which theme, which sofa, which wall colour do people choose?"

### 4.4 Catalogue item editor (P2)
| Field | Control | Rules |
|-------|---------|-------|
| Name, description | text | Visible to visitors; ≤ 120 / ≤ 500 |
| Category, family, slot categories | selects | Read-only if model attached |
| Rooms | multi-select | |
| **Reversibility** | segmented: Removable · Check with landlord · Permanent | **Required to publish** (drives renter mode) |
| Theme fit | multi-select | |
| Variants | list of presets | Each variant must reference allowed materials |
| Status | Draft / Published / Hidden | **Publish blocked** unless: model attached **and validated**, licence record verified, dims present, reversibility set |
| Model | Read-only card: size, triangles, dims, validation report, licence badge | P3: **Upload GLB** (validator runs in the browser/CI) |
| Preview | Embedded viewer on a neutral stage; rotate and test materials | |

Library-sourced rows show provenance ("Row 17 of your spreadsheet"). Rows she marked *Remove* in the sheet stay
hidden; *Later* rows stay draft.

### 4.5 Materials & finishes (P2)
Swatch grid by group; edit name, description, allowed surfaces/parts, theme fit, reversibility, status. Textures are
studio-delivered; she can reorder swatches, hide any, feature any per theme.

### 4.6 Themes (P2)
Pick: name, one-line copy, palette (from approved colour families), default slot fill (choose from published items
and variants), default lighting preset, mood images, accent tokens. **A theme cannot publish** unless every
referenced item/material is published, it passes contrast checks (UI 3:1, text 4.5:1) and renders a valid design.
Live preview inside the viewer.

### 4.7 Portfolio / Journal / FAQs / Pages (P2)
Portfolio project: title, room, property type, style, location (optional), description, **before/after pairs** (images),
gallery, publish toggle; **a project with no real images cannot publish** (no placeholder projects, ever). Journal:
Markdown editor with preview, cover image, tags, SEO fields, schedule. FAQs: question/answer list with drag order.
Pages: editable copy blocks for About, Process, Services (verbatim list from brief by default).

### 4.8 Bookings (P2)
List and calendar of requested slots with accept/propose-another actions; sends the visitor a confirmation by email and
a prefilled WhatsApp message. Time zone aware (diaspora clients): show the visitor's and Abuja's times.

### 4.9 Settings
`contactEmail`, `whatsappE164`, `phone`, `address` (hidden if empty), `mapsPlaceId`, `instagramUrl`, other socials
(validated https), working hours text, consultation availability rules (P2), **consent text** for the enquiry form
(owner-editable within legal-review bounds), toggles: *Show portfolio / journal / shop / FAQ* (disabled until content
exists), *Accounts on/off* (P2), *Accept designs from visitors on/off* (kill switch for abuse).

## 5. UX rules for a non-technical owner

- Plain language: "Publish" / "Hide from site" / "Delete" (not "soft-delete"). Never show ULIDs or keys outside a
  collapsible "Details".
- Every destructive action is reversible for 30 days (Trash) and says so; bulk actions confirm the **count**.
- **She cannot break the site:** public pages degrade gracefully for any data state (empty catalogue, one theme,
  zero projects).
- "Live on site ✓" with a link after publish; **View on site** deep-links to the item/theme/post.
- Mobile-first: reply to an enquiry, open its design, and message the visitor on WhatsApp, all one-handed on a phone.
- Language of prompts and errors matches the brand voice: warm, clear, no jargon.
- Validation messages say **what to do**, not just what is wrong ("Add a licence record so this model can go live").

## 6. API surface

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/admin/enquiries` (+`/[id]`) | GET, PATCH | list, update status/notes | admin |
| `/api/admin/enquiries/[id]/snapshots.zip` | GET | download snapshots | admin |
| `/api/admin/designs` (+`/[id]`) | GET | browse saved designs | admin |
| `/api/admin/catalogue` (+`/[id]`) | GET, PATCH | item metadata (no model changes in P1-P2) | admin |
| `/api/admin/materials` (+`/[id]`) | GET, PATCH | | admin |
| `/api/admin/themes` (+`/[id]`) | CRUD | | admin |
| `/api/admin/assets/intake` | POST | (P3) presigned PUT for GLB + validation job | admin/studio |
| `/api/admin/assets/[id]/verify` | POST | studio marks licence verified | studio |
| `/api/admin/projects`, `/posts`, `/faqs`, `/pages` | CRUD | | admin |
| `/api/admin/bookings` | GET, PATCH | (P2) | admin |
| `/api/admin/settings` | PATCH | | admin |
| `/api/designs`, `/api/enquiries` | POST | **public**, Turnstile + rate limit | public |

All admin mutations: `requireAdmin()` → Zod parse → DB write → `admin_audit` → `revalidateTag(...)` → typed JSON result.
CSRF: same-site cookies + `Origin` check on mutations.

## 7. Audit and safety nets

- `admin_audit`: `enquiry.update`, `item.update|publish|hide`, `material.*`, `theme.*`, `project.*`, `post.*`,
  `settings.update`, `asset.verify`, `asset.intake`. Contact details masked.
- A **publish guard** shared with the public renderer: anything referencing an unpublished or unlicensed asset is
  invisible on the public site even if the DB row says published.
- D1 Time Travel + weekly JSON export of catalogue/themes/settings; R2 versioning on `aureve-sources`.
- Retention: designs without enquiries expire after `[PLACEHOLDER: N months]` (client decision); enquiries retained
  per the privacy notice.

## 8. Acceptance checklist

- [ ] Unauthenticated request to any `/api/admin/*` → 401; signed-in non-allowlisted user → 403.
- [ ] A visitor's consultation request appears within 5 s with snapshots, BOM and a working 3D viewer.
- [ ] Failed email still leaves the enquiry visible with `email_status = failed`.
- [ ] The owner can mark an enquiry contacted and open WhatsApp with a prefilled message from a phone.
- [ ] An item cannot be published without model, validated report, verified licence, dims and reversibility.
- [ ] A theme that fails contrast or references an unpublished item cannot be published.
- [ ] Renter mode hides every `permanent` item in the public configurator after an admin change (cache invalidates).
- [ ] A portfolio project with no images cannot be published.
- [ ] Admin works at 360 px width with no horizontal scroll.
- [ ] Axe reports zero serious/critical issues on every admin route.
