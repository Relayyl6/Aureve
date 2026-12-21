# TESTING.md: Quality Gates

Related: [AGENTS.md](./AGENTS.md) §6 · [ACCESSIBILITY-PERFORMANCE.md](./ACCESSIBILITY-PERFORMANCE.md) · [SECURITY.md](./SECURITY.md) · [ROADMAP.md](./ROADMAP.md) · [ITEM-LIBRARY.md](./ITEM-LIBRARY.md)

## 1. Milestone gate (must pass before marking any milestone complete)

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm test:catalogue      # library import, counts, invariants
pnpm test:assets         # validator, budgets, licences
pnpm test:e2e            # Playwright (software WebGL) against preview
pnpm lighthouse:ci       # marketing-page budgets
pnpm test:budgets        # bundle size, draw calls, triangles, texture memory
# plus the MANUAL device gate (§8) for any milestone touching the configurator
```

## 2. Unit tests (Vitest)

| Area | Cases |
|------|-------|
| `lib/configurator/schema.ts` | `DesignState` valid/invalid; unknown keys stripped; version migration; payload > 16 KB rejected |
| `lib/configurator/validate.ts` | Unknown item/material id; item not allowed in slot; material not allowed on part/surface; unpublished id; **renter mode rejects every `permanent` row**; footprint overflow; layout preset validity |
| `lib/configurator/bom.ts` | Stable ordering; groups by zone; includes variant/material names; no prices unless set |
| `lib/configurator/materials.ts` | Real-world UV scale (60 cm tile → 0.6 m repeat); tint math; sRGB/linear correctness |
| `lib/configurator/lighting.ts` | Preset weights sum rules; additivity: combined groups reproduce expected uniform values; interpolation endpoints |
| `lib/configurator/camera.ts` | Easing endpoints; viewpoint FOV by orientation; clamp limits; reduced-motion = cut |
| `lib/configurator/tier.ts` | Tier decision table (WebGL2 absent → T3; low memory → T2; saveData → T2; fps step-down logic) |
| `lib/configurator/loader.ts` | LRU eviction disposes geometry/material/texture (mock three); prefetch ordering; retry/backoff |
| `lib/db/import-library.ts` | See §3 |
| `lib/whatsapp.ts` | `wa.me/<digits>?text=…`; encodes unicode/newlines/`&`/`é`; includes design URL; truncates long text; returns null when number null |
| `lib/storage/keys.ts` | Key scheme, hash in key, sanitised names |
| `lib/auth/admin.ts` | Allowlist parsing, case-insensitive, fail-closed when empty |
| `lib/validators/*` | Enquiry (honeypot, consent literal), item update, theme (contrast), publish guards |
| `lib/seo/jsonld.ts` | No empty fields; omits `sameAs`/`telephone` when null; valid JSON |
| Visibility rules | Sections hide with no data: portfolio, journal, FAQ, shop, testimonials, contact details, social links |
| Design tokens | Every colour pair in DESIGN §3.1 meets its stated ratio (calculated in test) |

## 3. Catalogue tests (`pnpm test:catalogue`)

| Test | Assertion |
|------|-----------|
| Import counts | **1,164 items, 30 categories, 141 materials, 10 material groups** from the client's workbook; mismatch fails |
| Waves | P1 = 61; P2a/P2b/P2c = 190/59/634; P3a/P3b = 56/164 (proposals; changes require updating this test deliberately) |
| Reversibility | 846 R / 162 L / 156 P in the proposal; **every row has a value**; the 9 P1 `P` rows and 15 `L` rows match ROOM-SPEC §6 |
| Frozen slugs | Re-import never changes an existing `slug`; a renamed client row is flagged, not re-slugged |
| Additive merge | Re-import never overwrites an admin-edited column |
| Client decisions | `remove` → hidden; `later` → draft; blank → unchanged |
| P1 coverage | All 61 P1 rows map to a slot/surface or a documented fixed object in `room-living-01` |
| Slot rules | Every slot lists only item slot classes it can host; every item's slot class has at least one slot in some room pack (or is flagged "no room yet") |
| Flags | No `IP-HIGH` item can be published without an art-director sign-off record |
| Themes | Every theme default fill validates in all four presets; contrast checks pass |
| Publish guards | Item cannot publish without model, validated report, verified licence, dims, reversibility |

## 4. Asset tests (`pnpm test:assets`)

Fixtures: a valid M120 GLB, an STL in millimetres, an oversize 2k-texture GLB, a GLB with external URI, a GLB missing `extras.aureve`, and a room pack with and without UV2.

| Test | Assertion |
|------|-----------|
| Validator rejects | Wrong scale, dims off > 3%, oversize bytes/triangles/textures, non-KTX2 textures, external URIs, missing parts/naming, un-hashed filename, missing/unverified licence |
| STL SOP | The fixture goes through the documented steps into a valid GLB (golden-file test of metadata, not visuals) |
| Room pack | Additivity check, UV2 present, lightmap sizes, manifest ↔ GLB node name match |
| Budgets | P1 set total ≤ 10 MB streamed; first-interactive set ≤ 2.2 MB incl. decoders (computed from manifests) |
| Licence ledger | Every file in the runtime manifest has a verified `assets` row; orphan reaper lists zero in a clean state |

## 5. Component tests (Vitest + Testing Library)

- `RoomItemsList` enumerates **every slot and surface** in the manifest and each opens its picker.
- `PickerSheet`: keyboard operable; snap points; clamps at 45% while choosing; button equivalents for drag.
- `SwatchTray`: roving tabindex; every swatch has a text name; selected state not colour-only.
- `OwnerRenterToggle`: hides `permanent` pickers, shows landlord tag on `L`.
- `ThemePicker`: radio semantics; "Describe your own" ≤ 280 chars.
- `ConsultForm`: errors, consent required, design card shown, success/failure states.
- `LiveAnnouncer` announces change/save/error/tier shift.
- `SocialLinks`/`WhatsAppButton`/contact blocks render nothing for null values.
- `Photo` fails on missing alt for published images (dev).
- ESLint rule test: importing `three` outside `components/configurator/**`, `lib/configurator/**` fails.

## 6. End-to-end (Playwright)

Projects: **Desktop Chrome**, **Mobile Chrome (Pixel-class)**, **Mobile Safari (iPhone)**; plus `reducedMotion: 'reduce'` and a `saveData` run. WebGL runs with software rendering (functional only: **not** for fps).

| Flow | Assertions |
|------|-----------|
| Home | No `three` in network log; hero still is LCP; CTA opens theme picker; no console errors |
| Enter the room | Theme → own/rent → portal; panorama visible; 3D `room_ready` event; chunk loaded only after intent |
| Change things | Tap/click hotspot → picker opens; change wall colour, sofa, curtains, rug, lighting; state updates; `RoomItemsList` shows the same values |
| Parallel a11y path | The same flow **keyboard-only via Room items list** reaches an identical `DesignState` |
| Renter mode | `P` pickers hidden; objects still present; landlord tags shown |
| Undo/redo/reset/compare | State transitions correct |
| Save and share | Creates `/d/[id]`; link opens read-only; "Make this yours" forks; edit token never rendered in DOM/logs |
| Consultation | Turnstile mocked; **row inserted before email** (mock Resend asserts order); email failure still shows success and row `failed`; design card in email |
| WhatsApp | href equals expected `wa.me` URL with design link; hidden when number null |
| Tier fallbacks | Force no WebGL2 → panorama mode with consult CTA; force context loss → recovers or falls to T2/T3 preserving state |
| Slow network | 1.5 Mbps/300 ms profile: panorama ≤ 2.5 s; "Lighter mode" offered after the timeout |
| Admin auth | Unauth `/admin` → sign-in; non-allowlisted → forbidden; every `/api/admin/*` 401/403 |
| Admin enquiry | New enquiry appears with snapshots, BOM and viewer; mark contacted; WhatsApp link |
| Catalogue admin (P2) | Publish guard enforced; theme publish guard; renter mode reflects a change after cache purge |
| SEO | Sitemap lists routes; unique meta; JSON-LD present; `/d/*` noindex; `/visualise` HTML has copy without JS |
| Headers | CSP/HSTS etc. present; decoders run under CSP |
| Reduced motion | Cuts instead of glides; no parallax; flow background static; full flow passes |
| Gallery of Rooms | Home hero has no `three` in the network log; theme step: arrow/drag/keyboard moves; T3 coverflow fallback; **list equivalent reachable by keyboard**; idle drift stops when a picker opens |
| Design Line | Saved designs render on the line; compare ≤ 5; Gallery ↔ List toggle preserves selection; reduced motion defaults to list; keyboard arrows move the centre item |
| Drawer/modal/palette | Drawer traps focus, Esc closes, optimistic content then rows; QR hand-off opens `/d/[id]`; `Ctrl/Cmd K` opens the palette and jumps to a slot |

## 7. Accessibility

- `@axe-core/playwright` on Home, Visualise (**each state**: theme, own/rent, exploring, picker open, summary), Shared design, Contact, About, Services, Admin (zero serious/critical).
- Keyboard-only walkthrough scripted for menu, theme picker, Room items list, picker, save/share, consult form.
- Manual: VoiceOver (iOS), TalkBack (Android), NVDA/JAWS + keyboard; 200% zoom; 320 px; forced-colours.
- Contrast unit tests for every token pair and every theme accent.

## 8. Performance and device gate

| Check | Where |
|-------|-------|
| Lighthouse CI (mobile) on Home, Contact, About, Services, Journal | CI |
| `size-limit`: Home first-load ≤ 150 KB gzip, no three; 3D chunk ≤ 450 KB gzip | CI |
| Scene budgets: draw calls, triangles, texture memory per tier from a scripted scene dump | CI |
| **Reference Android** (physical): panorama ≤ 2.5 s, interactive ≤ 12 s at 1.5 Mbps, fps p50 ≥ 30 / p5 ≥ 24 across all 5 viewpoints and during lighting/camera transitions, 40 changes without crash, 5-minute thermal run | **Manual, per configurator milestone**, recorded on video |
| Older iPhone + current iPhone Safari | Manual |
| Desktop integrated-GPU laptop | Manual |
| Slow network and offline mid-session | Manual |
Results are written to `docs/perf-log.md` with device model, RAM, browser version and numbers.

## 9. Visual regression

Playwright screenshots (animations disabled, `?motion=off`) at 390 / 768 / 1440 for Home, Theme picker, Contact, About, Services, 404. For the 3D stage: **deterministic snapshots** of each viewpoint × four presets × four themes from a fixed seed on software WebGL, compared with a loose tolerance (render differences across GPUs are expected; this guards gross regressions, not pixels). Art-director review of snapshots at each theme or room change.

## 10. Security tests

- Route-enumeration test: every `/api/admin/**` handler calls `requireAdmin` (lint + test).
- Design/enquiry/presign abuse cases (SECURITY §10).
- Build output secret scan; `pnpm audit` high/critical = fail.
- Licence gate: publishing an unverified asset fails in CI and is invisible on the public endpoint.

## 11. Test data and fixtures

`tests/fixtures/`: greybox room pack, 12 placeholder items, the asset fixtures in §4, a 40-row mini-workbook (same headers as the real one), a 1,164-row **golden import snapshot** (counts and hashes only, no client text redistribution beyond the client's own repo), synthetic/CC0 images. **No client photos or real people in the repo.**

## 12. CI

GitHub Actions: install → lint → typecheck → unit → catalogue/assets → build → size-limit → Playwright → Lighthouse CI → audit/secret-scan. Preview deployment per PR; required checks block merge. Nightly: full visual-snapshot matrix.

## 13. Definition of "tested" per milestone

| Milestone | Required additions |
|-----------|-------------------|
| P0 foundation | CI skeleton, lint/typecheck/unit, token contrast tests |
| 1.0 Spike | Scene/budget scripts, tier tests, lighting additivity, reference-device log, panorama + slow-network e2e |
| 1.1 Prototype | Catalogue + asset tests, renter mode, save/share, consult e2e, a11y parallel path, axe on all states |
| P2a-P2c | Per-room manifest tests, theme publish guards, accounts, booking, SEO tests, admin catalogue e2e |
| P3 | Model intake validator e2e, shop checkout tests, licence withdrawal drill |
