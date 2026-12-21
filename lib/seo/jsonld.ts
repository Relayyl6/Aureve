import { siteConfig } from "@/lib/site-config";

/**
 * Structured data builders (SEO.md §4, PAGES.md §16).
 * Never emits null/empty fields (`telephone`, `email`, `sameAs`, street address omitted until supplied).
 */
export function buildHomeJsonLd() {
  const baseUrl = siteConfig.siteUrl ?? undefined;
  const nonNullSocials = Object.values(siteConfig.socials).filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );

  const org: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ["ProfessionalService", "HomeAndConstructionBusiness"],
    name: siteConfig.companyName,
    alternateName: ["Aureve Studio", "Aureve Interiors", "Auréve Interiors"],
    description:
      "Boutique interior design and spatial styling studio in Abuja, Nigeria, with an interactive 3D room visualiser.",
    slogan: siteConfig.tagline,
    address: {
      "@type": "PostalAddress",
      addressLocality: siteConfig.city,
      addressCountry: siteConfig.country,
    },
    areaServed: [siteConfig.city, siteConfig.country],
    knowsAbout: [
      "interior design",
      "space planning",
      "3D visualisation",
      "property staging",
      "furniture sourcing",
    ],
  };

  if (baseUrl) {
    org.url = baseUrl;
    org.image = `${baseUrl.replace(/\/$/, "")}/opengraph-image`;
  }
  if (siteConfig.ownerName) {
    org.founder = { "@type": "Person", name: siteConfig.ownerName };
  }
  if (siteConfig.email) {
    org.email = siteConfig.email;
  }
  if (siteConfig.phoneDisplay) {
    org.telephone = siteConfig.phoneDisplay;
  }
  if (nonNullSocials.length > 0) {
    org.sameAs = nonNullSocials;
  }

  const website: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.companyName,
    alternateName: ["Aureve Studio", "Auréve"],
    ...(baseUrl ? { url: baseUrl } : {}),
  };

  return [org, website];
}

export function buildVisualiseJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "Auréve 3D Room Visualiser",
    applicationCategory: "DesignApplication",
    operatingSystem: "Any",
    provider: {
      "@type": "Organization",
      name: siteConfig.companyName,
    },
  };
}

export function buildContactJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: `Book a Design Consultation | ${siteConfig.companyName}`,
    description:
      "Request an interior design consultation with Auréve Studio in Abuja, Nigeria, with your saved 3D room design attached.",
  };
}
