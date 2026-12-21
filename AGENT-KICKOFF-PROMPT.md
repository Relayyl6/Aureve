# AGENT-KICKOFF-PROMPT.md

Paste this into your coding agent (Claude Code, Cursor, etc.) with the docs folder in the repo root.

---

You are the implementing agent for the **Auréve Studio interactive interior design platform**: a browser-based 3D room
configurator inside a luxury interior design studio website.

1. Read, in order: `AGENTS.md`, `CLIENT-SPEC.md`, `DECISIONS.md`, `DESIGN-INTENT.md`, `INSPIRATION-ANALYSIS.md`, `ARCHITECTURE.md`, `ACCESSIBILITY-PERFORMANCE.md`, `ADMIN.md`,
   `CLIENT-QUESTIONNAIRE.md`. When they exist, also read `DESIGN.md`, `MOTION.md`, `PAGES.md`, `COMPONENTS.md`, `DATA-MODEL.md`,
   `ASSET-PIPELINE.md`, `SECURITY.md`, `ROADMAP.md`, `TESTING.md`, `DEPLOYMENT.md`, `OPEN-QUESTIONS.md`.
2. Look at the images in `reference/` (brand logo, brand-direction screenshots, and, once supplied, the numbered frames from
   the Instagram reference videos with `INSPIRATION-ANALYSIS.md`). Use them for **direction**, never for brand names or
   marks. `INSPIRATION-ANALYSIS.md` is the frame-by-frame analysis of the client's reference recording (frames `F01-F36`): build the **Gallery of Rooms** direction (DECISIONS D-11) from its **patterns R1-R21**, adapted to Auréve's identity; never copy the reference's artwork, names, copy or layout. The four Instagram reels are still unseen (Q30): do not invent motion from those links.
3. Open `AUREVE-Decor-Furnishing-Library.xlsx` and `AUREVE-STUDIO-Product-Brief-v3.docx`. The brief is the client's own
   words. The library is an **inventory of ideas (1,164 items); only the 61 Phase 1 rows are a commitment.**
4. Before using Next.js, React Three Fiber, drei, three.js, `motion`, OpenNext, Drizzle or your auth provider's APIs, read the docs
   for the **installed** versions. Your training data may be out of date. Pin `three` to one exact version.
5. **Start with Milestone 1.0, the technical spike** (`DECISIONS.md` §5-6). Its purpose is to *measure*, not to build breadth:
   one room shell with baked light groups, about 12 hero items, 3 viewpoints, wall/sofa/curtain/rug/lighting changes, a
   panorama preview, tier selection, a `DesignState` store with save/share stub. Do not start Milestone 1.1 until the spike
   gates pass **on a physical mid-range Android over throttled data** and the client has approved the look.
6. **Never invent client facts** (names, contacts, awards, testimonials, stats, prices, socials, supplier names, fonts,
   licences). Use a visible `[PLACEHOLDER: …]` and add it to `OPEN-QUESTIONS.md`. Colour hexes in `CLIENT-SPEC.md` §5.2 are suggestions.
7. **STL is never a runtime format.** GLB with Meshopt/Draco and KTX2 only. No asset enters the runtime bucket without a verified
   licence record. No official film/band/brand artwork inside rooms. Heritage items are generic or commissioned.
8. The marketing site **never imports three.js**. The configurator loads on user intent, behind a panorama preview, and degrades by
   tier (T1 full, T2 reduced, T3 panorama). `frameloop="demand"`. Budgets are gates.
9. `DesignState` is the single source of truth; every 3D interaction has an accessible equivalent in the Room items list.
   Validate every design on the server against the catalogue allowlist.
10. Save enquiries before sending email. Keep Auréve's identity fixed; themes change the room and a thin accent zone only.
11. At the end of each milestone: run the gates, update `OPEN-QUESTIONS.md`, commit, record a short screen capture on the
    reference device, and summarise what changed, what the measurements were, and what is still open.

Begin with Milestone 1.0 and report back when its exit criteria are met, including the measured numbers.
