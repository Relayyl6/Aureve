# DEPLOYMENT.md: Cloudflare Setup, Environments & Handover

Related: [ARCHITECTURE.md](./ARCHITECTURE.md) §11 · [ASSET-PIPELINE.md](./ASSET-PIPELINE.md) · [SECURITY.md](./SECURITY.md) · [SEO.md](./SEO.md) · [DATA-MODEL.md](./DATA-MODEL.md)

> Commands and dashboard labels change over time. Treat steps as the **intent**; confirm against current Cloudflare, OpenNext, auth-provider and Resend docs.

## 1. Environments

| Env | URL | Data | Purpose |
|-----|-----|------|---------|
| local | `localhost:3000` | local D1 (`--local`), R2 emulation | development; greybox room + placeholders |
| preview | per-PR `*.workers.dev` | separate D1 + R2 (staging) | review, e2e, **client demo links** |
| production | `https://<domain>` | production D1 + R2 | live |

Never share D1/R2 between preview and production. **Preview must be reachable on a phone** (the owner opens it on her own device; this is how Phase 1 is approved).

## 2. One-time Cloudflare setup (production)

1. **Account and domain:** add the domain (Q4) to Cloudflare; nameservers; Always HTTPS, HSTS, TLS 1.2+. Register `aureve` handles and the ASCII domain (the accent cannot be used; DECISIONS D-10).
2. **R2:** create `aureve-assets` (public via custom domain `assets.<domain>`) and `aureve-sources` (**private**, versioning on, lifecycle rules for old bakes). API token with object read/write on both. Apply CORS (§5). **Disable `r2.dev`** public URLs.
3. **D1:** `wrangler d1 create aureve-db`; binding `DB`; `pnpm db:migrate:prod`; then `pnpm catalogue:import --env production` (1,164 items + 141 materials as drafts).
4. **Workers:** deploy the OpenNext build; routes for `<domain>/*` and `www`; R2 incremental-cache binding. Keep the worker bundle small: **three.js and decoders are static client assets, never in the server bundle.**
5. **Cache rules:** cache everything on `assets.<domain>` (edge TTL 1 year, keys are immutable); bypass on `/admin*`, `/api/*`; short edge cache for `/d/*` and `/api/catalogue` with tag purge on publish.
6. **WAF / rate limiting:** `POST /api/designs` (20/h/IP), `/api/designs/*/snapshots/presign`, `POST /api/enquiries` (5/10 min/IP), `/api/admin/*` (120/min); bot-fight mode on `/api/*`.
7. **Turnstile:** widget for the domain (managed/invisible).
8. **Cron Triggers:** daily (expire anonymous designs, orphan reaper for `aureve-assets` and snapshots, enquiry retention), weekly (backup export), hourly (health ping).
9. **Web Analytics:** enable for the zone; or Plausible.
10. **Email (Resend):** verify the domain (SPF/DKIM/DMARC); `CONTACT_FROM_EMAIL = studio@<domain>`; `CONTACT_TO_EMAIL = [PLACEHOLDER: owner email]` (Q2).
11. **Auth provider:** create the app, restrict sign-up (allowlist/invitation), add the production domain, copy keys; enable passkeys/MFA for the owner.
12. **Image Transformations** (for portfolio photography): enable and allow `assets.<domain>`.

## 3. Environment variables

| Variable | Scope | Where from |
|----------|-------|-----------|
| `NEXT_PUBLIC_SITE_URL` | public | final URL |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | public | Turnstile |
| Auth provider public key | public | provider |
| Auth provider secret | secret | provider |
| `ADMIN_ALLOWLIST` | secret | owner's email(s); **no default** (Q2) |
| `R2_ACCOUNT_ID` / `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` | secret | R2 token |
| `ASSETS_BASE_URL` | var | `https://assets.<domain>` |
| `R2_BUCKET_ASSETS` / `R2_BUCKET_SOURCES` | var | bucket names |
| `RESEND_API_KEY` | secret | Resend |
| `CONTACT_TO_EMAIL` / `CONTACT_FROM_EMAIL` | var | see above |
| `TURNSTILE_SECRET_KEY` | secret | Turnstile |
| `IP_HASH_SALT` | secret | random 32 bytes (rotated daily by cron) |
| `FEATURE_ACCOUNTS`, `FEATURE_BOOKING`, `FEATURE_SHOP` | vars | default false in P1 |
| `IMAGE_STRATEGY` | var | `transform` \| `variants` (portfolio images) |

Provide `.env.example` with every key, no values. Secrets via `wrangler secret put`/dashboard, **never committed**.

## 4. CI/CD

- GitHub Actions: lint/typecheck/unit/catalogue/assets/build/size-limit/e2e/Lighthouse ([TESTING.md](./TESTING.md) §12).
- `main` → auto-deploy to **preview**; production is a **manual approval** (tag `v*` or `workflow_dispatch`).
- **Asset publish** (`pnpm asset:publish`) is a separate, audited workflow (studio role): validate → upload to `aureve-assets` → write `assets` row → purge `catalogue` tag. Assets are immutable, so rollbacks only repoint rows.
- Migrations run **before** the new Worker version goes live and must be backward compatible with the previous version.
- Rollback: redeploy the previous Worker version; D1 Time Travel for data; `assets` pointers for catalogue.

## 5. R2 CORS

Only snapshots upload from browsers (and, in P3, quarantine model intake). Allow `PUT/GET/HEAD` from the production origin (+ staging and `localhost` during development), headers `Content-Type`, `Content-Length`, `x-amz-*`, expose `ETag`. Remove non-production origins at launch.

## 6. Launch checklist

**Content and brand**
- [ ] Vector logo master received and integrated; no ™/® unless registered (Q6)
- [ ] Brand colours and fonts approved (BRAND-ASSETS, DESIGN §3)
- [ ] Contact details (WhatsApp, email, address), socials, domain confirmed (Q2-Q4); WhatsApp tested from a real phone
- [ ] Privacy notice and consent wording lawyer-reviewed (Q22); retention periods set (Q23)
- [ ] Hidden sections still hidden unless real content exists (portfolio, journal, shop, testimonials)
- [ ] No placeholder or third-party names from `/brand/ref-*` anywhere public

**Configurator**
- [ ] Spike gates met on the reference Android over throttled data; phone recording shared with the client
- [ ] Living room manifest validated; **all 61 P1 rows resolved**; three themes + Neutral published
- [ ] Every runtime asset has a **verified licence row**; `/credits` generated; IP-HIGH rows signed off
- [ ] Renter mode verified (9 `P` pickers hidden, 15 `L` tagged)
- [ ] Tiers verified: T1, T2, T3 (forced), context-loss recovery
- [ ] Colour disclaimer visible at save/consult

**Technical**
- [ ] Lighthouse budgets met on the production URL for marketing pages; configurator budgets met (ACCESSIBILITY-PERFORMANCE §1.2)
- [ ] CORS reduced to production; `r2.dev` disabled; `aureve-sources` private (unauthenticated GET returns 403/404)
- [ ] `robots.txt` allows indexing; `/d/*`, `/admin`, `/account` noindex
- [ ] Sitemap submitted to Search Console + Bing
- [ ] Email deliverability (SPF/DKIM/DMARC pass); form → inbox < 1 min; design card in the email
- [ ] 404, error pages, favicons from the monogram redraw, OG image, manifest
- [ ] Backups verified (restore dry-run); withdrawal drill passed
- [ ] Rate limits and Turnstile active; `accept_designs` kill-switch tested

**Handover**
- [ ] Owner can sign in, open an enquiry with its 3D design, mark it contacted and WhatsApp the visitor from her phone (live walkthrough)
- [ ] Owner has the one-page guide (§7), developer/studio contact, and the Cloudflare ownership plan (Q24)

## 7. Owner's one-page guide (ship as an `/admin` help dialog + PDF)

1. Sign in at `/admin` with your email.
2. **Enquiries** show new requests. Tap one to see the visitor's details, **their designed room in 3D**, the list of items and materials, and snapshots.
3. Tap **WhatsApp** to message them (it's pre-written with their design link), then mark **Contacted**.
4. **Designs** shows rooms people saved: use it to see which themes, colours and sofas are popular.
5. **Settings**: update your phone, WhatsApp, Instagram and availability.
6. *(Phase 2)* **Catalogue**, **Materials**, **Themes**, **Portfolio**, **Journal**: edit descriptions, hide or feature items, build a theme, publish a project.
7. Nothing you delete is gone for 30 days.

## 8. Handover and ownership (Q24)

- Preferred: Cloudflare account **owned by the client**, developer added as a member; repo transferred or client added as owner; auth/Resend/Turnstile on the client's accounts; **the private `aureve-sources` bucket (licence evidence) is the client's asset and must transfer with the account.**
- If hosted initially on the developer's account: documented migration (export D1, copy buckets with `rclone` including versions, re-point DNS, rotate every secret).
- Provide: architecture diagram, env var list, runbook (§9), credentials via a password manager share, the asset-pipeline guide, and the catalogue import instructions.
- **Monthly visibility note** (template): *"This month: X visitors, Y entered the room, Z saved a design, N consultation requests (W via WhatsApp). Top theme: …; most-changed item: …; suggestions: …"*

## 9. Runbook

| Situation | Action |
|-----------|--------|
| Room won't load / blank canvas | Check `assets.<domain>` DNS/cert and CORS; check the room manifest and asset hashes; force tier T3 via feature flag; confirm CDN cache rules |
| Slow loads in Nigeria | Check cache hit ratio; verify immutable headers; confirm KTX2/Meshopt (not raw textures); check first-interactive payload ≤ 2.2 MB |
| Many context-loss or crash reports | Lower default tier thresholds; reduce texture tier; review memory LRU; check RUM `memory_warning` |
| Admin can't sign in | Check `ADMIN_ALLOWLIST`, provider domain/keys; use Cloudflare Access fallback |
| Enquiry emails missing | Check Resend logs/DNS; enquiries are in `/admin/enquiries` with `email_status` |
| Abuse of designs/snapshots | Flip `accept_designs` off; tighten WAF rules; purge expired rows |
| Bad data after a mistake | D1 Time Travel restore; unhide items; repoint assets |
| Licence complaint | Withdrawal drill (ASSET-PIPELINE §9) |
| Suspected compromise | Rotate secrets (SECURITY §9), review `admin_audit` |
| Restore from backup | Re-create D1, run `scripts/restore.ts`, verify keys in R2 and `assets` rows |

## 10. Post-launch (first 30 days)

Week 1: verify indexing, field Web Vitals, configurator RUM (tier mix, time-to-interactive by network), fix reported issues. Weeks 2-4: Google Business Profile, first designs reviewed with the owner, check funnel drop-offs (where visitors leave before `first_change`), tune default themes, decide what to model next from "most-wanted but missing" signals.
