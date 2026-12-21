# Auréve Studio: Interactive Interior Design Platform

A luxury interior design studio website with a **real-time 3D room configurator** (Abuja, Nigeria). Visitors stand inside a
realistic living room, tap curtains, walls, floor or furniture, change them instantly, then save, share or send the design
to the studio as a consultation request. Built with **Next.js (App Router) + TypeScript + Tailwind + three.js (React Three
Fiber) + Motion**, on **Cloudflare** (Workers via OpenNext, R2, D1), with a studio dashboard for enquiries, products, materials and content.

> **Client brief in one line:** *Your space. Your story. Your experience.* "We design the feeling of home." A digital showroom,
> portfolio, client-acquisition platform and business hub that people **experience**, not browse.

This folder is the **documentation suite** that tells an AI coding agent (or a human developer) what to build, how it should
look and move, what the catalogue contains, and where the open questions are.

---

## Read order

| # | File | Purpose |
|---|------|---------|
| 1 | [AGENTS.md](./AGENTS.md) | **Operating manual** for the implementing agent. Rules, guardrails. Read first |
| 2 | [CLIENT-SPEC.md](./CLIENT-SPEC.md) | What the client asked for, tagged `[CLIENT]` / `[DEV]` / `[SUGGESTED]` / `[PROPOSED]` |
| 3 | [DECISIONS.md](./DECISIONS.md) | The route forward, answers to the brief's open questions, technical ADRs, spike gates, risks |
| 4 | [CONTENT.md](./CONTENT.md) | Every string and fixed fact with provenance; the single source for `site-config.ts` |
| 5 | [BRAND-ASSETS.md](./BRAND-ASSETS.md) | Extracted logo, patterns and mock-ups, measured colours, usage limits |
| 6 | [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md) | **Frame-by-frame analysis of the reference video** (gallery corridor, transitions, patterns R1-R21, timings) and the brand screenshots |
| 7 | [DESIGN-INTENT.md](./DESIGN-INTENT.md) | **What the platform should make people feel and do**: the brief and the reference translated into intent, emotional arc, per-surface intent, tie-breakers, review checklist |
| 7b | [DESIGN.md](./DESIGN.md) | Visual system: colour, type, grid, components, per-page layouts, configurator UI, reference-derived UI (§10) |
| 8 | [MOTION.md](./MOTION.md) | Animation system: site, panels, camera, lighting transitions, fallbacks |
| 9 | [PAGES.md](./PAGES.md) | Sitemap, per-page sections, states, metadata |
| 10 | [COMPONENTS.md](./COMPONENTS.md) | Component inventory with props, motion, a11y, acceptance |
| 11 | [ARCHITECTURE.md](./ARCHITECTURE.md) | Stack, structure, contracts (`DesignState`, room pack), rendering toolkit, data flow |
| 12 | [DATA-MODEL.md](./DATA-MODEL.md) | Database schema, Zod schemas, catalogue import and seed |
| 13 | [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) | **All 1,164 catalogue items**, classified (wave, slot, reversibility, family, budget, flags) |
| 14 | [MATERIALS-LIBRARY.md](./MATERIALS-LIBRARY.md) | **All 141 materials and finishes** with PBR starting values |
| 15 | [THEMES.md](./THEMES.md) | Theme packs: Japandi/Wabi-Sabi, Contemporary Luxury, Personalised Lifestyle, Neutral |
| 16 | [ROOM-SPEC-LIVING-01.md](./ROOM-SPEC-LIVING-01.md) | The Phase 1 living room: slots, surfaces, viewpoints, lighting, the 61 Phase 1 items |
| 17 | [ASSET-PIPELINE.md](./ASSET-PIPELINE.md) | STL/source → GLB/KTX2 pipeline, bakes, licences, sourcing plan by wave |
| 18 | [ADMIN.md](./ADMIN.md) | The studio dashboard |
| 19 | [SEO.md](./SEO.md) | Metadata, structured data, Abuja and diaspora visibility |
| 20 | [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md) | Budgets, tiers, 3D accessibility, regression traps |
| 21 | [SECURITY.md](./SECURITY.md) | Auth, share-link safety, enquiry hardening, licence integrity |
| 22 | [TESTING.md](./TESTING.md) | Unit, e2e, visual, a11y, 3D and catalogue gates |
| 23 | [DEPLOYMENT.md](./DEPLOYMENT.md) | Cloudflare setup, env vars, CI, launch checklist, handover |
| 24 | [ROADMAP.md](./ROADMAP.md) | Staged plan with exit gates and effort sizing |
| 25 | [OPEN-QUESTIONS.md](./OPEN-QUESTIONS.md) | Everything unconfirmed: blocker, safe default |
| 26 | [CLIENT-QUESTIONNAIRE.md](./CLIENT-QUESTIONNAIRE.md) | Plain-language questions for the owner, with "reply agree" defaults |
| 27 | [AGENT-KICKOFF-PROMPT.md](./AGENT-KICKOFF-PROMPT.md) | Paste into the coding agent to start |

Authority order when files disagree: **client's words → CLIENT-SPEC → DECISIONS → AGENTS → everything else.**

---

## Data and assets in this folder

| Path | Contents |
|------|----------|
| `data/items.seed.json` · `data/items.seed.csv` | The 1,164 items with proposed engineering columns; importer input |
| `data/materials.seed.json` | The 141 materials with proposed PBR values |
| `brand/` | Extracted logo crops, pattern and mock-up references, `brand-tokens.json`, rebuilt flowing-lines SVG |
| `reference/frames/` | 34 named key frames (+2 crops) from the client's reference screen recording, ids F01-F36 as used in INSPIRATION-ANALYSIS |
| Client originals (add to repo root) | `AUREVE-STUDIO-Product-Brief-v3.docx`, `AUREVE-Decor-Furnishing-Library.xlsx` |

---

## Product summary

| Item | Value |
|------|-------|
| Brand | **AURÉVE** (display) / `aureve` (domains, handles). Company: **Auréve Studio**. Logo descriptor as supplied: INTERIORS |
| Tagline · message | *The Art of Living Beautifully.* · *Your space. Your story. Your experience.* |
| Base | Abuja, Nigeria. Audience includes diaspora Nigerians |
| Palette | Burgundy · white · royal purple · gold (hexes `[SUGGESTED]`, see BRAND-ASSETS) |
| Core experience | First-person 3D room: tap an object → choose → it changes instantly; front door = **Gallery of Rooms** (D-11) |
| Themes | Japandi/Wabi-Sabi · Contemporary Luxury · Personalised Lifestyle (Music, Travel, Film, Art) · Neutral |
| Catalogue | **1,164 items** (61 in Phase 1) · **141 materials** |
| Phase 1 | One living room, ~50 modelled objects, save/share, consultation, WhatsApp, Home + Contact |
| Conversion spine | Save → Share → Request a Design Consultation, with the design attached |
| Admin | Enquiries with the 3D design; saved designs; later products, materials, themes, content |
| Storage | Cloudflare R2 (GLB/KTX2 immutable, licence-recorded) |

## Scope fence

**In (Phase 1):** Home, Visualise (living room), shared design view, Contact, minimal admin, analytics, privacy.
**Later:** About, Services, Portfolio, Process, Journal, FAQs (P2); Shop and commercial rooms (P3).
**Out unless asked:** free furniture dragging, AR, AI image generation, multi-user roles, checkout in v1.

## Quick start (once code exists)

```bash
pnpm install
cp .env.example .env.local            # values per DEPLOYMENT.md
pnpm db:migrate
pnpm catalogue:import                 # reads the client's .xlsx + data/*.seed.json
pnpm dev                              # http://localhost:3000
pnpm lint && pnpm typecheck && pnpm test && pnpm test:budgets
```

## Naming conventions used in these docs

- `[CLIENT]` verified from the client's own words or files.
- `[DEV]` developer direction.
- `[SUGGESTED]` / `[PROPOSED]` an agent or developer proposal **not yet approved** by the client.
- `[PLACEHOLDER: …]` a visible stand-in that must be tracked in OPEN-QUESTIONS.md.
