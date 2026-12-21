# OPEN-QUESTIONS.md

Every unconfirmed item. When resolved, move it to **Resolved** with the date and source.
Related: [AGENTS.md](./AGENTS.md) §1 · [DECISIONS.md](./DECISIONS.md) · [CLIENT-QUESTIONNAIRE.md](./CLIENT-QUESTIONNAIRE.md) · [CONTENT.md](./CONTENT.md)

`[PROPOSED]` = a recommended answer exists in DECISIONS.md; the client replies **"agree"** or changes it.

## Open

| # | Question | Why it matters | Blocks | Safe default (until answered) |
|---|----------|----------------|--------|-------------------------------|
| Q1 | Owner/founder name and how it appears (founder name, "Auréve Studio")? | About, JSON-LD `founder`, legal footer, emails | P2a About | Name hidden; "Auréve Studio" only |
| Q2 | **Contact details:** WhatsApp (E.164, active for business?), phone, email, studio address or "by appointment"; **admin sign-in email** | Contact page, WhatsApp button, email delivery, admin allowlist | **1.1** Contact + admin | All `null` and hidden; admin allowlist **must** be set before any deploy with admin (no default) |
| Q3 | Social handles/URLs (Instagram, Facebook, TikTok, Pinterest, LinkedIn, X) | Social links, `sameAs`, Instagram integration | 2a | None rendered |
| Q4 | Domain (ASCII `aureve`?) and who owns it? | Canonical URLs, email auth, `assets.<domain>`, OG | 1.1 launch | `*.workers.dev` staging |
| Q5 | Approve **brand tokens and fonts**: burgundy `#4A0E1E`, gold `#D9A566`/`#8A6A2A`, **royal purple `#5B2A86` (not in any supplied image)**, ivory `#FAF7F2`; Cormorant Garamond + Jost, or her own fonts? | Whole visual system | 1.1 | Sampled/proposed tokens in BRAND-ASSETS |
| Q6 | **Logo:** vector master and variants; is the name **trademarked/registered**? who owns the logo copyright (it appears AI-generated)? | Header/favicon, ™ usage, legal risk | 1.1 launch | Wordmark placeholder; **no ™/®** |
| Q7 | Logo descriptor on the site: **INTERIORS** (as supplied), **STUDIO**, or none? [PROPOSED D-10: keep INTERIORS in the logo, "Auréve Studio" in copy] | Header lockup, meta titles | 1.1 | As supplied |
| Q8 | Launch date and budget ceiling for stage one? [PROPOSED D-01: fixed-fee spike, then fixed-fee prototype, then per-room pricing; private soft launch] | Commercial proposal | 1.0 start | Proposal supplied after the spike |
| Q9 | Room order and phase rules: Living → Bedroom + Dining → Home office + Open-plan apartment → Commercial + Short-let staging [PROPOSED D-04]; **which first, bedroom or dining?** | Phase 2 plan | 2a | Bedroom then dining |
| Q10 | **Renter mode** as proposed (hide permanent pickers, keep objects; "Check with your landlord" tag on L)? Review the 162 L and 156 P tags, P1 first [PROPOSED D-06] | Renter mode, catalogue schema | 1.1 | As proposed |
| Q11 | Personalised Lifestyle: Music, Travel, Film, Art + "describe your own"; **no official artwork or names** [PROPOSED D-07]; other interests? | Theme packs | 1.1 | The four interests |
| Q12 | Identity fixed; theme changes the room and accent zone [PROPOSED D-08] | Brand protection | 1.1 | As proposed |
| Q13 | Who adds rooms/themes later: owner self-serve for products/materials/theme presets; studio builds rooms; model intake in P3 [PROPOSED D-09] | Admin scope, retainer | 2a | As proposed |
| Q14 | **Which room to model first:** (a) a real project, (b) an ideal showroom room, (c) a typical Abuja living room. If (a)/(c): measurements, photos, finishes, floor plan | The spike | **1.0** | (b), ROOM-SPEC §2 |
| Q15 | Phase 1 library decisions: **Keep / Remove / Later** for the 61 rows (workbook column *Your decision*, currently empty for all 1,164) | Spike and prototype scope | 1.0-1.1 | All 61 kept |
| Q16 | **Reference images** for each theme (8-12 loved, 3 disliked) + one-sentence "what it feels like" | Theme packs, art direction | 1.1 themes | Proposals in THEMES §3 |
| Q17 | Services: descriptions/"what you get" for each of the seven; prices, "from" prices, or none? | Services page | 2a | Names only (verbatim), no prices |
| Q18 | Our Process: the steps from first call to handover | Process page, `HowTo` | 2a | Page hidden |
| Q19 | FAQs (questions and answers) | FAQ page, `FAQPage` | 2a | Page hidden |
| Q20 | About story, approach, founder portrait | About page | 2a | Philosophy line only |
| Q21 | Real portfolio projects, photography, testimonials, awards, stats (only real, with client permission and consent from people shown) | Portfolio, proof blocks | 2a | All hidden |
| Q22 | **Privacy notice and consent wording**: NDPA-aligned, lawyer-reviewed; privacy contact person | Legal pages, form | 1.1 launch | Draft notice + consent line, flagged `[PLACEHOLDER]` |
| Q23 | **Retention:** how long keep saved designs never sent to her? enquiries? [PROPOSED 12 months] | Cron, notice | 1.1 | 12 months |
| Q24 | Who owns the Cloudflare/GitHub/provider accounts; handover plan | Ownership, licence-evidence custody | 1.1 launch | Developer account, documented transfer |
| Q25 | **Heritage and cultural pieces**: generic or commissioned only; which makers/artists to commission or credit? None in Phase 1 [PROPOSED] | Items flagged CUL (26) and heritage textiles (9) | 2c | Generic forms, no named artefact replicas |
| Q26 | Consultation details: duration, free or paid, payment method later, days/times, **time zone for diaspora** | Booking, contact copy | 2a | "Request a consultation" only |
| Q27 | Add a fifth theme **Heritage / Afro-contemporary** (the workbook files heritage textiles under Personalised Lifestyle; no theme celebrates Nigerian interiors)? | Theme roadmap, differentiation | 2b | Not built |
| Q28 | **IP-sensitive library rows** (10 IP-HIGH: Gaming console, Game controller, Movie poster, Framed album cover, Framed football jersey, Sports memorabilia frame, Football jersey display, Team scarf, Anime collectible figures, Manga and comic books; plus 16 IP-WATCH): remove, or keep as **generic unbranded** forms? [PROPOSED: generic only; the brief v3 already removed the anime/football themes] | ITEM-LIBRARY §6, asset policy | 2c | Generic unbranded or hidden |
| Q29 | Religious/spiritual décor (Buddha statue, Angel figure, Greek statue replica): keep, generic, or remove from default suggestions? | Item flags REL | 2c | Hidden from defaults; searchable only |
| Q30 | **Instagram reference reels** (four links, still unseen): send as files or screen recordings and say which moment to match. *(The separate screen recording was received and analysed.)* | MOTION hypotheses H2-H5, H9 | MOTION tuning | Conservative defaults in MOTION.md |
| Q33 | **Confirm the "Gallery of Rooms" direction (DECISIONS D-11):** a curved ivory gallery of arch alcoves as the theme picker/front door, plus the Design Line, pointer chip, "Your design" drawer and QR hand-off. Which moments of the reference video does she most want matched? | Home hero, theme step, saved designs | 1.1 | As D-11 |
| Q34 | **Appearance toggle** (Ivory ↔ Burgundy night for the stage surround and hero): wanted? | Header, stage | 2a | Not built; Ivory only |
| Q35 | **Newsletter / design-journal signup:** wanted? When (after a save?) and where does the list live (Resend, other)? | Marketing, privacy notice | 2a | Not built |
| Q31 | Shop/products (Phase 3): will Auréve sell items, take commission, or only specify? Suppliers? Prices? Delivery areas? | Shop scope, catalogue pricing | 3b | Not built; no prices anywhere |
| Q32 | Are **TV, split A/C and ceiling fan** acceptable as always-present realism objects in default scenes (with generic unbranded designs)? | Realism vs "designable" focus | 1.0 | Present, generic, minimal choices |

## Resolved

| # | Resolution | Date | Source |
|---|-----------|------|--------|
| - | Company is **Auréve Studio**, boutique interior design and spatial styling, **Abuja** | 2026-12-03 | Product Brief v3 |
| - | Core message, philosophy, brand voice, tagline ("The Art of Living Beautifully.") | 2026-12-03 | Brief + logo |
| - | Phase 1 = one living room, ~60 items, themes, save/share, consultation, WhatsApp, Home + Contact | 2026-12-03 | Brief v3 |
| - | Palette = white, burgundy, royal purple, gold; serif headings + clean sans-serif; arch/line motifs | 2026-12-03 | Brief + design-assistant screenshots |
| - | Interests list (music, travel, film, art); anime and football themes removed from v3 | 2026-12-03 | Brief v3 |
| - | Library = 1,164 items / 30 categories / 141 materials / 10 groups; Phase 1 = 61 rows | 2026-12-03 | Workbook v1 |
| - | Stack: Next.js, Cloudflare (Workers/R2/D1), three.js via React Three Fiber, GLB/KTX2 | 2026-12-03 | Developer |
| - | Reference screen recording received and analysed (INSPIRATION-ANALYSIS): gallery corridor, pointer chip, fly-in, clothesline, drawer, QR/AR, command palette patterns extracted | 2026-12-06 | Client video |
| - | Realism strategy: baked light groups + PBR; navigation: stand-and-look with jump points; slot-based customisation | 2026-12-05 | DECISIONS T-02 to T-04 (developer; pending spike) |
