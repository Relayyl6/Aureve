import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { LegalDocumentView, type LegalArticleSection } from "@/components/marketing/LegalDocumentView";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Credits & Licences",
  description:
    "Design and interaction attributions including shutabug.com, third-party media, open-source 3D engineering, typography, and heritage stewardship.",
  path: "/credits",
});

const CREDITS_SECTIONS: readonly LegalArticleSection[] = [
  {
    id: "01",
    title: "Design & Interaction Inspiration",
    blocks: [
      {
        kind: "p",
        lead: "Shutabug (shutabug.com).",
        text: "The curved architectural WebGL gallery passage, list-view cloth-curve scroll response, minimalist HUD composition, and numbered sticky-contents editorial layout of our policy pages take direct design and interaction inspiration from Shutabug (shutabug.com). All visual copy, room photography, identity typography, and 3D interiors remain original to Auréve Studio.",
      },
      {
        kind: "link-list",
        items: [
          {
            label: "shutabug.com",
            detail: "Curved corridor interaction, cloth scroll response & editorial policy pages inspiration",
            href: "https://shutabug.com/",
          },
        ],
      },
    ],
  },
  {
    id: "02",
    title: "Ambient Motion & Showcase Media",
    blocks: [
      {
        kind: "p",
        text: "Ambient architectural walkthrough backdrops and curated space photography are licensed for commercial display under verified royalty-free or CC0 stock licences until commissioned Abuja project photography replaces editorial placeholders.",
      },
      {
        kind: "link-list",
        items: [
          {
            label: "Modern architectural living space — Mixkit",
            detail: "Hero editorial ambient video · Mixkit Stock Video Free Licence (Commercial Use OK)",
          },
          {
            label: "Modern studio interior backdrop — Mixkit",
            detail: "Secondary studio ambient clip · Mixkit Stock Video Free Licence",
          },
        ],
      },
    ],
  },
  {
    id: "03",
    title: "3D Spatial Rendering & Web Architecture",
    blocks: [
      {
        kind: "p",
        text: "Every piece of furniture inside the interactive 3D studio runs on procedurally chamfered geometry, PBR canvas maps, and real-time demand rendering designed to perform gracefully across mid-range mobile devices as well as desktop displays.",
      },
      {
        kind: "link-list",
        items: [
          {
            label: "Three.js & React Three Fiber / Drei",
            detail: "Interactive WebGL scene graph, demand frameloop & camera rig (MIT)",
          },
          {
            label: "Next.js App Router, Tailwind CSS v4 & Motion",
            detail: "Static marketing shell, design tokens & reduced-motion-safe choreography",
          },
          {
            label: "Vercel AI SDK & Zod",
            detail: "Structured server-validated spatial room generation and dimension scaling",
          },
        ],
      },
    ],
  },
  {
    id: "04",
    title: "Typography",
    blocks: [
      {
        kind: "p",
        text: "Editorial display titles pair Cormorant Garamond serifs with Jost geometric clarity and monospace metadata labels, served smoothly through Google Fonts subset optimization.",
      },
    ],
  },
  {
    id: "05",
    title: "Cultural & Heritage Provenance",
    blocks: [
      {
        kind: "p",
        text: "All 3D cultural and heritage vignettes featured inside the interactive studio represent generic sculptural and textile studies until physical commissioned pieces are sourced directly through partner Nigerian artisans and galleries.",
      },
    ],
  },
];

export default function CreditsPage() {
  return (
    <>
      <Header />
      <main id="main-content" className="min-h-screen bg-[var(--surface-page)]">
        <LegalDocumentView
          eyebrow="Studio Credits"
          updatedLabel="Attributions & Open Source"
          title="Credits & Licences"
          intro={[
            "Craft is always built in dialogue. Below is a clear record of the design inspirations, motion footage, typography, and rendering technologies that make Auréve Studio possible.",
            "Every visual asset deployed to our runtime follows strict commercial licence verification and attribution hygiene.",
          ]}
          sections={CREDITS_SECTIONS}
          footerNote={
            <span>
              Looking for legal terms? See our{" "}
              <Link href="/privacy" className="underline underline-offset-4">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link href="/terms" className="underline underline-offset-4">
                Terms of Service
              </Link>
              .
            </span>
          }
        />
      </main>
      <Footer />
    </>
  );
}
