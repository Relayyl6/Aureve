# public/: Auréve starter assets

Drop this folder's contents into your Next.js `public/` directory (keep the sub-folders).

> **Status: placeholders built by us, not the client's final brand files.** The wordmark is set in **Cormorant Garamond (SIL OFL)** and converted to vector outlines; the monogram is our **geometric redraw** of the supplied logo's ideas (arch + A + four-point star + swash). They are clean enough to build and demo with. Replace the `logo/` and `icons/` files when the client's vector master arrives (BRAND-ASSETS §5), and **do not add ™/®** until she confirms the mark is registered.

## Files

| Path | Use |
|------|-----|
| `favicon.ico` (16/32/48) · `favicon.svg` | Browser tab icon (burgundy tile, gold arch + A) |
| `apple-touch-icon.png` (180) | iOS home screen |
| `icons/icon-192.png` · `icon-512.png` · `icon-maskable-512.png` · `icon.svg` | PWA/manifest icons (maskable has a safe zone) |
| `manifest.webmanifest` | Name "Auréve Studio", theme `#4A0E1E`, background `#2A000A` |
| `logo/aureve-wordmark-{burgundy,gold,ivory}.svg` | AURÉVE only |
| `logo/aureve-lockup-interiors-{…}.svg` | AURÉVE + rules + INTERIORS (as the supplied logo) |
| `logo/aureve-lockup-tagline-{…}.svg` | Lockup + *The Art of Living Beautifully.* |
| `logo/aureve-monogram-{…}.svg` | Arch + A + star + swash |
| `og/og-default.png` · `twitter-default.png` (1200×630) | Default social share image |
| `patterns/flowing-gold-lines.svg` (+ `-1600.png`) | Hero/section background (burgundy field, gold lines) |
| `patterns/arch-frame-gold.svg` | Double-hairline arch for alcoves, hotspots, image windows |
| `patterns/star-glyph-gold.svg` | The four-point star (loader dot, save glint, dividers) |
| `fonts-licence/OFL-Cormorant.txt` | Licence for the font used to draw the wordmark |

Colour choice: **gold** versions for dark/burgundy surfaces, **burgundy** for ivory/white, **ivory** for photos or dark neutrals. Gold on white/ivory fails contrast (≈2.4:1): use it only as ornament there (DESIGN §3.1).

## Wire-up (Next.js App Router)

```ts
// app/layout.tsx
export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL!),
  title: { default: "Auréve Studio | Interior Design & 3D Room Visualiser in Abuja", template: "%s | Auréve" },
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/favicon.ico" }], apple: "/apple-touch-icon.png" },
  openGraph: { images: ["/og/og-default.png"], siteName: "Auréve Studio", locale: "en_NG" },
  twitter: { card: "summary_large_image", images: ["/og/twitter-default.png"] },
  themeColor: "#4A0E1E",
};
```
Use the SVGs with `<img>` or as imports; for the header wordmark prefer the **live-text placeholder only until** you swap in the vector master. Fonts: load Cormorant Garamond and Jost with `next/font/google` (self-hosted at build), not from this folder.

## Not included (needs the client or a designer)
Official vector logo and variants · brand seal · seamless **arch pattern** tile (only the single arch frame is provided) · licensed photography/renders · theme panoramas (`public/panoramas/*`, produced by the 3D pipeline) · real social/OG images per project.
