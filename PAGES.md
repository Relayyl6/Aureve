# PAGES.md: Sitemap & Page Specifications

Visual detail: [DESIGN.md](./DESIGN.md) §6 · Motion: [MOTION.md](./MOTION.md) §6-7 · Components: [COMPONENTS.md](./COMPONENTS.md) · Data: [DATA-MODEL.md](./DATA-MODEL.md) · Copy: [CONTENT.md](./CONTENT.md)

---

## 1. Sitemap

```
/                      Home                                   (P1)
/visualise             Configurator (theme → own/rent → room)  (P1)
/d/[id]                Shared design (view, "Make this yours")  (P1)
/contact               Book a Design Consultation              (P1; booking P2)
/privacy  /terms       Legal                                    (P1)
/about                 About Us                                 (P2)
/services              Services                                 (P2)
/portfolio             Portfolio, /portfolio/[slug]             (P2; 3D link P3)
/process               Our Process                              (P2)
/journal               Journal, /journal/[slug]                 (P2)
/faqs                  FAQs                                     (P2)
/shop                  Shop / Collections                       (P3, hidden until built)
/account               Saved designs                            (P2)
/admin/**              Studio dashboard (noindex)               (see ADMIN.md)
/sitemap.xml /robots.txt /manifest.webmanifest /opengraph-image (dynamic) /d/[id]/opengraph-image
```
Navigation: **P1** `Home · Visualise · Contact`; **P2** `Home · Visualise · Services · Portfolio · About · Journal · Contact`; Shop appears in **P3**. A nav item for an unbuilt page is **hidden, not "coming soon"**. Primary CTA persists: `Visualise your space →`.

Rendering: marketing pages are **static + tag-revalidated**; `/visualise` is a static shell with the 3D chunk lazy-loaded; `/d/[id]` dynamic with short edge cache; admin and API dynamic ([ARCHITECTURE.md](./ARCHITECTURE.md) §10).

---

## 2. Home `/`

| | |
|--|--|
| Goal | Establish the brand, make the promise ("experience your space"), get the visitor into the room in one tap |
| Pattern | **Gallery of Rooms hero (pre-rendered loop, R1)** with arch window and theme plates → how it works → themes → live lighting loop → services teaser (P2) → portfolio strip (hidden until real) → footer CTA |
| Primary CTA | **Visualise your space** → theme picker (`/visualise`) |
| Secondary CTA | **Request a design consultation** → `/contact` |
| Data | `site_settings`, published themes (names, mood images), published projects (P2) |
| 3D | **None.** The hero is a pre-rendered still/loop; no `three` import (AGENTS rule 11) |
| SEO | `<h1>` = "We design the feeling of home."; `ProfessionalService`/`InteriorDesigner` JSON-LD ([SEO.md](./SEO.md)) |

**States:** no published themes → Home shows hero + How it works + CTA only (themes block hidden). Save-Data/slow link → still hero, no loop, 3D chunk not prefetched.

## 3. Visualise `/visualise`

| | |
|--|--|
| Goal | Let a visitor experience and change a real-feeling room, then act |
| Flow | **Theme via the Gallery of Rooms** (live WebGL on T1/T2, coverflow on T3; interests + "describe your own" under Personalised Lifestyle) → **Own or rent** → **Enter the room** (alcove fly-in → fade-to-dot → arch portal) → Exploring (pointer chip, fly-in to frame, placard) → **Your design drawer** → Save / Share / Consult |
| Data | `/api/catalogue?room=living-01` (published items, materials, themes), room pack manifest |
| Loading | Panorama ≤ 2.5 s; 3D interactive ≤ 12 s on 1.5 Mbps (ACCESSIBILITY-PERFORMANCE §1.2) |
| Deep links | `#theme=japandi` (plain hash only), `?room=living-01`; designs are opened via `/d/[id]` |
| Persistence | In-session `DesignState` (memory + `sessionStorage` backup); explicit **Save** creates `/d/[id]` |
| SEO | Indexable shell with descriptive text and a crawlable list of themes/rooms; the canvas is not content |
| a11y | Parallel **Room items** list (ACCESSIBILITY-PERFORMANCE §4.2); skip link to it |

**Panels:** Items · Style (walls/floor/ceiling) · Light · Save. **Toolbar:** undo, redo, reset, compare, theme, own/rent, lighter mode, help.

| State | Behaviour |
|-------|-----------|
| First visit | 3-step coach marks ("Drag to look · Tap anything · Save your design"), dismissible, remembered |
| Context lost / WebGL missing | Tier T3: panorama mode + consultation CTA (never blank) |
| Asset failure | Slot falls back to previous/default item with a quiet toast |
| Renter mode | Permanent pickers hidden; landlord tags on L-class |
| Offline mid-session | Keep working with cached assets; Save disabled with an honest message |
| Resume | Returning visitor sees "Continue your design?" from the edit-token-held draft |

## 4. Shared design `/d/[id]`

Read-only render of a saved design. CTA ladder: **Make this yours** (forks to a new design) → **Request a design consultation**. Shows theme, snapshot, item summary (BOM) and the colour disclaimer. `noindex`. OG image = the design's snapshot on a burgundy A1 field. Unknown id → 404; room version changed → migrated with a notice.

## 4b. Continue on your phone (QR hand-off, P1)
On desktop, the toolbar offers **Continue on your phone**: a modal (blur/dim) with a QR to the saved design URL; scanning opens `/d/[id]` on the phone. In P3 the same pattern carries **See it in your home** (AR at real size) for catalogue items.

## 5. Contact `/contact`

| | |
|--|--|
| Goal | One tap to the studio, with the design attached |
| Routes | (1) **Form**: server action → `enquiries` row **first** → Resend email to studio and acknowledgement to visitor; (2) **WhatsApp** `wa.me/<E164>?text=<prefill with design link>`; (3) **Email** `mailto:` |
| Fields | Name* · Email* · Phone/WhatsApp · Property type (apartment, house, villa, office, shop, other) · Own or rent · City · Message* · Preferred time (P2) · consent* |
| Design attachment | If `?design=<id>` present: card with snapshot, theme, item count; included in the email |
| Validation | Zod; honeypot; Turnstile (invisible); rate limit 5 / 10 min / IP |
| Success | Inline thanks + WhatsApp nudge; Failure: "Your design is saved"; fallbacks shown |
| Hidden | Address, phone, WhatsApp, Maps render only when set in settings (Q2) |
| P2 | Booking: slot request with time-zone display (visitor and Abuja) |

## 6. About `/about` (P2)
Editorial ivory. Story, philosophy ("We design the feeling of home."), approach, the studio's values, founder portrait (when supplied), pull quote. **No invented bio, team, awards or stats.** CTA → consultation.

## 7. Services `/services` (P2)
The seven services **verbatim** (CONTENT §1.1), each with an arch-window image (when supplied) and a "What you get" line from the client (Q17). Packages and prices appear only if the client supplies them (toggle). Property staging and short-let furnishing get their own anchored block. CTA per service → consultation with the service pre-selected.

## 8. Portfolio `/portfolio`, `/portfolio/[slug]` (P2; P3 adds 3D)
Filter by room, property type, style, location; card = arch image + title; project page = hero, before/after slider, gallery, "what we did" paragraph, items list. A project **cannot publish without real images and the client's confirmation**. P3: "Open this room in 3D".

## 9. Our Process `/process` (P2)
A vertical timeline of the studio's steps (from the client, Q18): e.g. consultation → concept → 2D/3D visualisation → sourcing → project management → handover (illustrative order only until the client confirms). Each step is an arch node; ends with the consultation CTA.

## 10. Journal `/journal`, `/journal/[slug]` (P2)
Tips, inspiration, design education. Markdown posts, cover, tags, reading time, related posts, share. `Article` JSON-LD. Empty → page hidden.

## 11. FAQs `/faqs` (P2)
Accordion; `FAQPage` JSON-LD from published Q&As; seeds from client (Q19). Suggested starter topics (not answers): how the 3D tool works, renting vs owning, pricing/process, timelines, delivery locations, diaspora clients.

## 12. Shop `/shop` (P3)
Hidden until products are priced and sourced. Product pages link to catalogue items; checkout (Paystack/Flutterwave) is a separate stage.

## 13. My designs `/account` (P2): the **Design Line**
Saved designs hang on the **Design Line** (R6) with a **Gallery | List** toggle; rename, duplicate, delete, share; **Compare** up to 5 designs side by side; claim anonymous designs by token. Magic-link or social sign-in via the auth provider. Empty state: "Nothing is on the line just now. Design a room and it will hang here."

## 13b. Search (`Ctrl/Cmd K`, P2)
Command palette over themes, items, materials and pages; also a header search field. Results jump into the configurator (select a slot / open a picker) or to a page.

## 14. Legal `/privacy`, `/terms`
Layout: huge display title, intro, **sticky numbered TOC with scroll-spy** beside long-form sections, hairline "Contact us" card (R17). Plain-language privacy notice: what the form and designs store, NDPA 2023, cookieless analytics, processors (Cloudflare, Resend, auth provider), retention `[PLACEHOLDER]`, contact for requests. Reviewed by the client's lawyer before launch (Q22).

## 15. Global states and utilities

| Item | Spec |
|------|------|
| 404 | Arch doorway "This room doesn't exist yet." + Home + Visualise |
| Error boundary | Friendly message, retry, WhatsApp/email link |
| Loading | Skeletons from palette colours; the panorama is the configurator's skeleton |
| Cookie banner | Not needed while only strictly necessary (auth/session) and cookieless analytics are used |
| Skip links | "Skip to content"; on `/visualise` also "Skip to the Room items list" |
| Reduced motion | MOTION.md §3 |
| Language | `lang="en-NG"` |

## 16. Route-level metadata matrix

| Route | Title template | Index? | JSON-LD |
|-------|---------------|--------|---------|
| `/` | `Auréve Studio | Interior Design & 3D Room Visualiser in Abuja` | ✅ | InteriorDesigner/ProfessionalService + WebSite |
| `/visualise` | `Design Your Room in 3D | Auréve` | ✅ | WebApplication |
| `/d/[id]` | `A Room Design | Auréve` | ❌ noindex | |
| `/contact` | `Book a Design Consultation | Auréve` | ✅ | ContactPage |
| `/about` · `/services` · `/process` · `/faqs` | `{Page} | Auréve Studio` | ✅ | AboutPage · Service[] · HowTo · FAQPage |
| `/portfolio(/slug)` | `{Project} | Portfolio | Auréve` | ✅ | CollectionPage · CreativeWork |
| `/journal(/slug)` | `{Post} | Journal | Auréve` | ✅ | Blog · Article |
| `/account`, `/admin/**`, `/api/**` | n/a | ❌ | |
