import type { Metadata } from "next";
import { ConsultForm } from "@/components/marketing/ConsultForm";
import { ContactHeroShowcase } from "@/components/marketing/ContactHeroShowcase";
import { buildContactJsonLd } from "@/lib/seo/jsonld";
import { siteConfig } from "@/lib/site-config";

import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Book a Design Consultation",
  description:
    "Tell Auréve Studio in Abuja, Nigeria about your space and attach your saved 3D room design.",
  path: "/contact",
});

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<{
    design?: string;
    from?: string;
    direction?: string;
    artwork?: string;
  }>;
}) {
  const { design, from, direction, artwork } = await searchParams;
  const validDesignId =
    design && /^[0-9A-HJKMNP-TV-Z]{20}$/.test(design) ? design : null;
  const fromStudio = from === "studio";
  const directionParam = typeof direction === "string" && direction.trim().length > 0
    ? direction.trim().slice(0, 180)
    : null;
  const artworkParam = typeof artwork === "string" && artwork.trim().length > 0
    ? artwork.trim().slice(0, 180)
    : null;
  const jsonLd = buildContactJsonLd();

  return (
    <div className="overflow-x-clip bg-[#FAF9F6] text-[#180A0F] transition-colors duration-300 [[data-appearance=burgundy]_&]:bg-[#16050B] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <ContactHeroShowcase fromStudio={fromStudio} />

      <section
        id="consultation-form"
        aria-label="Design consultation brief and enquiry form"
        className="relative overflow-x-clip border-t border-[#E6DFD5] bg-[#F7F5F0] px-5 py-20 transition-colors duration-300 sm:px-10 sm:py-28 [[data-appearance=burgundy]_&]:border-[#C89B54]/18 [[data-appearance=burgundy]_&]:bg-[#1B070E]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 left-4 z-0 select-none sm:top-6 sm:left-8"
        >
          <span className="font-display block text-[clamp(5rem,13vw,13rem)] leading-[0.82] tracking-[-0.04em] text-[#180A0F]/[0.05] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/[0.06]">
            STUDIO
          </span>
        </div>

        <div className="relative z-10 mx-auto max-w-[1320px]">
          <ConsultForm
            design={validDesignId ? { id: validDesignId } : null}
            whatsappE164={siteConfig.whatsappE164}
            fromStudio={fromStudio}
            initialDirection={directionParam}
            initialArtwork={artworkParam}
          />
        </div>
      </section>
    </div>
  );
}
