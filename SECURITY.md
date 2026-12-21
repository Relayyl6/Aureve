# SECURITY.md

Public surface: a marketing site, an anonymous configurator that **writes** (designs, snapshots), one enquiry form, an admin, and a catalogue whose assets carry legal weight. Related: [ADMIN.md](./ADMIN.md) · [ASSET-PIPELINE.md](./ASSET-PIPELINE.md) · [DATA-MODEL.md](./DATA-MODEL.md) · [DEPLOYMENT.md](./DEPLOYMENT.md) · [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 1. Threat model (short)

| Asset | Threat | Control |
|-------|--------|---------|
| Admin access | Credential theft, unauthorised sign-in | Auth provider (passkey/MFA available), **allowlist**, server-side `requireAdmin()` on every mutation, optional Cloudflare Access |
| Enquiries (personal data) | Leak, scraping, over-retention, spam | Private tables, masked logs, Turnstile + rate limits, retention cron, access only via admin |
| Anonymous designs | Spam/abuse, storage bloat, enumeration of others' designs | Unguessable 100-bit ids, size caps, rate limits, kill-switch (`accept_designs`), expiry, `noindex` |
| Edit tokens | Theft, XSS exfiltration | Stored only as hash; `HttpOnly`-style handling not possible in localStorage, so tokens are **single-design, low-value, revocable**; strict CSP; no third-party scripts in the configurator |
| Snapshots | Malicious upload, storage abuse, illegal imagery | Presigned PUT constrained by type/size/key/TTL; server verifies object; dimensions and MIME checked; per-design and per-IP quotas; canvas-origin only (the *app* generates the image) |
| `DesignState` | Injection of unknown ids/URLs, oversized or impossible combinations | Zod + catalogue allowlist validation (client and server); never fetch a URL from design data |
| Catalogue and assets | **Licence breach**, tampering, brand/IP issues | `assets` ledger with verification, CI publish gate, private evidence bucket, content-hashed immutable files, IP/cultural flags |
| 3D files | Hotlinking and download | Accept that anything delivered can be downloaded; protect via licences and attribution, not DRM; rate-limit anomalous asset egress |
| Secrets | Leakage | Secrets only in platform secrets/`.env.local`; never `NEXT_PUBLIC_` (except publishable keys) |
| Availability | Bot traffic, asset hammering | Cloudflare WAF, CDN caching of immutable assets, rate limits |
| Brand integrity | Defacement via admin content | Draft/publish flow, audit log, HTML sanitised in Markdown |

## 2. Authentication and authorisation

- `lib/auth/admin.ts → requireAdmin()` returns `{ email, role }` or throws `401/403`; called at the top of **every** `/api/admin/*` handler, server action and admin page. Roles: `owner`, `studio`.
- Compare emails case-insensitively with `ADMIN_ALLOWLIST` (secret); **fail closed** if empty. Require **verified** email from the provider.
- Same-origin only for mutations (`Origin`/`Sec-Fetch-Site`), cookies `Secure; HttpOnly; SameSite=Lax`.
- `studio` role cannot read enquiry contact details unless the owner grants it (P2).
- Client accounts (P2) are a separate role with access **only to their own designs**; every design endpoint re-checks ownership server-side.

## 3. The public write endpoints

### 3.1 `POST /api/designs` and `PATCH /api/designs/[id]`
1. Reject if `site_settings.accept_designs` is false.
2. Zod parse + `validate.ts` (ids exist and are published, slot/surface/part rules, renter mode, payload ≤ 16 KB).
3. Rate limit: 20 creations / hour / IP-hash; 200 / day globally burst-tolerant; **Turnstile** (invisible) on creation after N anonymous creations from a client.
4. Generate id (CSPRNG, 20-char Crockford base32) and edit token (≥ 128 bits); store `sha256(token)`; return the token **once**.
5. `PATCH` requires the token (constant-time compare against the hash). Never accept `roomId`, `roomVersion` or `themeId` changes without re-validation.
6. Insert `expires_at` for designs without an enquiry (retention Q23).

### 3.2 Snapshot upload (`/api/designs/[id]/snapshots/presign`)
Auth by edit token; allow `image/webp` and `image/png` only; ≤ 400 KB each; ≤ 6 per design; key server-generated (`designs/{id}/{viewpoint}-{hash}.webp`); TTL 10 min; **HEAD-verify** after upload; reject dimension/MIME mismatch; orphan reaper after 24 h.

### 3.3 `POST /api/enquiries`
- Zod parse (reject unknown keys); **honeypot** `website` empty; **Turnstile** verified server-side; **consent must be `true`** and timestamped.
- Rate limit 5 / 10 min / IP-hash and 30 / day globally.
- **Insert the row first** (with `design_id`), then send email via Resend: plain text + escaped HTML; user values never in headers (`from`/`subject` are fixed templates; `reply_to` = validated email only).
- Store `ip_hash = sha256(ip + daily salt)`; never the raw IP.
- Design links in emails use the public share URL, not the edit token.

## 4. Data protection (NDPA 2023 principles; not legal advice)

| Principle | Implementation |
|-----------|----------------|
| Notice and consent | Privacy notice + explicit consent checkbox on the form; wording reviewed by the client's lawyer (Q22) |
| Purpose limitation | Enquiry data used to respond and, if the visitor agrees, to follow up |
| Minimisation | Only name, email, optional phone/city; designs carry no personal data |
| Retention | Anonymous designs `[PLACEHOLDER 12 months]`; enquiries per notice; events aggregated |
| Security | Encryption in transit and at rest (platform), least privilege, audit logs, masked logging |
| Subject rights | Email-based access/delete; admin "delete enquiry + design" action recorded in audit |
| Processors | Cloudflare, Resend, auth provider; list in the notice; cross-border transfer language reviewed |
| Breach | Runbook in §9; notify the owner immediately; regulatory notification guidance from counsel |
Audience includes diaspora (UK/EU/US): the notice also covers GDPR-style rights as good practice.

## 5. HTTP security headers (middleware / `_headers`)

| Header | Value |
|--------|-------|
| `Content-Security-Policy` | `default-src 'self'; img-src 'self' https://assets.<domain> data: blob:; media-src 'self' https://assets.<domain>; script-src 'self' 'nonce-…' 'wasm-unsafe-eval' https://challenges.cloudflare.com https://static.cloudflareinsights.com <auth-provider>; worker-src 'self' blob:; connect-src 'self' https://assets.<domain> https://<r2-account>.r2.cloudflarestorage.com <auth-provider>; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), interest-cohort=(), accelerometer=(self), gyroscope=(self)` (device-motion look-around is opt-in) |
| `X-Frame-Options` | `DENY` |
| `Cross-Origin-Opener-Policy` | `same-origin` |

3D specifics: `wasm-unsafe-eval` and `worker-src blob:` are needed for Meshopt/Draco/KTX2 decoders; keep them scoped to `/visualise` and `/d/*` via per-route CSP if the framework allows. Maps embed is loaded only on tap (frame-src added on demand).

## 6. Asset and licence integrity

- **No public asset without a verified `assets` row** (`verified_at`, `commercial_use_ok`). CI blocks publish; the public catalogue endpoint filters on it again (defence in depth).
- Runtime assets are **immutable and content-hashed**; the manifest stores `sha256`; the loader may verify hashes for critical assets in dev/test.
- Licence evidence (PDFs, receipts, contracts) lives in the **private** bucket with versioning; deletion requires `studio` + owner confirmation.
- **Withdrawal drill** (a vendor or artist revokes): hide item → saved designs fall back to the slot default with a notice → delete from public bucket → keep source and evidence.
- **Brand-neutral generics**: IP-HIGH/IP-WATCH rows (ITEM-LIBRARY §6) require an art-director sign-off recorded on the asset.
- Attribution page `/credits` generated from `attribution_required` rows.

## 7. Dependency and supply-chain hygiene

- Lockfile committed; `pnpm audit` in CI (fail on high/critical); Renovate weekly; **pin `three` exactly** and review its addon imports.
- Minimal dependencies; no unmaintained 3D/animation helpers; decoders (Meshopt/KTX2/Draco) from the pinned three/gltf-transform versions, self-hosted, no CDN.
- **No third-party scripts** in `/visualise` beyond Turnstile and analytics.
- Secrets scanning (gitleaks) pre-commit and CI; asset pipeline tools run in CI containers with no network to private buckets except via the publish step.

## 8. Abuse and content safety

- Free-text fields (`lifestyleText`, notes, enquiry message) are length-capped, stored as plain text, **escaped** wherever rendered, never interpreted as HTML or prompts.
- Design titles are optional, ≤ 80 chars, escaped; no user-supplied images in designs in P1 (frames show neutral placeholders).
- Shared designs show **no personal data**. "Report this design" link (P2) hides a design pending review.
- If an LLM is later used for Personalised Lifestyle suggestions (D-07 option), it receives only the sanitised free text, returns **catalogue ids from an allowlist**, and has no tools or network access.

## 9. Incident basics

- Rotate: auth secrets, R2 keys, Resend key, Turnstile secret, `ADMIN_ALLOWLIST` (immediately if the owner's email is compromised).
- Data restore: D1 Time Travel; sources and evidence are the source of truth for assets.
- Breach of enquiries: disable the form (`accept_designs` kill-switch + form flag), rotate keys, review `admin_audit`, notify the owner; counsel advises on notification.
- Keep a `SECURITY-CONTACT` line in the repo README.

## 10. Acceptance

- [ ] Unauth → 401, non-allowlisted → 403 for every admin route (automated enumeration test)
- [ ] `POST /api/designs` rejects unknown ids, impossible slot/material combos, renter-mode violations, oversize payloads, over-limit rates
- [ ] `PATCH` without/with wrong token → 403; token never logged or returned again
- [ ] Presign rejects wrong type/size/count/key; HEAD-verify rejects mismatches
- [ ] Enquiry rejects honeypot, missing Turnstile, no consent, oversize, rate-limited
- [ ] Headers present on all responses (e2e); decoders work under the CSP
- [ ] No secret in the client bundle (CI grep)
- [ ] Publishing an asset without a verified licence row fails in CI **and** is invisible on the public endpoint
- [ ] `aureve-sources` objects return 403/404 publicly
- [ ] Withdrawal drill passes (saved designs still render)
