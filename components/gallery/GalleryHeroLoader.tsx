"use client";

import dynamic from "next/dynamic";
import type { GalleryThemeCard } from "@/components/gallery/GalleryOfRoomsHero";
import type { GalleryArtworkItem } from "@/lib/gallery/gallery-types";

const DynamicGalleryOfRoomsHero = dynamic(
  () =>
    import("@/components/gallery/GalleryOfRoomsHero").then((m) => ({
      default: m.GalleryOfRoomsHero,
    })),
  {
    ssr: false,
    loading: () => (
      <section
        id="gallery"
        aria-label="Gallery of theme rooms"
        className="h-[100svh] min-h-[600px] w-full bg-[#EAE3D8]"
      />
    ),
  },
);

export function GalleryHeroLoader({
  themes,
  artworks,
}: {
  themes: GalleryThemeCard[];
  artworks: GalleryArtworkItem[];
}) {
  return <DynamicGalleryOfRoomsHero themes={themes} artworks={artworks} />;
}
