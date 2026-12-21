import type { Metadata } from "next";
import Link from "next/link";
import { StudioWalkthroughReel } from "@/components/marketing/StudioWalkthroughReel";
import { ElongatedO } from "@/components/brand/ElongatedO";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { PillButton } from "@/components/ui/PillButton";
import { copy } from "@/lib/copy";
import { siteConfig } from "@/lib/site-config";

import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Auréve — Our Studio & Story",
  description:
    "Auréve Studio in Abuja, Nigeria — bespoke interior design and full-scale 3D room visualisation built around the feeling of home.",
  path: "/aureve",
});

const STUDIO_PILLARS = [
  {
    number: "01",
    title: "Built to real scale",
    body: "Every sofa, wall, and ceiling cove matches metric room proportions before ordering.",
  },
  {
    number: "02",
    title: "For owners and renters",
    body: "Filter structural installations from reversible changes that leave paintwork clean.",
  },
  {
    number: "03",
    title: "From room to conversation",
    body: "Save your spatial study and send it straight into a WhatsApp studio consultation.",
  },
] as const;

const SIGNATURE_DIRECTIONS = [
  {
    id: "japandi",
    name: copy.themes.japandi.name,
    oneLiner: copy.themes.japandi.oneLiner,
    imageSrc: "/images/gallery/japandi-washi.jpg",
    alt: "Japandi and Wabi-Sabi living room direction",
  },
  {
    id: "contemporary-luxury",
    name: copy.themes["contemporary-luxury"].name,
    oneLiner: copy.themes["contemporary-luxury"].oneLiner,
    imageSrc: "/images/gallery/luxury-velvet.jpg",
    alt: "Contemporary Luxury interior direction",
  },
  {
    id: "lifestyle-art",
    name: copy.themes["lifestyle-art"].name,
    oneLiner: copy.themes["lifestyle-art"].oneLiner,
    imageSrc: "/images/gallery/art-gallery.jpg",
    alt: "Personalised Lifestyle Art interior direction",
  },
] as const;

/**
 * Brand story and studio walkthrough showcase for Auréve Studio (/aureve).
 * Wrapped in <Header /> and <Footer /> by app/(marketing)/layout.tsx.
 * Pure Server Component; strictly uses verified client brand copy and siteConfig.
 */
export default function AureveStoryPage() {
  return (
    <div className="bg-[#FAF9F6] text-[#180A0F] transition-colors duration-300 [[data-appearance=burgundy]_&]:bg-[#16050B] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
      {/* Editorial Hero */}
      <section
        aria-label="Auréve Studio introduction"
        className="relative overflow-hidden px-5 pt-28 pb-12 sm:px-10 sm:pt-36 sm:pb-16"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-16 right-4 z-0 select-none sm:top-20 sm:right-10"
        >
          <span className="font-display block text-[clamp(4.5rem,14vw,13rem)] leading-[0.82] tracking-[-0.04em] text-[#180A0F]/[0.04] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/[0.05]">
            AURÉVE
          </span>
        </div>

        <div className="relative z-10 mx-auto max-w-[1240px]">
          <Eyebrow className="text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
            {siteConfig.companyName} · {siteConfig.city}, {siteConfig.country}
          </Eyebrow>

          <h1 className="font-display mt-4 max-w-4xl text-[clamp(2.6rem,6vw,5.4rem)] leading-[0.98] tracking-[-0.025em] text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
            {siteConfig.philosophy}
          </h1>

          <p className="font-display mt-5 text-[clamp(1.25rem,2.2vw,1.85rem)] text-[#5B454C] [[data-appearance=burgundy]_&]:text-[#E8C98F]">
            {siteConfig.coreMessage}
          </p>

          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[#4E3D43] sm:text-base [[data-appearance=burgundy]_&]:text-[#FAF9F6]/78">
            {siteConfig.companyName} is an interior design studio and digital showroom in{" "}
            {siteConfig.city}, {siteConfig.country}. Rather than asking you to imagine an interior
            from flat boards alone, we invite you to step inside a room built to real proportion,
            light, and material feel before a single piece is commissioned.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <PillButton href="/visualise" variant="primary">
              {copy.home.cta}
            </PillButton>
            <PillButton
              href="/contact"
              variant="secondary-light"
              className="[[data-appearance=burgundy]_&]:border-[#C89B54]/45 [[data-appearance=burgundy]_&]:bg-[#260A14]/80 [[data-appearance=burgundy]_&]:bg-none [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:hover:bg-[#3A1120]"
            >
              {copy.home.ctaSecondary}
            </PillButton>
          </div>
        </div>
      </section>

      {/* Studio Walkthrough Film Reel (16:9 Reflective Glass Frame) */}
      <section
        aria-label="Studio walkthrough video showcase"
        className="px-5 py-6 sm:px-10 sm:py-10"
      >
        <div className="mx-auto max-w-[1240px]">
          <StudioWalkthroughReel />
        </div>
      </section>

      {/* Studio Story & Philosophy */}
      <section
        aria-label="Our studio story and approach"
        className="px-5 py-14 sm:px-10 sm:py-20"
      >
        <div className="mx-auto grid max-w-[1240px] gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-4 lg:col-span-5">
            <Eyebrow className="text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
              Our St
              <ElongatedO label="o" strokeWidth={5.6} className="text-current" />
              ry
            </Eyebrow>
            <h2 className="font-display text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.06] tracking-[-0.02em] text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
              People should experience their spaces, not just admire them.
            </h2>
            <p className="max-w-md text-[15px] leading-relaxed text-[#4E3D43] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/78">
              {siteConfig.companyName} unites spatial planning, warm Abuja light, and tactile
              materials so every choice feels certain long before installation begins.
            </p>
          </div>

          <div className="grid gap-4 lg:col-span-7">
            {STUDIO_PILLARS.map((pillar) => (
              <article
                key={pillar.number}
                className="glass-surface rounded-[24px] border border-[#E5DDD2] bg-white/80 p-6 shadow-[0_10px_28px_-16px_rgba(42,12,22,0.12)] backdrop-blur-lg sm:p-7 [[data-appearance=burgundy]_&]:border-[#C89B54]/22 [[data-appearance=burgundy]_&]:bg-[#230912]/78"
              >
                <div className="flex items-baseline gap-4">
                  <span className="font-micro text-[11px] tracking-[0.22em] text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                    {pillar.number}
                  </span>
                  <div className="space-y-1.5">
                    <h3 className="font-display text-2xl text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                      {pillar.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[#5A484E] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/74">
                      {pillar.body}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Signature Aesthetic Directions */}
      <section
        aria-label="Signature interior directions"
        className="border-t border-[#E6DFD5] px-5 py-14 sm:px-10 sm:py-20 [[data-appearance=burgundy]_&]:border-[#C89B54]/18"
      >
        <div className="mx-auto max-w-[1240px]">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Eyebrow className="text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                Aesthetic Directions
              </Eyebrow>
              <h2 className="font-display mt-3 text-[clamp(1.9rem,3.4vw,2.9rem)] leading-[1.08] text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                {copy.viz.introTitle}
              </h2>
            </div>

            <Link
              href="/designs"
              className="text-xs font-medium tracking-[0.16em] text-[#4A0E1E] uppercase underline underline-offset-4 transition-colors hover:text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#E3C27A] [[data-appearance=burgundy]_&]:hover:text-[#FAF9F6]"
            >
              Explore Design Line →
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {SIGNATURE_DIRECTIONS.map((dir) => (
              <Link
                key={dir.id}
                href={`/visualise#theme=${dir.id}`}
                className="glass-surface group flex flex-col overflow-hidden rounded-[26px] border border-[#E5DDD2] bg-white/80 p-3 transition-all duration-300 hover:-translate-y-1 hover:border-[#4A0E1E]/35 hover:shadow-[0_18px_38px_-16px_rgba(42,12,22,0.16)] [[data-appearance=burgundy]_&]:border-[#C89B54]/22 [[data-appearance=burgundy]_&]:bg-[#230912]/78 [[data-appearance=burgundy]_&]:hover:border-[#E3C27A]/50"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-[#E6E0D6] [[data-appearance=burgundy]_&]:bg-[#16050B]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={dir.imageSrc}
                    alt={dir.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between px-3 pt-4 pb-2">
                  <div>
                    <h3 className="font-display text-2xl text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                      {dir.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/72">
                      {dir.oneLiner}
                    </p>
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#4A0E1E] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                    <span>{copy.gallery.cta}</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Closing Invitation */}
      <section aria-label="Begin your space" className="px-5 pt-4 pb-16 sm:px-10 sm:pb-24">
        <div className="glass-surface mx-auto max-w-[1240px] rounded-[28px] border border-[#E2D8CA] bg-[linear-gradient(155deg,rgba(255,255,255,0.86)_0%,rgba(245,239,230,0.78)_100%)] px-6 py-10 text-center shadow-[0_18px_46px_-24px_rgba(42,12,22,0.16)] backdrop-blur-xl sm:rounded-[34px] sm:px-12 sm:py-14 [[data-appearance=burgundy]_&]:border-[#C89B54]/24 [[data-appearance=burgundy]_&]:bg-[#230912]/82 [[data-appearance=burgundy]_&]:bg-none">
          <Eyebrow className="text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
            {siteConfig.city}, {siteConfig.country}
          </Eyebrow>
          <h2 className="font-display mx-auto mt-3 max-w-2xl text-[clamp(2rem,4vw,3.3rem)] leading-[1.06] text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
            {copy.footer.cta}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/74">
            {copy.contact.intro}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <PillButton href="/visualise" variant="primary">
              {copy.home.cta}
            </PillButton>
            <PillButton
              href="/contact"
              variant="secondary-light"
              className="[[data-appearance=burgundy]_&]:border-[#C89B54]/45 [[data-appearance=burgundy]_&]:bg-[#16050B]/80 [[data-appearance=burgundy]_&]:bg-none [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:hover:bg-[#3A1120]"
            >
              {copy.contact.headline}
            </PillButton>
          </div>
        </div>
      </section>
    </div>
  );
}
