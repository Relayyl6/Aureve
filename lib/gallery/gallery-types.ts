export type ArtworkMotif =
  | "sports-jersey"
  | "sports-lounge"
  | "sports-trophy"
  | "anime-neon"
  | "anime-kyoto"
  | "anime-manga"
  | "music-vinyl"
  | "music-acoustic"
  | "music-hifi"
  | "film-cinema"
  | "film-velvet"
  | "film-noir"
  | "travel-map"
  | "travel-clay"
  | "travel-coast"
  | "art-triptych"
  | "art-plinth"
  | "art-atelier"
  | "oak-fluted"
  | "oak-adire"
  | "oak-walnut"
  | "japandi-washi"
  | "japandi-timber"
  | "japandi-stone"
  | "luxury-marble"
  | "luxury-velvet"
  | "luxury-brass"
  | "bespoke-moodboard"
  | "bespoke-custom"
  | "bespoke-swatch";

export type GalleryImageCrop = {
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
};

export type GalleryArtworkItem = {
  id: string;
  slug: string;
  kind: "painting" | "series-card";
  artist: string;
  title: string;
  seriesId: string;
  seriesName: string;
  seriesTagline: string;
  accentHex: string;
  washHex: string;
  aspect: number;
  variant: "arch" | "diptych" | "lantern" | "drape" | "monolith";
  pieceCount?: number;
  motif?: ArtworkMotif;
  palette?: [string, string, string];
  imageSrc?: string;
  imageCrop?: GalleryImageCrop;
};

export type GalleryWalkState =
  | "LOADING"
  | "WALKING"
  | "FOCUSING"
  | "FOCUSED"
  | "UNFOCUSING";

export type GalleryTelemetry = {
  state: GalleryWalkState;
  progress: number;
  yawDeg: number;
  pitchDeg: number;
  pointerNx: number;
  pointerNy: number;
  fps: number;
  activeSlug: string;
  activeSeriesId: string;
  activeSeriesName: string;
  focusedArtworkId: string | null;
  hoveredArtworkId: string | null;
  hoveredScreenX: number;
  hoveredScreenY: number;
};

export type ScreenPoint = { x: number; y: number };

export type ScreenRect = {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
};

export type ProjectedStopMetrics = {
  slug: string;
  visible: boolean;
  corners: [ScreenPoint, ScreenPoint, ScreenPoint, ScreenPoint];
  rect: ScreenRect;
  plaqueRect: ScreenRect;
};

export type HallDebugApi = {
  setProgress: (progress: number) => void;
  setPointer: (nx: number, ny: number | null) => void;
  freeze: (frozen: boolean) => void;
  focus: (slug: string) => void;
  unfocus: () => void;
  project: (slug: string) => ProjectedStopMetrics | null;
  state: () => GalleryTelemetry & { frozen: boolean; totalLen: number; slugs: string[] };
};

export type LineDebugApi = {
  setOffset: (px: number) => void;
  setVelocity: (pxPerSec: number) => void;
  freeze: (frozen: boolean) => void;
  state: () => {
    offset: number;
    velocity: number;
    perSheetAngle: number[];
    activeIndex: number;
    swayFill: number;
    frozen: boolean;
  };
};
