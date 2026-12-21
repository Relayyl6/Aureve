# AGENTS.md: Build Guide for AI Coding Agents

You are the implementing agent for the **Auréve Studio interactive interior design platform**: a 3D room
configurator wrapped in a luxury interior design studio website (Abuja, Nigeria). This file is your
operating manual. Read it fully, then read [CLIENT-SPEC.md](./CLIENT-SPEC.md), [DECISIONS.md](./DECISIONS.md)
and [ARCHITECTURE.md](./ARCHITECTURE.md) before writing code. If files conflict, the order is:

**client's words → CLIENT-SPEC.md → DECISIONS.md → DESIGN-INTENT.md (for design choices) → this file → all other docs.**
For any UI/UX/motion choice, read [DESIGN-INTENT.md](./DESIGN-INTENT.md) and [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md) first.

---

## 1. Source of truth

1. **The client's own words**: Product Brief v3 (3 Dec 2026), the Brand Identity and Product Development
   Brief it summarises, the approved logo, and the decisions she writes into the library spreadsheet
   (`Your decision` column: Keep / Remove / Later).
2. **[CLIENT-SPEC.md](./CLIENT-SPEC.md)**: the derived requirements.
3. **[DECISIONS.md](./DECISIONS.md)**: recommended answers to the brief's open questions. Each is
   tagged `[PROPOSED]` until the client confirms. Build to the proposal, keep it swappable.
4. **`[DEV]` direction**: Next.js, Cloudflare, React Three Fiber, GLB pipeline (see §3).
5. **`[SUGGESTED]` items**: proposals, never presented as client facts.

If you cannot tell whether something is a client fact or an invention, **stop and add it to
OPEN-QUESTIONS.md**. Do not fabricate:

- prices, packages, fees, turnaround times, service lists beyond the brief's list
- awards, testimonials, press mentions, client counts, "years of experience", completed-project stats
- the owner's name, team names, office address, phone number, social handles or URLs (none supplied yet)
- project names, captions or locations for portfolio images
- supplier names or real product SKUs/prices
- brand fonts (the brief says only "elegant serif + clean sans-serif")
- cultural claims about African/heritage pieces (see rule 17)
- licence status of any 3D model, texture or HDRI (see rule 12)

Colour hexes in [CLIENT-SPEC.md](./CLIENT-SPEC.md) §5 were **sampled from the supplied logo** or proposed by the
developer. They are `[SUGGESTED]` until the client approves a brand guide.

---

## 2. What the client actually wants (do not over-build, do not under-build)

> "We design the feeling of home." · "People should experience their spaces, not just admire them." ·
> "Not an ordinary furniture arrangement game … as close to visualising a real interior as possible."
> · **Your space. Your story. Your experience.**

The platform is a **digital showroom, portfolio, client-acquisition platform and business hub** that feels like
an *experience*, not a catalogue. The value chain, in priority order:

1. **The room feels real and responds instantly.** (The configurator.)
2. **A finished look converts into a conversation.** (Save → share → Request a Design Consultation / WhatsApp.)
3. **The site feels unmistakably Auréve**: luxurious, artistic, regal, timeless. Never a template.
4. **The owner can run it herself**: enquiries, products, materials, content.

When in doubt: **cut scope, never cut realism of the one room that ships.** One living room that makes a visitor
say "that is my home" beats ten rooms that look like a game.

---

## 3. Stack (proposed; reasons in [DECISIONS.md](./DECISIONS.md))

| Concern | Choice |
|---------|--------|
| Framework | **Next.js (App Router), TypeScript strict**. Front end and back end. |
| Styling | Tailwind CSS v4 + CSS variables for tokens |
| 3D | **three.js via React Three Fiber (`@react-three/fiber`) + `@react-three/drei`**, loaded **only** on the configurator route, after user intent |
| 3D assets | **GLB (glTF 2.0)**, Meshopt or Draco geometry, **KTX2/Basis** textures. **STL is never shipped.** |
| Asset tooling | Blender (bakes, cleanup), `gltf-transform` CLI (optimise, validate), `gltf-validator` |
| UI animation | Motion for React (`motion/react`) for site and panels; camera tweens live inside the R3F loop |
| State | Zustand (single `DesignState` store), Immer-style updates, Zod for the serialisable shape |
| Storage | **Cloudflare R2** (public `aureve-assets` for runtime GLB/KTX2/images; private `aureve-sources` for originals, .blend, licence evidence) |
| Database | Cloudflare **D1** (SQLite) via **Drizzle ORM** |
| Hosting | Cloudflare Workers via **OpenNext** (`@opennextjs/cloudflare`); fallback Vercel (see ARCHITECTURE §2) |
| Auth | Admin (P1): Clerk or Auth.js, single-owner allowlist. Client accounts (P2): same provider, separate role |
| Email | Resend (consultation enquiries, share-by-email) |
| Bot protection | Cloudflare Turnstile + rate limiting on every public write |
| Validation | Zod, shared client + server |
| Analytics | Cloudflare Web Analytics or Plausible (cookieless) + custom funnel events |
| Tests | Vitest, Playwright (incl. WebGL-enabled runs), axe-core, Lighthouse CI, custom 3D budget checks |
| Package manager | pnpm |

**Caveat:** assume APIs may differ from your training data. Before using any API from Next.js, React Three
Fiber, drei, three.js, `motion`, OpenNext, Clerk or Drizzle, read the docs for the **installed** versions
(`node_modules/<pkg>/…` or the package's own docs). R3F's major version must match the installed React major.
Pin `three` to one exact version and use only addons from that version's `examples/jsm`.

---

## 4. Non-negotiable rules

### Product and brand
1. **Never invent client facts.** Missing value → visible `[PLACEHOLDER: …]` + entry in OPEN-QUESTIONS.md.
2. **Never show an empty section.** Portfolio, Journal, testimonials, awards, shop and FAQ blocks render only when
   real content exists. Default = hidden. Nav items for unbuilt pages (Shop) are hidden, not "coming soon".
3. **Identity is fixed; the theme changes the room.** Logo, typography, burgundy/white/purple/gold system and
   layout never change per theme. A theme changes: the room's materials and decor, the *accent* tokens inside the
   stage frame, the imagery and the mood copy. (DECISIONS D-08, pending client confirmation.)
4. **Configurator chrome is neutral.** Panels, swatch trays and the stage background around the 3D view use warm
   ivory/neutral tones with gold hairlines, never saturated burgundy or purple fills, because surrounding colour
   biases how a client judges a wall colour. Burgundy frames the *exterior* (hero, headers, footers, CTAs).
5. **Gold is decoration on white, text on burgundy.** Gold on white/ivory fails contrast (≈2.4:1). Gold text is
   allowed only on burgundy/near-black; on light surfaces use burgundy text and gold hairlines/borders.
6. **Always write the brand as AURÉVE / Auréve** (with the accent) in visible text, logo, meta titles and OG
   images. Domains, handles and URL slugs are ASCII `aureve`. Never write "Aureve" in visible copy.
7. **No `™` / `®` symbols** unless the client confirms the mark is filed or registered. (The supplied logo
   JPEG contains a `™`; do not reuse that raster in production, see §9.)
8. **Copy is verbatim** where the client supplied it. Suggested copy is tagged and editable from the admin without
   a code change. Tone: warm, confident, refined, thoughtful, welcoming. No emoji in UI copy.

### Realism and performance
9. **Real-world scale.** 1 three.js unit = 1 metre. Every catalogue item carries real dimensions in its glTF
   `extras` and the asset validator rejects items whose bounding box differs from stated dimensions by > 3%.
10. **Realism comes from baked light, PBR materials and restraint, not from real-time heavy effects.** No real-time
    global illumination, no screen-space reflections, no path tracing, no full-scene dynamic shadows on mobile.
    See ARCHITECTURE §6 for the allowed toolkit.
11. **3D loads only on intent.** Marketing pages never import three.js. The configurator chunk loads when the
    visitor presses "Enter the room" (or opens `/visualise`), preceded by a lightweight **panorama preview**.
    Every other page stays fast on a mid-range Android over 1.5 Mbps.
12. **No asset without a licence record.** Every GLB, texture, HDRI and image in the runtime bucket has a row in
    `assets` with `licence`, `source_url`, `author`, `commercial_use_ok`, `attribution_required` and
    `verified_at`. CI fails if a runtime asset has no verified record. Allowed by default: CC0 (Poly Haven, Kenney),
    commissioned work with a written transfer, and the studio's own models. Sketchfab and others are
    case-by-case. **Never** use models copied from designer-brand catalogues.
13. **Budgets are gates, not goals** ([ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md) §1–3).
    A PR that blows an asset or frame budget does not merge.
14. **Render on demand.** `frameloop="demand"`. The canvas renders only when state or camera changes, then idles.
    This is a battery and thermals rule as much as a speed rule.
15. **Degrade by tier, never by crash.** Three tiers (full 3D, reduced 3D, panorama mode). WebGL context loss,
    missing WebGL2 and out-of-memory all land in a working lower tier. See ACCESSIBILITY-PERFORMANCE §3.

### Data, safety, ethics
16. **One source of truth.** `DesignState` (ARCHITECTURE §4) is the only thing the UI mutates. The canvas, the
    accessible item list, the save/share payload and the consultation form are all *views* of it. No component
    keeps design state of its own.
17. **Heritage and cultural pieces are generic or commissioned.** The library includes items such as Ife head,
    Benin bronze, Nok terracotta, Adire, Aso-oke, Kente. Ship only generic forms or commissioned/licensed
    versions, with respectful, non-fabricated descriptions, and never use named patterns or artefact
    replicas without a recorded licence or the client's explicit sign-off.
18. **No official artwork, logos, character likenesses, band names or film titles inside rooms.** "Personalised
    Lifestyle" interests are expressed as colour, mood, pattern and generic objects ("vinyl corner", "travel
    map wall"), not as third-party IP.
19. **Save before you send.** A consultation enquiry row (with its `DesignState` and snapshot) is written to the
    database before any email is attempted. A failed email never loses a lead.
20. **Server-side validation of every `DesignState`.** Reject unknown ids, impossible combinations (item not
    allowed in slot, material not allowed on surface, renter-mode violations if flagged), oversized payloads.
    Never trust the client to say what is allowed.
21. **Share links are unguessable.** ≥ 96 bits of randomness in the short id. Designs contain no personal data.
    Contact details live only on enquiries.
22. **Server-only secrets.** R2 keys, Resend key, Turnstile secret, admin secrets never use `NEXT_PUBLIC_`.
23. **Admin auth is enforced server-side** on every mutation. See SECURITY.md.
24. **Originals are sacred.** Never overwrite the source file (`.blend`, original download, licence evidence) in
    the private bucket. Runtime assets are derived and disposable; filenames are content-hashed and immutable.
25. **Personal data.** Treat enquiry data under Nigeria's Data Protection Act 2023 principles (notice, purpose
    limitation, minimisation, security); the audience includes diaspora Nigerians, so also assume UK/EU/US
    visitors. Privacy notice and consent wording are `[SUGGESTED]` and need the client's legal review.

### Process
26. **No new top-level pages** beyond the nine in PAGES.md without client confirmation. Rooms, themes,
    products and materials are admin-managed **data**, not code.
27. **Ask before assuming.** If two spec lines conflict, log it and choose the safer option (usually: hide,
    don't show; lower tier, don't crash).
28. **Reference-derived UI is adapted, not copied.** The gallery, Design Line, pointer chip, drawer and QR hand-off follow INSPIRATION-ANALYSIS patterns R1-R21 in Auréve's identity; every one has a list/keyboard equivalent, reduced-motion and tier fallbacks; the Home hero never imports three.js.
29. **The prototype is a measurement instrument first.** Phase 1 begins with a **technical spike** whose job is to
    produce numbers on a real mid-range Android over throttled data. Do not build breadth until those gates pass.

---

## 5. Repo conventions

- Folder structure: [ARCHITECTURE.md](./ARCHITECTURE.md) §3. Follow it.
- `lib/site-config.ts`: fixed facts (brand, WhatsApp E.164, email, city, socials). Values the client has not
  supplied are `null`, and the UI hides what is `null`.
- `lib/design-tokens.ts` mirrors CSS variables in DESIGN.md §3 for JS use.
- `lib/configurator/` is the **only** place that imports three.js. Everything under it is client-only and behind
  `next/dynamic` with `ssr: false`.
- `lib/motion/`: shared easings and durations for UI. Camera-move durations live in `lib/configurator/camera.ts`.
- **Scene-graph naming** is a contract between the 3D artist and the code:
  `slot__<slotId>` (placement anchor), `surf__<surfaceId>` (re-skinnable mesh), `lm__<lightGroup>` (lightmap
  group), `vp__<viewpointId>` (camera anchor), `hs__<hotspotId>` (hit target). See ARCHITECTURE §5.
- **Typed everything.** No `any`. `unknown` + Zod parse at every boundary, including every JSON read from D1 and every
  glTF `extras` object.
- **No client-side DB or R2 credentials.** Browsers upload snapshots via short-lived presigned URLs only.
- Commit per milestone ([ROADMAP.md](./ROADMAP.md)); the app must be deployable at the end of each.
- Conventional commits (`feat:`, `fix:`, `docs:`, `chore:`, `perf:`, `asset:`).
- One component per file, PascalCase. Hooks `useThing.ts`. No barrel files.
- Server components by default; `"use client"` only for interactivity, and keep the boundary low.
- **Asset commits** go through the asset pipeline (ASSET-PIPELINE.md); never hand-drop a GLB into `public/`.

---

## 6. Phase protocol

Client phases are 1 Prototype → 2 Launch → 3 Growth. Engineering milestones inside Phase 1:

| Milestone | Purpose | Exit gate |
|-----------|---------|-----------|
| **1.0 Spike** | One shell, ~12 items, 3 viewpoints; wall, sofa, curtain, rug, lighting changes; panorama preview; tiering | Spike gates in ACCESSIBILITY-PERFORMANCE §1 met on the reference Android over throttled data; client signs off *look* |
| **1.1 Prototype** | Full P1 living room (~61 items), 3 themes + neutral, save/share, consultation request, WhatsApp, Home + Contact | Phase 1 definition of done (CLIENT-SPEC §9) |

For each milestone:

1. Re-read the referenced docs.
2. Implement.
3. Run the gates in TESTING.md §1, **including a run on a physical mid-range Android**.
4. Update OPEN-QUESTIONS.md with anything new or newly resolved.
5. Commit and deploy a preview. Capture a short screen recording on the reference device for the client.

Never start a milestone with the previous milestone's gates red.

---

## 7. Decision heuristics

- **Perf-down-tier before feature-cut.** If realism and speed collide, lower the tier's texture size, DPR or
  effects; do not delete the feature for everyone.
- Prefer **boring and robust** infrastructure. Spend the creativity budget on the room and the first 60 seconds.
- Prefer **one superb interaction** (tap an object → it responds instantly → choose → it looks right) over five
  mediocre ones.
- Test on the **reference device first** (a low-to-mid Android in the Tecno/Infinix/Samsung-A class, likely the
  client's majority visitor), then iPhone Safari, then desktop. A beautiful desktop-only result is a failure.
- Network reality: variable mobile data in Nigeria, plus diaspora visitors on fast links. Design for the first,
  delight the second.
- **Show less until confirmed:** hide prices, empty sections, unfinished rooms, unlicensed items.
- A visitor who never touches the 3D room must still be able to understand the brand and contact the studio in
  one tap.

---

## 8. When you're stuck

1. Re-read the relevant doc.
2. Choose the option that exposes less and fails softer.
3. Add a one-line entry to OPEN-QUESTIONS.md with the milestone it blocks.
4. Do not silently ship an assumption.

---

## 9. Known issues in supplied assets (handle, don't ignore)

| Asset | Issue | Action |
|-------|-------|--------|
| Logo JPEG ("AURÉVE INTERIORS", tagline "The Art of Living Beautifully.") | Raster, baked 3D bevel/gradients, includes `™`, sits on a dark burgundy backdrop with silk | Do **not** ship as-is. Request vector master (SVG/AI/PDF), flat gold + one-colour + white variants, and a descriptor-swappable lockup. Until then, use it only as a visual reference and render the wordmark as a placeholder SVG built from the chosen display serif. |
| Library spreadsheet | 1,164 items, **0 client decisions filled**; no `reversibility` column for renter mode; Phase assignments conflict with brief for offices/commercial | Fully classified in [ITEM-LIBRARY.md](./ITEM-LIBRARY.md) and `data/items.seed.*` (wave, slot, reversibility, family, budget, flags, all `[PROPOSED]`); see DECISIONS D-04, D-05. Treat all rows as `we decide` until the client edits. |
| Brand-guide screenshots | Generated by a chat tool: they show *direction*, including imagery of other brands (e.g. "Luxury Edition", "Beyoot Types", "Manolli Studio", "Vante") used as mock-ups | Never reuse those names, marks or mock-up images anywhere. |
| Reference screen recording | Received and analysed frame by frame | Read [INSPIRATION-ANALYSIS.md](./INSPIRATION-ANALYSIS.md); build the **Gallery of Rooms** direction (DECISIONS D-11) with the reference's *patterns* only, **never its artwork, names, copy or layout verbatim**; frames in `reference/frames/` |
| Instagram references (4 links) | Not accessible to automated tools | Still unseen (OPEN-QUESTIONS Q30); do not invent motion from the links |
| Extracted brand assets | Logo and pattern crops, mock-up references, `brand-tokens.json`, rebuilt flowing-lines SVG live in `/brand` | Read [BRAND-ASSETS.md](./BRAND-ASSETS.md) before using any of them; `ref-*` files are never shipped |

---

## 10. Glossary

| Term | Meaning |
|------|---------|
| **Room pack** | One shell GLB + lightmaps + slots, surfaces, viewpoints and hotspots manifest for a room type |
| **Shell** | Walls, floor, ceiling, windows, doors modelled as one custom piece (not per-item) |
| **Slot** | A named anchor in the room that accepts a category of items with a footprint limit (e.g. `sofa_main`) |
| **Surface** | A re-skinnable shell mesh (wall, feature wall, floor, ceiling) |
| **Item** | A catalogue object (one library row) with variants and re-skinnable parts |
| **Variant** | A preset combination of materials/options for an item (e.g. "Bouclé ivory, walnut legs") |
| **Theme pack** | Palette, material presets, default slot fill, lighting preset, imagery, copy and accent tokens |
| **Viewpoint** | A named camera anchor the visitor can jump to |
| **Light group** | A set of lights baked together into one additive lightmap (daylight, ceiling, lamps) |
| **Design / DesignState** | The serialisable description of everything the visitor changed |
| **BOM** | Bill of materials: the list of items, materials and finishes derived from a design |
| **Tier** | Rendering quality level: T1 full 3D, T2 reduced 3D, T3 panorama mode |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
