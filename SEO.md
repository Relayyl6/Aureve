# SEO.md: Visibility Plan

Auréve needs to be **found by people planning a home or commercial interior in Abuja and by diaspora Nigerians planning one back home**, and shared as a link that looks as good as the work. A 3D canvas is invisible to search engines: the plan is to make the *site around it* rich, fast and unambiguous.
Related: [PAGES.md](./PAGES.md) §16 · [CONTENT.md](./CONTENT.md) · [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md) · [BRAND-ASSETS.md](./BRAND-ASSETS.md)

---

## 1. Targets (honest expectations)

| Intent | Examples (to validate with search-volume tools) |
|--------|-----------------------------------------------|
| Brand | "Auréve", "Aureve Studio", "Aureve interiors Abuja" (note: users type the ASCII spelling) |
| Local service | "interior designer Abuja", "interior design Abuja", "living room design Abuja", "apartment interior Abuja", "office interior Abuja" |
| Diaspora | "interior designer for Nigeria from abroad", "furnish my house in Abuja remotely" |
| Tool | "design my living room online", "3D room visualiser", "see my room in different colours" |
| Inspiration | Journal topics: Japandi living room, luxury interiors, renter-friendly makeovers in Nigeria |

Ranking depends heavily on off-site signals (Google Business Profile, links, Instagram, reviews). The site's job is to be crawlable, fast and rich; the configurator is the **link magnet** (shareable designs, press-worthy tool).

## 2. Brand-name and accent handling

- Visible brand **AURÉVE / Auréve**; domain and handles **`aureve`**.
- Use `<title>`/`<h1>`/JSON-LD `name: "Auréve Studio"` and `alternateName: ["Aureve Studio", "Aureve Interiors", "Auréve Interiors"]` so the ASCII queries resolve.
- Mention "Abuja, Nigeria" in the first paragraph of Home, About, Services and Contact.
- `<html lang="en-NG">`.

## 3. Metadata (Next.js Metadata API)

- `metadataBase = NEXT_PUBLIC_SITE_URL`; canonical per page; `title.template = "%s | Auréve"`.
- Unique `<title>` (≤ 60 chars) and `description` (≤ 155) per route (PAGES §16).
- `openGraph` + `twitter: summary_large_image`; **dynamic OG image** per portfolio project and per **shared design** (`/d/[id]/opengraph-image`: burgundy A1 field + the design snapshot + wordmark, no personal data) and a default brand OG image 1200×630.
- `robots`: index public routes; **noindex** `/d/*`, `/account`, `/admin`, `/api`.
- Theme colour burgundy `#4A0E1E`; manifest; favicons from the monogram redraw (SVG + 32 px + 180 px).

## 4. Structured data (`lib/seo/jsonld.ts`)

```jsonc
// Home (once)
{
  "@context": "https://schema.org",
  "@type": ["ProfessionalService", "HomeAndConstructionBusiness"],   // closest LocalBusiness subtypes; verify current schema.org types
  "name": "Auréve Studio",
  "alternateName": ["Aureve Studio", "Aureve Interiors"],
  "description": "Boutique interior design and spatial styling studio in Abuja, Nigeria, with an interactive 3D room visualiser.",
  "url": "https://<domain>",
  "image": "https://<domain>/opengraph-image",
  "slogan": "The Art of Living Beautifully.",
  "address": { "@type": "PostalAddress", "addressLocality": "Abuja", "addressCountry": "NG" },
  "areaServed": ["Abuja", "Nigeria"],
  "knowsAbout": ["interior design", "space planning", "3D visualisation", "property staging", "furniture sourcing"]
}
```
- **Add `telephone`, `email`, street address, `geo`, `openingHours`, `priceRange`, `sameAs` only when the client supplies them.** Never invent.
- `/visualise`: `WebApplication` (`applicationCategory: "DesignApplication"`, `operatingSystem: "Any"`, `offers` omitted unless priced).
- `/services`: `Service` items from the seven services. `/faqs`: `FAQPage` from published Q&As. `/process`: `HowTo`. `/journal/*`: `Article`. `/portfolio/*`: `CreativeWork` + `ImageObject[]` with `creator`/`copyrightHolder`. `BreadcrumbList` on nested pages.
- Validate JSON-LD well-formedness in CI; run Rich Results Test manually pre-launch.

## 5. Making an interactive tool discoverable

| Problem | Solution |
|---------|----------|
| Canvas content is not text | `/visualise` has real HTML copy: what the tool is, the four themes (names, one-liners, mood images with alt), the 5 viewpoints, "how it works", FAQ snippets, and a **crawlable catalogue summary** (categories and counts, e.g. "choose from sofas, curtains, rugs, lighting…") |
| Nothing for crawlers to index inside the room | A server-rendered **"Explore the Japandi living room"** page per theme (`/visualise/japandi` etc., P2) with the theme's palette, materials and curated item list as text + the hero snapshot |
| Item-level searches ("velvet curtains Abuja") | P2/P3 **collection pages** (`/shop/...` or `/collections/...`) generated from the catalogue once items have descriptions and prices |
| Shared designs are infinite thin pages | **noindex** `/d/*`; the *share preview* (OG image) is the SEO-adjacent asset, driving social traffic |
| Slow-JS risk | The marketing HTML renders without the 3D bundle (AGENTS rule 11) |

## 6. Image and video SEO

- Real `<img>` via `next/image` with `alt` (portfolio images require alt to publish), `sizes`, explicit dimensions. Descriptive filenames in R2 keys where possible.
- Image sitemap entries for portfolio and theme mood images. Do not block `assets.<domain>` in robots.
- LCP image (Home hero still) is never lazy and never waits on JS.
- Lighting-change loop video: `<video muted playsinline preload="none">` with a poster; captions not needed (no speech); provide a text alternative.

## 7. Sitemaps, robots, redirects

- `app/sitemap.ts`: `/`, `/visualise`, theme explainer pages, `/contact`, and (as built) `/about`, `/services`, `/process`, `/faqs`, `/portfolio(/[slug])`, `/journal(/[slug])`; `lastModified` from DB.
- `app/robots.ts`: allow public routes; disallow `/admin`, `/api`, `/d/`, `/account`; point to sitemap.
- Redirects: `www` ↔ apex (one canonical host); trailing-slash normalised; `/interiors`, `/studio` → `/`; the `é` slug `/auréve` → `/` (301).

## 8. Information architecture for SEO

- One `<h1>` per page. Home H1 = "We design the feeling of home." with an immediately following sentence containing "interior design studio in Abuja".
- Services each get an anchor and, in P2, a page `/services/[slug]` when the client supplies enough copy (≥ 150 words each).
- Journal clusters (client to confirm): *Living-room ideas · Renter-friendly makeovers · Colour and light · Furnishing from abroad · Heritage and craft*. Internal links from posts to `/visualise` ("try this palette in the room") and to the matching theme explainer.
- Breadcrumbs on nested pages; footer repeats the main links.

## 9. Performance as SEO

Mobile Core Web Vitals targets: **LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.05** on marketing pages (ACCESSIBILITY-PERFORMANCE §1.1). The configurator route is measured separately and never counts against Home.

## 10. Analytics (feedback loop for the client)

- Cloudflare Web Analytics (cookieless) or Plausible.
- Funnel events (no PII): `visualise_click` → `theme_selected` → `room_ready` → `first_change` → `changes≥5` → `design_saved` → `design_shared` → `consult_requested` → `whatsapp_clicked`; plus `journal_to_visualise`.
- Search Console + Bing Webmaster verified via DNS.
- Monthly summary template (DEPLOYMENT §8) includes the funnel and the top themes/items chosen.

## 11. Off-site visibility checklist (hand to the client)

1. **Google Business Profile** (service-area or studio): category *Interior designer*, photos, services, link to `/visualise`.
2. **Instagram:** bio link → site; reels of the lighting-change loop and before/after; consistent handle `aureve`. Use shared-design links in stories ("design your room with us").
3. **WhatsApp Business** profile with catalogue links.
4. **Pinterest** boards per theme linking to theme pages.
5. Directories and local listings; Nigerian property, wedding and lifestyle blogs; interior-design associations.
6. **Reviews** (with client consent) for Google and, later, the site.
7. **Diaspora channels:** community groups, relocation and property-investor networks, with a "design remotely" landing section.
8. PR angle: *first interactive 3D room designer for Nigerian homes*: pitch to design and tech press once Phase 2 is live (claim only if true and verified).

## 12. Acceptance

- [ ] Every public route has unique title/description/canonical; a test crawls the sitemap
- [ ] JSON-LD parses; no empty or invented fields; `alternateName` includes the ASCII spellings
- [ ] `/visualise` HTML contains the descriptive copy and theme list without executing JS
- [ ] `/d/*`, `/account`, `/admin`, `/api` are `noindex`/disallowed
- [ ] Dynamic OG image renders for Home, a project and a shared design (no personal data)
- [ ] Lighthouse SEO = 100 on Home, Visualise, Contact, About, Services
- [ ] Image sitemap lists portfolio and mood images with alt
