import type { Metadata } from "next";
import Link from "next/link";
import { LegalDocumentView, type LegalArticleSection } from "@/components/marketing/LegalDocumentView";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = buildPageMetadata({
  title: "Terms of Service",
  description: `Terms governing use of the ${siteConfig.companyName} digital showroom, real-scale 3D room visualiser, AI space styling tools, and design consultation enquiries.`,
  path: "/terms",
});

const TERMS_SECTIONS: readonly LegalArticleSection[] = [
  {
    id: "01",
    title: "Overview & Acceptance",
    blocks: [
      {
        kind: "p",
        text: `Welcome to ${siteConfig.companyName}. By browsing this website, exploring rooms in our gallery, configuring layouts in the interactive 3D studio, or submitting a consultation brief, you agree to these Terms of Service.`,
      },
      {
        kind: "p",
        text: "These terms govern digital showroom usage prior to signing any separate written interior architecture, procurement, or project execution contract with the studio.",
      },
    ],
  },
  {
    id: "02",
    title: "Interactive 3D Visualiser & Scale",
    blocks: [
      {
        kind: "p",
        lead: "Architectural visualisation aid.",
        text: "The interactive 3D visualiser operates on a real-world metric scale (1 scene unit = 1 metre) to help you experience spatial proportion, circulation clearances, and material atmosphere before work begins.",
      },
      {
        kind: "p",
        lead: "Measurement & colour variances.",
        text: "Rendered lighting presets, marble veining, timber grain, textile weaves, and wall plaster tones appear differently across displays. Formal joinery dimensions, millwork tolerances, and finish selections are always confirmed through physical studio samples and an on-site laser survey in Abuja or your project location.",
      },
    ],
  },
  {
    id: "03",
    title: "Consultations, Scope & Commissions",
    blocks: [
      {
        kind: "p",
        text: "Saving a design, capturing room views, or submitting a Consultation Brief initiates an advisory conversation with our studio. Neither browsing a theme nor sending a brief creates a binding design or procurement contract, and public pages intentionally omit generic pricing because every space and material schedule is bespoke.",
      },
      {
        kind: "p",
        text: "Timelines, deliverables, sourcing schedules, and fee structures take effect solely once set out in a dedicated written studio proposal signed by both you and Auréve Studio.",
      },
    ],
  },
  {
    id: "04",
    title: "Client Uploads & AI Styling Inputs",
    blocks: [
      {
        kind: "list",
        intro: "When you attach room photographs, architectural sketches, or inspiration links to our bespoke AI styling assistant or contact brief:",
        items: [
          {
            lead: "Authority to share.",
            text: "You confirm that you own or hold permission to share those materials with us for spatial concept evaluation.",
          },
          {
            lead: "Permitted studio use.",
            text: "You grant Auréve Studio a limited licence to inspect, analyse proportions, and prepare design responses directly related to your enquiry.",
          },
          {
            lead: "No unlawful material.",
            text: "You agree not to upload infringing, private third-party residential records without consent, or malicious payloads.",
          },
        ],
      },
    ],
  },
  {
    id: "05",
    title: "Intellectual Property & Studio Craft",
    blocks: [
      {
        kind: "p",
        text: "All studio visual identity elements, Auréve copywriting, custom 3D room shells, procedural material shaders, curated lookbook compositions, and spatial presets remain the intellectual property of Auréve Studio or its licensed contributors.",
      },
      {
        kind: "p",
        text: "You are warmly invited to save personal room concepts, capture screenshots, and share private design links with family members, architects, or project stakeholders. Automated scraping, mirroring, or commercial redistribution of 3D assets or source geometries is prohibited.",
      },
    ],
  },
  {
    id: "06",
    title: "Cultural & Heritage Representations",
    blocks: [
      {
        kind: "p",
        text: "Certain curated vignettes include generic sculptural or textile studies inspired by Nigerian and West African design heritage — such as terracotta vessels, bronzework silhouettes, Adire motifs, and woven upholstery. During commissioned projects, authentic artworks and artisan weaves are sourced ethically through verified studios with full provenance.",
      },
    ],
  },
  {
    id: "07",
    title: "Device Compatibility & Availability",
    blocks: [
      {
        kind: "p",
        text: "The Site dynamically adapts rendering fidelity across desktop and mobile hardware — stepping gracefully between full 3D WebGL2, reduced 3D, and panorama or list previews if device memory or GPU resources are constrained. We may modify, refine, or temporarily pause digital features for maintenance at any time.",
      },
    ],
  },
  {
    id: "08",
    title: "Disclaimers & Limitation of Liability",
    blocks: [
      {
        kind: "p",
        text: "To the fullest extent permitted by law, this digital showroom and 3D visualiser are provided on an “as is” and “as available” basis. Auréve Studio is not liable for indirect losses, structural decisions made purely from unverified screen estimates without an architectural survey, or temporary connectivity interruptions.",
      },
    ],
  },
  {
    id: "09",
    title: "Governing Law & Contact",
    blocks: [
      {
        kind: "p",
        text: "These Terms of Service are governed by and construed in accordance with the laws of the Federal Republic of Nigeria. Any questions regarding bespoke studio engagements or site terms may be directed through our Contact page.",
      },
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocumentView
      eyebrow="Policies"
      updatedLabel="Last Updated 21 December 2026"
      title="Terms of Service"
      intro={[
        `These Terms of Service set out the conditions under which visitors, homeowners, and collaborators use the ${siteConfig.companyName} website and interactive 3D spatial visualiser.`,
        "Every digital view is crafted to help you feel the volume, materiality, and light of a room before commissioning architectural execution.",
      ]}
      sections={TERMS_SECTIONS}
      footerNote={
        <span>
          Read alongside our{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link href="/credits" className="underline underline-offset-4">
            Credits & Licences
          </Link>
          .
        </span>
      }
    />
  );
}
