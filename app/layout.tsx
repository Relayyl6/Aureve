import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Jost } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { colors } from "@/lib/design-tokens";
import { siteConfig } from "@/lib/site-config";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-display-loaded",
});

const jost = Jost({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-body-loaded",
});

import { getCanonicalBaseUrl } from "@/lib/seo/metadata";

const BASE_URL = getCanonicalBaseUrl();

export const metadata: Metadata = {
  metadataBase: BASE_URL,
  title: {
    default: `${siteConfig.companyName} | Interior Design & 3D Room Visualiser in Abuja`,
    template: `%s | ${siteConfig.companyName}`,
  },
  description:
    "Boutique interior design and spatial styling studio in Abuja, Nigeria. Step into a realistic 3D room, shape your space, and request a design consultation.",
  keywords: [
    "Auréve Studio",
    "interior design Abuja",
    "3D room visualiser Nigeria",
    "bespoke interiors Abuja",
    "luxury home styling",
  ],
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: ["/favicon.svg"],
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: siteConfig.companyName,
    title: `${siteConfig.companyName} | Interior Design & 3D Room Visualiser in Abuja`,
    description:
      "Boutique interior design and spatial styling studio in Abuja, Nigeria. Experience full-scale rooms before ordering.",
    url: "/",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: `${siteConfig.brandDisplay} STUDIO — ${siteConfig.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.companyName} | Interior Design & 3D Room Visualiser in Abuja`,
    description:
      "Boutique interior design and spatial styling studio in Abuja, Nigeria.",
    images: ["/opengraph-image"],
  },
};

export const viewport: Viewport = {
  themeColor: colors.burgundy800,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const APPEARANCE_BOOT_SCRIPT = `(function(){try{var a=localStorage.getItem("aureve:appearance")==="burgundy"?"burgundy":"ivory";var d=document.documentElement;d.dataset.appearance=a;d.dataset.surface=a==="burgundy"?"dark":"light";}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-NG"
      suppressHydrationWarning
      className={`${cormorant.variable} ${jost.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT_SCRIPT }} />
      </head>
      <body className="antialiased selection:bg-[var(--burgundy-800)] selection:text-[var(--ivory-50)]">
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
