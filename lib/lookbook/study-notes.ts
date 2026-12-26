import type { LookbookPhotoItem } from "@/lib/lookbook/server-catalog";

export type DesignerStudyDossier = {
  direction: string;
  directionTag: string;
  swatches: ReadonlyArray<{ hex: string; name: string }>;
  materialsCallout: string;
  lightingStrategy: string;
  spatialRationale: string;
  studioHref: string;
  inquiryHref: string;
};

type DirectionProfile = Omit<DesignerStudyDossier, "studioHref" | "inquiryHref">;

const PROFILES: Record<string, DirectionProfile> = {
  "lifestyle-film": {
    direction: "Film · Golden Age Cinema",
    directionTag: "FILM",
    swatches: [
      { hex: "#2A0C16", name: "Deep Claret" },
      { hex: "#1F1B1D", name: "Matte Obsidian" },
      { hex: "#C89B54", name: "Brushed Brass" },
      { hex: "#EFEAE1", name: "Raw Bouclé" },
    ],
    materialsCallout: "Smoked walnut, matte obsidian millwork, deep velvet, and raw bouclé",
    lightingStrategy: "2700K indirect cove wash paired with warm low-glare architectural pin-spots",
    spatialRationale:
      "Deep acoustic drapery and low-slung seating anchor the room's sightlines, letting warm grazing light carve dramatic depth without visual heaviness.",
  },
  "lifestyle-music": {
    direction: "Music · Vinyl Listening Salon",
    directionTag: "MUSIC",
    swatches: [
      { hex: "#6B3A24", name: "Cognac Saddle" },
      { hex: "#3A281E", name: "Fluted Teak" },
      { hex: "#C89B54", name: "Aged Brass" },
      { hex: "#E9DFCF", name: "Natural Linen" },
    ],
    materialsCallout: "Fluted teak joinery, cognac saddle leather, woven acoustic wool, and aged brass",
    lightingStrategy: "2400K layered amber lamp pools balanced with soft perimeter shelf grazing",
    spatialRationale:
      "Vertical timber slats soften sound reflections while an asymmetric seating triangle draws conversation toward the listening console.",
  },
  sports: {
    direction: "Sports · Tailored Match-Day Lounge",
    directionTag: "SPORTS",
    swatches: [
      { hex: "#5A0F24", name: "Oxblood Velvet" },
      { hex: "#242225", name: "Charred Oak" },
      { hex: "#8A8278", name: "Honed Slate" },
      { hex: "#D6B170", name: "Satin Brass" },
    ],
    materialsCallout: "Charred oak slats, oxblood mohair velvet, honed slate stone, and satin brass",
    lightingStrategy: "Dimmed 2700K architectural perimeter wash calibrated for zero screen glare",
    spatialRationale:
      "Generous sofa depth and uncluttered circulation corridors give hosting energy a composed, club-like architectural discipline.",
  },
  anime: {
    direction: "Anime · Collector Study",
    directionTag: "ANIME",
    swatches: [
      { hex: "#B99162", name: "Warm Hinoki" },
      { hex: "#F2ECE2", name: "Alabaster Plaster" },
      { hex: "#2B2C32", name: "Blackened Steel" },
      { hex: "#5A6B5C", name: "Moss Accent" },
    ],
    materialsCallout: "Warm hinoki oak, alabaster limewash, blackened steel framing, and woven linen",
    lightingStrategy: "3000K recessed shelf grazing balanced with diffused paper-lantern ambience",
    spatialRationale:
      "Rhythmic millwork bays frame personal collections with gallery restraint, keeping negative space calm and focused around the reading zone.",
  },
  "oak-heritage": {
    direction: "Heritage · Architectural Oak",
    directionTag: "HERITAGE",
    swatches: [
      { hex: "#9E784F", name: "Quarter-Sawn Oak" },
      { hex: "#E6DDD0", name: "Honed Travertine" },
      { hex: "#F5F0E6", name: "Mineral Limewash" },
      { hex: "#4A3728", name: "Aged Bronze" },
    ],
    materialsCallout: "Quarter-sawn white oak, honed travertine, mineral limewash, and aged bronze",
    lightingStrategy: "Soft daylight bounce paired with 2700K warm alabaster wall sconces",
    spatialRationale:
      "Continuous timber grain and stone plinths ground the room's proportions, allowing daylight to shift gently across tactile natural surfaces.",
  },
  japandi: {
    direction: "Minimalism · Quiet Japandi",
    directionTag: "MINIMAL",
    swatches: [
      { hex: "#EAE3D8", name: "Warm Parchment" },
      { hex: "#6B7455", name: "Muted Sage" },
      { hex: "#8E7358", name: "Smoked Ash" },
      { hex: "#F8F5EF", name: "Raw Washi" },
    ],
    materialsCallout: "Mineral parchment plaster, smoked ash, raw Belgian linen, and travertine",
    lightingStrategy: "Diffused 2700K paper-lantern illumination preserving soft architectural shadow",
    spatialRationale:
      "Low horizontal furniture silhouettes expand perceived ceiling height while disciplined negative space lets texture carry the room's warmth.",
  },
  "contemporary-luxury": {
    direction: "Luxury · Sculptural Salon",
    directionTag: "LUXURY",
    swatches: [
      { hex: "#4A0E1E", name: "Auréve Burgundy" },
      { hex: "#F5EFE6", name: "Ivory Bouclé" },
      { hex: "#C89B54", name: "Champagne Brass" },
      { hex: "#D6CEC2", name: "Calacatta Marble" },
    ],
    materialsCallout: "Ivory bouclé upholstery, Calacatta marble, burgundy lacquer, and champagne brass",
    lightingStrategy: "Sculptural central pendant layered with concealed 2700K cornice illumination",
    spatialRationale:
      "Curved seating geometry eases circulation across the salon, pairing bold sculptural form with quiet tonal restraint.",
  },
  "lifestyle-art": {
    direction: "Art · Gallery Residence",
    directionTag: "ART",
    swatches: [
      { hex: "#F6F2EA", name: "Gallery Chalk" },
      { hex: "#2A0C16", name: "Deep Claret" },
      { hex: "#7A5E35", name: "Burnished Bronze" },
      { hex: "#C9BFB1", name: "Honed Limestone" },
    ],
    materialsCallout: "Gallery chalk plaster, honed limestone, smoked oak parquet, and burnished bronze",
    lightingStrategy: "CRI 97+ architectural framing spots calibrated at 3000K for true artwork colour",
    spatialRationale:
      "Unbroken wall planes and low sculptural furniture establish clear sightlines so commissioned artworks command the space effortlessly.",
  },
  bespoke: {
    direction: "Atelier · Bespoke Study",
    directionTag: "ATELIER",
    swatches: [
      { hex: "#FAF7F2", name: "Studio Ivory" },
      { hex: "#C89B54", name: "Warm Gold" },
      { hex: "#4A3A30", name: "Smoked Walnut" },
      { hex: "#2A0C16", name: "Atelier Burgundy" },
    ],
    materialsCallout: "Custom smoked walnut, mineral plaster, brushed brass, and tailored bouclé",
    lightingStrategy: "Multi-circuit 2700K dimming from crisp morning clarity to evening warmth",
    spatialRationale:
      "Built strictly from the room's architectural envelope outward, balancing functional storage with generous breathing room.",
  },
};

function extractThemeId(href: string): string {
  const match = href.match(/theme=([a-z0-9-]+)/i);
  const found = match?.[1]?.toLowerCase();
  if (found && PROFILES[found]) return found;
  return "contemporary-luxury";
}

export function getLookbookDirectionTag(item: LookbookPhotoItem): string {
  const themeId = extractThemeId(item.href);
  return PROFILES[themeId]?.directionTag ?? "ATELIER";
}

export function getDesignerEyeNotes(item: LookbookPhotoItem): DesignerStudyDossier {
  const themeId = extractThemeId(item.href);
  const profile = PROFILES[themeId] ?? PROFILES["contemporary-luxury"]!;
  const studioHref = `/visualise#theme=${encodeURIComponent(themeId)}`;
  const inquiryHref = `/contact?direction=${encodeURIComponent(`${item.label} (${profile.direction})`)}#consultation-form`;

  return {
    ...profile,
    studioHref,
    inquiryHref,
  };
}
