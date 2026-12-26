import type { Metadata } from "next";
import { ArtGalleryCatalogue } from "@/components/gallery/ArtGalleryCatalogue";
import { Footer } from "@/components/layout/Footer";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "The Gallery Wing | Auréve Studio",
  description:
    "An intimate exhibition catalogue of Auréve Studio wall art and archival studies—ready to preview directly inside our 3D Room Configurator.",
  path: "/gallery",
});

export default function ArtGalleryPage() {
  return (
    <>
      <ArtGalleryCatalogue />
      <Footer />
    </>
  );
}
