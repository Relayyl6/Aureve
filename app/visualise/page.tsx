import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { buildVisualiseJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { VisualiseClient } from "./VisualiseClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Design Your Room in 3D",
  description:
    "Interactive 3D living room visualiser by Auréve Studio in Abuja. Choose a theme, switch between owner and renter options, and customise walls, furniture, curtains, and lighting.",
  path: "/visualise",
});

/** `--studio-top` reserves clearance for the floating glassmorphic global Header. */
type StudioStyle = CSSProperties & Record<"--studio-top", string>;
const studioStyle: StudioStyle = { "--studio-top": "72px" };

export default function VisualisePage() {
  const jsonLd = buildVisualiseJsonLd();

  return (
    <div className="h-dvh w-full overflow-hidden bg-[var(--ivory-50)]" style={studioStyle}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <a href="#room-items-list" className="skip-link">
        Skip to the Room items list
      </a>
      <Header />
      <main id="main-content" className="relative h-full w-full overflow-hidden">
        <p className="sr-only">
          Auréve Studio&apos;s interactive 3D room visualiser: choose a room and theme, then tap any
          piece to restyle walls, furniture, curtains, and lighting.
        </p>
        <VisualiseClient />
      </main>
    </div>
  );
}
