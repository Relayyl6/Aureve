export type ArtPieceStatus = "Available for Commission" | "Studio Edition" | "Exhibition Study";

export type ArtGalleryPiece = {
  id: string;
  plate: string;
  title: string;
  artist: string;
  imageUrl: string;
  dimensions: string;
  medium: string;
  year: string;
  status: ArtPieceStatus;
  roomThemeId: string;
  notes: string;
};

/**
 * Structured exhibition catalogue for the Auréve Art Wing (/gallery).
 * Designed so every artwork mounts directly onto walls inside the 3D Room Configurator
 * via the "Preview in 3D Room" action.
 */
export const ART_GALLERY_PIECES: readonly ArtGalleryPiece[] = [
  {
    id: "art-plaster-arch-01",
    plate: "01",
    title: "Quiet Arch in Warm Limewash",
    artist: "Auréve Studio Atelier",
    imageUrl: "/images/gallery/japandi-washi.jpg",
    dimensions: "120 × 160 cm",
    medium: "Mineral pigment & relief plaster on linen",
    year: "2026",
    status: "Available for Commission",
    roomThemeId: "japandi",
    notes: "Soft tonal architecture calibrated for pale oak, raw linen, and diffuse morning light.",
  },
  {
    id: "art-nocturne-cinema-02",
    plate: "02",
    title: "Nocturne in Claret & Shadow",
    artist: "Auréve Studio Atelier",
    imageUrl: "/images/gallery/film-cinema.jpg",
    dimensions: "140 × 100 cm",
    medium: "Archival pigment study on cotton rag",
    year: "2026",
    status: "Studio Edition",
    roomThemeId: "lifestyle-film",
    notes: "High-contrast chiaroscuro composition built to anchor deep velvet and smoked walnut salons.",
  },
  {
    id: "art-fluted-oak-03",
    plate: "03",
    title: "Study in Quarter-Sawn Grain",
    artist: "Auréve Studio Atelier",
    imageUrl: "/images/gallery/oak-heritage.jpg",
    dimensions: "110 × 145 cm",
    medium: "Layered earth pigment & charred cedar frame",
    year: "2026",
    status: "Available for Commission",
    roomThemeId: "oak-heritage",
    notes: "Warm ochre and umber planes echoing vertical timber joinery and travertine surfaces.",
  },
  {
    id: "art-acoustic-amber-04",
    plate: "04",
    title: "Harmonic Resonance IV",
    artist: "Auréve Studio Atelier",
    imageUrl: "/images/gallery/music-vinyl.jpg",
    dimensions: "100 × 130 cm",
    medium: "Mixed media on heavy Belgian canvas",
    year: "2026",
    status: "Studio Edition",
    roomThemeId: "lifestyle-music",
    notes: "Rhythmic amber and espresso tonal intervals tailored for listening rooms and evening lamp pools.",
  },
  {
    id: "art-gallery-monolith-05",
    plate: "05",
    title: "Gallery Sightline — Plate V",
    artist: "Auréve Studio Atelier",
    imageUrl: "/images/gallery/art-gallery.jpg",
    dimensions: "150 × 110 cm",
    medium: "Gesso relief & brushed bronze leaf",
    year: "2026",
    status: "Exhibition Study",
    roomThemeId: "lifestyle-art",
    notes: "Sculptural wall presence designed for uninterrupted limestone and chalk-plaster corridors.",
  },
  {
    id: "art-kyoto-lantern-06",
    plate: "06",
    title: "Stillness After Rain (Hinoki Study)",
    artist: "Auréve Studio Atelier",
    imageUrl: "/images/gallery/anime-kyoto.jpg",
    dimensions: "90 × 120 cm",
    medium: "Ink wash & archival print on washi paper",
    year: "2026",
    status: "Available for Commission",
    roomThemeId: "anime",
    notes: "Delicate ink proportion and generous negative space intended for intimate reading nooks.",
  },
];
