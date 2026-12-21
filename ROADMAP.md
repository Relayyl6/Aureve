# ROADMAP.md: Staged Build Plan

Each milestone leaves the app **deployable**. Gates: [TESTING.md](./TESTING.md) §1, §13. Rules: [AGENTS.md](./AGENTS.md). Decisions: [DECISIONS.md](./DECISIONS.md).

> **Estimates are planning ranges, not a quote.** They assume a small team (one full-stack/3D-capable developer, one part-time 3D environment artist, one part-time UI designer) and prompt client feedback. A costed proposal replaces them after the spike (DECISIONS D-01). Calendar weeks, not effort-weeks.

---

## Stage map

| Stage | Client phase | Outcome | Planning range |
|-------|:-----------:|---------|----------------|
| **P0 Foundation** | 1 | Repo, CI, tokens, providers, greybox deploy | 2-4 days |
| **1.0 Spike** | 1 | One shell, ~12 items, 3 viewpoints, 3 light groups, panorama, tiers: **measured on the reference Android** | 2-3 weeks |
| **1.1 Prototype** | 1 | Full living room (61 rows), 3 themes + Neutral, renter mode, save/share, consultation, WhatsApp, Home + Contact, minimal admin | +4-6 weeks |
| **2a Launch core** | 2 | Bedroom + dining packs (190 rows), accounts, booking, nine-page site, admin v2 | ~8-10 weeks |
| **2b** | 2 | Home office + open-plan apartment (59 rows), more themes, rich share previews, theme explainer pages | ~4-6 weeks |
| **2c Drops** | 2→ | Living-room depth, shared décor, themed packs (634 rows) as continuous releases, materials-first | rolling, 2-3 week drops |
| **3a** | 3 | Commercial kit + short-let staging pack (56 rows), interactive portfolio | ~8-12 weeks |
| **3b** | 3 | Shop, real products, checkout; kitchen/bath/kids/outdoor/smart (164 rows) as demand dictates; model intake | rolling |

**Row counts per wave** come from [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) (P1 61 · P2a 190 · P2b 59 · P2c 634 · P3a 56 · P3b 164 = 1,164). Whole library ≈ 700 distinct meshes at best (ASSET-PIPELINE §6): a multi-year catalogue programme, never a single phase.

**Ordering note:** the marketing site (P2) can proceed in parallel with room packs because it shares nothing with the 3D chunk except data; a part-time designer + developer can ship About/Services/Process/FAQ while the artist builds rooms.

---

## P0: Foundation (2-4 days)
- Next.js + TS strict, Tailwind v4, ESLint (incl. the **three-import rule**), Prettier, Vitest, Playwright skeleton, pnpm, Husky (lint-staged, gitleaks).
- OpenNext + `wrangler.jsonc`; "hello" deploy to a preview Worker; `assets.<domain>` on staging.
- `lib/site-config.ts` (CONTENT §2, all `null`), `design-tokens.ts`, `globals.css` tokens (DESIGN §3), fonts via `next/font` (Latin + Latin-Ext).
- `lib/motion/tokens.ts`, Providers (LazyMotion, MotionConfig; Lenis marketing-only).
- `Wordmark` placeholder; flow-line SVG from `/brand`.
- CI: lint/typecheck/unit/build/size-limit.
- **Exit:** CI green; preview live on a phone; token page (`/_styleguide`, dev) with contrast table; bundle test proves Home has no three.

## 1.0 Spike (2-3 weeks): *the measurement instrument*
**Inputs needed (blocking):** CLIENT-QUESTIONNAIRE #21 (which room), a first pass on #17 (Phase 1 keep/remove), approval to proceed with proposals D-04 to D-10.
- Greybox → modelled **shell** (`room-living-01`), 3 light groups baked (daylight, ceiling-plain, lamps), panorama, 5 viewpoints (ROOM-SPEC §5).
- **~12 hero items:** three-seater sofa, coffee table, rug, sheer + velvet curtains, floor lamp, pendant, round mirror, side table, two décor props, one plant.
- Surfaces: wall colour (paint + limewash), floor (hardwood + tile), ceiling colour.
- `DesignState` store, validate, undo/redo; selection ring, picker sheet (mobile + desktop), **Room items list** (a11y path).
- Lighting presets with additive lightmaps; camera glide; `frameloop="demand"`; tiers T1/T2/T3 + `PerfMonitor`; context-loss handling.
- `/d/[id]` save/share **stub** (no email yet); RUM beacon.
- Asset pipeline v0: validator, KTX2/Meshopt, licence ledger, `aureve-assets` publish.
- **Exit (all must pass):** spike gates in DECISIONS §6 on the reference Android and an iPhone; panorama ≤ 2.5 s, interactive ≤ 12 s at 1.5 Mbps, fps p50 ≥ 30, change latency ≤ 100 ms; **client signs off the look** from a phone recording and live preview; written go/no-go + measured numbers; revised budgets and a costed proposal for 1.1.
- **If the look fails:** pause for an art-direction reset (DECISIONS §6/§8); do not proceed to 1.1.

## 1.1 Prototype (4-6 weeks)
- All **61 P1 rows** placed (ROOM-SPEC §6); families built (sofa, chair, ottoman, coffee table, side table, curtain, rug, cushion, throw, pendant, lamps, vases, plants, mirror); ceiling variants (plain/tray + cove).
- Themes: Japandi/Wabi-Sabi, Contemporary Luxury, Personalised Lifestyle (Music/Travel/Film/Art packs + "describe your own"), Neutral (THEMES §3), contrast-checked.
- **Renter mode** (9 `P` hidden, 15 `L` tagged), own/rent step, `reversibility` finalised for all P1 rows.
- Save/share complete: snapshots, OG image for `/d/[id]`, WhatsApp share; **design sheet** (mood board + render + BOM).
- **Consultation**: form, Turnstile, enquiry-first persistence, Resend email with design card, WhatsApp button.
- Pages: **Home** (Gallery of Rooms pre-rendered hero, how it works, themes, lighting loop), **Visualise** (theme step with the **2D coverflow** of theme rooms first; live gallery in 2a), **Contact** (numbered form + sticky design card), **Privacy/Terms** (sticky TOC), 404 with in-character empty states.
- Reference-derived UI in 1.1: **pointer chip, fly-in to frame + placard, Your design drawer (blur/dim, optimistic), QR "Continue on your phone"**.
- Minimal admin: enquiries (with embedded viewer + BOM), saved designs, settings.
- Analytics + funnel events; `/credits`; accessibility parallel path complete; reduced-motion pass.
- Catalogue: **full 1,164 + 141 import** (drafts), P1 published.
- **Exit:** Phase 1 acceptance (CLIENT-SPEC §9) + all gates; soft launch to an invited audience.

## 2a Launch core (~8-10 weeks)
- Bedroom + dining room packs (190 rows; families first: bed, headboard, wardrobe, drawers, dining table/chair/stool, bedding).
- **Accounts** (claim anonymous designs by token) and the **Design Line** (saved designs, compare ≤ 5, Gallery | List).
- **Live Gallery of Rooms** (WebGL, pull-back/wipe choreography) replacing the coverflow on T1/T2; **command palette**, utility bar, Appearance toggle, route transitions.
- **Booking** with time-zone display, owner confirm flow.
- **Nine-page site**: About, Services (seven services verbatim), Portfolio (real projects only), Process, Journal, FAQs; Maps tap-to-load; Instagram.
- Admin v2: catalogue, materials, themes, portfolio, journal, FAQs, bookings (ADMIN §1).
- SEO full pass (theme explainer pages, JSON-LD, sitemaps), Search Console.
- **Exit:** per-room performance gates; axe zero serious; public launch.

## 2b (~4-6 weeks)
- Home office and **open-plan apartment** shell (living + sleeping + dining reuse); 59 rows.
- Additional themes (candidate: **Heritage / Afro-contemporary**, OPEN-QUESTIONS Q27), more materials/finishes.
- Rich share previews, compare slider polish, design sheet PDF export.

## 2c Drops (rolling)
634 rows as **themed drops** (a Japandi pack, a Luxury pack, a Music pack…), each releasing ~30-60 rows + materials, validated and published without a code release (D-09). Priority: silhouette items → surfaces/materials → hero décor → long tail.

## 3a / 3b Growth
- Commercial kit (reception/lounge, boutique/retail, office; counters, display, signage), short-let **staging pack**, **interactive portfolio** ("open this project in 3D").
- **Shop:** real products linked to catalogue items, prices, stock, checkout (naira + diaspora currencies), order admin, delivery logic.
- Kitchen, bathroom, kids, outdoor, smart home, utilities as demand dictates.
- **Model intake** in admin (validator-gated, studio approves).
- **QR/AR "See it in your home"** (real-size GLB/USDZ) for catalogue items, sticky-media item pages, coverflow portfolio highlights.
- Optional: free-placement mode, AI-assisted lifestyle mapping (DECISIONS D-07).

---

## Dependencies on the client (the real critical path)

| Need | Blocks | Safe default |
|------|--------|--------------|
| Which room to model (#21) | 1.0 | Showroom-style Abuja living room (ROOM-SPEC §2) |
| Phase 1 keep/remove/later (#17) | 1.0-1.1 scope | All 61 kept |
| Reference images per theme (#23) | 1.1 themes | Our proposals (THEMES §3) |
| Vector logo, fonts, colour approval | 1.1 launch | Wordmark placeholder + sampled tokens |
| Contact details, domain, socials | 1.1 Contact | Hidden |
| Privacy/consent wording, retention | 1.1 launch | Draft notice, lawyer review pending |
| Real photography, About, Services copy, FAQs | 2a | Pages stay hidden |
| Product sourcing, prices | 3b | No prices shown |

---

## Definition of Done (client-facing), Phase 1

- [ ] On a mid-range Android phone over typical Nigerian mobile data, a visitor taps **Visualise your space**, sees a navigable room within seconds, and changes walls, curtains, rug, sofa and lighting with instant response.
- [ ] The room looks like a real, beautifully lit interior in all four lighting presets, not a game or a diagram.
- [ ] Three themes + Neutral work; two people picking the same theme can end with different rooms.
- [ ] A visitor can save, share on WhatsApp and send the design; **the owner sees it in her admin** with snapshots, items/materials and contact details.
- [ ] The site feels unmistakably Auréve (Regal / Architectural / Editorial), never a template.
- [ ] Renter mode removes permanent changes.
- [ ] No account or install required.
- [ ] She opens the prototype from a link on her own phone and reaches a design in under two minutes.
- [ ] No invented facts: no fake awards, testimonials, stats, handles, prices, supplier names.
- [ ] Every runtime asset has a verified licence; no third-party brand artwork in rooms.
- [ ] Performance and accessibility gates green; every 3D action also available from the Room items list.
- [ ] All OPEN-QUESTIONS resolved or consciously deferred with safe defaults.

## Post-v1 backlog (CLIENT-SPEC §10)
Shop with checkout · free-placement mode · AR "see in my room" · AI-assisted Personalised Lifestyle · photo-to-room · designer collaboration (live shared session) · multi-language (Hausa, Yoruba, Igbo, French).

## Risks (see DECISIONS §7 for the full register)

| Risk | Impact | Mitigation |
|------|--------|-----------|
| Realism vs mobile performance | Product fails its promise | Baked light, tiers, spike gate, panorama fallback |
| 3D art throughput | Schedule | Families, materials-first, commission only heroes, drops model |
| Licence contamination | Legal | `assets` ledger + CI gate + private evidence |
| Scope creep from 1,164 rows | Delay/cost | D-05; only P1 committed |
| Late client decisions | Delay | Questionnaire with "reply agree" defaults; safe defaults per row |
| Colour fidelity expectations | Disputes | Disclaimer + physical samples |
| iOS memory limits | Crashes | Texture tiers, LRU disposal, early old-iPhone testing |
| AI-generated logo authorship | IP | Vector redraw; counsel review (BRAND-ASSETS §6) |
