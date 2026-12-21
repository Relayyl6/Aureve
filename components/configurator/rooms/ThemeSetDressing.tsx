"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { LIVING_01_DIMENSIONS } from "@/lib/rooms/living-01";
import {
  BRASS_HEX,
  DARK_BRONZE_HEX,
  createRoundedBoxGeometry,
  type LightingMood,
} from "./ProceduralMaterials";
import {
  getCinemaScreenTexture,
  getMonochromePhotoTexture,
  getSportsJerseyTexture,
  getStadiumScreenTexture,
  getThemeArtworkTexture,
} from "./ThemeArtworkTextures";

const ROOM_W = LIVING_01_DIMENSIONS.widthM; // 5.4 m
const ROOM_D = LIVING_01_DIMENSIONS.depthM; // 4.2 m
const ROOM_H = LIVING_01_DIMENSIONS.heightM; // 2.9 m
const BACK_Z = -ROOM_D / 2; // -2.1 m

export type ThemeSetDressingTextures = {
  oak: THREE.CanvasTexture | null;
  fluted: THREE.CanvasTexture | null;
  travertine: THREE.CanvasTexture | null;
  plaster: THREE.CanvasTexture | null;
  brushedMetal: THREE.CanvasTexture | null;
  marble: THREE.CanvasTexture | null;
  boucle: THREE.CanvasTexture | null;
};

export type ThemeSetDressingProps = {
  themeId: string;
  accentHex: string;
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
  coffeeTableTopY?: number;
  showCoffeeTable?: boolean;
  showMediaConsole?: boolean;
};

// ============================================================================
// MODULE-LEVEL CACHED GEOMETRIES (Zero per-render geometry allocations)
// ============================================================================

function createTrophyChaliceGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.048, 0.018),
    new THREE.Vector2(0.024, 0.032),
    new THREE.Vector2(0.016, 0.092),
    new THREE.Vector2(0.028, 0.115),
    new THREE.Vector2(0.068, 0.165),
    new THREE.Vector2(0.074, 0.245),
    new THREE.Vector2(0.082, 0.275),
    new THREE.Vector2(0.076, 0.278),
    new THREE.Vector2(0.064, 0.24),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createAmphoraGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.118, 0.09),
    new THREE.Vector2(0.145, 0.2),
    new THREE.Vector2(0.128, 0.31),
    new THREE.Vector2(0.062, 0.38),
    new THREE.Vector2(0.056, 0.44),
    new THREE.Vector2(0.072, 0.47),
    new THREE.Vector2(0.064, 0.472),
  ];
  return new THREE.LatheGeometry(pts, 26);
}

function createSculpturalVesselGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.065, 0.0),
    new THREE.Vector2(0.105, 0.06),
    new THREE.Vector2(0.115, 0.14),
    new THREE.Vector2(0.092, 0.23),
    new THREE.Vector2(0.046, 0.29),
    new THREE.Vector2(0.052, 0.32),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createRakuVaseGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.092, 0.055),
    new THREE.Vector2(0.098, 0.115),
    new THREE.Vector2(0.074, 0.175),
    new THREE.Vector2(0.036, 0.205),
    new THREE.Vector2(0.04, 0.225),
    new THREE.Vector2(0.032, 0.225),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createBranchGeometry(points: readonly [number, number, number][], radius: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, 24, radius, 8, false);
}

function createArchCrownGeometry(radius: number, tube: number): THREE.TorusGeometry {
  return new THREE.TorusGeometry(radius, tube, 14, 48, Math.PI);
}

function createPlasterArchSurroundGeometry(): THREE.ExtrudeGeometry {
  const outerW = 1.04;
  const outerH = 2.46;
  const innerR = 0.72;
  const springY = 1.48;

  const shape = new THREE.Shape();
  shape.moveTo(-outerW, 0);
  shape.lineTo(-innerR, 0);
  shape.lineTo(-innerR, springY);
  shape.absarc(0, springY, innerR, Math.PI, 0, true);
  shape.lineTo(innerR, 0);
  shape.lineTo(outerW, 0);
  shape.lineTo(outerW, outerH);
  shape.lineTo(-outerW, outerH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 36,
  });
  geo.translate(0, 0, -0.08);
  return geo;
}

// Shared primitive geometries
const SLAT_GEO = new THREE.BoxGeometry(0.044, 2.68, 0.022);
const OAK_SLAT_GEO = new THREE.BoxGeometry(0.048, 2.68, 0.026);
const JAPANDI_SLAT_GEO = new THREE.BoxGeometry(0.04, 2.66, 0.02);
const ACOUSTIC_FELT_GEO = new THREE.PlaneGeometry(3.72, 2.68);
const JAPANDI_TRIM_GEO = new THREE.BoxGeometry(2.24, 0.028, 0.026);

// Sports geometries
const JERSEY_FRAME_V_GEO = new THREE.BoxGeometry(0.042, 1.18, 0.068);
const JERSEY_FRAME_H_GEO = new THREE.BoxGeometry(0.96, 0.042, 0.068);
const JERSEY_BACK_GEO = new THREE.BoxGeometry(0.92, 1.14, 0.018);
const JERSEY_MAT_GEO = new THREE.PlaneGeometry(0.88, 1.1);
const JERSEY_CANVAS_GEO = new THREE.PlaneGeometry(0.72, 0.92);
const JERSEY_GLASS_GEO = new THREE.PlaneGeometry(0.88, 1.1);
const PIC_LIGHT_BAR_GEO = new THREE.CylinderGeometry(0.014, 0.014, 0.56, 14);
const PIC_LIGHT_ARM_GEO = new THREE.CylinderGeometry(0.006, 0.006, 0.14, 10);
const NICHE_BACK_GEO = new THREE.BoxGeometry(0.52, 1.14, 0.024);
const NICHE_SIDE_GEO = new THREE.BoxGeometry(0.036, 1.14, 0.15);
const NICHE_HORIZ_GEO = new THREE.BoxGeometry(0.52, 0.036, 0.15);
const NICHE_LED_GEO = new THREE.BoxGeometry(0.43, 0.012, 0.014);
const TROPHY_CHALICE_GEO = createTrophyChaliceGeometry();
const TROPHY_HANDLE_GEO = new THREE.TorusGeometry(0.032, 0.0055, 8, 16, Math.PI * 1.15);
const TROPHY_PLINTH_GEO = new THREE.BoxGeometry(0.115, 0.048, 0.115);
const STADIUM_FRAME_GEO = createRoundedBoxGeometry(0.42, 0.28, 0.022, 0.006, 2);
const STADIUM_SCREEN_GEO = new THREE.PlaneGeometry(0.38, 0.24);

// Anime shelving & Tokyo dusk geometries
const ANIME_BACK_GEO = new THREE.BoxGeometry(3.04, 2.4, 0.022);
const ANIME_DIVIDER_GEO = new THREE.BoxGeometry(0.032, 2.4, 0.3);
const ANIME_SHELF_GEO = new THREE.BoxGeometry(3.04, 0.028, 0.3);
const ANIME_CORNICE_GEO = new THREE.BoxGeometry(3.08, 0.048, 0.32);
const ANIME_LED_GEO = new THREE.BoxGeometry(0.54, 0.01, 0.014);
const MANGA_UNIT_GEO = new THREE.BoxGeometry(1, 1, 1);
const ACRYLIC_RISER_GEO = new THREE.BoxGeometry(0.24, 0.055, 0.14);
const FIGURINE_BASE_GEO = new THREE.CylinderGeometry(0.058, 0.064, 0.016, 20);
const FIGURINE_TORSO_GEO = new THREE.CylinderGeometry(0.026, 0.034, 0.12, 8);
const FIGURINE_SHOULDER_GEO = new THREE.BoxGeometry(0.095, 0.036, 0.044);
const FIGURINE_HEAD_GEO = new THREE.OctahedronGeometry(0.028, 0);
const FIGURINE_WING_GEO = new THREE.ConeGeometry(0.028, 0.14, 4);
const FIGURINE_HALO_GEO = new THREE.TorusGeometry(0.058, 0.005, 8, 20);
const DUSK_SKY_GEO = new THREE.PlaneGeometry(2.94, 2.34);
const DUSK_BUILDING_GEO = new THREE.PlaneGeometry(1, 1);
const DUSK_LIGHT_GEO = new THREE.PlaneGeometry(0.032, 0.022);

// Oak heritage & ceramics geometries
const TRAVERTINE_COLUMN_GEO = new THREE.CylinderGeometry(0.165, 0.175, 0.88, 28);
const TRAVERTINE_CAP_GEO = new THREE.BoxGeometry(0.38, 0.04, 0.38);
const AMPHORA_GEO = createAmphoraGeometry();
const SCULPTURAL_VESSEL_GEO = createSculpturalVesselGeometry();
const STONEWARE_BOWL_L_GEO = new THREE.CylinderGeometry(0.125, 0.088, 0.062, 24);
const STONEWARE_BOWL_S_GEO = new THREE.CylinderGeometry(0.092, 0.066, 0.052, 24);
const OAK_RELIEF_FRAME_GEO = new THREE.BoxGeometry(1.18, 0.88, 0.044);
const OAK_RELIEF_ART_GEO = new THREE.PlaneGeometry(1.08, 0.78);

// Music vinyl lounge geometries
const TURNTABLE_PLINTH_GEO = createRoundedBoxGeometry(0.46, 0.056, 0.36, 0.012, 2);
const TURNTABLE_FOOT_GEO = new THREE.CylinderGeometry(0.018, 0.016, 0.014, 14);
const TURNTABLE_PLATTER_GEO = new THREE.CylinderGeometry(0.154, 0.156, 0.016, 36);
const VINYL_LP_GEO = new THREE.CylinderGeometry(0.148, 0.148, 0.004, 36);
const VINYL_LABEL_GEO = new THREE.CylinderGeometry(0.05, 0.05, 0.006, 24);
const VINYL_SPINDLE_GEO = new THREE.CylinderGeometry(0.004, 0.004, 0.022, 10);
const TONEARM_BASE_GEO = new THREE.CylinderGeometry(0.026, 0.03, 0.028, 18);
const TONEARM_TUBE_GEO = new THREE.CylinderGeometry(0.004, 0.004, 0.21, 10);
const TONEARM_COUNTER_GEO = new THREE.CylinderGeometry(0.012, 0.012, 0.026, 12);
const TONEARM_HEAD_GEO = new THREE.BoxGeometry(0.018, 0.012, 0.032);
const TURNTABLE_KNOB_GEO = new THREE.CylinderGeometry(0.014, 0.014, 0.014, 16);
const SPEAKER_CABINET_GEO = createRoundedBoxGeometry(0.25, 0.98, 0.3, 0.012, 2);
const SPEAKER_PLINTH_GEO = new THREE.BoxGeometry(0.28, 0.04, 0.33);
const SPEAKER_BAFFLE_GEO = new THREE.PlaneGeometry(0.21, 0.92);
const SPEAKER_WOOFER_RING_GEO = new THREE.TorusGeometry(0.072, 0.008, 10, 28);
const SPEAKER_WOOFER_CONE_GEO = new THREE.CylinderGeometry(0.07, 0.026, 0.022, 28);
const SPEAKER_TWEETER_RING_GEO = new THREE.TorusGeometry(0.034, 0.005, 10, 22);
const SPEAKER_TWEETER_DOME_GEO = new THREE.SphereGeometry(0.022, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const SPEAKER_PORT_GEO = new THREE.CylinderGeometry(0.026, 0.026, 0.01, 18);
const VINYL_LEDGE_GEO = new THREE.BoxGeometry(1.34, 0.018, 0.068);
const VINYL_LEDGE_LIP_GEO = new THREE.BoxGeometry(1.34, 0.026, 0.012);
const VINYL_SLEEVE_GEO = new THREE.BoxGeometry(0.32, 0.32, 0.01);
const VINYL_SLEEVE_FACE_GEO = new THREE.PlaneGeometry(0.312, 0.312);
const VINYL_PEEK_DISC_GEO = new THREE.CylinderGeometry(0.145, 0.145, 0.004, 28);

// Film private cinema geometries
const CINEMA_BEZEL_GEO = new THREE.BoxGeometry(2.34, 1.24, 0.046);
const CINEMA_SCREEN_GEO = new THREE.PlaneGeometry(2.24, 1.14);
const CINEMA_HALO_H_GEO = new THREE.PlaneGeometry(2.38, 0.06);
const CINEMA_HALO_V_GEO = new THREE.PlaneGeometry(0.06, 1.28);
const CINEMA_SIDE_PANEL_GEO = new THREE.BoxGeometry(0.56, 2.58, 0.026);
const CINEMA_RIB_GEO = new THREE.BoxGeometry(0.024, 2.54, 0.018);
const SCONCE_BACKPLATE_GEO = new THREE.BoxGeometry(0.056, 0.46, 0.016);
const SCONCE_CAP_GEO = new THREE.CylinderGeometry(0.032, 0.032, 0.024, 18);
const SCONCE_SHADE_GEO = new THREE.CylinderGeometry(0.028, 0.028, 0.34, 18);

// Travel terracotta arch + armillary globe geometries
const ARCH_SURROUND_GEO = createPlasterArchSurroundGeometry();
const ARCH_RECESS_BACK_GEO = new THREE.PlaneGeometry(1.5, 2.24);
const ARCH_COVE_RING_GEO = createArchCrownGeometry(0.695, 0.014);
const GLOBE_BASE_GEO = new THREE.CylinderGeometry(0.088, 0.105, 0.032, 24);
const GLOBE_STEM_GEO = new THREE.CylinderGeometry(0.014, 0.02, 0.12, 16);
const GLOBE_MERIDIAN_GEO = new THREE.TorusGeometry(0.185, 0.008, 12, 40);
const GLOBE_EQUATOR_GEO = new THREE.TorusGeometry(0.172, 0.006, 10, 36);
const GLOBE_SPHERE_GEO = new THREE.SphereGeometry(0.138, 28, 24);
const GLOBE_AXIS_GEO = new THREE.CylinderGeometry(0.004, 0.004, 0.37, 10);

// Art collector gallery geometries
const TRACK_RAIL_GEO = new THREE.BoxGeometry(0.04, 0.024, 1.76);
const TRACK_STEM_GEO = new THREE.CylinderGeometry(0.007, 0.007, 0.05, 10);
const TRACK_SPOT_BODY_GEO = new THREE.CylinderGeometry(0.028, 0.032, 0.105, 16);
const TRACK_SPOT_LENS_GEO = new THREE.CircleGeometry(0.024, 16);
const MUSEUM_PLINTH_GEO = new THREE.BoxGeometry(0.34, 0.96, 0.34);
const MUSEUM_PLINTH_TOP_GEO = new THREE.BoxGeometry(0.36, 0.026, 0.36);
const TORUS_KNOT_SCULPTURE_GEO = new THREE.TorusKnotGeometry(0.12, 0.036, 72, 14, 2, 3);
const GALLERY_BACK_FRAME_GEO = new THREE.BoxGeometry(1.56, 1.08, 0.042);
const GALLERY_BACK_MAT_GEO = new THREE.PlaneGeometry(1.48, 1.0);
const GALLERY_BACK_ART_GEO = new THREE.PlaneGeometry(1.38, 0.9);

// Japandi Raku vase & curving branches
const RAKU_VASE_GEO = createRakuVaseGeometry();
const BRANCH_GEO_1 = createBranchGeometry(
  [
    [0.0, 0.19, 0.0],
    [0.02, 0.34, 0.01],
    [0.08, 0.48, -0.02],
    [0.16, 0.58, -0.04],
  ],
  0.005,
);
const BRANCH_GEO_2 = createBranchGeometry(
  [
    [0.0, 0.19, 0.0],
    [-0.03, 0.33, 0.02],
    [-0.1, 0.45, 0.05],
    [-0.17, 0.53, 0.07],
  ],
  0.0045,
);
const BRANCH_GEO_3 = createBranchGeometry(
  [
    [0.0, 0.19, 0.0],
    [0.01, 0.36, -0.02],
    [-0.02, 0.51, -0.06],
    [0.03, 0.63, -0.09],
  ],
  0.004,
);
const BUD_GEO = new THREE.SphereGeometry(0.009, 10, 10);

// Contemporary Luxury double brass arch + wall mouldings + hearth plinth
const LUX_OUTER_PILASTER_GEO = new THREE.BoxGeometry(0.024, 1.5, 0.022);
const LUX_INNER_PILASTER_GEO = new THREE.BoxGeometry(0.018, 1.5, 0.02);
const LUX_OUTER_ARCH_GEO = createArchCrownGeometry(0.86, 0.014);
const LUX_INNER_ARCH_GEO = createArchCrownGeometry(0.74, 0.011);
const LUX_BASE_RAIL_GEO = new THREE.BoxGeometry(1.76, 0.022, 0.022);
const MOULDING_H_GEO = new THREE.BoxGeometry(0.5, 0.022, 0.018);
const MOULDING_V_UPPER_GEO = new THREE.BoxGeometry(0.022, 1.72, 0.018);
const MOULDING_V_LOWER_GEO = new THREE.BoxGeometry(0.022, 0.52, 0.018);
const HEARTH_PLINTH_GEO = createRoundedBoxGeometry(1.66, 0.14, 0.4, 0.012, 2);
const HEARTH_TRIM_GEO = new THREE.BoxGeometry(1.68, 0.018, 0.42);
const LANTERN_BASE_GEO = new THREE.CylinderGeometry(0.065, 0.065, 0.018, 20);
const LANTERN_GLASS_GEO = new THREE.CylinderGeometry(0.058, 0.058, 0.22, 20, 1, true);
const LANTERN_CANDLE_GEO = new THREE.CylinderGeometry(0.026, 0.026, 0.12, 16);
const LANTERN_FLAME_GEO = new THREE.SphereGeometry(0.01, 10, 10);

// Bespoke 3x3 monochrome gallery wall geometries
const BESPOKE_FRAME_GEO = new THREE.BoxGeometry(0.38, 0.46, 0.028);
const BESPOKE_MAT_GEO = new THREE.PlaneGeometry(0.34, 0.42);
const BESPOKE_PHOTO_GEO = new THREE.PlaneGeometry(0.27, 0.34);

// ============================================================================
// DETERMINISTIC PRECOMPUTED ARRAYS
// ============================================================================

const SPORTS_SLAT_XS: readonly number[] = Array.from({ length: 33 }, (_, i) => -1.25 + i * 0.11);
const OAK_SLAT_XS: readonly number[] = Array.from({ length: 32 }, (_, i) => -1.25 + i * 0.118);
const MUSIC_SLAT_XS: readonly number[] = Array.from({ length: 34 }, (_, i) => -1.26 + i * 0.11);
const JAPANDI_SLAT_XS: readonly number[] = Array.from({ length: 22 }, (_, i) => -0.63 + i * 0.104);

const ANIME_DIVIDER_XS = [-1.22, -0.62, -0.02, 0.58, 1.18, 1.78] as const;
const ANIME_SHELF_YS = [0.1, 0.52, 0.96, 1.4, 1.84, 2.28] as const;
const ANIME_BAY_CENTERS = [-0.92, -0.32, 0.28, 0.88, 1.48] as const;

type MangaBookDef = {
  x: number;
  y: number;
  w: number;
  h: number;
  d: number;
  color: string;
};

const MANGA_SERIES_PALETTE = [
  "#B8333A", // crimson series
  "#2C5282", // cobalt series
  "#EFE8DC", // ivory omnibus
  "#2F6F55", // emerald series
  "#D4933E", // amber gold
  "#2D2B2E", // obsidian deluxe
  "#C97A88", // sakura pink
  "#4A5568", // steel indigo
] as const;

// 54 tightly packed manga volumes arranged in neat series blocks across non-figurine shelves
const MANGA_VOLUMES: readonly MangaBookDef[] = (() => {
  const volumes: MangaBookDef[] = [];
  const shelfBays: ReadonlyArray<{ bayIdx: number; shelfY: number; seriesOffset: number; count: number }> = [
    { bayIdx: 0, shelfY: 0.1, seriesOffset: 0, count: 10 },
    { bayIdx: 1, shelfY: 0.1, seriesOffset: 2, count: 9 },
    { bayIdx: 2, shelfY: 0.1, seriesOffset: 4, count: 10 },
    { bayIdx: 3, shelfY: 0.1, seriesOffset: 1, count: 9 },
    { bayIdx: 4, shelfY: 0.1, seriesOffset: 5, count: 9 },
    { bayIdx: 0, shelfY: 0.52, seriesOffset: 3, count: 10 },
    { bayIdx: 4, shelfY: 0.52, seriesOffset: 6, count: 9 },
    { bayIdx: 0, shelfY: 0.96, seriesOffset: 1, count: 9 },
    { bayIdx: 4, shelfY: 0.96, seriesOffset: 0, count: 10 },
    { bayIdx: 0, shelfY: 1.84, seriesOffset: 2, count: 9 },
    { bayIdx: 1, shelfY: 1.84, seriesOffset: 7, count: 8 },
    { bayIdx: 3, shelfY: 1.84, seriesOffset: 4, count: 8 },
    { bayIdx: 4, shelfY: 1.84, seriesOffset: 3, count: 9 },
  ];

  for (const block of shelfBays) {
    const bayCenter = ANIME_BAY_CENTERS[block.bayIdx];
    if (bayCenter === undefined) continue;
    const startX = bayCenter - 0.24;
    let cursorX = startX;
    for (let i = 0; i < block.count; i++) {
      const seriesIdx = (block.seriesOffset + Math.floor(i / 4)) % MANGA_SERIES_PALETTE.length;
      const color = MANGA_SERIES_PALETTE[seriesIdx] ?? MANGA_SERIES_PALETTE[0];
      const w = i % 4 === 0 ? 0.036 : 0.028;
      const h = 0.18 + ((i + block.seriesOffset) % 3) * 0.016;
      const d = 0.145 + (i % 2) * 0.015;
      volumes.push({
        x: cursorX + w / 2,
        y: block.shelfY + 0.014 + h / 2,
        w: w - 0.003,
        h,
        d,
        color,
      });
      cursorX += w + 0.005;
      if (cursorX > bayCenter + 0.23) break;
    }
  }
  return volumes;
})();

const ANIME_FIGURINE_BAYS: ReadonlyArray<{
  x: number;
  y: number;
  primary: string;
  accent: string;
  pose: number;
}> = [
  { x: ANIME_BAY_CENTERS[1], y: 0.96, primary: "#22242C", accent: "#D4A359", pose: 0 },
  { x: ANIME_BAY_CENTERS[2], y: 0.96, primary: "#8F222C", accent: "#E8DFD0", pose: 1 },
  { x: ANIME_BAY_CENTERS[3], y: 0.96, primary: "#29466E", accent: "#D4A359", pose: 2 },
  { x: ANIME_BAY_CENTERS[1], y: 1.4, primary: "#EAE2D4", accent: "#B8333A", pose: 1 },
  { x: ANIME_BAY_CENTERS[2], y: 1.4, primary: "#1E2229", accent: "#6ED6E8", pose: 0 },
  { x: ANIME_BAY_CENTERS[3], y: 1.4, primary: "#2E4E42", accent: "#E6C17A", pose: 2 },
];

const TOKYO_BUILDINGS: ReadonlyArray<{ x: number; w: number; h: number; shade: string }> = [
  { x: -1.26, w: 0.34, h: 1.05, shade: "#14182C" },
  { x: -0.92, w: 0.26, h: 1.48, shade: "#191E36" },
  { x: -0.62, w: 0.3, h: 1.18, shade: "#13172A" },
  { x: -0.28, w: 0.36, h: 1.66, shade: "#1B213B" },
  { x: 0.12, w: 0.28, h: 1.32, shade: "#14182C" },
  { x: 0.44, w: 0.34, h: 1.56, shade: "#181D34" },
  { x: 0.82, w: 0.32, h: 1.12, shade: "#14182B" },
  { x: 1.18, w: 0.36, h: 1.42, shade: "#1A2038" },
];

const TOKYO_MICRO_LIGHTS: ReadonlyArray<{ x: number; y: number; color: string }> = [
  { x: -1.28, y: 0.72, color: "#FFC978" },
  { x: -1.18, y: 0.54, color: "#FFC978" },
  { x: -0.96, y: 1.24, color: "#6ED6E8" },
  { x: -0.88, y: 1.02, color: "#FFC978" },
  { x: -0.94, y: 0.84, color: "#E879A6" },
  { x: -0.65, y: 0.96, color: "#FFC978" },
  { x: -0.56, y: 0.68, color: "#6ED6E8" },
  { x: -0.34, y: 1.46, color: "#FFC978" },
  { x: -0.22, y: 1.32, color: "#E879A6" },
  { x: -0.3, y: 1.12, color: "#FFC978" },
  { x: -0.18, y: 0.92, color: "#6ED6E8" },
  { x: 0.08, y: 1.14, color: "#FFC978" },
  { x: 0.18, y: 0.86, color: "#FFC978" },
  { x: 0.38, y: 1.38, color: "#E879A6" },
  { x: 0.48, y: 1.18, color: "#FFC978" },
  { x: 0.42, y: 0.94, color: "#6ED6E8" },
  { x: 0.78, y: 0.88, color: "#FFC978" },
  { x: 0.88, y: 0.64, color: "#FFC978" },
  { x: 1.14, y: 1.26, color: "#6ED6E8" },
  { x: 1.24, y: 1.06, color: "#FFC978" },
  { x: 1.18, y: 0.78, color: "#E879A6" },
];

const BESPOKE_GRID_COORDS: ReadonlyArray<{ x: number; y: number; idx: number }> = [
  { x: -0.44, y: 0.52, idx: 0 },
  { x: 0.0, y: 0.52, idx: 1 },
  { x: 0.44, y: 0.52, idx: 2 },
  { x: -0.44, y: 0.0, idx: 3 },
  { x: 0.0, y: 0.0, idx: 4 },
  { x: 0.44, y: 0.0, idx: 5 },
  { x: -0.44, y: -0.52, idx: 6 },
  { x: 0.0, y: -0.52, idx: 7 },
  { x: 0.44, y: -0.52, idx: 8 },
];

const CINEMA_RIB_OFFSETS = [-0.24, -0.18, -0.12, -0.06, 0.0, 0.06, 0.12, 0.18, 0.24] as const;

// ============================================================================
// SUB-COMPONENTS PER THEME
// ============================================================================

function SportsSetDressing({
  accentHex,
  mood,
  textures,
  showMediaConsole = true,
}: {
  accentHex: string;
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
  showMediaConsole?: boolean;
}) {
  const jerseyTex = useMemo(() => getSportsJerseyTexture(accentHex), [accentHex]);
  const stadiumTex = useMemo(() => getStadiumScreenTexture(), []);
  const ledGlow = Math.max(0.75, mood.lampEmissive * 0.92);

  return (
    <group name="theme_dressing__sports">
      {/* 1. 3D Vertical Smoked-Walnut Wall Slats across the feature wall (zero z-fighting) */}
      <group position={[0, 1.45, BACK_Z + 0.018]}>
        {SPORTS_SLAT_XS.map((sx) => (
          <mesh key={sx} geometry={SLAT_GEO} position={[sx, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#463122" map={textures.oak} roughness={0.58} />
          </mesh>
        ))}
      </group>

      {/* 2. Hero Framed 3D Match Jersey Shadow Box (0.96m x 1.18m) */}
      <group position={[0.42, 1.66, BACK_Z + 0.072]}>
        {/* Shadow Box Backing */}
        <mesh geometry={JERSEY_BACK_GEO} position={[0, 0, -0.025]} castShadow receiveShadow>
          <meshStandardMaterial color="#251F1C" roughness={0.8} />
        </mesh>
        {/* Recessed Warm Ivory Mat */}
        <mesh geometry={JERSEY_MAT_GEO} position={[0, 0, -0.013]}>
          <meshStandardMaterial color="#F2ECE0" map={textures.plaster} roughness={0.9} />
        </mesh>
        {/* Mapped Match Jersey Canvas */}
        <mesh geometry={JERSEY_CANVAS_GEO} position={[0, 0.01, 0.002]}>
          <meshStandardMaterial
            map={jerseyTex}
            color="#FFFFFF"
            roughness={0.76}
          />
        </mesh>
        {/* Museum Glass Cover */}
        <mesh geometry={JERSEY_GLASS_GEO} position={[0, 0, 0.028]}>
          <meshStandardMaterial
            color="#F5F8FA"
            transparent
            opacity={0.09}
            roughness={0.08}
            metalness={0.18}
            depthWrite={false}
          />
        </mesh>
        {/* Brushed Gold Shadow-Box Outer Frame (4 perimeter bars) */}
        <mesh geometry={JERSEY_FRAME_V_GEO} position={[-0.46, 0, 0]} castShadow>
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh geometry={JERSEY_FRAME_V_GEO} position={[0.46, 0, 0]} castShadow>
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh geometry={JERSEY_FRAME_H_GEO} position={[0, 0.57, 0]} castShadow>
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh geometry={JERSEY_FRAME_H_GEO} position={[0, -0.57, 0]} castShadow>
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        {/* Brushed Brass Gallery Picture Light above Jersey */}
        <group position={[0, 0.67, 0.09]}>
          <mesh geometry={PIC_LIGHT_BAR_GEO} rotation={[0, 0, Math.PI / 2]} castShadow>
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.88}
              roughness={0.22}
            />
          </mesh>
          <mesh geometry={PIC_LIGHT_ARM_GEO} position={[-0.16, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.24} />
          </mesh>
          <mesh geometry={PIC_LIGHT_ARM_GEO} position={[0.16, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.24} />
          </mesh>
          <mesh geometry={NICHE_LED_GEO} position={[0, -0.015, 0]}>
            <meshStandardMaterial
              color="#FFF6E2"
              emissive="#FFC674"
              emissiveIntensity={ledGlow}
            />
          </mesh>
        </group>
      </group>

      {/* 3. Twin Recessed Backlit Walnut Trophy Display Niches (x = -0.82 and +1.66) */}
      {([-0.82, 1.66] as const).map((nx) => (
        <group key={nx} position={[nx, 1.42, BACK_Z + 0.085]}>
          {/* Recessed Smoked Interior Back Panel */}
          <mesh geometry={NICHE_BACK_GEO} position={[0, 0, -0.062]} receiveShadow>
            <meshStandardMaterial color="#1F1B19" roughness={0.88} />
          </mesh>
          {/* Walnut Box Surround */}
          <mesh geometry={NICHE_SIDE_GEO} position={[-0.242, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3E2A1D" map={textures.oak} roughness={0.54} />
          </mesh>
          <mesh geometry={NICHE_SIDE_GEO} position={[0.242, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3E2A1D" map={textures.oak} roughness={0.54} />
          </mesh>
          <mesh geometry={NICHE_HORIZ_GEO} position={[0, 0.552, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3E2A1D" map={textures.oak} roughness={0.54} />
          </mesh>
          <mesh geometry={NICHE_HORIZ_GEO} position={[0, 0.0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3E2A1D" map={textures.oak} roughness={0.54} />
          </mesh>
          <mesh geometry={NICHE_HORIZ_GEO} position={[0, -0.552, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#3E2A1D" map={textures.oak} roughness={0.54} />
          </mesh>
          {/* Warm Amber Top & Mid Recessed LED Strip Glows */}
          <mesh geometry={NICHE_LED_GEO} position={[0, 0.526, -0.015]}>
            <meshStandardMaterial
              color="#FFF3DB"
              emissive="#FFB968"
              emissiveIntensity={ledGlow}
            />
          </mesh>
          <mesh geometry={NICHE_LED_GEO} position={[0, -0.026, -0.015]}>
            <meshStandardMaterial
              color="#FFF3DB"
              emissive="#FFB968"
              emissiveIntensity={ledGlow}
            />
          </mesh>
          {/* 2 Sculpted Golden-Brass Championship Chalice Trophies per Niche */}
          {([0.02, -0.532] as const).map((ty, tIdx) => (
            <group key={tIdx} position={[0, ty, 0.005]}>
              <mesh geometry={TROPHY_PLINTH_GEO} position={[0, 0.024, 0]} castShadow>
                <meshStandardMaterial color="#1A1716" roughness={0.38} metalness={0.18} />
              </mesh>
              <mesh geometry={TROPHY_CHALICE_GEO} position={[0, 0.048, 0]} castShadow>
                <meshStandardMaterial
                  color="#D4AE5E"
                  map={textures.brushedMetal}
                  metalness={0.9}
                  roughness={0.2}
                />
              </mesh>
              <mesh
                geometry={TROPHY_HANDLE_GEO}
                position={[-0.072, 0.23, 0]}
                rotation={[0, 0, Math.PI * 0.45]}
              >
                <meshStandardMaterial color="#D4AE5E" metalness={0.9} roughness={0.2} />
              </mesh>
              <mesh
                geometry={TROPHY_HANDLE_GEO}
                position={[0.072, 0.23, 0]}
                rotation={[0, 0, -Math.PI * 0.45]}
              >
                <meshStandardMaterial color="#D4AE5E" metalness={0.9} roughness={0.2} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* 4. Framed Editorial Match Pitch Display on Console Right */}
      {showMediaConsole && (
        <group position={[0.92, 0.675, BACK_Z + 0.24]} rotation={[-0.08, -0.22, 0]}>
          <mesh geometry={STADIUM_FRAME_GEO} castShadow>
            <meshStandardMaterial color="#1E1C1B" roughness={0.36} metalness={0.42} />
          </mesh>
          <mesh geometry={STADIUM_SCREEN_GEO} position={[0, 0, 0.013]}>
            <meshStandardMaterial
              map={stadiumTex}
              emissiveMap={stadiumTex}
              emissive="#FFFFFF"
              emissiveIntensity={0.42}
              color="#FFFFFF"
              roughness={0.28}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}

function AnimeSetDressing({
  mood,
  textures,
}: {
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
}) {
  const ledGlow = Math.max(0.85, mood.lampEmissive * 0.95);

  return (
    <group name="theme_dressing__anime">
      {/* 1. Full-Width Backlit Collector Manga & Figurine Shelving Wall (x = -1.22..+1.78, clear of corner plant) */}
      <group position={[0.28, 0, BACK_Z + 0.165]}>
        {/* Dark Walnut Backing Board */}
        <mesh geometry={ANIME_BACK_GEO} position={[0, 1.28, -0.145]} receiveShadow>
          <meshStandardMaterial color="#2C2018" map={textures.oak} roughness={0.68} />
        </mesh>

        {/* Top Cornice Cap */}
        <mesh geometry={ANIME_CORNICE_GEO} position={[0, 2.48, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#3A281D" map={textures.oak} roughness={0.54} />
        </mesh>

        {/* 6 Architectural Vertical Dividers */}
        {ANIME_DIVIDER_XS.map((dx) => (
          <mesh
            key={dx}
            geometry={ANIME_DIVIDER_GEO}
            position={[dx - 0.28, 1.28, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#3B291E" map={textures.oak} roughness={0.54} />
          </mesh>
        ))}

        {/* 6 Horizontal Shelves + Recessed Warm Amber LED Bars Underneath Every Shelf */}
        {ANIME_SHELF_YS.map((sy, sIdx) => (
          <group key={sy}>
            <mesh geometry={ANIME_SHELF_GEO} position={[0, sy, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#432F22" map={textures.oak} roughness={0.52} />
            </mesh>
            {sIdx > 0 &&
              ANIME_BAY_CENTERS.map((bx) => (
                <mesh
                  key={`${sy}-${bx}`}
                  geometry={ANIME_LED_GEO}
                  position={[bx - 0.28, sy - 0.019, -0.04]}
                >
                  <meshStandardMaterial
                    color="#FFF3DC"
                    emissive="#FFB968"
                    emissiveIntensity={ledGlow}
                  />
                </mesh>
              ))}
          </group>
        ))}
        {/* Top cornice under-shelf LED strip for top row */}
        {ANIME_BAY_CENTERS.map((bx) => (
          <mesh key={`top-${bx}`} geometry={ANIME_LED_GEO} position={[bx - 0.28, 2.448, -0.04]}>
            <meshStandardMaterial
              color="#FFF3DC"
              emissive="#FFB968"
              emissiveIntensity={ledGlow}
            />
          </mesh>
        ))}

        {/* Packed Colorful Manga Volume Sets */}
        {MANGA_VOLUMES.map((vol, idx) => (
          <mesh
            key={idx}
            geometry={MANGA_UNIT_GEO}
            position={[vol.x - 0.28, vol.y, -0.03]}
            scale={[vol.w, vol.h, vol.d]}
            castShadow
          >
            <meshStandardMaterial color={vol.color} roughness={0.68} />
          </mesh>
        ))}

        {/* 6 Illuminated Collector Display Bays with Acrylic Risers & Sculpted Abstract Mecha Silhouettes */}
        {ANIME_FIGURINE_BAYS.map((fig, idx) => (
          <group key={idx} position={[fig.x - 0.28, fig.y + 0.014, 0.01]}>
            {/* Frosted Acrylic Collector Riser */}
            <mesh geometry={ACRYLIC_RISER_GEO} position={[0, 0.028, 0]}>
              <meshStandardMaterial
                color="#F2F6FA"
                transparent
                opacity={0.34}
                roughness={0.14}
                metalness={0.1}
                depthWrite={false}
              />
            </mesh>
            {/* Sculpted Geometric Collector Figure Silhouette (original abstract mecha/armor form) */}
            <group position={[0, 0.056, 0]} rotation={[0, fig.pose === 1 ? 0.24 : fig.pose === 2 ? -0.22 : 0, 0]}>
              <mesh geometry={FIGURINE_BASE_GEO} position={[0, 0.008, 0]} castShadow>
                <meshStandardMaterial color="#18181C" roughness={0.35} metalness={0.4} />
              </mesh>
              <mesh geometry={FIGURINE_TORSO_GEO} position={[0, 0.085, 0]} castShadow>
                <meshStandardMaterial color={fig.primary} roughness={0.34} metalness={0.32} />
              </mesh>
              <mesh geometry={FIGURINE_SHOULDER_GEO} position={[0, 0.145, 0]} castShadow>
                <meshStandardMaterial color={fig.accent} roughness={0.28} metalness={0.55} />
              </mesh>
              <mesh geometry={FIGURINE_HEAD_GEO} position={[0, 0.188, 0]} castShadow>
                <meshStandardMaterial color={fig.primary} roughness={0.3} metalness={0.35} />
              </mesh>
              {/* Swept Back Fins / Cape Blades */}
              <mesh
                geometry={FIGURINE_WING_GEO}
                position={[-0.048, 0.165, -0.025]}
                rotation={[0.25, 0, 0.42]}
                castShadow
              >
                <meshStandardMaterial color={fig.accent} roughness={0.26} metalness={0.62} />
              </mesh>
              <mesh
                geometry={FIGURINE_WING_GEO}
                position={[0.048, 0.165, -0.025]}
                rotation={[0.25, 0, -0.42]}
                castShadow
              >
                <meshStandardMaterial color={fig.accent} roughness={0.26} metalness={0.62} />
              </mesh>
              {fig.pose === 0 && (
                <mesh geometry={FIGURINE_HALO_GEO} position={[0, 0.175, -0.038]}>
                  <meshStandardMaterial
                    color={fig.accent}
                    emissive={fig.accent}
                    emissiveIntensity={0.45}
                    metalness={0.7}
                    roughness={0.25}
                  />
                </mesh>
              )}
            </group>
          </group>
        ))}
      </group>

      {/* 2. Tokyo Dusk Window Backdrop Tint + Distant Skyline Lights inside Right Window */}
      <group position={[ROOM_W / 2 - 0.019, 0, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh geometry={DUSK_SKY_GEO} position={[0, 1.25, 0]}>
          <meshStandardMaterial
            color="#1E2546"
            emissive="#28315C"
            emissiveIntensity={0.55}
            transparent
            opacity={0.76}
            roughness={0.4}
            depthWrite={false}
          />
        </mesh>
        {/* Distant Evening Skyline Silhouettes */}
        {TOKYO_BUILDINGS.map((b, i) => (
          <mesh
            key={i}
            geometry={DUSK_BUILDING_GEO}
            position={[b.x, 0.08 + b.h / 2, 0.002]}
            scale={[b.w, b.h, 1]}
          >
            <meshBasicMaterial color={b.shade} transparent opacity={0.82} depthWrite={false} />
          </mesh>
        ))}
        {/* Warm Amber / Soft Magenta / Cyan Skyline Micro-Lights */}
        {TOKYO_MICRO_LIGHTS.map((l, i) => (
          <mesh key={i} geometry={DUSK_LIGHT_GEO} position={[l.x, l.y, 0.004]}>
            <meshBasicMaterial color={l.color} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function OakHeritageSetDressing({
  accentHex,
  textures,
  showMediaConsole = true,
}: {
  accentHex: string;
  textures: ThemeSetDressingTextures;
  showMediaConsole?: boolean;
}) {
  const oakArtTex = useMemo(() => getThemeArtworkTexture("oak-heritage", accentHex), [accentHex]);

  return (
    <group name="theme_dressing__oak-heritage">
      {/* 1. Architectural Warm Honey-Oak Vertical Slat Panelling (32 vertical oak ribs) */}
      <group position={[0, 1.45, BACK_Z + 0.018]}>
        {OAK_SLAT_XS.map((sx) => (
          <mesh key={sx} geometry={OAK_SLAT_GEO} position={[sx, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#C89E6C" map={textures.oak} roughness={0.5} />
          </mesh>
        ))}
      </group>

      {/* 2. Framed Heritage Linen & Oak Relief Centerpiece on Back Slat Wall */}
      <group position={[0.42, 1.62, BACK_Z + 0.056]}>
        <mesh geometry={OAK_RELIEF_FRAME_GEO} castShadow receiveShadow>
          <meshStandardMaterial color="#9E7648" map={textures.oak} roughness={0.48} />
        </mesh>
        <mesh geometry={OAK_RELIEF_ART_GEO} position={[0, 0, 0.025]}>
          <meshStandardMaterial map={oakArtTex} color="#FFFFFF" roughness={0.78} />
        </mesh>
      </group>

      {/* 3. Sculpted Travertine Pedestal with Hand-Thrown Terracotta Amphora & Aged Bronze Vessel */}
      <group position={[1.62, 0, BACK_Z + 0.34]}>
        <mesh geometry={TRAVERTINE_COLUMN_GEO} position={[0, 0.44, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#E2D6C3" map={textures.fluted} roughness={0.44} />
        </mesh>
        <mesh geometry={TRAVERTINE_CAP_GEO} position={[0, 0.9, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#E6DAC8" map={textures.travertine} roughness={0.38} />
        </mesh>
        {/* Matte Terracotta Amphora */}
        <mesh geometry={AMPHORA_GEO} position={[-0.04, 0.92, -0.02]} castShadow receiveShadow>
          <meshStandardMaterial color="#B86646" map={textures.plaster} roughness={0.82} />
        </mesh>
        {/* Aged Bronze Sculptural Vessel */}
        <mesh
          geometry={SCULPTURAL_VESSEL_GEO}
          position={[0.1, 0.92, 0.08]}
          scale={[0.68, 0.68, 0.68]}
          castShadow
        >
          <meshStandardMaterial
            color="#6E543A"
            map={textures.brushedMetal}
            metalness={0.72}
            roughness={0.36}
          />
        </mesh>
      </group>

      {/* 4. Stacked Warm Stoneware Bowls on Media Console */}
      {showMediaConsole && (
        <group position={[0.56, 0.532, BACK_Z + 0.27]}>
          <mesh geometry={STONEWARE_BOWL_L_GEO} position={[0, 0.031, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#DFD3C0" map={textures.plaster} roughness={0.72} />
          </mesh>
          <mesh geometry={STONEWARE_BOWL_S_GEO} position={[0.02, 0.082, -0.01]} castShadow receiveShadow>
            <meshStandardMaterial color="#B97252" map={textures.plaster} roughness={0.76} />
          </mesh>
          <mesh
            geometry={SCULPTURAL_VESSEL_GEO}
            position={[-0.32, 0, -0.04]}
            scale={[0.82, 0.82, 0.82]}
            castShadow
          >
            <meshStandardMaterial color="#C8B9A3" map={textures.travertine} roughness={0.65} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function MusicVinylSetDressing({
  accentHex,
  textures,
  showMediaConsole = true,
}: {
  accentHex: string;
  textures: ThemeSetDressingTextures;
  showMediaConsole?: boolean;
}) {
  const albumCenterTex = useMemo(
    () => getThemeArtworkTexture("lifestyle-music", accentHex),
    [accentHex],
  );
  const albumLeftTex = useMemo(() => getThemeArtworkTexture("oak-heritage", "#C9924A"), []);
  const albumRightTex = useMemo(() => getThemeArtworkTexture("lifestyle-art", "#6D2337"), []);

  return (
    <group name="theme_dressing__lifestyle-music">
      {/* 1. Acoustic Walnut Wood-Slat Feature Wall over Dark Acoustic Charcoal Felt */}
      <mesh geometry={ACOUSTIC_FELT_GEO} position={[0.56, 1.45, BACK_Z + 0.008]} receiveShadow>
        <meshStandardMaterial color="#21201F" roughness={0.96} />
      </mesh>
      <group position={[0, 1.45, BACK_Z + 0.022]}>
        {MUSIC_SLAT_XS.map((sx) => (
          <mesh key={sx} geometry={SLAT_GEO} position={[sx, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#5A3D28" map={textures.oak} roughness={0.54} />
          </mesh>
        ))}
      </group>

      {/* 2. Precision 3D Hi-Fi Vinyl Turntable resting flush on Media Console Top (y = 0.532) */}
      {showMediaConsole && (
      <group position={[0.42, 0.532, BACK_Z + 0.27]}>
        {/* Isolation Brass Feet */}
        {([
          [-0.19, -0.14],
          [0.19, -0.14],
          [-0.19, 0.14],
          [0.19, 0.14],
        ] as const).map(([fx, fz], i) => (
          <mesh key={i} geometry={TURNTABLE_FOOT_GEO} position={[fx, 0.007, fz]} castShadow>
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.24}
            />
          </mesh>
        ))}
        {/* Thick Smoked-Walnut Plinth */}
        <mesh geometry={TURNTABLE_PLINTH_GEO} position={[0, 0.042, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#4A3221" map={textures.oak} roughness={0.42} />
        </mesh>
        {/* Brushed-Aluminium Platter */}
        <mesh geometry={TURNTABLE_PLATTER_GEO} position={[-0.045, 0.078, 0.0]} castShadow>
          <meshStandardMaterial
            color="#D4D8DC"
            map={textures.brushedMetal}
            metalness={0.88}
            roughness={0.22}
          />
        </mesh>
        {/* Matte-Black Vinyl LP Record + Warm Amber Center Label */}
        <mesh geometry={VINYL_LP_GEO} position={[-0.045, 0.088, 0.0]}>
          <meshStandardMaterial color="#18181A" roughness={0.28} metalness={0.22} />
        </mesh>
        <mesh geometry={VINYL_LABEL_GEO} position={[-0.045, 0.09, 0.0]}>
          <meshStandardMaterial color="#D89A48" roughness={0.55} />
        </mesh>
        <mesh geometry={VINYL_SPINDLE_GEO} position={[-0.045, 0.098, 0.0]}>
          <meshStandardMaterial color="#E2E5E8" metalness={0.92} roughness={0.18} />
        </mesh>
        {/* Articulated Chrome Tonearm, Counterweight & Cartridge */}
        <group position={[0.16, 0.084, -0.105]}>
          <mesh geometry={TONEARM_BASE_GEO} castShadow>
            <meshStandardMaterial color="#C8CDD2" metalness={0.88} roughness={0.22} />
          </mesh>
          <group position={[0, 0.018, 0]} rotation={[0, 0.36, 0]}>
            <mesh geometry={TONEARM_COUNTER_GEO} position={[0, 0, -0.036]} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#343335" metalness={0.65} roughness={0.32} />
            </mesh>
            <mesh geometry={TONEARM_TUBE_GEO} position={[0, 0, 0.085]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <meshStandardMaterial color="#DCE0E4" metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh geometry={TONEARM_HEAD_GEO} position={[-0.008, -0.005, 0.195]} rotation={[0, -0.26, 0]}>
              <meshStandardMaterial color="#252426" roughness={0.4} metalness={0.5} />
            </mesh>
          </group>
        </group>
        {/* Brass Power & Pitch Control Dials */}
        <mesh geometry={TURNTABLE_KNOB_GEO} position={[0.175, 0.075, 0.115]}>
          <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
        </mesh>
        <mesh geometry={TURNTABLE_KNOB_GEO} position={[0.13, 0.075, 0.125]}>
          <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
        </mesh>
      </group>
      )}

      {/* 3. Twin Floorstanding Hi-Fi Acoustic Speakers (x = -0.68 and +1.52) */}
      {([-0.68, 1.52] as const).map((sx) => (
        <group key={sx} position={[sx, 0, BACK_Z + 0.28]}>
          <mesh geometry={SPEAKER_PLINTH_GEO} position={[0, 0.02, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#1D1B1A" roughness={0.55} />
          </mesh>
          <mesh geometry={SPEAKER_CABINET_GEO} position={[0, 0.53, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#4C3322" map={textures.oak} roughness={0.48} />
          </mesh>
          {/* Matte-Black Acoustic Baffle */}
          <mesh geometry={SPEAKER_BAFFLE_GEO} position={[0, 0.53, 0.153]}>
            <meshStandardMaterial color="#1B1B1D" roughness={0.74} />
          </mesh>
          {/* Gold Tweeter Dome */}
          <group position={[0, 0.84, 0.156]}>
            <mesh geometry={SPEAKER_TWEETER_RING_GEO}>
              <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
            </mesh>
            <mesh geometry={SPEAKER_TWEETER_DOME_GEO} rotation={[Math.PI / 2, 0, 0]}>
              <meshStandardMaterial color="#D8B36A" metalness={0.88} roughness={0.2} />
            </mesh>
          </group>
          {/* Dual Spun-Copper Woofer Cones */}
          {([0.64, 0.44] as const).map((wy) => (
            <group key={wy} position={[0, wy, 0.156]}>
              <mesh geometry={SPEAKER_WOOFER_RING_GEO}>
                <meshStandardMaterial color="#383534" metalness={0.55} roughness={0.38} />
              </mesh>
              <mesh geometry={SPEAKER_WOOFER_CONE_GEO} rotation={[Math.PI / 2, 0, 0]}>
                <meshStandardMaterial
                  color="#B87344"
                  map={textures.brushedMetal}
                  metalness={0.78}
                  roughness={0.28}
                />
              </mesh>
            </group>
          ))}
          {/* Bass Reflex Port */}
          <mesh geometry={SPEAKER_PORT_GEO} position={[0, 0.22, 0.155]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial color="#0D0D0F" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* 4. Wall-Mounted "Now Playing" Vinyl Record Sleeve Rail (3 album sleeves on brass ledge) */}
      <group position={[0.42, 1.38, BACK_Z + 0.065]}>
        <mesh geometry={VINYL_LEDGE_GEO} castShadow receiveShadow>
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh geometry={VINYL_LEDGE_LIP_GEO} position={[0, 0.012, 0.028]} castShadow>
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        {[
          { x: -0.4, tex: albumLeftTex, peek: false },
          { x: 0.0, tex: albumCenterTex, peek: true },
          { x: 0.4, tex: albumRightTex, peek: false },
        ].map((sleeve) => (
          <group key={sleeve.x} position={[sleeve.x, 0.168, 0.0]} rotation={[-0.08, 0, 0]}>
            <mesh geometry={VINYL_SLEEVE_GEO} castShadow>
              <meshStandardMaterial color="#231F1D" roughness={0.72} />
            </mesh>
            <mesh geometry={VINYL_SLEEVE_FACE_GEO} position={[0, 0, 0.006]}>
              <meshStandardMaterial map={sleeve.tex} color="#FFFFFF" roughness={0.58} />
            </mesh>
            {sleeve.peek && (
              <mesh
                geometry={VINYL_PEEK_DISC_GEO}
                position={[0.08, 0.0, -0.002]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <meshStandardMaterial color="#161618" roughness={0.28} metalness={0.24} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

function FilmCinemaSetDressing({
  mood,
  textures,
}: {
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
}) {
  const cinemaTex = useMemo(() => getCinemaScreenTexture(), []);
  const sconceGlow = Math.max(0.68, mood.lampEmissive * 0.96);
  const biasGlow = Math.max(0.52, mood.lampEmissive * 0.78);

  return (
    <group name="theme_dressing__lifestyle-film">
      {/* 1. Wide 2.24m x 1.14m Velvet-Framed Cinema Projection Screen */}
      <group position={[0.42, 1.54, BACK_Z + 0.075]}>
        {/* Matte-Black Acoustic Velvet Bezel */}
        <mesh geometry={CINEMA_BEZEL_GEO} castShadow>
          <meshStandardMaterial color="#151416" roughness={0.96} />
        </mesh>
        {/* Luminous Cinema Screen Canvas */}
        <mesh geometry={CINEMA_SCREEN_GEO} position={[0, 0, 0.026]}>
          <meshStandardMaterial
            map={cinemaTex}
            emissiveMap={cinemaTex}
            emissive="#FFFFFF"
            emissiveIntensity={0.72}
            color="#FFFFFF"
            roughness={0.34}
          />
        </mesh>
        {/* Subtle Warm Amber Bias-Lighting Halo behind Bezel */}
        <mesh geometry={CINEMA_HALO_H_GEO} position={[0, 0.635, -0.032]}>
          <meshStandardMaterial
            color="#FFE2B6"
            emissive="#FFA64E"
            emissiveIntensity={biasGlow}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={CINEMA_HALO_H_GEO} position={[0, -0.635, -0.032]}>
          <meshStandardMaterial
            color="#FFE2B6"
            emissive="#FFA64E"
            emissiveIntensity={biasGlow}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={CINEMA_HALO_V_GEO} position={[-1.185, 0, -0.032]}>
          <meshStandardMaterial
            color="#FFE2B6"
            emissive="#FFA64E"
            emissiveIntensity={biasGlow}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={CINEMA_HALO_V_GEO} position={[1.185, 0, -0.032]}>
          <meshStandardMaterial
            color="#FFE2B6"
            emissive="#FFA64E"
            emissiveIntensity={biasGlow}
            transparent
            opacity={0.78}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* 2. Flanking Dark Acoustic Fluted Side Panels + Twin Fluted Brass & Alabaster Wall Sconces */}
      {([-1.04, 1.88] as const).map((px) => (
        <group key={px} position={[px, 1.44, BACK_Z + 0.022]}>
          <mesh geometry={CINEMA_SIDE_PANEL_GEO} receiveShadow>
            <meshStandardMaterial color="#211D1B" roughness={0.92} />
          </mesh>
          {CINEMA_RIB_OFFSETS.map((rx) => (
            <mesh key={rx} geometry={CINEMA_RIB_GEO} position={[rx, 0, 0.018]} castShadow>
              <meshStandardMaterial color="#342923" map={textures.oak} roughness={0.62} />
            </mesh>
          ))}
          {/* Vertical Fluted Brass & Frosted Alabaster Cinema Wall Sconce */}
          <group position={[0, 0.14, 0.056]}>
            <mesh geometry={SCONCE_BACKPLATE_GEO} position={[0, 0, -0.018]} castShadow>
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
            <mesh geometry={SCONCE_SHADE_GEO} position={[0, 0, 0.018]} castShadow>
              <meshStandardMaterial
                color="#FAF2E2"
                emissive="#FFCA7C"
                emissiveIntensity={sconceGlow}
                roughness={0.42}
              />
            </mesh>
            <mesh geometry={SCONCE_CAP_GEO} position={[0, 0.182, 0.018]}>
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh geometry={SCONCE_CAP_GEO} position={[0, -0.182, 0.018]}>
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  );
}

function TravelCollectorSetDressing({
  mood,
  textures,
}: {
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
}) {
  const coveGlow = Math.max(0.65, mood.lampEmissive * 0.9);

  return (
    <group name="theme_dressing__lifestyle-travel">
      {/* 1. Sculpted 3D Architectural Terracotta-Plaster Arch Alcove (x = 0.42, y = 0..2.46) */}
      <group position={[0.42, 0, BACK_Z + 0.095]}>
        {/* Recessed Warm Terracotta-Sand Interior Back Plane */}
        <mesh geometry={ARCH_RECESS_BACK_GEO} position={[0, 1.12, -0.084]} receiveShadow>
          <meshStandardMaterial color="#CCA080" map={textures.plaster} roughness={0.88} />
        </mesh>
        {/* Seamless Sculpted Terracotta-Plaster Archway Surround */}
        <mesh geometry={ARCH_SURROUND_GEO} castShadow receiveShadow>
          <meshStandardMaterial color="#DFC3A8" map={textures.plaster} roughness={0.85} />
        </mesh>
        {/* Warm Recessed Top Cove Glow inside Arch */}
        <mesh geometry={ARCH_COVE_RING_GEO} position={[0, 1.48, -0.048]}>
          <meshStandardMaterial
            color="#FFF2DA"
            emissive="#FFC678"
            emissiveIntensity={coveGlow}
          />
        </mesh>
      </group>

      {/* 2. Fluted Travertine Pedestal + Antique Brushed-Brass Armillary Globe + Terracotta Vessels */}
      <group position={[0.42, 0, BACK_Z + 0.28]}>
        {/* Tall Fluted Travertine Column */}
        <mesh geometry={TRAVERTINE_COLUMN_GEO} position={[0, 0.44, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#E2D5C1" map={textures.fluted} roughness={0.44} />
        </mesh>
        <mesh geometry={TRAVERTINE_CAP_GEO} position={[0, 0.9, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#E6DAC8" map={textures.travertine} roughness={0.38} />
        </mesh>

        {/* Antique Brushed-Brass Armillary Sphere & Warm Sepia-Teal Globe */}
        <group position={[0, 0.92, 0]}>
          <mesh geometry={GLOBE_BASE_GEO} position={[0, 0.016, 0]} castShadow>
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.26}
            />
          </mesh>
          <mesh geometry={GLOBE_STEM_GEO} position={[0, 0.088, 0]} castShadow>
            <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.26} />
          </mesh>
          <group position={[0, 0.31, 0]} rotation={[0.14, 0.42, -0.34]}>
            <mesh geometry={GLOBE_MERIDIAN_GEO} castShadow>
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.24}
              />
            </mesh>
            <mesh geometry={GLOBE_EQUATOR_GEO} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.24} />
            </mesh>
            <mesh geometry={GLOBE_EQUATOR_GEO} rotation={[Math.PI / 3, 0.6, 0]}>
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.24} />
            </mesh>
            <mesh geometry={GLOBE_AXIS_GEO}>
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.24} />
            </mesh>
            <mesh geometry={GLOBE_SPHERE_GEO} castShadow>
              <meshStandardMaterial color="#4B6E73" map={textures.plaster} roughness={0.56} />
            </mesh>
          </group>
        </group>

        {/* Two Hand-Thrown Terracotta Clay Vessels flanking Pedestal inside Arch */}
        <mesh geometry={AMPHORA_GEO} position={[-0.36, 0, -0.02]} castShadow receiveShadow>
          <meshStandardMaterial color="#B56242" map={textures.plaster} roughness={0.84} />
        </mesh>
        <mesh
          geometry={SCULPTURAL_VESSEL_GEO}
          position={[0.37, 0, 0.02]}
          scale={[1.15, 1.15, 1.15]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#C67B59" map={textures.plaster} roughness={0.84} />
        </mesh>
      </group>
    </group>
  );
}

function ArtGallerySetDressing({
  accentHex,
  mood,
  textures,
}: {
  accentHex: string;
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
}) {
  const galleryTex = useMemo(
    () => getThemeArtworkTexture("lifestyle-art", accentHex),
    [accentHex],
  );
  const spotGlow = Math.max(0.75, mood.ceilingEmissive * 1.1);

  return (
    <group name="theme_dressing__lifestyle-art">
      {/* 1. Minimalist White Ceiling Gallery Track Rail with 3 Angled Spotlight Heads aimed at Left Wall Art */}
      <group position={[-1.78, ROOM_H - 0.036, 0.35]}>
        <mesh geometry={TRACK_RAIL_GEO} castShadow>
          <meshStandardMaterial color="#F5F2EC" roughness={0.38} metalness={0.12} />
        </mesh>
        {([-0.54, 0.0, 0.54] as const).map((sz) => (
          <group key={sz} position={[0, -0.035, sz]}>
            <mesh geometry={TRACK_STEM_GEO}>
              <meshStandardMaterial color="#EFECE6" roughness={0.4} metalness={0.16} />
            </mesh>
            {/* Spotlight Head aimed down-left toward x = -2.7 */}
            <group position={[-0.015, -0.045, 0]} rotation={[0, 0, -0.68]}>
              <mesh geometry={TRACK_SPOT_BODY_GEO} castShadow>
                <meshStandardMaterial color="#F7F4EE" roughness={0.35} metalness={0.14} />
              </mesh>
              <mesh
                geometry={TRACK_SPOT_LENS_GEO}
                position={[0, -0.054, 0]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <meshStandardMaterial
                  color="#FFF9EC"
                  emissive="#FFE1A8"
                  emissiveIntensity={spotGlow}
                />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      {/* 2. Museum Fluted Travertine Sculpture Plinth + Matte-Cream Abstract Ceramic Ring Sculpture */}
      <group position={[1.58, 0, BACK_Z + 0.34]}>
        <mesh geometry={MUSEUM_PLINTH_GEO} position={[0, 0.48, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#E5DACA" map={textures.fluted} roughness={0.46} />
        </mesh>
        <mesh geometry={MUSEUM_PLINTH_TOP_GEO} position={[0, 0.972, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#EAE1D2" map={textures.travertine} roughness={0.36} />
        </mesh>
        <mesh
          geometry={TORUS_KNOT_SCULPTURE_GEO}
          position={[0, 1.175, 0]}
          rotation={[0.35, 0.55, 0.2]}
          castShadow
        >
          <meshStandardMaterial color="#F1EAE0" map={textures.plaster} roughness={0.62} />
        </mesh>
      </group>

      {/* 3. Secondary Large Gallery Feature Canvas on Back Feature Wall */}
      <group position={[0.42, 1.58, BACK_Z + 0.058]}>
        <mesh geometry={GALLERY_BACK_FRAME_GEO} castShadow receiveShadow>
          <meshStandardMaterial color="#4D3727" map={textures.oak} roughness={0.48} />
        </mesh>
        <mesh geometry={GALLERY_BACK_MAT_GEO} position={[0, 0, 0.023]}>
          <meshStandardMaterial color="#F6F2EA" roughness={0.9} />
        </mesh>
        <mesh geometry={GALLERY_BACK_ART_GEO} position={[0, 0, 0.027]}>
          <meshStandardMaterial map={galleryTex} color="#FFFFFF" roughness={0.58} />
        </mesh>
      </group>
    </group>
  );
}

function JapandiSetDressing({
  textures,
  coffeeTableTopY = 0.365,
  showCoffeeTable = true,
}: {
  textures: ThemeSetDressingTextures;
  coffeeTableTopY?: number;
  showCoffeeTable?: boolean;
}) {
  return (
    <group name="theme_dressing__japandi">
      {/* 1. Pale White-Oak Architectural Vertical Slat Feature Panel (x = -0.65..+1.55) */}
      <group position={[0, 1.44, BACK_Z + 0.016]}>
        {JAPANDI_SLAT_XS.map((sx) => (
          <mesh key={sx} geometry={JAPANDI_SLAT_GEO} position={[sx, 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#DECBB0" map={textures.oak} roughness={0.62} />
          </mesh>
        ))}
        <mesh geometry={JAPANDI_TRIM_GEO} position={[0.45, 1.34, 0.002]}>
          <meshStandardMaterial color="#D6C1A4" map={textures.oak} roughness={0.62} />
        </mesh>
        <mesh geometry={JAPANDI_TRIM_GEO} position={[0.45, -1.32, 0.002]}>
          <meshStandardMaterial color="#D6C1A4" map={textures.oak} roughness={0.62} />
        </mesh>
      </group>

      {/* 2. Sculpted Dark Raku Ceramic Branch Vase on the Coffee Table */}
      {showCoffeeTable && (
        <group position={[-0.49, coffeeTableTopY, -0.12]}>
          <mesh geometry={RAKU_VASE_GEO} castShadow receiveShadow>
            <meshStandardMaterial color="#2C2927" map={textures.plaster} roughness={0.86} />
          </mesh>
          <mesh geometry={BRANCH_GEO_1} castShadow>
            <meshStandardMaterial color="#584638" roughness={0.92} />
          </mesh>
          <mesh geometry={BRANCH_GEO_2} castShadow>
            <meshStandardMaterial color="#584638" roughness={0.92} />
          </mesh>
          <mesh geometry={BRANCH_GEO_3} castShadow>
            <meshStandardMaterial color="#584638" roughness={0.92} />
          </mesh>
          {/* Delicate Pale Dried Wabi-Sabi Buds */}
          {([
            [0.09, 0.49, -0.02],
            [0.16, 0.58, -0.04],
            [-0.11, 0.46, 0.05],
            [-0.17, 0.53, 0.07],
            [0.03, 0.63, -0.09],
          ] as const).map(([bx, by, bz], i) => (
            <mesh key={i} geometry={BUD_GEO} position={[bx, by, bz]}>
              <meshStandardMaterial color="#EAE0CE" roughness={0.88} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}

function ContemporaryLuxurySetDressing({
  mood,
  textures,
}: {
  mood: LightingMood;
  textures: ThemeSetDressingTextures;
}) {
  const sconceGlow = Math.max(0.72, mood.lampEmissive * 0.98);

  return (
    <group name="theme_dressing__contemporary-luxury">
      {/* 1. Double-Outlined Brushed Champagne-Brass Architectural Arch Inlay on Nero Marquina Marble */}
      <group position={[0.42, 0, BACK_Z + 0.035]}>
        {/* Outer Tall Slender Champagne-Brass Pilasters & Arch Crown */}
        <mesh geometry={LUX_OUTER_PILASTER_GEO} position={[-0.86, 0.87, 0]} castShadow>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        <mesh geometry={LUX_OUTER_PILASTER_GEO} position={[0.86, 0.87, 0]} castShadow>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        <mesh geometry={LUX_OUTER_ARCH_GEO} position={[0, 1.62, 0]} castShadow>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>

        {/* Inner Parallel Champagne-Brass Pilasters & Concentric Arch Crown */}
        <mesh geometry={LUX_INNER_PILASTER_GEO} position={[-0.74, 0.87, 0]} castShadow>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        <mesh geometry={LUX_INNER_PILASTER_GEO} position={[0.74, 0.87, 0]} castShadow>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        <mesh geometry={LUX_INNER_ARCH_GEO} position={[0, 1.62, 0]} castShadow>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
        {/* Base Brass Plinth Rail */}
        <mesh geometry={LUX_BASE_RAIL_GEO} position={[0, 0.125, 0]}>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.9}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* 2. Flanking Ivory Architectural Wall Moulding Frames + Twin Vertical Alabaster & Brass Sconces */}
      {([-1.01, 1.85] as const).map((mx) => (
        <group key={mx} position={[mx, 0, BACK_Z + 0.016]}>
          {/* Upper Architectural Wall Moulding Frame */}
          <mesh geometry={MOULDING_H_GEO} position={[0, 2.52, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          <mesh geometry={MOULDING_H_GEO} position={[0, 0.82, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          <mesh geometry={MOULDING_V_UPPER_GEO} position={[-0.24, 1.67, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          <mesh geometry={MOULDING_V_UPPER_GEO} position={[0.24, 1.67, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          {/* Lower Wainscot Moulding Frame */}
          <mesh geometry={MOULDING_H_GEO} position={[0, 0.72, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          <mesh geometry={MOULDING_H_GEO} position={[0, 0.2, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          <mesh geometry={MOULDING_V_LOWER_GEO} position={[-0.24, 0.46, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>
          <mesh geometry={MOULDING_V_LOWER_GEO} position={[0.24, 0.46, 0]}>
            <meshStandardMaterial color="#EDE6DA" roughness={0.76} />
          </mesh>

          {/* Vertical Alabaster & Champagne-Brass Wall Sconce */}
          <group position={[0, 1.58, 0.042]}>
            <mesh geometry={SCONCE_BACKPLATE_GEO} position={[0, 0, -0.018]} castShadow>
              <meshStandardMaterial
                color="#D4B26A"
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
            <mesh geometry={SCONCE_SHADE_GEO} position={[0, 0, 0.018]} castShadow>
              <meshStandardMaterial
                color="#FCF6EB"
                emissive="#FFD494"
                emissiveIntensity={sconceGlow}
                roughness={0.36}
              />
            </mesh>
            <mesh geometry={SCONCE_CAP_GEO} position={[0, 0.182, 0.018]}>
              <meshStandardMaterial color="#D4B26A" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh geometry={SCONCE_CAP_GEO} position={[0, -0.182, 0.018]}>
              <meshStandardMaterial color="#D4B26A" metalness={0.88} roughness={0.22} />
            </mesh>
          </group>
        </group>
      ))}

      {/* 3. Low Sculpted Noir-Marble & Champagne-Brass Hearth Display Plinth with Hurricane Lanterns */}
      <group position={[0.42, 0, BACK_Z + 0.24]}>
        <mesh geometry={HEARTH_PLINTH_GEO} position={[0, 0.07, 0]} castShadow receiveShadow>
          <meshStandardMaterial color="#1F1D1E" map={textures.marble} roughness={0.24} metalness={0.08} />
        </mesh>
        <mesh geometry={HEARTH_TRIM_GEO} position={[0, 0.142, 0]}>
          <meshStandardMaterial
            color="#D4B26A"
            map={textures.brushedMetal}
            metalness={0.88}
            roughness={0.22}
          />
        </mesh>
        {([-0.54, 0.54] as const).map((lx) => (
          <group key={lx} position={[lx, 0.152, 0.02]}>
            <mesh geometry={LANTERN_BASE_GEO} position={[0, 0.009, 0]} castShadow>
              <meshStandardMaterial color="#D4B26A" metalness={0.88} roughness={0.22} />
            </mesh>
            <mesh geometry={LANTERN_CANDLE_GEO} position={[0, 0.078, 0]}>
              <meshStandardMaterial color="#F6EFE2" roughness={0.62} />
            </mesh>
            <mesh geometry={LANTERN_FLAME_GEO} position={[0, 0.15, 0]}>
              <meshStandardMaterial
                color="#FFF4D4"
                emissive="#FFBE5E"
                emissiveIntensity={Math.max(0.85, mood.lampEmissive * 1.2)}
              />
            </mesh>
            <mesh geometry={LANTERN_GLASS_GEO} position={[0, 0.125, 0]}>
              <meshStandardMaterial
                color="#FAF7F0"
                transparent
                opacity={0.22}
                roughness={0.1}
                metalness={0.18}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function BespokeAtelierSetDressing() {
  const photos = useMemo(
    () => BESPOKE_GRID_COORDS.map((c) => getMonochromePhotoTexture(c.idx)),
    [],
  );

  return (
    <group name="theme_dressing__bespoke">
      {/* Crisp 3x3 Monochrome Gallery Wall Grid on Back Feature Wall (x = 0.42, y = 1.62) */}
      <group position={[0.42, 1.62, BACK_Z + 0.048]}>
        {BESPOKE_GRID_COORDS.map((cell, i) => (
          <group key={cell.idx} position={[cell.x, cell.y, 0]}>
            <mesh geometry={BESPOKE_FRAME_GEO} castShadow receiveShadow>
              <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.44} metalness={0.22} />
            </mesh>
            <mesh geometry={BESPOKE_MAT_GEO} position={[0, 0, 0.016]}>
              <meshStandardMaterial color="#F8F5EF" roughness={0.9} />
            </mesh>
            <mesh geometry={BESPOKE_PHOTO_GEO} position={[0, 0, 0.019]}>
              <meshStandardMaterial map={photos[i]} color="#FFFFFF" roughness={0.56} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

// ============================================================================
// MAIN DISPATCHER
// ============================================================================

export function ThemeSetDressing({
  themeId,
  accentHex,
  mood,
  textures,
  coffeeTableTopY = 0.365,
  showCoffeeTable = true,
  showMediaConsole = true,
}: ThemeSetDressingProps) {
  switch (themeId) {
    case "sports":
      return (
        <SportsSetDressing
          accentHex={accentHex}
          mood={mood}
          textures={textures}
          showMediaConsole={showMediaConsole}
        />
      );
    case "anime":
      return <AnimeSetDressing mood={mood} textures={textures} />;
    case "oak-heritage":
      return (
        <OakHeritageSetDressing
          accentHex={accentHex}
          textures={textures}
          showMediaConsole={showMediaConsole}
        />
      );
    case "lifestyle-music":
      return (
        <MusicVinylSetDressing
          accentHex={accentHex}
          textures={textures}
          showMediaConsole={showMediaConsole}
        />
      );
    case "lifestyle-film":
      return <FilmCinemaSetDressing mood={mood} textures={textures} />;
    case "lifestyle-travel":
      return <TravelCollectorSetDressing mood={mood} textures={textures} />;
    case "lifestyle-art":
      return <ArtGallerySetDressing accentHex={accentHex} mood={mood} textures={textures} />;
    case "japandi":
      return (
        <JapandiSetDressing
          textures={textures}
          coffeeTableTopY={coffeeTableTopY}
          showCoffeeTable={showCoffeeTable}
        />
      );
    case "contemporary-luxury":
      return <ContemporaryLuxurySetDressing mood={mood} textures={textures} />;
    case "bespoke":
      return <BespokeAtelierSetDressing />;
    default:
      return null;
  }
}
