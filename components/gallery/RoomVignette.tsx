import type { ArtworkMotif } from "@/lib/gallery/gallery-types";

export type RoomVignetteProps = {
  themeId?: string;
  preset?: string;
  accentHex?: string;
  washHex?: string;
  variant?: number;
  motif?: ArtworkMotif;
  secondaryHex?: string;
  darkCanvas?: boolean;
  className?: string;
  imageSrc?: string;
  imagePosition?: string;
  customArtUrl?: string | null;
};

const DEFAULT_THEME_PHOTOS: Readonly<Record<string, string>> = {
  sports: "/images/gallery/sports-red.jpg",
  anime: "/images/gallery/anime-shibuya.jpg",
  "oak-heritage": "/images/gallery/oak-heritage.jpg",
  "lifestyle-music": "/images/gallery/music-vinyl.jpg",
  "lifestyle-film": "/images/gallery/film-cinema.jpg",
  "lifestyle-travel": "/images/gallery/travel-collector.jpg",
  "lifestyle-art": "/images/gallery/art-gallery.jpg",
  japandi: "/images/gallery/japandi-washi.jpg",
  "contemporary-luxury": "/images/gallery/luxury-velvet.jpg",
  bespoke: "/images/gallery/bespoke-atelier.jpg",
};

const FALLBACK_PHOTO = "/images/gallery/bespoke-atelier.jpg";

/**
 * Editorial interior photograph print rendered inside each hanging clothesline sheet.
 * Supports live user-uploaded artwork inset inside a brass-framed gallery canvas.
 */
export function RoomVignette({
  themeId,
  washHex = "#EFECE6",
  className,
  imageSrc,
  imagePosition,
  customArtUrl = null,
}: RoomVignetteProps) {
  const resolvedSrc =
    imageSrc ?? (themeId ? DEFAULT_THEME_PHOTOS[themeId] : undefined) ?? FALLBACK_PHOTO;

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${className ?? ""}`}
      style={{ backgroundColor: washHex }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolvedSrc}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
        style={{ objectPosition: imagePosition ?? "50% 50%" }}
      />

      {/* Refined archival print sheen & delicate inner edge hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(155deg, rgba(255,252,246,0.12) 0%, rgba(255,252,246,0) 36%, rgba(18,8,12,0.16) 100%)",
          boxShadow: "inset 0 0 0 1px rgba(250,247,242,0.14)",
        }}
      />

      {/* Live user-uploaded custom artwork displayed in a gold-brass gallery frame */}
      {customArtUrl ? (
        <div className="pointer-events-none absolute top-[11%] left-1/2 z-10 w-[56%] -translate-x-1/2">
          <div className="relative aspect-[4/3] w-full bg-[#FAF7F2] p-1.5 shadow-[0_12px_28px_rgba(12,6,8,0.52)] ring-2 ring-[#C89B54]">
            <div className="relative h-full w-full overflow-hidden bg-[#1D040B]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={customArtUrl}
                alt="Your uploaded artwork"
                className="h-full w-full object-cover"
              />
            </div>
            <span className="font-micro absolute right-2 bottom-2 rounded-[2px] bg-[#1C040A]/85 px-1.5 py-0.5 text-[9px] tracking-[0.14em] text-[#F4D99B] uppercase">
              Your art
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
}
