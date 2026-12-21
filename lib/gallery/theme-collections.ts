import type {
  ArtworkMotif,
  GalleryArtworkItem,
  GalleryImageCrop,
} from "@/lib/gallery/gallery-types";

export type { ArtworkMotif };

const GALLERY_IMAGES = {
  sportsRed: "/images/gallery/sports-red.jpg",
  sportsEmerald: "/images/gallery/sports-emerald.jpg",
  animeShibuya: "/images/gallery/anime-shibuya.jpg",
  animeKyoto: "/images/gallery/anime-kyoto.jpg",
  oakHeritage: "/images/gallery/oak-heritage.jpg",
  musicVinyl: "/images/gallery/music-vinyl.jpg",
  filmCinema: "/images/gallery/film-cinema.jpg",
  travelCollector: "/images/gallery/travel-collector.jpg",
  artGallery: "/images/gallery/art-gallery.jpg",
  japandiWashi: "/images/gallery/japandi-washi.jpg",
  luxuryVelvet: "/images/gallery/luxury-velvet.jpg",
  bespokeAtelier: "/images/gallery/bespoke-atelier.jpg",
} as const;

const ALL_GALLERY_IMAGES: readonly string[] = [
  GALLERY_IMAGES.sportsRed,
  GALLERY_IMAGES.sportsEmerald,
  GALLERY_IMAGES.animeShibuya,
  GALLERY_IMAGES.animeKyoto,
  GALLERY_IMAGES.oakHeritage,
  GALLERY_IMAGES.musicVinyl,
  GALLERY_IMAGES.filmCinema,
  GALLERY_IMAGES.travelCollector,
  GALLERY_IMAGES.artGallery,
  GALLERY_IMAGES.japandiWashi,
  GALLERY_IMAGES.luxuryVelvet,
  GALLERY_IMAGES.bespokeAtelier,
];

const RANDOM_IMAGE_POSITIONS: readonly string[] = [
  "50% 50%",
  "35% 45%",
  "68% 42%",
  "50% 30%",
  "50% 65%",
  "42% 55%",
];

export type CollectionTemplate = {
  id: string;
  label: string;
  subtitle: string;
  focus: string;
  mode: "owner" | "renter";
  motif: ArtworkMotif;
  accentHex: string;
  secondaryHex: string;
  washHex: string;
  imageSrc: string;
  imagePosition: string;
  darkCanvas?: boolean;
  tag: "curated" | "club" | "bespoke" | "random";
};

export type GalleryPreferenceStudy = {
  slugSuffix: string;
  title: string;
  motif: ArtworkMotif;
  aspect: number;
  accentHex: string;
  secondaryHex: string;
  washHex: string;
  imageSrc: string;
  imageCrop: GalleryImageCrop;
};

export type GalleryPreferenceTheme = {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
  washHex: string;
  imageSrc: string;
  studies: GalleryPreferenceStudy[];
  templates: CollectionTemplate[];
};

export const GALLERY_PREFERENCE_THEMES: GalleryPreferenceTheme[] = [
  {
    id: "sports",
    name: "Sports & Football Lounge",
    shortName: "Sports & Football",
    tagline: "Matchday atmosphere, club colours, collector displays.",
    description:
      "Architectural matchday living spaces pairing framed kit galleries, oiled walnut cabinetry, acoustic calm, and refined club-inspired colour palettes.",
    accentHex: "#8F1D24",
    secondaryHex: "#1E1F24",
    washHex: "#F2E6E6",
    imageSrc: GALLERY_IMAGES.sportsRed,
    studies: [
      {
        slugSuffix: "red-theatre-matchday",
        title: "Red Theatre Matchday",
        motif: "sports-lounge",
        aspect: 1.24,
        accentHex: "#8F1D24",
        secondaryHex: "#1C1D21",
        washHex: "#F1E4E4",
        imageSrc: GALLERY_IMAGES.sportsRed,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "framed-kit-gallery",
        title: "Framed Kit Gallery",
        motif: "sports-jersey",
        aspect: 0.78,
        accentHex: "#7A1B2E",
        secondaryHex: "#C4A25B",
        washHex: "#F2EAE6",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imageCrop: { zoom: 1.1, offsetX: -0.06, offsetY: -0.02 },
      },
      {
        slugSuffix: "trophy-timber-den",
        title: "Trophy & Timber Den",
        motif: "sports-trophy",
        aspect: 0.86,
        accentHex: "#1F4A36",
        secondaryHex: "#B89352",
        washHex: "#E9EFEA",
        imageSrc: GALLERY_IMAGES.sportsEmerald,
        imageCrop: { zoom: 1.06, offsetX: 0.05, offsetY: 0.02 },
      },
    ],
    templates: [
      {
        id: "sports-red-theatre",
        label: "Red Theatre Lounge",
        subtitle: "Crimson, obsidian charcoal & walnut",
        focus: "Matchday lounge with fluted dark timber, crimson upholstery and collector lighting",
        mode: "owner",
        motif: "sports-lounge",
        accentHex: "#9E1B24",
        secondaryHex: "#1B1C20",
        washHex: "#F2E5E5",
        imageSrc: GALLERY_IMAGES.sportsRed,
        imagePosition: "50% 50%",
        darkCanvas: true,
        tag: "club",
      },
      {
        id: "sports-north-london",
        label: "North London Suite",
        subtitle: "Deep burgundy, warm cream & brushed gold",
        focus: "Tailored burgundy seating framed by limestone plinths and brass-edged jersey mounts",
        mode: "owner",
        motif: "sports-jersey",
        accentHex: "#7A1B2C",
        secondaryHex: "#C8A45D",
        washHex: "#F2E8E9",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imagePosition: "38% 46%",
        tag: "club",
      },
      {
        id: "sports-royal-white",
        label: "Royal White Salon",
        subtitle: "Alabaster marble, champagne gold & travertine",
        focus: "Luminous white-stone salon with backlit display cabinetry and brass highlights",
        mode: "owner",
        motif: "sports-trophy",
        accentHex: "#9A7B38",
        secondaryHex: "#222633",
        washHex: "#F5F1E8",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "62% 44%",
        tag: "club",
      },
      {
        id: "sports-blues-stamford",
        label: "Blues Stamford Loft",
        subtitle: "Royal blue, graphite stone & smoked oak",
        focus: "Cobalt lounge seating anchored against charcoal plaster and brushed metal shelving",
        mode: "renter",
        motif: "sports-lounge",
        accentHex: "#1B438A",
        secondaryHex: "#2A2E38",
        washHex: "#E7ECF5",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imagePosition: "48% 36%",
        darkCanvas: true,
        tag: "club",
      },
      {
        id: "sports-pitchside-emerald",
        label: "Pitchside Emerald Den",
        subtitle: "Deep pitch emerald & oiled walnut",
        focus: "Rich emerald armchair paired with walnut media joinery and warm brass reading light",
        mode: "owner",
        motif: "sports-trophy",
        accentHex: "#1B513B",
        secondaryHex: "#6B4C35",
        washHex: "#E8EFEA",
        imageSrc: GALLERY_IMAGES.sportsEmerald,
        imagePosition: "54% 52%",
        tag: "club",
      },
      {
        id: "sports-bespoke-club",
        label: "Bespoke Club Custom",
        subtitle: "Upload your own framed kit or crest print",
        focus: "Composed architectural backdrop calibrated to display your uploaded matchday piece",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#5C1B2C",
        secondaryHex: "#B89352",
        washHex: "#F1E9E4",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "44% 58%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "anime",
    name: "Anime & Manga Atelier",
    shortName: "Anime & Manga",
    tagline: "Tokyo studio calm, graphic ink, backlit collector shelves.",
    description:
      "Composed Japanese-inspired interiors uniting monochrome ink wall studies, soft lantern glow, and precision backlit display shelving.",
    accentHex: "#363D7A",
    secondaryHex: "#C95D78",
    washHex: "#EAEBF5",
    imageSrc: GALLERY_IMAGES.animeShibuya,
    studies: [
      {
        slugSuffix: "shibuya-dusk-loft",
        title: "Shibuya Dusk Loft",
        motif: "anime-neon",
        aspect: 1.26,
        accentHex: "#2F3A82",
        secondaryHex: "#D95C82",
        washHex: "#E9EAF4",
        imageSrc: GALLERY_IMAGES.animeShibuya,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "kyoto-lantern-calm",
        title: "Kyoto Lantern Calm",
        motif: "anime-kyoto",
        aspect: 0.8,
        accentHex: "#7A3A48",
        secondaryHex: "#C89B54",
        washHex: "#F2EAE4",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imageCrop: { zoom: 1.08, offsetX: 0.05, offsetY: -0.02 },
      },
      {
        slugSuffix: "sumi-e-ink-gallery",
        title: "Sumi-e Ink Gallery",
        motif: "anime-manga",
        aspect: 0.86,
        accentHex: "#242733",
        secondaryHex: "#9C4D5D",
        washHex: "#EFECE8",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imageCrop: { zoom: 1.12, offsetX: -0.05, offsetY: 0.03 },
      },
    ],
    templates: [
      {
        id: "anime-shibuya-dusk",
        label: "Shibuya Dusk Loft",
        subtitle: "Twilight indigo, rose glow & smoked ash",
        focus: "Backlit floating display shelves with recessed cove lighting and acoustic calm",
        mode: "owner",
        motif: "anime-neon",
        accentHex: "#313D8A",
        secondaryHex: "#CF5B86",
        washHex: "#E8EAF5",
        imageSrc: GALLERY_IMAGES.animeShibuya,
        imagePosition: "50% 50%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "anime-kyoto-lantern",
        label: "Kyoto Lantern Sanctuary",
        subtitle: "Washi ivory, cedar timber & vermilion note",
        focus: "Diffused paper-lantern warmth with low timber seating and shoji-inspired rhythm",
        mode: "owner",
        motif: "anime-kyoto",
        accentHex: "#8C3B34",
        secondaryHex: "#C49A62",
        washHex: "#F3ECE4",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imagePosition: "42% 48%",
        tag: "curated",
      },
      {
        id: "anime-sumi-manga",
        label: "Sumi-e Manga Wall",
        subtitle: "Charcoal ink, raw plaster & gallery framing",
        focus: "Graphic monochrome panel grid balanced against warm chalk plaster walls",
        mode: "renter",
        motif: "anime-manga",
        accentHex: "#262936",
        secondaryHex: "#8A7E72",
        washHex: "#EFECE7",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "60% 42%",
        tag: "curated",
      },
      {
        id: "anime-cyber-indigo",
        label: "Cyber Indigo Studio",
        subtitle: "Midnight navy, muted teal & brushed metal",
        focus: "Deep charcoal seating facing an illuminated collector alcove and matte display",
        mode: "owner",
        motif: "anime-neon",
        accentHex: "#1D4E6E",
        secondaryHex: "#4C3A8F",
        washHex: "#E6EEF2",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imagePosition: "35% 45%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "anime-sakura-plaster",
        label: "Sakura Plaster Minimal",
        subtitle: "Blush mineral wash, pale oak & soft bouclé",
        focus: "Gentle rose-clay limewash walls softened by tactile ivory upholstery",
        mode: "renter",
        motif: "anime-kyoto",
        accentHex: "#9E5263",
        secondaryHex: "#C8A986",
        washHex: "#F5EAEB",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imagePosition: "52% 60%",
        tag: "curated",
      },
      {
        id: "anime-bespoke-gallery",
        label: "Bespoke Anime Gallery",
        subtitle: "Upload your original print or illustration",
        focus: "Gallery-lit feature elevation ready to showcase your uploaded personal artwork",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#453878",
        secondaryHex: "#C29A5B",
        washHex: "#ECEAF4",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "50% 35%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "oak-heritage",
    name: "Oak & Heritage Craft",
    shortName: "Oak & Heritage",
    tagline: "Hand-oiled oak panelling, woven Adire textiles, sculptural clay.",
    description:
      "Abuja contemporary warmth uniting vertical-grain white oak, hand-dyed indigo textiles, honed travertine, and tactile stoneware.",
    accentHex: "#7A532E",
    secondaryHex: "#284166",
    washHex: "#F1E9DD",
    imageSrc: GALLERY_IMAGES.oakHeritage,
    studies: [
      {
        slugSuffix: "fluted-white-oak",
        title: "Fluted White Oak Study",
        motif: "oak-fluted",
        aspect: 0.8,
        accentHex: "#8A6036",
        secondaryHex: "#C4A47A",
        washHex: "#F2EAE0",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "adire-indigo-weave",
        title: "Adire Indigo & Timber",
        motif: "oak-adire",
        aspect: 1.22,
        accentHex: "#243B61",
        secondaryHex: "#A87C4F",
        washHex: "#EAEFF4",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imageCrop: { zoom: 1.1, offsetX: -0.06, offsetY: 0.02 },
      },
      {
        slugSuffix: "walnut-clay-salon",
        title: "Walnut & Sculptural Clay",
        motif: "oak-walnut",
        aspect: 0.86,
        accentHex: "#5A3B28",
        secondaryHex: "#B3744F",
        washHex: "#F0E7DE",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imageCrop: { zoom: 1.08, offsetX: 0.06, offsetY: -0.02 },
      },
    ],
    templates: [
      {
        id: "oak-white-sanctuary",
        label: "White Oak Sanctuary",
        subtitle: "Vertical-grain oak, raw flax & travertine",
        focus: "Fluted white oak feature wall paired with sunlit oatmeal linen seating",
        mode: "owner",
        motif: "oak-fluted",
        accentHex: "#8A633C",
        secondaryHex: "#C9B393",
        washHex: "#F3ECE1",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "50% 50%",
        tag: "curated",
      },
      {
        id: "oak-smoked-brass",
        label: "Smoked Oak & Brass",
        subtitle: "Espresso timber, aged brass & chalk plaster",
        focus: "Deep smoked oak joinery illuminated by brushed brass pendants and lamps",
        mode: "owner",
        motif: "oak-walnut",
        accentHex: "#5C402D",
        secondaryHex: "#B89352",
        washHex: "#EFE8DF",
        imageSrc: GALLERY_IMAGES.sportsEmerald,
        imagePosition: "64% 46%",
        tag: "curated",
      },
      {
        id: "oak-adire-indigo",
        label: "Adire Indigo & Timber",
        subtitle: "Indigo resist weave, warm honey oak & clay",
        focus: "Framed hand-dyed indigo textile panels balanced by honey oak cabinetry",
        mode: "renter",
        motif: "oak-adire",
        accentHex: "#263F66",
        secondaryHex: "#B58958",
        washHex: "#EAEFF5",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imagePosition: "38% 52%",
        tag: "curated",
      },
      {
        id: "oak-abuja-heritage",
        label: "Abuja Heritage Salon",
        subtitle: "Terracotta earth, woven raffia & oiled walnut",
        focus: "Warm savannah terracotta plaster with sculpted clay vessels and walnut table",
        mode: "owner",
        motif: "oak-adire",
        accentHex: "#8F4A32",
        secondaryHex: "#5E4230",
        washHex: "#F3E8E1",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "55% 42%",
        tag: "curated",
      },
      {
        id: "oak-fluted-walnut",
        label: "Fluted Walnut Den",
        subtitle: "Reeded walnut panelling & saddle leather",
        focus: "Intimate walnut-clad lounge with stitched leather ottoman and aged bronze",
        mode: "owner",
        motif: "oak-walnut",
        accentHex: "#4E3526",
        secondaryHex: "#96603E",
        washHex: "#EEE7DF",
        imageSrc: GALLERY_IMAGES.musicVinyl,
        imagePosition: "46% 58%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "oak-bespoke-timber",
        label: "Bespoke Timber Craft",
        subtitle: "Pair your own textile or heritage print",
        focus: "Flexible oak-and-plaster shell tailored around your uploaded studio piece",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#7A532E",
        secondaryHex: "#B89352",
        washHex: "#F2EAE0",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imagePosition: "50% 34%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "lifestyle-music",
    name: "Personalised Lifestyle: Music",
    shortName: "Music",
    tagline: "A home that sounds like you.",
    description:
      "Warm, textured listening spaces grounded in fluted walnut media consoles, acoustic drapery, amber lighting, and expressive sound-inspired art.",
    accentHex: "#9A6A12",
    secondaryHex: "#3D2A24",
    washHex: "#F2EAD9",
    imageSrc: GALLERY_IMAGES.musicVinyl,
    studies: [
      {
        slugSuffix: "vinyl-listening-room",
        title: "Vinyl Listening Room",
        motif: "music-vinyl",
        aspect: 0.82,
        accentHex: "#9A6A12",
        secondaryHex: "#2A2422",
        washHex: "#F2EAD9",
        imageSrc: GALLERY_IMAGES.musicVinyl,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "amber-acoustic-wall",
        title: "Amber Acoustic Wall",
        motif: "music-acoustic",
        aspect: 1.24,
        accentHex: "#8B5D19",
        secondaryHex: "#5E4332",
        washHex: "#F1E8D8",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imageCrop: { zoom: 1.12, offsetX: 0.07, offsetY: -0.02 },
      },
      {
        slugSuffix: "hifi-walnut-corner",
        title: "Hi-Fi Walnut Corner",
        motif: "music-hifi",
        aspect: 0.86,
        accentHex: "#5C2630",
        secondaryHex: "#B89352",
        washHex: "#F0E6E4",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imageCrop: { zoom: 1.08, offsetX: -0.05, offsetY: 0.03 },
      },
    ],
    templates: [
      {
        id: "music-vinyl-room",
        label: "Vinyl Listening Room",
        subtitle: "Walnut media wall, amber lamp & warm ochre",
        focus: "Low fluted walnut console, acoustic drapery and arched brass floor lamp",
        mode: "owner",
        motif: "music-vinyl",
        accentHex: "#9A6A12",
        secondaryHex: "#4A3528",
        washHex: "#F2EAD9",
        imageSrc: GALLERY_IMAGES.musicVinyl,
        imagePosition: "50% 50%",
        tag: "curated",
      },
      {
        id: "music-amber-acoustic",
        label: "Amber Acoustic Loft",
        subtitle: "Slatted timber, wool rug & golden evening",
        focus: "Sound-softening slatted oak panelling paired with plush deep seating",
        mode: "owner",
        motif: "music-acoustic",
        accentHex: "#8C5A18",
        secondaryHex: "#2C2725",
        washHex: "#F2E9DA",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "36% 48%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "music-velvet-jazz",
        label: "Velvet Jazz Corner",
        subtitle: "Burgundy velvet, smoked bronze & soft glow",
        focus: "Intimate evening corner with pleated velvet armchair and candlelight cove",
        mode: "renter",
        motif: "music-hifi",
        accentHex: "#692032",
        secondaryHex: "#B89352",
        washHex: "#F1E6E7",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imagePosition: "62% 45%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "music-afrobeats-studio",
        label: "Afrobeats Studio Lounge",
        subtitle: "Warm terracotta, brass accents & deep calm",
        focus: "Textured woven rugs, expressive tonal wall art and generous modular seating",
        mode: "owner",
        motif: "music-vinyl",
        accentHex: "#9E5128",
        secondaryHex: "#C2933C",
        washHex: "#F3E8DE",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imagePosition: "48% 60%",
        tag: "curated",
      },
      {
        id: "music-minimal-hifi",
        label: "Minimalist Hi-Fi Wall",
        subtitle: "Honed stone, pale ash & clean acoustics",
        focus: "Restrained architectural media elevation with woven acoustic grille finishes",
        mode: "renter",
        motif: "music-hifi",
        accentHex: "#5E5448",
        secondaryHex: "#B89352",
        washHex: "#EFECE5",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imagePosition: "58% 38%",
        tag: "curated",
      },
      {
        id: "music-bespoke-sound",
        label: "Bespoke Sound Space",
        subtitle: "Frame your own sound print or cover art",
        focus: "Acoustic-ready living room personalised with your uploaded wall print",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#8A621B",
        secondaryHex: "#3B2D26",
        washHex: "#F2EBDE",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "44% 52%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "lifestyle-film",
    name: "Personalised Lifestyle: Film",
    shortName: "Film",
    tagline: "Warm light, deep velvet, a little drama.",
    description:
      "Cinematic, enveloping living rooms built around midnight navy palettes, full-drop velvet drapery, flush matte displays, and dimmable cove lighting.",
    accentHex: "#1B2A49",
    secondaryHex: "#B89352",
    washHex: "#E6E8EE",
    imageSrc: GALLERY_IMAGES.filmCinema,
    studies: [
      {
        slugSuffix: "private-screening-wall",
        title: "Private Screening Room",
        motif: "film-cinema",
        aspect: 1.28,
        accentHex: "#1B2A49",
        secondaryHex: "#B89352",
        washHex: "#E6E8EE",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "velvet-curtain-drama",
        title: "Velvet Curtain Study",
        motif: "film-velvet",
        aspect: 0.78,
        accentHex: "#4A1424",
        secondaryHex: "#1B2A49",
        washHex: "#EDE6EA",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imageCrop: { zoom: 1.1, offsetX: -0.06, offsetY: 0.02 },
      },
      {
        slugSuffix: "noir-evening-glow",
        title: "Noir Evening Glow",
        motif: "film-noir",
        aspect: 0.86,
        accentHex: "#242834",
        secondaryHex: "#C4A25B",
        washHex: "#E9EBEF",
        imageSrc: GALLERY_IMAGES.animeShibuya,
        imageCrop: { zoom: 1.08, offsetX: 0.06, offsetY: -0.03 },
      },
    ],
    templates: [
      {
        id: "film-private-screening",
        label: "Private Screening Room",
        subtitle: "Midnight navy, velvet drapes & flush display",
        focus: "Low-glare matte display wall with acoustic full-drop velvet drapery",
        mode: "owner",
        motif: "film-cinema",
        accentHex: "#1B2A49",
        secondaryHex: "#B89352",
        washHex: "#E6E8EE",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imagePosition: "50% 50%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "film-velvet-noir",
        label: "Velvet Noir Lounge",
        subtitle: "Oxblood velvet, charcoal ash & brass sconces",
        focus: "Enveloping evening palette with channel-tufted seating and warm dimmers",
        mode: "owner",
        motif: "film-velvet",
        accentHex: "#4E1424",
        secondaryHex: "#23262E",
        washHex: "#EFE7E9",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imagePosition: "40% 45%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "film-golden-age",
        label: "Golden Age Cinema",
        subtitle: "Champagne brass, fluted walnut & cream stone",
        focus: "Architectural brass inlays softened by travertine plinths and warm glow",
        mode: "owner",
        motif: "film-cinema",
        accentHex: "#8A6826",
        secondaryHex: "#1D2940",
        washHex: "#F2ECE0",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "66% 42%",
        tag: "curated",
      },
      {
        id: "film-directors-study",
        label: "Director's Study",
        subtitle: "Smoked timber, tailored linen & monochrome prints",
        focus: "Quiet screening-and-reading room with curated framed photographic studies",
        mode: "renter",
        motif: "film-noir",
        accentHex: "#2D3442",
        secondaryHex: "#9E8D7B",
        washHex: "#EAECEF",
        imageSrc: GALLERY_IMAGES.musicVinyl,
        imagePosition: "38% 55%",
        tag: "curated",
      },
      {
        id: "film-midnight-starlight",
        label: "Midnight Starlight Den",
        subtitle: "Deep indigo wall, perimeter cove & plush rug",
        focus: "Soft amber perimeter cove lighting over a deep midnight-toned lounge",
        mode: "owner",
        motif: "film-noir",
        accentHex: "#1A2644",
        secondaryHex: "#D4A455",
        washHex: "#E6E9F0",
        imageSrc: GALLERY_IMAGES.animeShibuya,
        imagePosition: "52% 34%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "film-bespoke-theatre",
        label: "Bespoke Home Theatre",
        subtitle: "Display your own film still or poster art",
        focus: "Cinematic lounge framed around your personal uploaded artwork",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#253454",
        secondaryHex: "#B89352",
        washHex: "#E8EBF1",
        imageSrc: GALLERY_IMAGES.sportsRed,
        imagePosition: "50% 62%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "lifestyle-travel",
    name: "Personalised Lifestyle: Travel",
    shortName: "Travel",
    tagline: "Collected places, carried home.",
    description:
      "Layered, sunlit interiors pairing mineral limewash, woven kilim-inspired rugs, terracotta clay, and framed cartographic studies.",
    accentHex: "#8A4B2D",
    secondaryHex: "#4C6B62",
    washHex: "#F2E7DD",
    imageSrc: GALLERY_IMAGES.travelCollector,
    studies: [
      {
        slugSuffix: "global-collector-wall",
        title: "Global Collector Wall",
        motif: "travel-map",
        aspect: 1.24,
        accentHex: "#8A4B2D",
        secondaryHex: "#3F6158",
        washHex: "#F2E7DD",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "marrakech-clay-rug",
        title: "Marrakech Clay & Weave",
        motif: "travel-clay",
        aspect: 0.8,
        accentHex: "#9C5638",
        secondaryHex: "#C8A882",
        washHex: "#F3EAE1",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imageCrop: { zoom: 1.1, offsetX: 0.05, offsetY: 0.02 },
      },
      {
        slugSuffix: "coastal-sunlit-terrace",
        title: "Coastal Sunlit Villa",
        motif: "travel-coast",
        aspect: 0.86,
        accentHex: "#2F5D6E",
        secondaryHex: "#D4BFA2",
        washHex: "#E9EFF1",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imageCrop: { zoom: 1.08, offsetX: -0.06, offsetY: -0.02 },
      },
    ],
    templates: [
      {
        id: "travel-global-collector",
        label: "Global Collector Wall",
        subtitle: "Terracotta, woven textiles & framed map studies",
        focus: "Layered gallery grouping over warm limewash and woven jute flatweave",
        mode: "owner",
        motif: "travel-map",
        accentHex: "#8A4B2D",
        secondaryHex: "#5D6F5A",
        washHex: "#F2E7DD",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imagePosition: "50% 50%",
        tag: "curated",
      },
      {
        id: "travel-marrakech-clay",
        label: "Marrakech Clay & Rug",
        subtitle: "Sienna plaster, travertine & hand-knotted wool",
        focus: "Earthy mineral plaster paired with artisanal ceramic vessels and brass",
        mode: "owner",
        motif: "travel-clay",
        accentHex: "#9E5132",
        secondaryHex: "#C79B5E",
        washHex: "#F4E9DF",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "42% 54%",
        tag: "curated",
      },
      {
        id: "travel-amalfi-villa",
        label: "Amalfi Sunlit Villa",
        subtitle: "Chalk limestone, coastal petrol & pale linen",
        focus: "Sun-washed ivory architecture accented with ceramic blue-green notes",
        mode: "renter",
        motif: "travel-coast",
        accentHex: "#2A5F72",
        secondaryHex: "#D6C2A3",
        washHex: "#E8EFF2",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "64% 40%",
        tag: "curated",
      },
      {
        id: "travel-safari-loft",
        label: "Safari Timber Loft",
        subtitle: "Saddle leather, smoked teak & olive moss",
        focus: "Exposed timber armchair, natural linen drapes and sculpted stone plinths",
        mode: "owner",
        motif: "travel-clay",
        accentHex: "#5E6B47",
        secondaryHex: "#8C583A",
        washHex: "#ECEFE8",
        imageSrc: GALLERY_IMAGES.sportsEmerald,
        imagePosition: "36% 48%",
        tag: "curated",
      },
      {
        id: "travel-nordic-coast",
        label: "Nordic Coast Retreat",
        subtitle: "Mist stone, bleached ash & tactile wool",
        focus: "Calm seaside neutrals with brushed pale oak and organic woven throws",
        mode: "renter",
        motif: "travel-coast",
        accentHex: "#4B6170",
        secondaryHex: "#C8BFA8",
        washHex: "#EAEFF1",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imagePosition: "50% 34%",
        tag: "curated",
      },
      {
        id: "travel-bespoke-wanderlust",
        label: "Bespoke Wanderlust",
        subtitle: "Frame your own travel photography",
        focus: "Warm traveller's gallery ready to showcase your uploaded photograph",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#8A4B2D",
        secondaryHex: "#3E625B",
        washHex: "#F2E9E1",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "54% 62%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "lifestyle-art",
    name: "Personalised Lifestyle: Art",
    shortName: "Art",
    tagline: "A gallery you can live in.",
    description:
      "Calm gallery-grade plaster envelopes designed to elevate oversized canvases, sculptural plinths, and directional brass picture lighting.",
    accentHex: "#5B2A86",
    secondaryHex: "#B89352",
    washHex: "#EDE7F2",
    imageSrc: GALLERY_IMAGES.artGallery,
    studies: [
      {
        slugSuffix: "modernist-triptych",
        title: "Modernist Triptych Wall",
        motif: "art-triptych",
        aspect: 1.26,
        accentHex: "#5B2A86",
        secondaryHex: "#B89352",
        washHex: "#EDE7F2",
        imageSrc: GALLERY_IMAGES.artGallery,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "sculpture-plinth-study",
        title: "Sculpture & Plinth Study",
        motif: "art-plinth",
        aspect: 0.78,
        accentHex: "#3B3438",
        secondaryHex: "#C8B8A2",
        washHex: "#EFECE8",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imageCrop: { zoom: 1.1, offsetX: -0.05, offsetY: -0.02 },
      },
      {
        slugSuffix: "royal-plum-atelier",
        title: "Royal Plum Atelier",
        motif: "art-atelier",
        aspect: 0.86,
        accentHex: "#58206E",
        secondaryHex: "#9C5B42",
        washHex: "#EFE8F2",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imageCrop: { zoom: 1.08, offsetX: 0.06, offsetY: 0.03 },
      },
    ],
    templates: [
      {
        id: "art-modernist-triptych",
        label: "Modernist Triptych",
        subtitle: "Gallery chalk walls, brass light & royal plum",
        focus: "Three-panel architectural composition framed in pale oak over curved seating",
        mode: "owner",
        motif: "art-triptych",
        accentHex: "#5B2A86",
        secondaryHex: "#B89352",
        washHex: "#EDE7F2",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "50% 50%",
        tag: "curated",
      },
      {
        id: "art-sculpture-plinth",
        label: "Sculpture & Plinth",
        subtitle: "Honed marble, travertine blocks & crisp daylight",
        focus: "Museum-calm ivory envelope letting sculptural objects hold the room",
        mode: "owner",
        motif: "art-plinth",
        accentHex: "#4A4448",
        secondaryHex: "#C7B8A1",
        washHex: "#F0EDE8",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "38% 44%",
        tag: "curated",
      },
      {
        id: "art-royal-plum",
        label: "Royal Plum Atelier",
        subtitle: "Deep plum velvet, Venetian plaster & bronze",
        focus: "Expressive jewel-toned upholstery against luminous warm plaster walls",
        mode: "owner",
        motif: "art-atelier",
        accentHex: "#63247A",
        secondaryHex: "#B89352",
        washHex: "#EFE7F3",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imagePosition: "62% 50%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "art-monochrome-gallery",
        label: "Monochrome Gallery",
        subtitle: "Alabaster, charcoal ink & architectural shadow",
        focus: "High-clarity black, bone and stone living room for graphic photography",
        mode: "renter",
        motif: "art-triptych",
        accentHex: "#2B292C",
        secondaryHex: "#8C857D",
        washHex: "#EFECE9",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imagePosition: "48% 36%",
        tag: "curated",
      },
      {
        id: "art-afro-contemporary",
        label: "Afro-Contemporary Wall",
        subtitle: "Ochre earth, deep indigo & textured relief",
        focus: "Celebrates sculptural relief canvases, bronze accents and warm walnut",
        mode: "owner",
        motif: "art-atelier",
        accentHex: "#8A452C",
        secondaryHex: "#4E266B",
        washHex: "#F2EAE6",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imagePosition: "56% 58%",
        tag: "curated",
      },
      {
        id: "art-bespoke-collector",
        label: "Bespoke Collector Loft",
        subtitle: "Hang your own painting or photography",
        focus: "Daylit collector's wall calibrated for your uploaded focal artwork",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#5B2A86",
        secondaryHex: "#B89352",
        washHex: "#EEE8F3",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imagePosition: "42% 48%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "japandi",
    name: "Japandi / Wabi-Sabi",
    shortName: "Japandi",
    tagline: "Quiet warmth, natural texture, imperfect beauty.",
    description:
      "Serene, tactile rooms built on mineral limewash, fluted light oak, paper lantern illumination, stoneware ceramics, and unhurried daylight.",
    accentHex: "#6B7455",
    secondaryHex: "#C2A178",
    washHex: "#EFEBE0",
    imageSrc: GALLERY_IMAGES.japandiWashi,
    studies: [
      {
        slugSuffix: "oak-washi-lantern",
        title: "Oak & Washi Lantern",
        motif: "japandi-washi",
        aspect: 0.8,
        accentHex: "#6B7455",
        secondaryHex: "#C2A178",
        washHex: "#EFEBE0",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "fluted-timber-calm",
        title: "Fluted Timber Calm",
        motif: "japandi-timber",
        aspect: 1.24,
        accentHex: "#7C6549",
        secondaryHex: "#6B7455",
        washHex: "#F1ECE2",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imageCrop: { zoom: 1.08, offsetX: 0.06, offsetY: -0.02 },
      },
      {
        slugSuffix: "kyoto-stoneware-suite",
        title: "Kyoto Stoneware Study",
        motif: "japandi-stone",
        aspect: 0.86,
        accentHex: "#5A5C52",
        secondaryHex: "#B89F80",
        washHex: "#ECEAE2",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imageCrop: { zoom: 1.12, offsetX: -0.06, offsetY: 0.03 },
      },
    ],
    templates: [
      {
        id: "japandi-oak-washi",
        label: "Oak & Washi Lantern",
        subtitle: "Limewash ivory, light oak & paper glow",
        focus: "Low linen sofa, diffused washi column lamp and calm fluted oak",
        mode: "owner",
        motif: "japandi-washi",
        accentHex: "#6B7455",
        secondaryHex: "#C2A178",
        washHex: "#EFEBE0",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imagePosition: "50% 50%",
        tag: "curated",
      },
      {
        id: "japandi-fluted-timber",
        label: "Fluted Timber Calm",
        subtitle: "Bleached oak slats, bouclé & jute flatweave",
        focus: "Architectural timber rhythm softened by organic woven textures",
        mode: "owner",
        motif: "japandi-timber",
        accentHex: "#7D6345",
        secondaryHex: "#6B7455",
        washHex: "#F1EBE1",
        imageSrc: GALLERY_IMAGES.animeKyoto,
        imagePosition: "36% 46%",
        tag: "curated",
      },
      {
        id: "japandi-kyoto-stoneware",
        label: "Kyoto Stoneware Suite",
        subtitle: "Honed travertine, raku clay & sage mist",
        focus: "Tactile stoneware ceramics and mineral plaster bathed in golden hour",
        mode: "owner",
        motif: "japandi-stone",
        accentHex: "#5C634E",
        secondaryHex: "#9E8D7B",
        washHex: "#ECECE4",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "65% 44%",
        tag: "curated",
      },
      {
        id: "japandi-bamboo-linen",
        label: "Bamboo & Linen Loft",
        subtitle: "Open-weave flax sheers & light timber",
        focus: "Removable sheer drapery, jute rug and airy pale-wood furnishings",
        mode: "renter",
        motif: "japandi-washi",
        accentHex: "#6D7759",
        secondaryHex: "#D2C0A4",
        washHex: "#F0EDE3",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imagePosition: "50% 34%",
        tag: "curated",
      },
      {
        id: "japandi-raku-clay",
        label: "Raku Clay Retreat",
        subtitle: "Warm earth, charred timber & quiet shadow",
        focus: "Wabi-sabi contrast of smoked ash cabinetry against raw parchment walls",
        mode: "owner",
        motif: "japandi-stone",
        accentHex: "#594B40",
        secondaryHex: "#7E6C5A",
        washHex: "#EDE8E1",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "44% 60%",
        tag: "curated",
      },
      {
        id: "japandi-bespoke-organic",
        label: "Bespoke Organic Minimal",
        subtitle: "Add your own minimalist print or sketch",
        focus: "Serene limewash gallery wall framing your personal uploaded piece",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#6B7455",
        secondaryHex: "#C2A178",
        washHex: "#EFEBE0",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "56% 48%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "contemporary-luxury",
    name: "Contemporary Luxury",
    shortName: "Luxury",
    tagline: "Deep colour, rich fabric, polished detail.",
    description:
      "Auréve's signature regal mood combining burgundy Venetian plaster, veined marble plinths, champagne cove lighting, and brushed brass.",
    accentHex: "#7A1F36",
    secondaryHex: "#B89352",
    washHex: "#F1E6E8",
    imageSrc: GALLERY_IMAGES.luxuryVelvet,
    studies: [
      {
        slugSuffix: "burgundy-velvet-brass",
        title: "Burgundy Velvet & Brass",
        motif: "luxury-velvet",
        aspect: 0.8,
        accentHex: "#7A1F36",
        secondaryHex: "#B89352",
        washHex: "#F1E6E8",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "nero-marquina-plinth",
        title: "Nero Marquina Plinth",
        motif: "luxury-marble",
        aspect: 1.26,
        accentHex: "#2A2628",
        secondaryHex: "#B89352",
        washHex: "#EFECE8",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imageCrop: { zoom: 1.12, offsetX: 0.05, offsetY: -0.02 },
      },
      {
        slugSuffix: "champagne-cove-suite",
        title: "Champagne Cove Suite",
        motif: "luxury-brass",
        aspect: 0.86,
        accentHex: "#5E1A2E",
        secondaryHex: "#C7A35D",
        washHex: "#F2EAE4",
        imageSrc: GALLERY_IMAGES.artGallery,
        imageCrop: { zoom: 1.08, offsetX: -0.05, offsetY: 0.02 },
      },
    ],
    templates: [
      {
        id: "luxury-burgundy-velvet",
        label: "Burgundy Velvet & Brass",
        subtitle: "Auréve wine velvet, Venetian plaster & gold",
        focus: "Signature burgundy feature wall, brass shadow plinths and warm evening light",
        mode: "owner",
        motif: "luxury-velvet",
        accentHex: "#7A1F36",
        secondaryHex: "#B89352",
        washHex: "#F1E6E8",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imagePosition: "50% 50%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "luxury-nero-marquina",
        label: "Nero Marquina Plinth",
        subtitle: "Veined black marble, ivory bouclé & brass",
        focus: "High-contrast stone coffee table anchoring a tailored champagne living room",
        mode: "owner",
        motif: "luxury-marble",
        accentHex: "#2C282B",
        secondaryHex: "#B89352",
        washHex: "#EFECE8",
        imageSrc: GALLERY_IMAGES.filmCinema,
        imagePosition: "64% 46%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "luxury-champagne-cove",
        label: "Champagne Cove Suite",
        subtitle: "POP tray ceiling, alabaster pendant & silk sheen",
        focus: "Luminous perimeter cove lighting paired with Calacatta honed flooring",
        mode: "owner",
        motif: "luxury-brass",
        accentHex: "#8A6A2A",
        secondaryHex: "#7A1F36",
        washHex: "#F3ECE2",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "38% 42%",
        tag: "curated",
      },
      {
        id: "luxury-abuja-penthouse",
        label: "Abuja Penthouse Gold",
        subtitle: "Warm travertine, smoked walnut & satin brass",
        focus: "Elevated Abuja penthouse finish pairing sculpted arches and rich walnut",
        mode: "owner",
        motif: "luxury-marble",
        accentHex: "#7A1F36",
        secondaryHex: "#C49D52",
        washHex: "#F2EAE4",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "52% 58%",
        tag: "curated",
      },
      {
        id: "luxury-smoked-glass",
        label: "Smoked Glass & Plum",
        subtitle: "Royal plum accents, bronze hardware & wool rug",
        focus: "Renter-friendly luxury layering velvet drapery, brass lamps and art",
        mode: "renter",
        motif: "luxury-velvet",
        accentHex: "#5A2044",
        secondaryHex: "#B89352",
        washHex: "#EFE7EE",
        imageSrc: GALLERY_IMAGES.sportsEmerald,
        imagePosition: "44% 36%",
        darkCanvas: true,
        tag: "curated",
      },
      {
        id: "luxury-bespoke-salon",
        label: "Bespoke Regal Salon",
        subtitle: "Frame your signature statement piece",
        focus: "Museum-grade burgundy and brass salon showcasing your uploaded artwork",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#7A1F36",
        secondaryHex: "#B89352",
        washHex: "#F1E6E8",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "58% 52%",
        tag: "bespoke",
      },
    ],
  },
  {
    id: "bespoke",
    name: "Bespoke Custom Studio",
    shortName: "Bespoke",
    tagline: "Your palette, your photography, tailored piece by piece.",
    description:
      "An open Auréve architectural canvas created for uploading personal artwork, pairing tactile materials, and composing a home uniquely yours.",
    accentHex: "#8A6A2A",
    secondaryHex: "#4A0E1E",
    washHex: "#F2ECE2",
    imageSrc: GALLERY_IMAGES.bespokeAtelier,
    studies: [
      {
        slugSuffix: "atelier-moodboard",
        title: "Atelier Moodboard Study",
        motif: "bespoke-moodboard",
        aspect: 0.8,
        accentHex: "#8A6A2A",
        secondaryHex: "#4A0E1E",
        washHex: "#F2ECE2",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imageCrop: { zoom: 1.0, offsetX: 0, offsetY: 0 },
      },
      {
        slugSuffix: "custom-canvas-wall",
        title: "Custom Canvas Elevation",
        motif: "bespoke-custom",
        aspect: 1.24,
        accentHex: "#4A0E1E",
        secondaryHex: "#B89352",
        washHex: "#F1EAE5",
        imageSrc: GALLERY_IMAGES.artGallery,
        imageCrop: { zoom: 1.1, offsetX: -0.06, offsetY: 0.02 },
      },
      {
        slugSuffix: "material-swatch-study",
        title: "Material Swatch Composition",
        motif: "bespoke-swatch",
        aspect: 0.86,
        accentHex: "#5E4D3E",
        secondaryHex: "#B89352",
        washHex: "#EFEBE4",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imageCrop: { zoom: 1.08, offsetX: 0.06, offsetY: -0.02 },
      },
    ],
    templates: [
      {
        id: "bespoke-upload-art",
        label: "Upload Your Own Art",
        subtitle: "Place your photo, framed kit or print on the wall",
        focus: "Clean alabaster gallery elevation wired directly to your uploaded artwork",
        mode: "renter",
        motif: "bespoke-custom",
        accentHex: "#7A1F36",
        secondaryHex: "#B89352",
        washHex: "#F2ECE5",
        imageSrc: GALLERY_IMAGES.artGallery,
        imagePosition: "50% 50%",
        tag: "bespoke",
      },
      {
        id: "bespoke-warm-limestone",
        label: "Warm Limestone Canvas",
        subtitle: "Neutral alabaster, pale oak & calm daylight",
        focus: "Balanced architectural blank slate ready for piece-by-piece curation",
        mode: "owner",
        motif: "bespoke-moodboard",
        accentHex: "#8A6A2A",
        secondaryHex: "#C8B8A2",
        washHex: "#F3EEE5",
        imageSrc: GALLERY_IMAGES.bespokeAtelier,
        imagePosition: "36% 46%",
        tag: "bespoke",
      },
      {
        id: "bespoke-tailored-oak",
        label: "Tailored Oak & Linen",
        subtitle: "Honey oak joinery, raw flax & bronze accents",
        focus: "Effortless organic modern base mixing fluted oak with tailored linen",
        mode: "owner",
        motif: "bespoke-swatch",
        accentHex: "#7D5B37",
        secondaryHex: "#B89352",
        washHex: "#F2EAE0",
        imageSrc: GALLERY_IMAGES.oakHeritage,
        imagePosition: "66% 48%",
        tag: "bespoke",
      },
      {
        id: "bespoke-evening-velvet",
        label: "Evening Velvet Study",
        subtitle: "Deep charcoal, wine velvet & warm 2700K glow",
        focus: "Dramatic evening base with layered lighting and rich tactile drapery",
        mode: "owner",
        motif: "bespoke-moodboard",
        accentHex: "#5C1B2C",
        secondaryHex: "#262426",
        washHex: "#EFE7E9",
        imageSrc: GALLERY_IMAGES.luxuryVelvet,
        imagePosition: "50% 34%",
        darkCanvas: true,
        tag: "bespoke",
      },
      {
        id: "bespoke-monochrome-atelier",
        label: "Monochrome Atelier",
        subtitle: "Chalk plaster, ebonised ash & honed stone",
        focus: "Crisp sculptural contrast highlighting silhouettes and negative space",
        mode: "renter",
        motif: "bespoke-swatch",
        accentHex: "#343130",
        secondaryHex: "#B89352",
        washHex: "#EFECE8",
        imageSrc: GALLERY_IMAGES.japandiWashi,
        imagePosition: "42% 60%",
        tag: "bespoke",
      },
      {
        id: "bespoke-signature-mix",
        label: "Signature Mix",
        subtitle: "Auréve burgundy, antique gold & ivory bouclé",
        focus: "House-signature balance combining warmth, heritage craft and restraint",
        mode: "owner",
        motif: "bespoke-custom",
        accentHex: "#6B1A2F",
        secondaryHex: "#B89352",
        washHex: "#F2E9E6",
        imageSrc: GALLERY_IMAGES.travelCollector,
        imagePosition: "56% 44%",
        tag: "bespoke",
      },
    ],
  },
];

const THEME_BY_ID: ReadonlyMap<string, GalleryPreferenceTheme> = new Map(
  GALLERY_PREFERENCE_THEMES.map((theme) => [theme.id, theme]),
);

const CURATED_GALLERY_VARIANTS: readonly GalleryArtworkItem["variant"][] = [
  "lantern",
  "arch",
  "diptych",
  "drape",
  "monolith",
];

/**
 * Looks up a preference theme by ID.
 * Falls back cleanly to `bespoke` for `"neutral"` and `japandi` for any unrecognised ID.
 */
export function getPreferenceTheme(themeId: string): GalleryPreferenceTheme {
  const normalized = themeId.trim().toLowerCase();
  if (normalized === "neutral") {
    return THEME_BY_ID.get("bespoke") ?? GALLERY_PREFERENCE_THEMES[0]!;
  }
  return (
    THEME_BY_ID.get(normalized) ??
    THEME_BY_ID.get("japandi") ??
    GALLERY_PREFERENCE_THEMES[0]!
  );
}

/**
 * Returns the 6 curated clothesline templates for the requested preference theme.
 */
export function getTemplatesForTheme(themeId: string): CollectionTemplate[] {
  return getPreferenceTheme(themeId).templates;
}

type LuxuryPalettePreset = {
  titleAdjective: string;
  materialNote: string;
  accentHex: string;
  secondaryHex: string;
  washHex: string;
  darkCanvas?: boolean;
};

const BESPOKE_RANDOM_PALETTES: readonly LuxuryPalettePreset[] = [
  {
    titleAdjective: "Oxblood & Brass",
    materialNote: "Venetian plaster, deep wine velvet & brushed gold",
    accentHex: "#6B1A2E",
    secondaryHex: "#B89352",
    washHex: "#F2E7E9",
    darkCanvas: true,
  },
  {
    titleAdjective: "Smoked Oak & Linen",
    materialNote: "Oiled walnut panelling, raw flax & travertine",
    accentHex: "#6E4A2E",
    secondaryHex: "#C7B293",
    washHex: "#F2EAE0",
  },
  {
    titleAdjective: "Midnight Cobalt",
    materialNote: "Deep sapphire upholstery, charcoal ash & satin bronze",
    accentHex: "#1E3A6D",
    secondaryHex: "#B89352",
    washHex: "#E7ECF4",
    darkCanvas: true,
  },
  {
    titleAdjective: "Sienna & Clay",
    materialNote: "Mineral limewash, terracotta weave & stoneware",
    accentHex: "#964E31",
    secondaryHex: "#D1BA9B",
    washHex: "#F3E9E0",
  },
  {
    titleAdjective: "Emerald & Walnut",
    materialNote: "Forest velvet, vertical walnut slats & warm brass",
    accentHex: "#1E513B",
    secondaryHex: "#8C633B",
    washHex: "#E8EFEA",
    darkCanvas: true,
  },
  {
    titleAdjective: "Alabaster & Bronze",
    materialNote: "Calacatta stone, oatmeal bouclé & aged bronze",
    accentHex: "#7A6242",
    secondaryHex: "#473B32",
    washHex: "#F3EFE8",
  },
  {
    titleAdjective: "Royal Plum & Ivory",
    materialNote: "Plum mohair, alabaster plaster & champagne cove",
    accentHex: "#5B2678",
    secondaryHex: "#C6A058",
    washHex: "#EFE8F3",
    darkCanvas: true,
  },
  {
    titleAdjective: "Sage & Washi",
    materialNote: "Olive linen, pale oak slats & diffused lantern light",
    accentHex: "#5F6B4E",
    secondaryHex: "#C4A67C",
    washHex: "#EEECE2",
  },
  {
    titleAdjective: "Indigo & Adire",
    materialNote: "Indigo resist textile, honey oak & honed limestone",
    accentHex: "#253D63",
    secondaryHex: "#B38552",
    washHex: "#E9EEF5",
  },
  {
    titleAdjective: "Obsidian & Amber",
    materialNote: "Ebonised ash, candlelight 2200K glow & warm wool",
    accentHex: "#2A2628",
    secondaryHex: "#C78E3C",
    washHex: "#EEEAE4",
    darkCanvas: true,
  },
];

const BESPOKE_ROOM_NOUNS = [
  "Atelier",
  "Salon",
  "Sanctuary",
  "Study",
  "Pavilion",
  "Lounge",
  "Gallery",
  "Retreat",
] as const;

const BESPOKE_FOCUS_LINES = [
  "Curated material mix pairing architectural joinery with tactile soft furnishings",
  "Layered evening warmth balancing sculpted seating, stone plinths and brass",
  "Renter-friendly styling combining bold drapery, lamps and focal wall framing",
  "Sunlit plaster shell accented by timber flutes and hand-finished ceramics",
  "Gallery-grade contrast tuned to highlight both art and quiet seating geometry",
  "Bespoke studio combination tailored for personal artwork and calm hosting",
] as const;

const ALL_BESPOKE_POOL_MOTIFS: readonly ArtworkMotif[] = [
  "bespoke-moodboard",
  "bespoke-custom",
  "bespoke-swatch",
  "oak-fluted",
  "oak-adire",
  "luxury-marble",
  "luxury-velvet",
  "japandi-washi",
  "art-triptych",
  "music-vinyl",
  "film-cinema",
  "travel-clay",
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates 6 deterministic randomized bespoke mood templates combining
 * motifs from the active preference theme and curated luxury colour palettes.
 */
export function generateRandomBespokeTemplates(
  seed: number,
  themeId: string,
): CollectionTemplate[] {
  const theme = getPreferenceTheme(themeId);
  const safeSeed = Number.isFinite(seed) ? Math.floor(seed) : 1;
  const rand = createPrng(hashString(`${theme.id}:${safeSeed}`));

  const themeMotifs: ArtworkMotif[] = Array.from(
    new Set([
      ...theme.studies.map((s) => s.motif),
      ...theme.templates.map((t) => t.motif),
    ]),
  );

  // Shuffle indices deterministically without mutating shared constants
  const paletteOrder = BESPOKE_RANDOM_PALETTES.map((_, idx) => idx);
  for (let i = paletteOrder.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = paletteOrder[i]!;
    paletteOrder[i] = paletteOrder[j]!;
    paletteOrder[j] = tmp;
  }

  // Build a deterministic unique photo deck favouring the active theme's real interiors first
  const preferredPhotos = Array.from(
    new Set([theme.imageSrc, ...theme.templates.map((t) => t.imageSrc)]),
  );
  const remainingPhotos = ALL_GALLERY_IMAGES.filter((src) => !preferredPhotos.includes(src));
  const photoDeck = [...preferredPhotos, ...remainingPhotos];
  for (let i = photoDeck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = photoDeck[i]!;
    photoDeck[i] = photoDeck[j]!;
    photoDeck[j] = tmp;
  }

  const posOrder = RANDOM_IMAGE_POSITIONS.map((pos) => pos);
  for (let i = posOrder.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = posOrder[i]!;
    posOrder[i] = posOrder[j]!;
    posOrder[j] = tmp;
  }

  const results: CollectionTemplate[] = [];
  for (let i = 0; i < 6; i += 1) {
    const palette = BESPOKE_RANDOM_PALETTES[paletteOrder[i % paletteOrder.length]!]!;
    const noun =
      BESPOKE_ROOM_NOUNS[Math.floor(rand() * BESPOKE_ROOM_NOUNS.length)] ?? "Studio";
    const focus =
      BESPOKE_FOCUS_LINES[(i + Math.floor(rand() * BESPOKE_FOCUS_LINES.length)) % BESPOKE_FOCUS_LINES.length]!;

    // Prefer the active theme's motifs on 4 of 6 cards, and mix bespoke/cross-studio motifs on the rest
    const useThemeMotif = i < 4 && themeMotifs.length > 0;
    const motifPool = useThemeMotif ? themeMotifs : ALL_BESPOKE_POOL_MOTIFS;
    const motif =
      motifPool[(i + Math.floor(rand() * motifPool.length)) % motifPool.length] ??
      "bespoke-moodboard";

    const mode: "owner" | "renter" = i % 3 === 2 ? "renter" : "owner";
    const imageSrc = photoDeck[i % photoDeck.length] ?? theme.imageSrc;
    const imagePosition = posOrder[i % posOrder.length] ?? "50% 50%";

    results.push({
      id: `random-${theme.id}-${safeSeed}-${i + 1}`,
      label: `${palette.titleAdjective} ${noun}`,
      subtitle: palette.materialNote,
      focus,
      mode,
      motif,
      accentHex: palette.accentHex,
      secondaryHex: palette.secondaryHex,
      washHex: palette.washHex,
      imageSrc,
      imagePosition,
      darkCanvas: palette.darkCanvas,
      tag: "random",
    });
  }

  return results;
}

/**
 * Builds the full hallway sequence for the curved gallery:
 * a paper series title card followed by 3 tailored room studies for each of the 10 preference themes.
 */
export function buildPreferenceGallerySequence(): GalleryArtworkItem[] {
  const sequence: GalleryArtworkItem[] = [];

  GALLERY_PREFERENCE_THEMES.forEach((theme, themeIdx) => {
    sequence.push({
      id: `series-card-${theme.id}`,
      slug: `series-${theme.id}`,
      kind: "series-card",
      artist: "Auréve Studio",
      title: theme.name,
      seriesId: theme.id,
      seriesName: theme.name,
      seriesTagline: theme.tagline,
      accentHex: theme.accentHex,
      washHex: theme.washHex,
      aspect: 0.8,
      variant: "arch",
      pieceCount: theme.studies.length,
      motif: theme.studies[0]?.motif,
      palette: [theme.accentHex, theme.secondaryHex, theme.washHex],
      imageSrc: theme.imageSrc,
    });

    theme.studies.forEach((study, studyIdx) => {
      sequence.push({
        id: `${theme.id}-${study.slugSuffix}`,
        slug: `${theme.id}-${study.slugSuffix}`,
        kind: "painting",
        artist: "Auréve Studio",
        title: study.title,
        seriesId: theme.id,
        seriesName: theme.name,
        seriesTagline: theme.tagline,
        accentHex: study.accentHex,
        washHex: study.washHex,
        aspect: study.aspect,
        variant:
          CURATED_GALLERY_VARIANTS[
            (themeIdx + studyIdx) % CURATED_GALLERY_VARIANTS.length
          ]!,
        motif: study.motif,
        palette: [study.accentHex, study.secondaryHex, study.washHex],
        imageSrc: study.imageSrc,
        imageCrop: study.imageCrop,
      });
    });
  });

  return sequence;
}
