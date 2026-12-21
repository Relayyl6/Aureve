# CONTENT.md: Copy, Facts & Provenance

Every string the site shows, with its source. `lib/site-config.ts` and the seed files are generated from this document.
See [CLIENT-SPEC.md](./CLIENT-SPEC.md), [OPEN-QUESTIONS.md](./OPEN-QUESTIONS.md), [BRAND-ASSETS.md](./BRAND-ASSETS.md).

Legend: ✅ client's words · 🟡 suggested (editable in admin, shown to client for approval) · ⬜ placeholder.

---

## 1. Client's own words (verbatim source material)

### 1.1 Brand Identity and Product Development Brief (Product Brief v3, 3 Dec 2026)

- Company: **Auréve Studio**, a boutique interior design and spatial styling company in **Abuja, Nigeria**, working on residential and commercial projects.
- Philosophy: **"We design the feeling of home."**
- Core message: **"Your space. Your story. Your experience."**
- Brand voice: warm, confident, refined, thoughtful, welcoming.
- Experience goal: "People should experience their spaces, not just admire them." Open a 3D room, stand inside, point at curtains, walls, floor or furniture and change them; every choice updates instantly.
- Not "an ordinary furniture arrangement game": as close to visualising a real interior as possible (realistic dimensions, proportions, lighting, materials and textures).
- Closing action: **Save Your Design / Request a Design Consultation**; WhatsApp contact.
- Phase 1 (prototype): one living room, about 60 customisable items, themes, save/share, consultation, WhatsApp, Home + Contact.
- Planned website pages: Home, About Us, Services, Portfolio, Our Process, Journal, Contact/Book a Consultation, FAQs, Shop (Phase 3).
- Services list (verbatim): residential and commercial interior design; design consultations and packages; 2D and 3D visualisation; space planning and styling; furniture and décor sourcing; project management; property staging and short-let furnishing.

### 1.2 Design-assistant creative direction (see BRAND-ASSETS §2)

Regal · Architectural · Editorial. Parent brand suggestion **AURÉVE STUDIO**, interior identity **AURÉVE INTERIORS**. Tagline on the logo: **"The Art of Living Beautifully."**

### 1.3 Contact details supplied

**None.** No phone, WhatsApp, email, address, handle or domain has been supplied. All are `null` in config and hidden in the UI until provided (OPEN-QUESTIONS Q2-Q4).

---

## 2. Fixed facts → `lib/site-config.ts`

```ts
export const siteConfig = {
  brandDisplay: "AURÉVE",                          // [CLIENT] logo wordmark
  brandSentence: "Auréve",                          // [CLIENT-derived] sentence case
  companyName: "Auréve Studio",                     // [CLIENT] brief
  descriptor: "Interiors",                          // [CLIENT] logo; DECISIONS D-10 pending
  tagline: "The Art of Living Beautifully.",        // [CLIENT] logo
  coreMessage: "Your space. Your story. Your experience.", // [CLIENT]
  philosophy: "We design the feeling of home.",     // [CLIENT]
  city: "Abuja", country: "Nigeria",                // [CLIENT]
  slugBrand: "aureve",                              // [DEV] ASCII for domains and handles (D-10)
  ownerName: null,                                  // Q1
  email: null, phoneDisplay: null, whatsappE164: null, address: null, // Q2
  socials: { instagram: null, facebook: null, tiktok: null, pinterest: null, linkedin: null, x: null }, // Q3
  siteUrl: "[PLACEHOLDER: production domain]",      // Q4
  trademarkSymbol: false,                           // Q6: no ™/® until confirmed
} as const;
```

UI renders **nothing** for a null value (never a dead icon, never "contact us at undefined").

---

## 3. Site copy

### 3.1 Global

| Key | Copy | Status |
|-----|------|--------|
| `nav.items` | Home · Visualise · Services · Portfolio · Journal · About · Contact | 🟡 (P1 shows Home · Visualise · Contact; others appear as built) |
| `nav.cta` | Visualise your space → | 🟡 |
| `footer.cta` | Let's design the feeling of home. | 🟡 derived from the philosophy |
| `footer.legal` | © {year} Auréve Studio · Privacy | 🟡 |
| `colour.note` | Colours on screen vary. Physical samples are available at your consultation. | 🟡 |

### 3.2 Home

| Key | Copy | Status |
|-----|------|--------|
| `home.headline` | We design the feeling of home. | ✅ brief |
| `home.subline` | Your space. Your story. Your experience. | ✅ brief |
| `home.cta` | Visualise your space | 🟡 |
| `home.cta.secondary` | Request a design consultation | ✅ (brief phrase) |
| `home.tagline` | The Art of Living Beautifully. | ✅ logo |
| `home.how.title` | How it works | 🟡 |
| `home.how.steps` | 1 Choose your theme · 2 Step into the room · 3 Change anything you see · 4 Save it, share it, or send it to us | 🟡 |
| `home.proof` | **Hidden** until real projects/testimonials exist | ⬜ |

### 3.3 Visualise (configurator microcopy)

| Key | Copy | Status |
|-----|------|--------|
| `viz.intro.title` | Choose a theme to begin | 🟡 |
| `viz.own.title` | Do you own or rent your home? | 🟡 |
| `viz.own.own` / `viz.own.rent` | I own / I rent | 🟡 |
| `viz.own.note` | In rental mode we only show changes that won't need a builder. You can switch any time. | 🟡 |
| `viz.loading` | Preparing your room… | 🟡 |
| `viz.hint.look` | Drag to look around | 🟡 |
| `viz.hint.tap` | Tap anything to change it | 🟡 |
| `viz.panel.items` | Room items | 🟡 |
| `viz.light.daylight` / `golden` / `evening` / `night` | Daylight · Golden hour · Warm evening · Night | 🟡 ("warm evening light" is the client's phrase) |
| `viz.landlord` | Check with your landlord | 🟡 |
| `viz.permanent.hidden` | Some permanent options are hidden in rental mode. Switch to owner mode to see them. | 🟡 |
| `viz.save` / `share` / `consult` | Save your design · Share · Request a design consultation | ✅/🟡 |
| `viz.saved` | Saved. Your link is ready to share. | 🟡 |
| `viz.tier.lite` | We've switched to a lighter view so it stays smooth. | 🟡 |
| `viz.fail` | We couldn't load the room. You can still explore the photo view and send us your ideas. | 🟡 |
| `viz.reset` / `undo` / `redo` / `compare` | Start again · Undo · Redo · Compare with start | 🟡 |

### 3.3b Gallery, line and drawer microcopy (🟡)

| Key | Copy |
|-----|------|
| `gallery.hint.1` / `.2` | Scroll or drag to walk round / Click a room to look closer |
| `gallery.plate` | {theme} · {n} rooms |
| `gallery.cta` | Enter the room → |
| `chip.change` / `chip.enter` / `chip.open` | Change / Enter / Open |
| `line.title` | My designs |
| `line.index` | Design {i} / {n} |
| `line.hint` | Scroll or drag to browse |
| `view.toggle` | Gallery / List |
| `drawer.title` | Your design |
| `drawer.loading` | Gathering your design… |
| `drawer.cta` | Request a design consultation |
| `handoff.title` | Continue on your phone |
| `handoff.body` | Scan this with your phone's camera to open your design. |
| `handoff.close` | Close |
| `search.placeholder` | Search rooms, items, materials |
| `search.groups` | Themes · Items · Materials · Pages |
| `appearance.label` | Ivory / Burgundy night |

### 3.8 Empty states (🟡)

| Where | Copy |
|-------|------|
| My designs | Nothing is on the line just now. Design a room and it will hang here. |
| Your design drawer | Nothing in your room yet. Tap anything in the room to begin. |
| Portfolio | New work is on the way. |
| Search | Nothing matched. Try a colour, a material or a room. |
| Saved designs error | We couldn't load your designs. Please try again. |

### 3.4 Theme names and one-liners (see THEMES.md for full packs)

| Theme | One-liner | Status |
|-------|-----------|--------|
| Japandi / Wabi-Sabi | Quiet warmth, natural texture, imperfect beauty. | 🟡 |
| Contemporary Luxury | Deep colour, rich fabric, polished detail. | 🟡 |
| Personalised Lifestyle: Music | A home that sounds like you. | 🟡 |
| Personalised Lifestyle: Travel | Collected places, carried home. | 🟡 |
| Personalised Lifestyle: Film | Warm light, deep velvet, a little drama. | 🟡 |
| Personalised Lifestyle: Art | A gallery you can live in. | 🟡 |
| Neutral | Start from a clean slate. | 🟡 |

### 3.5 Consultation and contact

| Key | Copy | Status |
|-----|------|--------|
| `contact.headline` | Book a design consultation | ✅ (brief: "Contact / Book a Consultation") |
| `contact.intro` | Tell us about your space and the feeling you want. If you've designed a room with us, we'll see it. | 🟡 |
| `contact.fields` | Name · Email · Phone/WhatsApp · Property type · Own or rent · City · Message · (optional) Preferred time | 🟡 |
| `contact.success` | Thank you. Your request and design are with us. We'll reply soon. | 🟡 |
| `contact.error` | Something went wrong. Your design is saved. Please try WhatsApp or email. | 🟡 |
| `contact.whatsapp.prefill` | Hello Auréve, I designed a room and I'd like a consultation: {designUrl} | 🟡 |
| `contact.consent` | `[PLACEHOLDER: NDPA-aligned consent line, legal review]` | ⬜ Q22 |

### 3.6 Services page copy (P2): the seven services verbatim from §1.1; descriptions ⬜ from the client (Q17).

### 3.7 Legal: privacy notice 🟡 `[SUGGESTED]` (what the form stores, NDPA 2023, cookieless analytics, processors, retention `[PLACEHOLDER]`); terms ⬜.

---

## 4. Catalogue content (seeded from the client's workbook)

- **1,164 items, 30 categories** → `ITEM-LIBRARY.md`, `data/items.seed.*`. Item and category names are the client's, verbatim.
- **141 materials, 10 groups** → `MATERIALS-LIBRARY.md`, `data/materials.seed.json`.
- Public descriptions of items are **not** supplied. Until the client writes them, the UI shows **name + the category's "what you can change"** line; no invented product copy, no prices, no suppliers.
- The 30 category names double as the picker group labels: Sofas & Seating · Tables · Dining & Bar · Bedroom Furniture · Bedding & Bed Soft Furnishings · Cushions & Throws · Storage & Shelving · Home Office · Electronics & Appliances · Lighting · Window Treatments · Rugs & Mats · Flooring · Wall Finishes & Paint · Ceilings & Mouldings · Doors, Windows & Architecture · Wall Art & Mirrors · Sculptures & Ornaments · Vases & Flowers · Plants & Planters · Tableware & Serveware · Kitchen Fixtures & Appliances · Bathroom · Scents & Ambience · Books, Hobbies & Personal Items · Kids & Nursery · Outdoor & Balcony · Commercial & Hospitality · Short-let & Staging · Smart Home & Utilities.

## 5. Dev-only placeholders

Development uses a **greybox room** and flat-colour placeholder items labelled `[PLACEHOLDER]`; never ship them. No fake portfolio, testimonials, awards, stats or prices anywhere.

## 6. Alt-text and description guidance (for portfolio images, P2)

Describe the *space and mood*: "Living room with burgundy velvet sofa, arched mirror and warm evening light". Never keyword-stuff; never claim a project, client or location the studio has not confirmed.

## 7. Copy rules

- Sentence case for body; display serif for headlines; small caps/tracked for labels.
- **AURÉVE / Auréve** with the accent in visible text; ASCII only in URLs and handles.
- Nigerian English / British spelling (colour, centre).
- Warm, confident, refined; no superlatives the client didn't use ("best", "award-winning", "luxury" as an empty adjective).
- No emoji in UI copy; no exclamation marks.
- Never "game" language ("level up", "unlock"); the tone is a studio, not an arcade.
