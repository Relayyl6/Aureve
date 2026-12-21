import type { Metadata } from "next";
import { GalleryHeroLoader } from "@/components/gallery/GalleryHeroLoader";
import { HomeSectionsLoader } from "@/components/marketing/HomeSectionsLoader";
import {
  buildPreferenceGallerySequence,
  GALLERY_PREFERENCE_THEMES,
} from "@/lib/gallery/theme-collections";
import { buildHomeJsonLd } from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Auréve Studio | Interior Design & 3D Room Visualiser in Abuja",
  description:
    "Walk through Auréve Studio's curved 3D interior gallery, explore living lookbooks, and step into real-scale rooms in Abuja.",
  path: "/",
});

export default function HomePage() {
  const jsonLd = buildHomeJsonLd();
  const galleryThemes = GALLERY_PREFERENCE_THEMES.map(
    ({ id, name, tagline, accentHex, washHex }) => ({
      id,
      name,
      tagline,
      accentHex,
      washHex,
    }),
  );
  const artworks = buildPreferenceGallerySequence();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Front door: WebGL2 Curved Walking Gallery (R1, R2, R3, R7, R21 — zero three.js) */}
      <GalleryHeroLoader themes={galleryThemes} artworks={artworks} />

      {/* Choreographed Motion sections (How It Works + About Auréve), code-split below the fold */}
      <HomeSectionsLoader />
    </>
  );
}
