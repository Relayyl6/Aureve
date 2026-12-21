import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";

const DEFAULT_CANONICAL_BASE = "https://aureve.studio";

export function getCanonicalBaseUrl(): URL {
  const raw = (siteConfig.siteUrl ?? "").trim();
  if (raw) {
    try {
      return new URL(raw);
    } catch {
      // Fallback safely if invalid env URL
    }
  }
  return new URL(DEFAULT_CANONICAL_BASE);
}

type BuildPageMetadataInput = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
};

/**
 * Generates unified OpenGraph, Twitter, canonical URL, and indexing metadata
 * using Auréve Studio's brand logo preview card (`/opengraph-image`).
 */
export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: BuildPageMetadataInput): Metadata {
  const fullTitle = path === "/" ? title : `${title} | ${siteConfig.companyName}`;
  const ogImage = {
    url: "/opengraph-image",
    width: 1200,
    height: 630,
    alt: `${siteConfig.brandDisplay} STUDIO — ${siteConfig.tagline}`,
  };

  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type: "website",
      locale: "en_NG",
      siteName: siteConfig.companyName,
      title: fullTitle,
      description,
      url: path,
      images: [ogImage],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: ["/opengraph-image"],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}
