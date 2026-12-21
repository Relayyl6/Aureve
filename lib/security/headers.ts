import { siteConfig } from "../site-config";

/**
 * HTTP Security Headers & CSP builder (SECURITY.md §5).
 * Scopes `'wasm-unsafe-eval'` and `worker-src blob:` strictly to 3D routes (`/visualise`, `/d/*`).
 */
export function buildCspHeader(options: { allowWasm: boolean; assetsBaseUrl?: string }): string {
  const assetsOrigin = options.assetsBaseUrl ?? (siteConfig.siteUrl ? `https://assets.${siteConfig.slugBrand}.com` : "");
  const assetSrc = assetsOrigin ? ` ${assetsOrigin}` : "";
  const scriptWasm = options.allowWasm ? " 'wasm-unsafe-eval'" : "";
  const workerSrc = options.allowWasm ? "'self' blob:" : "'self'";

  return [
    "default-src 'self'",
    `img-src 'self'${assetSrc} https://images.unsplash.com data: blob:`,
    `media-src 'self'${assetSrc}`,
    `script-src 'self' 'unsafe-inline'${scriptWasm} https://challenges.cloudflare.com https://static.cloudflareinsights.com`,
    `worker-src ${workerSrc}`,
    `connect-src 'self'${assetSrc} https://challenges.cloudflare.com`,
    "frame-src https://challenges.cloudflare.com",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

export function getSecurityHeaders(options: { allowWasm: boolean; assetsBaseUrl?: string }) {
  return [
    {
      key: "Content-Security-Policy",
      value: buildCspHeader(options),
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    {
      key: "X-Content-Type-Options",
      value: "nosniff",
    },
    {
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), interest-cohort=(), accelerometer=(self), gyroscope=(self)",
    },
    {
      key: "X-Frame-Options",
      value: "DENY",
    },
    {
      key: "Cross-Origin-Opener-Policy",
      value: "same-origin",
    },
  ];
}
