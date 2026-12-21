"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { KITCHEN_01_DIMENSIONS } from "@/lib/rooms/kitchen-01";
import { useCustomArtUrl } from "@/lib/design-session";
import {
  BRASS_HEX,
  DARK_BRONZE_HEX,
  GOLD_ACCENT_HEX,
  boucleTexture,
  brushedMetalTexture,
  createRoundedBoxGeometry,
  flutedPanelTexture,
  getHighlightState,
  getLightingMood,
  getProceduralTexture,
  leafCardTexture,
  marbleTexture,
  oakWoodTexture,
  plasterTexture,
  resolveGeometryStyle,
  resolveSurfaceMaterial,
  resolveVariantColor,
  softShadowDecalTexture,
  travertineTexture,
  useCustomArtTexture,
  wovenRugTexture,
  type RoomSceneProps,
} from "./ProceduralMaterials";

export type { RoomSceneProps };

const ROOM_W = KITCHEN_01_DIMENSIONS.widthM; // 5.6 m
const ROOM_D = KITCHEN_01_DIMENSIONS.depthM; // 4.4 m
const ROOM_H = KITCHEN_01_DIMENSIONS.heightM; // 3.0 m
const SKIRT_H = KITCHEN_01_DIMENSIONS.skirtingHeightM; // 0.11 m

// ==================== MODULE-CACHED PROCEDURAL GEOMETRIES ====================
// Allocated once at module scope so React re-renders allocate zero GPU geometry churn.

const SELECTION_RING_GEO = new THREE.RingGeometry(0.92, 1.0, 48);
const SHADOW_DECAL_GEO = new THREE.PlaneGeometry(1, 1);
const LEAF_CARD_GEO = new THREE.PlaneGeometry(0.36, 0.42);
const HOB_RING_GEO = new THREE.RingGeometry(0.068, 0.076, 28);
const DOWNLIGHT_TRIM_GEO = new THREE.RingGeometry(0.038, 0.056, 24);
const DOWNLIGHT_LENS_GEO = new THREE.CircleGeometry(0.037, 24);
const KITCHEN_ART_FRAME_GEO = createRoundedBoxGeometry(0.96, 0.72, 0.032, 0.006, 2);

function createFaucetGooseneckGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.015, -0.22),
    new THREE.Vector3(0, 0.22, -0.22),
    new THREE.Vector3(0, 0.34, -0.195),
    new THREE.Vector3(0, 0.365, -0.125),
    new THREE.Vector3(0, 0.325, -0.055),
    new THREE.Vector3(0, 0.245, -0.035),
  ]);
  return new THREE.TubeGeometry(curve, 28, 0.0115, 12, false);
}

function createFruitBowlLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.056, 0.022),
    new THREE.Vector2(0.078, 0.036),
    new THREE.Vector2(0.142, 0.078),
    new THREE.Vector2(0.156, 0.112),
    new THREE.Vector2(0.144, 0.116),
    new THREE.Vector2(0.124, 0.078),
    new THREE.Vector2(0.058, 0.044),
    new THREE.Vector2(0.008, 0.036),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createCanisterLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.006, 0.0),
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.058, 0.016),
    new THREE.Vector2(0.058, 0.132),
    new THREE.Vector2(0.052, 0.146),
    new THREE.Vector2(0.046, 0.15),
    new THREE.Vector2(0.006, 0.15),
  ];
  return new THREE.LatheGeometry(points, 24);
}

function createStoolPedestalLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.195, 0.018),
    new THREE.Vector2(0.125, 0.038),
    new THREE.Vector2(0.044, 0.068),
    new THREE.Vector2(0.032, 0.22),
    new THREE.Vector2(0.028, 0.58),
    new THREE.Vector2(0.068, 0.62),
    new THREE.Vector2(0.008, 0.62),
  ];
  return new THREE.LatheGeometry(points, 26);
}

function createStoolCushionLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.215, 0.02),
    new THREE.Vector2(0.218, 0.056),
    new THREE.Vector2(0.198, 0.082),
    new THREE.Vector2(0.145, 0.09),
    new THREE.Vector2(0.008, 0.092),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createPendantDomeLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.022, 0.23),
    new THREE.Vector2(0.042, 0.21),
    new THREE.Vector2(0.088, 0.165),
    new THREE.Vector2(0.132, 0.095),
    new THREE.Vector2(0.156, 0.015),
    new THREE.Vector2(0.152, 0.0),
    new THREE.Vector2(0.142, 0.012),
    new THREE.Vector2(0.118, 0.092),
    new THREE.Vector2(0.075, 0.158),
    new THREE.Vector2(0.022, 0.2),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createPlanterLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.155, 0.0),
    new THREE.Vector2(0.185, 0.07),
    new THREE.Vector2(0.215, 0.2),
    new THREE.Vector2(0.222, 0.34),
    new THREE.Vector2(0.208, 0.44),
    new THREE.Vector2(0.19, 0.46),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createWoodyStemGeometry(
  pts: ReadonlyArray<readonly [number, number, number]>,
  radius: number,
): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.TubeGeometry(curve, 20, radius, 10, false);
}

const FAUCET_GOOSENECK_GEO = createFaucetGooseneckGeometry();
const FRUIT_BOWL_LATHE_GEO = createFruitBowlLatheGeometry();
const CANISTER_LATHE_GEO = createCanisterLatheGeometry();
const STOOL_PEDESTAL_LATHE_GEO = createStoolPedestalLatheGeometry();
const STOOL_CUSHION_LATHE_GEO = createStoolCushionLatheGeometry();
const PENDANT_DOME_LATHE_GEO = createPendantDomeLatheGeometry();
const PLANTER_LATHE_GEO = createPlanterLatheGeometry();

const OLIVE_STEM_A_GEO = createWoodyStemGeometry(
  [
    [0.0, 0.42, 0.0],
    [0.02, 0.72, 0.01],
    [0.08, 1.05, 0.05],
    [0.14, 1.38, 0.09],
  ],
  0.018,
);

const OLIVE_STEM_B_GEO = createWoodyStemGeometry(
  [
    [-0.02, 0.42, -0.01],
    [-0.06, 0.74, -0.04],
    [-0.12, 1.08, -0.06],
    [-0.16, 1.34, -0.02],
  ],
  0.015,
);

const OLIVE_STEM_C_GEO = createWoodyStemGeometry(
  [
    [0.02, 0.42, -0.02],
    [0.04, 0.78, -0.06],
    [-0.01, 1.18, -0.08],
    [0.03, 1.5, -0.03],
  ],
  0.014,
);

// Recessed ceiling downlight grid coordinates across the 5.6m x 4.4m kitchen
const DOWNLIGHT_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-2.0, -1.2],
  [-0.72, -1.2],
  [0.72, -1.2],
  [2.0, -1.2],
  [-2.0, 1.25],
  [-0.72, 1.25],
  [0.72, 1.25],
  [2.0, 1.25],
];

// Botanical alpha-cutout olive/herb canopy leaf cards (24 crossed angled sprig planes)
const FOLIAGE_CARDS: ReadonlyArray<{
  pos: readonly [number, number, number];
  rot: readonly [number, number, number];
  scale: number;
  tint: string;
}> = [
  { pos: [0.02, 1.12, 0.02], rot: [0.16, 0.14, 0.1], scale: 1.0, tint: "#5E7350" },
  { pos: [-0.04, 1.15, -0.02], rot: [-0.15, 1.7, -0.08], scale: 0.96, tint: "#536846" },
  { pos: [0.16, 1.22, 0.1], rot: [0.26, 0.65, -0.2], scale: 1.04, tint: "#6A805A" },
  { pos: [0.18, 1.24, 0.08], rot: [-0.2, 2.25, 0.18], scale: 0.94, tint: "#5C714D" },
  { pos: [-0.16, 1.18, 0.1], rot: [0.2, -0.8, 0.22], scale: 1.0, tint: "#4E6342" },
  { pos: [-0.15, 1.2, 0.08], rot: [-0.24, 0.85, -0.18], scale: 0.92, tint: "#647954" },
  { pos: [-0.14, 1.24, -0.12], rot: [-0.26, 2.42, 0.2], scale: 1.02, tint: "#556A48" },
  { pos: [-0.12, 1.26, -0.1], rot: [0.2, 0.95, -0.16], scale: 0.9, tint: "#6F845F" },
  { pos: [0.14, 1.26, -0.12], rot: [-0.24, -2.3, -0.22], scale: 1.0, tint: "#5C714D" },
  { pos: [0.16, 1.28, -0.09], rot: [0.22, -0.74, 0.18], scale: 0.92, tint: "#738862" },
  { pos: [0.0, 1.38, 0.14], rot: [0.28, 0.1, 0.06], scale: 0.96, tint: "#617652" },
  { pos: [0.02, 1.4, 0.12], rot: [-0.16, 1.62, -0.1], scale: 0.88, tint: "#748A64" },
  { pos: [0.0, 1.4, -0.14], rot: [-0.28, 3.04, -0.06], scale: 0.98, tint: "#526745" },
  { pos: [-0.03, 1.42, -0.12], rot: [0.18, 1.48, 0.12], scale: 0.9, tint: "#667C57" },
  { pos: [0.2, 1.42, 0.0], rot: [0.14, 1.5, -0.28], scale: 0.92, tint: "#6D835C" },
  { pos: [0.18, 1.44, 0.02], rot: [-0.2, 0.06, 0.26], scale: 0.86, tint: "#586E4A" },
  { pos: [-0.2, 1.4, -0.02], rot: [-0.14, -1.54, 0.28], scale: 0.94, tint: "#546946" },
  { pos: [-0.18, 1.42, 0.02], rot: [0.2, 0.12, -0.24], scale: 0.88, tint: "#6B815A" },
  { pos: [0.08, 1.54, 0.08], rot: [0.2, 0.72, -0.14], scale: 0.88, tint: "#728761" },
  { pos: [0.07, 1.56, 0.06], rot: [-0.16, 2.26, 0.14], scale: 0.84, tint: "#5E7450" },
  { pos: [-0.09, 1.52, 0.07], rot: [0.18, -0.8, 0.16], scale: 0.86, tint: "#667C56" },
  { pos: [-0.07, 1.54, -0.08], rot: [-0.2, 2.36, 0.15], scale: 0.86, tint: "#596E4B" },
  { pos: [0.02, 1.64, 0.01], rot: [0.1, 0.38, -0.08], scale: 0.82, tint: "#768C66" },
  { pos: [-0.02, 1.66, -0.02], rot: [-0.12, 1.9, 0.09], scale: 0.78, tint: "#677D57" },
];

// ==================== ZERO-FLICKER HELPER COMPONENTS ====================

/**
 * Persistent gold selection ring toggling `visible` instead of unmounting/remounting
 * to guarantee zero render-tree flicker on hover/selection.
 */
function SelectionRing({
  radiusX,
  radiusZ,
  isSelected,
  isHovered,
  y = 0.013,
}: {
  radiusX: number;
  radiusZ: number;
  isSelected: boolean;
  isHovered: boolean;
  y?: number;
}) {
  return (
    <mesh
      geometry={SELECTION_RING_GEO}
      visible={isSelected || isHovered}
      position={[0, y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[radiusX, radiusZ, 1]}
      renderOrder={4}
    >
      <meshStandardMaterial
        color={GOLD_ACCENT_HEX}
        emissive={GOLD_ACCENT_HEX}
        emissiveIntensity={isSelected ? 0.8 : 0.38}
        transparent
        opacity={isSelected ? 0.88 : 0.48}
        roughness={0.3}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

/**
 * Soft radial AO contact-shadow decal grounding furniture cleanly at y = 0.004
 * with depthWrite={false} and polygonOffset to eliminate coplanar z-fighting.
 */
function ContactShadowDecal({
  width,
  depth,
  texture,
  opacity = 0.82,
  x = 0,
  z = 0,
}: {
  width: number;
  depth: number;
  texture: THREE.CanvasTexture | null;
  opacity?: number;
  x?: number;
  z?: number;
}) {
  if (!texture) return null;
  return (
    <mesh
      geometry={SHADOW_DECAL_GEO}
      position={[x, 0.004, z]}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[width, depth, 1]}
      renderOrder={1}
    >
      <meshBasicMaterial
        map={texture}
        transparent
        opacity={opacity}
        depthWrite={false}
        polygonOffset
        polygonOffsetFactor={-1}
        polygonOffsetUnits={-1}
      />
    </mesh>
  );
}

export function KitchenScene({
  state,
  selectedTarget,
  hoveredTarget,
  onSelectTarget,
  onHoverTarget,
}: RoomSceneProps) {
  const customArtUrl = useCustomArtUrl();
  const customArtTex = useCustomArtTexture(customArtUrl);
  const mood = getLightingMood(state.lighting.preset, state.lighting.groups);

  // Surface material resolutions
  const floorMat = resolveSurfaceMaterial(state.surfaces.floor, {
    color: "#DFD4C2",
    roughness: 0.38,
    metalness: 0.03,
    textureKind: "travertine",
  });
  const wallMainMat = resolveSurfaceMaterial(state.surfaces.wall_main, {
    color: "#F4EFE6",
    roughness: 0.86,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const wallFeatureMat = resolveSurfaceMaterial(state.surfaces.wall_feature, {
    color: "#ECE4D8",
    roughness: 0.82,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const ceilingMat = resolveSurfaceMaterial(state.surfaces.ceiling, {
    color: "#F8F5EF",
    roughness: 0.9,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const skirtingMat = resolveSurfaceMaterial(state.surfaces.skirting, {
    color: "#EFE9DF",
    roughness: 0.58,
    metalness: 0.0,
    textureKind: "plaster",
  });

  // Memoized procedural textures
  const textures = useMemo(
    () => ({
      floor: getProceduralTexture(floorMat.textureKind, 4, 3),
      wallMain: getProceduralTexture(wallMainMat.textureKind, 3, 2),
      wallFeature: getProceduralTexture(wallFeatureMat.textureKind, 3, 2),
      ceiling: getProceduralTexture(ceilingMat.textureKind, 3, 3),
      skirting: getProceduralTexture(skirtingMat.textureKind, 4, 1),
      marble: marbleTexture(2, 2),
      travertine: travertineTexture(2, 2),
      fluted: flutedPanelTexture(7, 1),
      oak: oakWoodTexture(2, 2),
      plaster: plasterTexture(2, 2),
      boucle: boucleTexture(4, 4),
      rug: wovenRugTexture(8, 2),
      brushedMetal: brushedMetalTexture(2, 2),
      leafCard: leafCardTexture(),
      shadowDecal: softShadowDecalTexture(),
    }),
    [
      floorMat.textureKind,
      wallMainMat.textureKind,
      wallFeatureMat.textureKind,
      ceilingMat.textureKind,
      skirtingMat.textureKind,
    ],
  );

  // Memoized cached rounded-box geometries
  const geos = useMemo(
    () => ({
      // Window sill
      windowSill: createRoundedBoxGeometry(1.62, 0.056, 0.18, 0.01, 3),
      // Island style 0 (waterfall marble)
      island0Top: createRoundedBoxGeometry(2.64, 0.062, 1.08, 0.014, 3),
      island0Side: createRoundedBoxGeometry(0.064, 0.873, 1.06, 0.01, 3),
      island0Core: createRoundedBoxGeometry(2.44, 0.783, 0.9, 0.008, 2),
      // Island style 1 (fluted oak + travertine)
      island1Top: createRoundedBoxGeometry(2.68, 0.062, 1.1, 0.022, 4),
      // Island style 2 (dark monolith + brass reveal)
      island2Base: createRoundedBoxGeometry(2.54, 0.759, 0.88, 0.014, 3),
      island2Reveal: createRoundedBoxGeometry(2.57, 0.028, 0.94, 0.006, 2),
      island2Top: createRoundedBoxGeometry(2.7, 0.068, 1.14, 0.016, 3),
      // Sink rim
      sinkRim: createRoundedBoxGeometry(0.58, 0.01, 0.4, 0.004, 2),
      // Bar stools
      stoolSaddleSeat: createRoundedBoxGeometry(0.42, 0.066, 0.34, 0.024, 4),
      stoolSaddleBack: createRoundedBoxGeometry(0.4, 0.145, 0.056, 0.02, 3),
      stoolSwivelSeat: createRoundedBoxGeometry(0.4, 0.062, 0.36, 0.024, 4),
      stoolSwivelBack: createRoundedBoxGeometry(0.41, 0.185, 0.055, 0.022, 3),
      // Cabinetry slabs & fronts
      cabCountertop: createRoundedBoxGeometry(3.44, 0.048, 0.68, 0.01, 3),
      cabTallDoor: createRoundedBoxGeometry(0.448, 2.75, 0.022, 0.004, 2),
      cabBaseDrawerUpper: createRoundedBoxGeometry(0.832, 0.276, 0.022, 0.004, 2),
      cabBaseDrawerLower: createRoundedBoxGeometry(0.832, 0.506, 0.022, 0.004, 2),
      cabUpperDoor: createRoundedBoxGeometry(0.462, 1.16, 0.022, 0.004, 2),
      cabOvenUpperDoor: createRoundedBoxGeometry(0.896, 0.84, 0.022, 0.004, 2),
      cabOvenLowerDrawer: createRoundedBoxGeometry(0.896, 0.61, 0.022, 0.004, 2),
      // Backsplash ledge
      splashLedge: createRoundedBoxGeometry(3.4, 0.038, 0.145, 0.008, 3),
      // Induction hob
      inductionHob: createRoundedBoxGeometry(0.84, 0.01, 0.52, 0.004, 2),
      // Hood canopy pieces
      hoodCanopyPlaster: createRoundedBoxGeometry(1.18, 0.56, 0.56, 0.016, 3),
      hoodChimney: createRoundedBoxGeometry(0.76, 0.62, 0.36, 0.012, 3),
      hoodBrassBand: createRoundedBoxGeometry(1.22, 0.048, 0.59, 0.008, 2),
      // Counter decor
      cuttingBoard: createRoundedBoxGeometry(0.4, 0.024, 0.25, 0.008, 3),
      espressoBody: createRoundedBoxGeometry(0.28, 0.33, 0.27, 0.018, 3),
      espressoDripTray: createRoundedBoxGeometry(0.27, 0.036, 0.12, 0.006, 2),
      // Runner rug
      runnerField: createRoundedBoxGeometry(2.64, 0.01, 0.76, 0.004, 2),
      runnerBorder: createRoundedBoxGeometry(0.14, 0.01, 0.76, 0.004, 2),
    }),
    [],
  );

  const bindTarget = (kind: "slot" | "surface", id: string) => ({
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelectTarget({ kind, id });
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHoverTarget({ kind, id });
    },
    onPointerOut: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHoverTarget(null);
    },
  });

  // ==================== SLOT RESOLUTION ====================
  const islandSlot = state.slots.kitchen_island;
  const showIsland = islandSlot?.itemId !== null;
  const islandStyle = resolveGeometryStyle(islandSlot?.itemId, [
    ["marble", "waterfall", "stone"],
    ["fluted", "oak", "timber", "wood"],
    ["dark", "monolith", "obsidian", "noir"],
  ]);
  const islandColor = resolveVariantColor(
    islandSlot?.variantId,
    islandStyle === 2 ? "#2E2C2B" : islandStyle === 1 ? "#B89065" : "#ECE6DC",
  );

  const stoolsSlot = state.slots.bar_stools;
  const showStools = stoolsSlot?.itemId !== null;
  const stoolStyle = resolveGeometryStyle(stoolsSlot?.itemId, [
    ["boucle", "curved", "upholstered"],
    ["leather", "saddle", "cognac", "bronze"],
    ["walnut", "swivel", "pedestal", "brass", "spindle"],
  ]);
  const stoolColor = resolveVariantColor(
    stoolsSlot?.variantId,
    stoolStyle === 1 ? "#8D5538" : stoolStyle === 2 ? "#5A4030" : "#EAE1D3",
  );

  const cabSlot = state.slots.cabinetry_main;
  const showCab = cabSlot?.itemId !== null;
  const cabStyle = resolveGeometryStyle(cabSlot?.itemId, [
    ["oak", "rift", "handleless"],
    ["putty", "shaker", "matte", "painted"],
    ["espresso", "bronze", "smoked", "dark", "glass"],
  ]);
  const cabColor = resolveVariantColor(
    cabSlot?.variantId,
    cabStyle === 2 ? "#3E3028" : cabStyle === 1 ? "#DDD3C2" : "#BFA07A",
  );

  const splashSlot = state.slots.backsplash_wall;
  const showSplash = splashSlot?.itemId !== null;
  const splashStyle = resolveGeometryStyle(splashSlot?.itemId, [
    ["slab", "marble", "calacatta"],
    ["zellige", "tile", "glazed", "ceramic"],
    ["travertine", "fluted", "limestone", "rib"],
  ]);
  const splashColor = resolveVariantColor(
    splashSlot?.variantId,
    splashStyle === 2 ? "#D8CCB8" : splashStyle === 1 ? "#E4D9C8" : "#ECE5DA",
  );

  const pendantSlot = state.slots.pendant_island;
  const showPendant = pendantSlot?.itemId !== null;
  const pendantStyle = resolveGeometryStyle(pendantSlot?.itemId, [
    ["linear", "bar", "brass"],
    ["trio", "globe", "glass", "fluted", "cylinder"],
    ["ceramic", "cone", "dome", "staggered", "sculptural"],
  ]);
  const pendantColor = resolveVariantColor(
    pendantSlot?.variantId,
    pendantStyle === 2 ? "#DDD3C4" : BRASS_HEX,
  );

  const hoodSlot = state.slots.range_hood;
  const showHood = hoodSlot?.itemId !== null;
  const hoodStyle = resolveGeometryStyle(hoodSlot?.itemId, [
    ["plaster", "canopy", "lime"],
    ["brass", "chimney", "metal"],
    ["concealed", "joinery", "wood", "oak"],
  ]);
  const hoodColor = resolveVariantColor(
    hoodSlot?.variantId,
    hoodStyle === 1 ? BRASS_HEX : hoodStyle === 2 ? "#6B4E37" : "#EFE8DD",
  );

  const decorSlot = state.slots.counter_decor;
  const showDecor = decorSlot?.itemId !== null;
  const decorColor = resolveVariantColor(decorSlot?.variantId, "#DCD2C3");

  const runnerSlot = state.slots.runner_rug;
  const showRunner = runnerSlot?.itemId !== null;
  const runnerStyle = resolveGeometryStyle(runnerSlot?.itemId, [
    ["wool", "ivory", "flatweave", "sand"],
    ["jute", "stripe", "herringbone", "woven"],
    ["kilim", "terracotta", "border", "relief"],
  ]);
  const runnerColor = resolveVariantColor(
    runnerSlot?.variantId,
    runnerStyle === 2 ? "#C8B39C" : runnerStyle === 1 ? "#D1C1AA" : "#DFD3C0",
  );

  const plantSlot = state.slots.plant_corner;
  const showPlant = plantSlot?.itemId !== null;
  const planterColor = resolveVariantColor(plantSlot?.variantId, "#DFD6C8");

  // Highlight flags
  const hFloor = getHighlightState(selectedTarget, hoveredTarget, "surface", "floor");
  const hSkirting = getHighlightState(selectedTarget, hoveredTarget, "surface", "skirting");
  const hWallMain = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_main");
  const hWallFeature = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_feature");
  const hCeiling = getHighlightState(selectedTarget, hoveredTarget, "surface", "ceiling");
  const hIsland = getHighlightState(selectedTarget, hoveredTarget, "slot", "kitchen_island");
  const hStools = getHighlightState(selectedTarget, hoveredTarget, "slot", "bar_stools");
  const hCab = getHighlightState(selectedTarget, hoveredTarget, "slot", "cabinetry_main");
  const hSplash = getHighlightState(selectedTarget, hoveredTarget, "slot", "backsplash_wall");
  const hPendant = getHighlightState(selectedTarget, hoveredTarget, "slot", "pendant_island");
  const hHood = getHighlightState(selectedTarget, hoveredTarget, "slot", "range_hood");
  const hDecor = getHighlightState(selectedTarget, hoveredTarget, "slot", "counter_decor");
  const hRunner = getHighlightState(selectedTarget, hoveredTarget, "slot", "runner_rug");
  const hPlant = getHighlightState(selectedTarget, hoveredTarget, "slot", "plant_corner");

  // Lighting intensities derived strictly from `mood`
  const underCabGlow = Math.max(mood.lampEmissive * 0.85, mood.coveEmissive * 0.55);
  const pendantEmissive = hPendant.isSelected
    ? 1.45
    : hPendant.isHovered
      ? Math.max(0.55, mood.ceilingEmissive * 1.1)
      : mood.ceilingEmissive * 1.1;

  // Cabinetry door texture & roughness per style
  const cabTexture = cabStyle === 1 ? textures.plaster : textures.oak;
  const cabRoughness = cabStyle === 1 ? 0.68 : cabStyle === 2 ? 0.44 : 0.52;

  return (
    <group name="room__kitchen-01">
      {/* ==================== ARCHITECTURAL SHELL (5.6m x 4.4m x 3.0m) ==================== */}

      {/* Floor (`y = 0`) */}
      <group name="surf__floor" {...bindTarget("surface", "floor")}>
        <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[ROOM_W, ROOM_D]} />
          <meshStandardMaterial
            color={floorMat.color}
            map={textures.floor}
            roughness={floorMat.roughness}
            metalness={floorMat.metalness}
            emissive={hFloor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hFloor.isSelected ? 0.14 : hFloor.isHovered ? 0.07 : 0}
          />
        </mesh>
      </group>

      {/* Back Feature Wall (`z = -2.2`) */}
      <group name="surf__wall_feature" {...bindTarget("surface", "wall_feature")}>
        <mesh position={[0, ROOM_H / 2, -ROOM_D / 2]} receiveShadow>
          <planeGeometry args={[ROOM_W, ROOM_H]} />
          <meshStandardMaterial
            color={wallFeatureMat.color}
            map={textures.wallFeature}
            roughness={wallFeatureMat.roughness}
            metalness={wallFeatureMat.metalness}
            emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallFeature.isSelected ? 0.12 : hWallFeature.isHovered ? 0.06 : 0}
          />
        </mesh>
      </group>

      {/* Main Walls (Left, Right, Cutaway Front) */}
      <group name="surf__wall_main" {...bindTarget("surface", "wall_main")}>
        {/* Left Wall (`x = -2.8`) */}
        <mesh position={[-ROOM_W / 2, ROOM_H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[ROOM_D, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            metalness={wallMainMat.metalness}
            emissive={hWallMain.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallMain.isSelected ? 0.12 : hWallMain.isHovered ? 0.06 : 0}
          />
        </mesh>
        {/* Right Wall (`x = +2.8`) */}
        <mesh position={[ROOM_W / 2, ROOM_H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[ROOM_D, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            metalness={wallMainMat.metalness}
            emissive={hWallMain.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallMain.isSelected ? 0.12 : hWallMain.isHovered ? 0.06 : 0}
          />
        </mesh>
        {/* Cutaway Front Wall (`z = +2.2`, FrontSide inward so hero camera sees right through) */}
        <mesh position={[0, ROOM_H / 2, ROOM_D / 2]} rotation={[0, Math.PI, 0]} receiveShadow>
          <planeGeometry args={[ROOM_W, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            metalness={wallMainMat.metalness}
            side={THREE.FrontSide}
          />
        </mesh>
      </group>

      {/* Architectural 11cm Baseboard Skirting (`surf__skirting`), offset >= 5mm from all walls */}
      <group name="surf__skirting" {...bindTarget("surface", "skirting")}>
        {/* Left wall skirting (back face at -2.795, 5mm clear of -2.800) */}
        <mesh position={[-ROOM_W / 2 + 0.015, SKIRT_H / 2, 0]} receiveShadow>
          <boxGeometry args={[0.02, SKIRT_H, ROOM_D - 0.04]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Right wall skirting — rear segment (before interior doorway at z ∈ [0.43, 1.41]) */}
        <mesh position={[ROOM_W / 2 - 0.015, SKIRT_H / 2, -0.88]} receiveShadow>
          <boxGeometry args={[0.02, SKIRT_H, 2.58]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Right wall skirting — front segment (after interior doorway) */}
        <mesh position={[ROOM_W / 2 - 0.015, SKIRT_H / 2, 1.8]} receiveShadow>
          <boxGeometry args={[0.02, SKIRT_H, 0.76]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Back wall flanking skirting strips (offset 5mm from z = -2.200) */}
        <mesh position={[0, SKIRT_H / 2, -ROOM_D / 2 + 0.015]} receiveShadow>
          <boxGeometry args={[ROOM_W - 0.04, SKIRT_H, 0.02]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
      </group>

      {/* Fixed Arched Architectural Window on Left Wall */}
      <group
        name="arch__window_left"
        position={[-ROOM_W / 2 + 0.008, 0, 0.25]}
        rotation={[0, Math.PI / 2, 0]}
      >
        {/* Honed Travertine Deep Window Sill */}
        <mesh geometry={geos.windowSill} position={[0, 0.9, 0.08]} castShadow receiveShadow>
          <meshStandardMaterial color="#E6DDD0" map={textures.travertine} roughness={0.34} />
        </mesh>

        {/* Daylight Glow Backing Plane (driven by `daylight` light group) */}
        <mesh position={[0, 1.56, 0.008]}>
          <planeGeometry args={[1.36, 1.28]} />
          <meshStandardMaterial
            color={mood.windowColor}
            emissive={mood.windowColor}
            emissiveIntensity={mood.windowEmissive}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 2.2, 0.008]}>
          <circleGeometry args={[0.68, 36, 0, Math.PI]} />
          <meshStandardMaterial
            color={mood.windowColor}
            emissive={mood.windowColor}
            emissiveIntensity={mood.windowEmissive}
            roughness={0.25}
          />
        </mesh>

        {/* Translucent Glazing Pane (`depthWrite={false}` for crisp zero-flicker glass) */}
        <mesh position={[0, 1.56, 0.026]} renderOrder={2}>
          <planeGeometry args={[1.36, 1.28]} />
          <meshStandardMaterial
            color="#FFFFFF"
            transparent
            opacity={0.14}
            roughness={0.08}
            metalness={0.2}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 2.2, 0.026]} renderOrder={2}>
          <circleGeometry args={[0.68, 36, 0, Math.PI]} />
          <meshStandardMaterial
            color="#FFFFFF"
            transparent
            opacity={0.14}
            roughness={0.08}
            metalness={0.2}
            depthWrite={false}
          />
        </mesh>

        {/* Dark Bronze Perimeter Frame, Arched Crown & Muntin Grid */}
        <mesh position={[-0.7, 1.56, 0.036]} castShadow>
          <boxGeometry args={[0.048, 1.32, 0.06]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.55} />
        </mesh>
        <mesh position={[0.7, 1.56, 0.036]} castShadow>
          <boxGeometry args={[0.048, 1.32, 0.06]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.55} />
        </mesh>
        <mesh position={[0, 2.2, 0.046]}>
          <ringGeometry args={[0.665, 0.725, 36, 1, 0, Math.PI]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.55} />
        </mesh>
        {/* Center Vertical Mullion */}
        <mesh position={[0, 1.9, 0.038]}>
          <boxGeometry args={[0.028, 1.94, 0.036]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.55} />
        </mesh>
        {/* Horizontal Transom Bars */}
        <mesh position={[0, 1.54, 0.038]}>
          <boxGeometry args={[1.36, 0.028, 0.036]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.55} />
        </mesh>
        <mesh position={[0, 2.2, 0.038]}>
          <boxGeometry args={[1.36, 0.032, 0.04]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.55} />
        </mesh>
      </group>

      {/* Interior Architectural Doorway on Right Side Wall (`z = 0.92`) */}
      <group
        name="arch__door_right"
        position={[ROOM_W / 2 - 0.006, 0, 0.92]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        {/* Sculpted Architrave Casing */}
        <mesh position={[-0.47, 1.09, 0.022]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 2.18, 0.038]} />
          <meshStandardMaterial color={skirtingMat.color} roughness={0.56} />
        </mesh>
        <mesh position={[0.47, 1.09, 0.022]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 2.18, 0.038]} />
          <meshStandardMaterial color={skirtingMat.color} roughness={0.56} />
        </mesh>
        <mesh position={[0, 2.185, 0.022]} castShadow receiveShadow>
          <boxGeometry args={[1.01, 0.075, 0.04]} />
          <meshStandardMaterial color={skirtingMat.color} roughness={0.56} />
        </mesh>
        {/* Dark Shadow Reveal Frame */}
        <mesh position={[0, 1.075, 0.008]}>
          <boxGeometry args={[0.88, 2.13, 0.014]} />
          <meshStandardMaterial color="#2A2624" roughness={0.7} />
        </mesh>
        {/* Vertical-Grain Oak Door Leaf */}
        <mesh position={[0, 1.07, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.855, 2.11, 0.024]} />
          <meshStandardMaterial color="#B59168" map={textures.oak} roughness={0.54} />
        </mesh>
        {/* Architectural Recessed Panel Moulding Frames */}
        <mesh position={[0, 1.48, 0.036]}>
          <boxGeometry args={[0.62, 0.94, 0.008]} />
          <meshStandardMaterial color="#A8845B" map={textures.oak} roughness={0.56} />
        </mesh>
        <mesh position={[0, 0.56, 0.036]}>
          <boxGeometry args={[0.62, 0.68, 0.008]} />
          <meshStandardMaterial color="#A8845B" map={textures.oak} roughness={0.56} />
        </mesh>
        {/* Brushed Brass Lever Handle & Escutcheon */}
        <group position={[0.34, 1.02, 0.042]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.01, 18]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.24}
            />
          </mesh>
          <mesh position={[0, 0, 0.024]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.009, 0.009, 0.04, 12]} />
            <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh position={[-0.055, 0, 0.045]}>
            <boxGeometry args={[0.125, 0.018, 0.014]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.24}
            />
          </mesh>
        </group>
      </group>

      {/* Recessed Ceiling Cove Soffit, Glowing Cove Strips & Recessed Downlight Grid */}
      <group name="surf__ceiling" {...bindTarget("surface", "ceiling")}>
        {/* Main Recessed Coffer Ceiling Plane */}
        <mesh position={[0, ROOM_H, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[ROOM_W, ROOM_D]} />
          <meshStandardMaterial
            color={ceilingMat.color}
            map={textures.ceiling}
            roughness={ceilingMat.roughness}
            emissive={hCeiling.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hCeiling.isSelected ? 0.14 : hCeiling.isHovered ? 0.07 : 0}
          />
        </mesh>

        {/* Perimeter Dropped Cove Bulkheads (creating a crisp recessed coffer over the kitchen) */}
        <mesh position={[0, ROOM_H - 0.075, -ROOM_D / 2 + 0.34]}>
          <boxGeometry args={[ROOM_W, 0.15, 0.68]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>
        <mesh position={[0, ROOM_H - 0.075, ROOM_D / 2 - 0.3]}>
          <boxGeometry args={[ROOM_W, 0.15, 0.6]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>
        <mesh position={[-ROOM_W / 2 + 0.34, ROOM_H - 0.075, 0.02]}>
          <boxGeometry args={[0.68, 0.15, ROOM_D - 1.28]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>
        <mesh position={[ROOM_W / 2 - 0.34, ROOM_H - 0.075, 0.02]}>
          <boxGeometry args={[0.68, 0.15, ROOM_D - 1.28]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>

        {/* 4-Sided Continuous Glowing Cove LED Strips (driven by `ceiling` light group) */}
        <mesh position={[0, ROOM_H - 0.042, -ROOM_D / 2 + 0.692]}>
          <boxGeometry args={[ROOM_W - 1.4, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#FFF2D8"
            emissive="#FFDA9B"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>
        <mesh position={[0, ROOM_H - 0.042, ROOM_D / 2 - 0.612]}>
          <boxGeometry args={[ROOM_W - 1.4, 0.02, 0.02]} />
          <meshStandardMaterial
            color="#FFF2D8"
            emissive="#FFDA9B"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>
        <mesh position={[-ROOM_W / 2 + 0.692, ROOM_H - 0.042, 0.02]}>
          <boxGeometry args={[0.02, 0.02, ROOM_D - 1.32]} />
          <meshStandardMaterial
            color="#FFF2D8"
            emissive="#FFDA9B"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>
        <mesh position={[ROOM_W / 2 - 0.692, ROOM_H - 0.042, 0.02]}>
          <boxGeometry args={[0.02, 0.02, ROOM_D - 1.32]} />
          <meshStandardMaterial
            color="#FFF2D8"
            emissive="#FFDA9B"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>

        {/* Recessed Trimless Architectural Downlight Grid (8 fixtures) */}
        {DOWNLIGHT_COORDS.map(([dx, dz], idx) => (
          <group key={idx} position={[dx, ROOM_H - 0.005, dz]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh geometry={DOWNLIGHT_TRIM_GEO}>
              <meshStandardMaterial color="#3A3531" roughness={0.5} metalness={0.35} />
            </mesh>
            <mesh geometry={DOWNLIGHT_LENS_GEO} position={[0, 0, 0.002]}>
              <meshStandardMaterial
                color="#FFF8EA"
                emissive="#FFE1AC"
                emissiveIntensity={mood.ceilingEmissive}
                roughness={0.2}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ==================== KITCHEN SLOTS ==================== */}

      {/* 1. Full-Height Architectural Cabinetry Bank (`cabinetry_main`) — 3 styles */}
      {showCab && (
        <group
          name="slot__cabinetry_main"
          position={[0, 0, -1.87]}
          {...bindTarget("slot", "cabinetry_main")}
        >
          {/* Soft Grounding Toe-Kick AO Decal */}
          <ContactShadowDecal width={5.42} depth={0.78} texture={textures.shadowDecal} opacity={0.68} />

          {/* Continuous Recessed Dark Toe-Kick Plinth */}
          <mesh position={[0, 0.045, -0.04]}>
            <boxGeometry args={[5.24, 0.09, 0.56]} />
            <meshStandardMaterial color="#242120" roughness={0.72} />
          </mesh>

          {/* Left Tall Integrated Fridge-Freezer Tower (`x = -2.18`) */}
          <group position={[-2.18, 0, 0]}>
            {/* Dark Shadow Carcase Core (set 10mm behind door fronts for crisp 4mm seams) */}
            <mesh position={[0, 1.48, -0.014]} castShadow receiveShadow>
              <boxGeometry args={[0.916, 2.78, 0.61]} />
              <meshStandardMaterial color="#262321" roughness={0.68} />
            </mesh>
            {/* Left & Right Tall Panel Doors with 4mm vertical shadow seam */}
            {[-0.228, 0.228].map((doorX) => (
              <group key={doorX} position={[doorX, 1.48, 0.304]}>
                <mesh geometry={geos.cabTallDoor} castShadow receiveShadow>
                  <meshStandardMaterial
                    color={cabColor}
                    map={cabTexture}
                    roughness={cabRoughness}
                    emissive={hCab.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                    emissiveIntensity={hCab.isSelected ? 0.14 : hCab.isHovered ? 0.07 : 0}
                  />
                </mesh>
                {/* Shaker inset moulding border for Style 1 */}
                {cabStyle === 1 && (
                  <mesh position={[0, 0, 0.013]}>
                    <boxGeometry args={[0.37, 2.62, 0.006]} />
                    <meshStandardMaterial color={cabColor} map={textures.plaster} roughness={0.74} />
                  </mesh>
                )}
              </group>
            ))}
            {/* Sculpted Tall Brushed-Brass Appliance Pulls with Standoffs */}
            {[-0.042, 0.042].map((px) => (
              <group key={px} position={[px, 1.56, 0.336]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.0085, 0.0085, 0.64, 12]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.86}
                    roughness={0.24}
                  />
                </mesh>
                {[-0.24, 0.24].map((sy) => (
                  <mesh key={sy} position={[0, sy, -0.014]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.006, 0.006, 0.026, 10]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>

          {/* Right Tall Built-In Double Oven Tower (`x = +2.18`) */}
          <group position={[2.18, 0, 0]}>
            {/* Carcase */}
            <mesh position={[0, 1.48, -0.014]} castShadow receiveShadow>
              <boxGeometry args={[0.916, 2.78, 0.61]} />
              <meshStandardMaterial color="#262321" roughness={0.68} />
            </mesh>
            {/* Upper Pantry Door & Lower Storage Drawer */}
            <mesh geometry={geos.cabOvenUpperDoor} position={[0, 2.44, 0.304]} castShadow receiveShadow>
              <meshStandardMaterial color={cabColor} map={cabTexture} roughness={cabRoughness} />
            </mesh>
            <mesh geometry={geos.cabOvenLowerDrawer} position={[0, 0.395, 0.304]} castShadow receiveShadow>
              <meshStandardMaterial color={cabColor} map={cabTexture} roughness={cabRoughness} />
            </mesh>
            {/* Horizontal Brass Pull on Lower Drawer */}
            <mesh position={[0, 0.56, 0.334]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.007, 0.007, 0.34, 12]} />
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
            {/* Stacked Built-In Matte Black Glass Double Ovens */}
            {[1.68, 1.04].map((oy) => (
              <group key={oy} position={[0, oy, 0.306]}>
                {/* Dark Anodized Bezel Frame */}
                <mesh castShadow>
                  <boxGeometry args={[0.84, 0.58, 0.024]} />
                  <meshStandardMaterial color="#1E1D1C" roughness={0.34} metalness={0.55} />
                </mesh>
                {/* Reflective Tinted Glass Oven Door */}
                <mesh position={[0, -0.035, 0.015]}>
                  <boxGeometry args={[0.76, 0.44, 0.01]} />
                  <meshStandardMaterial color="#121213" roughness={0.12} metalness={0.42} />
                </mesh>
                {/* Top Control Fascia & Subtle Warm Display Indicator */}
                <mesh position={[0, 0.23, 0.015]}>
                  <boxGeometry args={[0.76, 0.075, 0.01]} />
                  <meshStandardMaterial color="#1A1919" roughness={0.22} metalness={0.38} />
                </mesh>
                <mesh position={[0, 0.23, 0.022]}>
                  <boxGeometry args={[0.14, 0.018, 0.004]} />
                  <meshStandardMaterial
                    color="#EBD9B7"
                    emissive="#F5C985"
                    emissiveIntensity={0.45}
                  />
                </mesh>
                {/* Tubular Brushed-Brass Oven Handle */}
                <mesh position={[0, 0.145, 0.044]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[0.009, 0.009, 0.62, 12]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.88}
                    roughness={0.22}
                  />
                </mesh>
                {[-0.25, 0.25].map((hx) => (
                  <mesh key={hx} position={[hx, 0.145, 0.028]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.006, 0.006, 0.026, 10]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
                  </mesh>
                ))}
              </group>
            ))}
          </group>

          {/* Center Base Cabinetry Run (4 drawer banks with 4mm shadow seams) */}
          <group position={[0, 0, 0]}>
            {/* Dark Shadow Carcase Core */}
            <mesh position={[0, 0.49, -0.014]} castShadow receiveShadow>
              <boxGeometry args={[3.41, 0.8, 0.61]} />
              <meshStandardMaterial color="#252220" roughness={0.7} />
            </mesh>
            {/* 4 Distinct Upper & Lower Drawer Fronts */}
            {[-1.26, -0.42, 0.42, 1.26].map((dx) => (
              <group key={dx} position={[dx, 0, 0.304]}>
                <mesh geometry={geos.cabBaseDrawerUpper} position={[0, 0.742, 0]} castShadow receiveShadow>
                  <meshStandardMaterial color={cabColor} map={cabTexture} roughness={cabRoughness} />
                </mesh>
                <mesh geometry={geos.cabBaseDrawerLower} position={[0, 0.345, 0]} castShadow receiveShadow>
                  <meshStandardMaterial color={cabColor} map={cabTexture} roughness={cabRoughness} />
                </mesh>

                {/* Style 0: Handleless recessed dark-bronze shadow channel */}
                {cabStyle === 0 && (
                  <>
                    <mesh position={[0, 0.884, -0.004]}>
                      <boxGeometry args={[0.83, 0.016, 0.018]} />
                      <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.7} roughness={0.35} />
                    </mesh>
                    <mesh position={[0, 0.601, -0.004]}>
                      <boxGeometry args={[0.83, 0.014, 0.018]} />
                      <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.7} roughness={0.35} />
                    </mesh>
                  </>
                )}

                {/* Style 1 & 2: Sculpted Brushed-Brass Horizontal Bar Pulls */}
                {cabStyle !== 0 && (
                  <>
                    <mesh position={[0, 0.75, 0.026]} rotation={[0, 0, Math.PI / 2]}>
                      <cylinderGeometry args={[0.0065, 0.0065, 0.26, 12]} />
                      <meshStandardMaterial
                        color={BRASS_HEX}
                        map={textures.brushedMetal}
                        metalness={0.86}
                        roughness={0.24}
                      />
                    </mesh>
                    <mesh position={[0, 0.46, 0.026]} rotation={[0, 0, Math.PI / 2]}>
                      <cylinderGeometry args={[0.0065, 0.0065, 0.26, 12]} />
                      <meshStandardMaterial
                        color={BRASS_HEX}
                        map={textures.brushedMetal}
                        metalness={0.86}
                        roughness={0.24}
                      />
                    </mesh>
                  </>
                )}
              </group>
            ))}

            {/* Bevelled Honed Marble Countertop Slab (`top = 0.940m`) */}
            <mesh geometry={geos.cabCountertop} position={[0, 0.916, 0.012]} castShadow receiveShadow>
              <meshStandardMaterial
                color="#ECE6DC"
                map={textures.marble}
                roughness={0.25}
                metalness={0.04}
              />
            </mesh>
          </group>

          {/* Upper Flanking Wall Cabinets with Under-Cabinet Warm LED Strip */}
          {[-1.23, 1.23].map((ux) => (
            <group key={ux} position={[ux, 2.27, -0.11]}>
              {/* Dark Carcase */}
              <mesh position={[0, 0, -0.01]} castShadow receiveShadow>
                <boxGeometry args={[0.94, 1.18, 0.39]} />
                <meshStandardMaterial color="#252220" roughness={0.7} />
              </mesh>

              {/* Style 2: Bronze-Framed Fluted Glass Display Upper Doors + Warm Interior Shelf Glow */}
              {cabStyle === 2 ? (
                <group position={[0, 0, 0.194]}>
                  {/* Interior warm lit backpanel & shelves */}
                  <mesh position={[0, 0, -0.08]}>
                    <planeGeometry args={[0.88, 1.1]} />
                    <meshStandardMaterial
                      color="#4A3C31"
                      emissive="#FFCF8C"
                      emissiveIntensity={Math.max(0.18, underCabGlow * 0.65)}
                      roughness={0.7}
                    />
                  </mesh>
                  {[-0.22, 0.18].map((sy) => (
                    <mesh key={sy} position={[0, sy, -0.04]}>
                      <boxGeometry args={[0.86, 0.018, 0.16]} />
                      <meshStandardMaterial color="#3A2D24" roughness={0.5} />
                    </mesh>
                  ))}
                  {/* Twin Bronze Frames + Translucent Fluted Glass */}
                  {[-0.232, 0.232].map((dx) => (
                    <group key={dx} position={[dx, 0, 0]}>
                      <mesh position={[0, 0, 0.004]} renderOrder={2}>
                        <planeGeometry args={[0.42, 1.1]} />
                        <meshStandardMaterial
                          color="#DFD7CC"
                          map={textures.fluted}
                          transparent
                          opacity={0.44}
                          roughness={0.18}
                          metalness={0.12}
                          depthWrite={false}
                        />
                      </mesh>
                      {/* Perimeter Slim Bronze Rails */}
                      <mesh position={[-0.215, 0, 0.008]}>
                        <boxGeometry args={[0.02, 1.16, 0.018]} />
                        <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.78} roughness={0.3} />
                      </mesh>
                      <mesh position={[0.215, 0, 0.008]}>
                        <boxGeometry args={[0.02, 1.16, 0.018]} />
                        <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.78} roughness={0.3} />
                      </mesh>
                      <mesh position={[0, 0.57, 0.008]}>
                        <boxGeometry args={[0.45, 0.02, 0.018]} />
                        <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.78} roughness={0.3} />
                      </mesh>
                      <mesh position={[0, -0.57, 0.008]}>
                        <boxGeometry args={[0.45, 0.02, 0.018]} />
                        <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.78} roughness={0.3} />
                      </mesh>
                    </group>
                  ))}
                </group>
              ) : (
                /* Style 0 & 1: Twin Solid Upper Doors with 4mm Center Shadow Seam */
                [-0.234, 0.234].map((dx) => (
                  <group key={dx} position={[dx, 0, 0.194]}>
                    <mesh geometry={geos.cabUpperDoor} castShadow receiveShadow>
                      <meshStandardMaterial color={cabColor} map={cabTexture} roughness={cabRoughness} />
                    </mesh>
                    {cabStyle === 1 && (
                      <mesh
                        position={[dx < 0 ? 0.175 : -0.175, -0.44, 0.024]}
                      >
                        <cylinderGeometry args={[0.006, 0.006, 0.18, 10]} />
                        <meshStandardMaterial
                          color={BRASS_HEX}
                          map={textures.brushedMetal}
                          metalness={0.86}
                          roughness={0.24}
                        />
                      </mesh>
                    )}
                  </group>
                ))
              )}

              {/* Warm Under-Cabinet Recessed LED Strip (`y = 1.67m` world) */}
              <mesh position={[0, -0.596, -0.04]}>
                <boxGeometry args={[0.88, 0.01, 0.024]} />
                <meshStandardMaterial
                  color="#FFF2D6"
                  emissive="#FFD591"
                  emissiveIntensity={underCabGlow}
                />
              </mesh>
            </group>
          ))}

          <SelectionRing
            radiusX={2.68}
            radiusZ={0.52}
            isSelected={hCab.isSelected}
            isHovered={hCab.isHovered}
          />
        </group>
      )}

      {/* 2. Full-Height Backsplash Slab & Floating Stone Ledge (`backsplash_wall`) — offset 9mm from rear wall */}
      {showSplash && (
        <group
          name="slot__backsplash_wall"
          position={[0, 1.38, -ROOM_D / 2 + 0.024]}
          {...bindTarget("slot", "backsplash_wall")}
        >
          {/* Main Full-Height Backsplash Slab */}
          <mesh receiveShadow>
            <boxGeometry args={[3.44, 0.88, 0.03]} />
            <meshStandardMaterial
              color={splashColor}
              map={
                splashStyle === 2
                  ? textures.travertine
                  : splashStyle === 1
                    ? textures.plaster
                    : textures.marble
              }
              roughness={splashStyle === 1 ? 0.2 : splashStyle === 2 ? 0.42 : 0.24}
              metalness={0.04}
              emissive={hSplash.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hSplash.isSelected ? 0.22 : hSplash.isHovered ? 0.11 : 0}
            />
          </mesh>

          {/* Style 1: Subtle Stacked Glazed Zellige Course Grout Lines */}
          {splashStyle === 1 &&
            [-0.3, -0.15, 0.0, 0.15, 0.3].map((zy) => (
              <mesh key={zy} position={[0, zy, 0.017]}>
                <boxGeometry args={[3.42, 0.005, 0.004]} />
                <meshStandardMaterial color="#C8BEB0" roughness={0.6} />
              </mesh>
            ))}

          {/* Style 2: Subtle Architectural Fluted Relief Accent Bands */}
          {splashStyle === 2 && (
            <mesh position={[0, 0, 0.017]}>
              <planeGeometry args={[3.4, 0.86]} />
              <meshStandardMaterial
                color={splashColor}
                map={textures.fluted}
                roughness={0.48}
                transparent
                opacity={0.55}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* Floating Honed Stone Display Ledge */}
          <mesh geometry={geos.splashLedge} position={[0, 0.12, 0.088]} castShadow receiveShadow>
            <meshStandardMaterial
              color={splashColor}
              map={splashStyle === 2 ? textures.travertine : textures.marble}
              roughness={0.28}
            />
          </mesh>
          {/* Slim Brass Shadow Rail under Floating Ledge */}
          <mesh position={[0, 0.097, 0.035]}>
            <boxGeometry args={[3.36, 0.008, 0.025]} />
            <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* 3. Sculpted Canopy Range Hood & 4-Zone Black Glass Induction Hob (`range_hood`) — 3 styles */}
      {showHood && (
        <group
          name="slot__range_hood"
          position={[0, 0, -1.87]}
          {...bindTarget("slot", "range_hood")}
        >
          {/* Recessed 4-Zone Black Glass Induction Hob on Back Counter (`y = 0.945`) */}
          <group position={[0, 0.945, 0.02]}>
            <mesh geometry={geos.inductionHob} receiveShadow>
              <meshStandardMaterial color="#161515" roughness={0.12} metalness={0.28} />
            </mesh>
            {/* 4 Induction Cooking Zones */}
            {(
              [
                [-0.22, -0.11],
                [0.22, -0.11],
                [-0.22, 0.11],
                [0.22, 0.11],
              ] as const
            ).map(([bx, bz], i) => (
              <mesh
                key={i}
                geometry={HOB_RING_GEO}
                position={[bx, 0.007, bz]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <meshStandardMaterial color="#8E867E" roughness={0.35} />
              </mesh>
            ))}
            {/* Front Touch Control Strip */}
            <mesh position={[0, 0.007, 0.215]}>
              <boxGeometry args={[0.28, 0.002, 0.018]} />
              <meshStandardMaterial color="#6D665F" roughness={0.3} />
            </mesh>
          </group>

          {/* Style 0: Sculpted Tapered Venetian Plaster Canopy Hood with Brass Lower Band */}
          {hoodStyle === 0 && (
            <group>
              <mesh geometry={geos.hoodCanopyPlaster} position={[0, 2.04, -0.02]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={hoodColor}
                  map={textures.plaster}
                  roughness={0.82}
                  emissive={hHood.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hHood.isSelected ? 0.2 : hHood.isHovered ? 0.1 : 0}
                />
              </mesh>
              <mesh geometry={geos.hoodChimney} position={[0, 2.6, -0.11]} castShadow receiveShadow>
                <meshStandardMaterial color={hoodColor} map={textures.plaster} roughness={0.82} />
              </mesh>
              <mesh geometry={geos.hoodBrassBand} position={[0, 1.755, -0.01]} castShadow>
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
            </group>
          )}

          {/* Style 1: Architectural Brushed-Brass Chimney Hood with Dark Bronze Straps */}
          {hoodStyle === 1 && (
            <group>
              <mesh geometry={geos.hoodCanopyPlaster} position={[0, 2.04, -0.02]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={hoodColor}
                  map={textures.brushedMetal}
                  metalness={0.82}
                  roughness={0.26}
                  emissive={hHood.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hHood.isSelected ? 0.2 : hHood.isHovered ? 0.1 : 0}
                />
              </mesh>
              <mesh geometry={geos.hoodChimney} position={[0, 2.6, -0.11]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={hoodColor}
                  map={textures.brushedMetal}
                  metalness={0.82}
                  roughness={0.26}
                />
              </mesh>
              {/* Stepped Bronze Accent Bands */}
              <mesh geometry={geos.hoodBrassBand} position={[0, 1.755, -0.01]} castShadow>
                <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.72} roughness={0.32} />
              </mesh>
              <mesh position={[0, 2.31, -0.07]}>
                <boxGeometry args={[0.84, 0.036, 0.44]} />
                <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.72} roughness={0.32} />
              </mesh>
            </group>
          )}

          {/* Style 2: Concealed Fluted Timber Joinery Canopy */}
          {hoodStyle === 2 && (
            <group>
              <mesh geometry={geos.hoodCanopyPlaster} position={[0, 2.08, -0.04]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={hoodColor}
                  map={textures.fluted}
                  roughness={0.54}
                  emissive={hHood.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hHood.isSelected ? 0.2 : hHood.isHovered ? 0.1 : 0}
                />
              </mesh>
              <mesh position={[0, 2.62, -0.08]} castShadow receiveShadow>
                <boxGeometry args={[1.18, 0.56, 0.48]} />
                <meshStandardMaterial color={hoodColor} map={textures.fluted} roughness={0.54} />
              </mesh>
              <mesh geometry={geos.hoodBrassBand} position={[0, 1.78, -0.03]}>
                <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.26} />
              </mesh>
            </group>
          )}

          {/* Recessed Under-Hood Task Light Bar */}
          <mesh position={[0, 1.725, -0.04]}>
            <boxGeometry args={[0.78, 0.01, 0.06]} />
            <meshStandardMaterial
              color="#FFF4DE"
              emissive="#FFDC9E"
              emissiveIntensity={underCabGlow}
            />
          </mesh>
        </group>
      )}

      {/* 4. Hero Sculptural Kitchen Island (`kitchen_island`) — 3 distinct styles */}
      {showIsland && (
        <group
          name="slot__kitchen_island"
          position={[0, 0, 0.02]}
          {...bindTarget("slot", "kitchen_island")}
        >
          {/* Soft Island AO Contact-Shadow Decal */}
          <ContactShadowDecal width={2.98} depth={1.38} texture={textures.shadowDecal} opacity={0.78} />

          {/* Style 0: Honed Marble Waterfall Island */}
          {islandStyle === 0 && (
            <group>
              {/* Recessed Dark Toe-Kick */}
              <mesh position={[0, 0.05, -0.04]}>
                <boxGeometry args={[2.32, 0.09, 0.84]} />
                <meshStandardMaterial color="#272422" roughness={0.68} />
              </mesh>
              {/* Main Joinery Core */}
              <mesh geometry={geos.island0Core} position={[0, 0.487, -0.04]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={islandColor}
                  map={textures.marble}
                  roughness={0.28}
                  emissive={hIsland.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hIsland.isSelected ? 0.14 : hIsland.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Subtle Recessed Brass Shadow Reveal beneath Countertop */}
              <mesh position={[0, 0.876, 0.01]}>
                <boxGeometry args={[2.46, 0.01, 0.94]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.26} />
              </mesh>
              {/* Mitred Waterfall Side Slabs */}
              {[-1.288, 1.288].map((sx) => (
                <mesh
                  key={sx}
                  geometry={geos.island0Side}
                  position={[sx, 0.442, 0]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial color={islandColor} map={textures.marble} roughness={0.22} metalness={0.04} />
                </mesh>
              ))}
              {/* Bevelled Honed Marble Top Slab (`top = 0.940m`) */}
              <mesh geometry={geos.island0Top} position={[0, 0.909, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={islandColor}
                  map={textures.marble}
                  roughness={0.22}
                  metalness={0.04}
                />
              </mesh>
            </group>
          )}

          {/* Style 1: Fluted Oak Curved-End Island with Honed Travertine Top */}
          {islandStyle === 1 && (
            <group>
              {/* Recessed Dark Bronze Plinth */}
              <mesh position={[0, 0.048, -0.06]}>
                <boxGeometry args={[2.24, 0.085, 0.78]} />
                <meshStandardMaterial color="#2A2420" roughness={0.65} />
              </mesh>
              {/* Center Fluted Oak Core */}
              <mesh position={[0, 0.484, -0.06]} castShadow receiveShadow>
                <boxGeometry args={[1.76, 0.788, 0.84]} />
                <meshStandardMaterial
                  color={islandColor}
                  map={textures.fluted}
                  roughness={0.54}
                  emissive={hIsland.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hIsland.isSelected ? 0.14 : hIsland.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Sculpted Curved Fluted Cylinder Ends */}
              {[-0.88, 0.88].map((cx) => (
                <mesh key={cx} position={[cx, 0.484, -0.06]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.42, 0.42, 0.788, 32]} />
                  <meshStandardMaterial color={islandColor} map={textures.fluted} roughness={0.54} />
                </mesh>
              ))}
              {/* Overhanging Rounded-Edge Honed Travertine Top (`top = 0.940m`) */}
              <mesh geometry={geos.island1Top} position={[0, 0.909, 0.02]} castShadow receiveShadow>
                <meshStandardMaterial
                  color="#E5DAC8"
                  map={textures.travertine}
                  roughness={0.34}
                  metalness={0.02}
                />
              </mesh>
              {/* Brushed-Brass Footrest Bar & Standoffs along Stool Side */}
              <mesh position={[0, 0.16, 0.45]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.012, 0.012, 2.24, 14]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              {[-0.92, 0, 0.92].map((bx) => (
                <mesh key={bx} position={[bx, 0.16, 0.39]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.008, 0.008, 0.12, 10]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
                </mesh>
              ))}
            </group>
          )}

          {/* Style 2: Dark Stone Monolith with Integrated Brushed-Brass Shadow Reveal */}
          {islandStyle === 2 && (
            <group>
              {/* Stepped Dark Plinth */}
              <mesh position={[0, 0.045, -0.05]}>
                <boxGeometry args={[2.38, 0.08, 0.8]} />
                <meshStandardMaterial color="#1E1C1B" roughness={0.68} />
              </mesh>
              {/* Honed Dark Stone Base */}
              <mesh geometry={geos.island2Base} position={[0, 0.464, -0.05]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={islandColor}
                  map={textures.marble}
                  roughness={0.36}
                  metalness={0.08}
                  emissive={hIsland.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hIsland.isSelected ? 0.16 : hIsland.isHovered ? 0.08 : 0}
                />
              </mesh>
              {/* Integrated Brushed-Brass Shadow-Gap Reveal Collar */}
              <mesh geometry={geos.island2Reveal} position={[0, 0.858, -0.02]}>
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              {/* Cantilevered Thick Monolith Stone Top (`top = 0.940m`) */}
              <mesh geometry={geos.island2Top} position={[0, 0.906, 0.03]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={islandColor}
                  map={textures.marble}
                  roughness={0.26}
                  metalness={0.08}
                />
              </mesh>
            </group>
          )}

          {/* Recessed Matte-Black Undermount Sink & Sculpted Brushed-Brass Gooseneck Faucet */}
          <group position={[0.58, 0.944, -0.14]}>
            {/* Bevelled Black Undermount Rim */}
            <mesh geometry={geos.sinkRim}>
              <meshStandardMaterial color="#232221" roughness={0.34} metalness={0.45} />
            </mesh>
            {/* Dark Recessed Sink Interior Basin Floor (`+2mm` above rim bottom, inset visually) */}
            <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.52, 0.34]} />
              <meshStandardMaterial color="#141313" roughness={0.42} metalness={0.38} />
            </mesh>
            {/* Brushed Steel Basket Strainer Disc */}
            <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.042, 20]} />
              <meshStandardMaterial color="#8E8A84" metalness={0.8} roughness={0.3} />
            </mesh>
            {/* Sculpted Brushed-Brass Deck Collar */}
            <mesh position={[0, 0.018, -0.22]} castShadow>
              <cylinderGeometry args={[0.024, 0.028, 0.036, 18]} />
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
            {/* Smooth Curved Gooseneck Spout (`TubeGeometry`) */}
            <mesh geometry={FAUCET_GOOSENECK_GEO} castShadow>
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
            {/* Ergonomic Side Mixer Lever Handle */}
            <mesh position={[0.042, 0.09, -0.22]} rotation={[0, 0, -Math.PI / 2.2]} castShadow>
              <cylinderGeometry args={[0.0055, 0.0065, 0.085, 10]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
          </group>

          <SelectionRing
            radiusX={1.54}
            radiusZ={0.74}
            isSelected={hIsland.isSelected}
            isHovered={hIsland.isHovered}
          />
        </group>
      )}

      {/* 5. Three Sculptural Counter Stools (`bar_stools`) — 3 distinct styles + AO decals */}
      {showStools && (
        <group
          name="slot__bar_stools"
          position={[0, 0, 0.84]}
          {...bindTarget("slot", "bar_stools")}
        >
          {[-0.82, 0, 0.82].map((sx) => (
            <group key={sx} position={[sx, 0, 0]}>
              {/* Individual Stool Floor AO Decal */}
              <ContactShadowDecal
                width={0.56}
                depth={0.56}
                texture={textures.shadowDecal}
                opacity={0.74}
              />

              {/* Style 0: Curved Bouclé Backrest Stool on Slender Legs & Brass Footrest */}
              {stoolStyle === 0 && (
                <group>
                  {(
                    [
                      [-0.155, -0.155, 0.06, -0.06],
                      [0.155, -0.155, 0.06, 0.06],
                      [-0.155, 0.155, -0.06, -0.06],
                      [0.155, 0.155, -0.06, 0.06],
                    ] as const
                  ).map(([lx, lz, rx, rz], i) => (
                    <group key={i} position={[lx, 0.325, lz]} rotation={[rx, 0, rz]}>
                      <mesh castShadow>
                        <cylinderGeometry args={[0.013, 0.01, 0.65, 12]} />
                        <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.64} roughness={0.34} />
                      </mesh>
                      {/* Brass Floor Tip Ferrule */}
                      <mesh position={[0, -0.305, 0]}>
                        <cylinderGeometry args={[0.011, 0.0105, 0.04, 12]} />
                        <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                      </mesh>
                    </group>
                  ))}
                  {/* Brushed Brass Circular Footrest Ring */}
                  <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.175, 0.0085, 12, 28]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                    />
                  </mesh>
                  {/* Pillowed Bouclé Seat Cushion (`LatheGeometry`) */}
                  <mesh geometry={STOOL_CUSHION_LATHE_GEO} position={[0, 0.62, 0]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={stoolColor}
                      map={textures.boucle}
                      roughness={0.9}
                      emissive={hStools.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hStools.isSelected ? 0.16 : hStools.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                  {/* Twin Brass Backrest Stays */}
                  {[-0.11, 0.11].map((bx) => (
                    <mesh key={bx} position={[bx, 0.72, 0.185]} rotation={[0.14, 0, 0]} castShadow>
                      <cylinderGeometry args={[0.008, 0.008, 0.18, 10]} />
                      <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                    </mesh>
                  ))}
                  {/* Sculpted Curved Bouclé Embracing Backrest */}
                  <mesh position={[0, 0.83, 0.02]} rotation={[0, -Math.PI * 0.45, 0]} castShadow>
                    <cylinderGeometry args={[0.218, 0.218, 0.175, 24, 1, true, 0, Math.PI * 0.9]} />
                    <meshStandardMaterial
                      color={stoolColor}
                      map={textures.boucle}
                      roughness={0.9}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                  {/* Rounded Top Rim Bolster along Backrest Arc */}
                  <mesh position={[0, 0.916, 0.02]} rotation={[Math.PI / 2, 0, -Math.PI * 0.05]}>
                    <torusGeometry args={[0.218, 0.016, 10, 24, Math.PI * 0.9]} />
                    <meshStandardMaterial color={stoolColor} map={textures.boucle} roughness={0.9} />
                  </mesh>
                </group>
              )}

              {/* Style 1: Sculpted Walnut / Saddle Leather Counter Stool with Brass Footrest Rail */}
              {stoolStyle === 1 && (
                <group>
                  {/* Sculpted A-Frame Walnut Legs */}
                  {(
                    [
                      [-0.175, -0.145],
                      [0.175, -0.145],
                      [-0.175, 0.145],
                      [0.175, 0.145],
                    ] as const
                  ).map(([lx, lz], i) => (
                    <mesh key={i} position={[lx, 0.325, lz]} castShadow>
                      <cylinderGeometry args={[0.016, 0.012, 0.65, 12]} />
                      <meshStandardMaterial color="#4D3525" map={textures.oak} roughness={0.5} />
                    </mesh>
                  ))}
                  {/* Side Timber Stretchers */}
                  {[-0.175, 0.175].map((tx) => (
                    <mesh key={tx} position={[tx, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <cylinderGeometry args={[0.01, 0.01, 0.29, 10]} />
                      <meshStandardMaterial color="#4D3525" map={textures.oak} roughness={0.5} />
                    </mesh>
                  ))}
                  {/* Front & Rear Brushed-Brass Footrest Rails */}
                  {[-0.145, 0.145].map((rz) => (
                    <mesh key={rz} position={[0, 0.22, rz]} rotation={[0, 0, Math.PI / 2]}>
                      <cylinderGeometry args={[0.009, 0.009, 0.35, 12]} />
                      <meshStandardMaterial
                        color={BRASS_HEX}
                        map={textures.brushedMetal}
                        metalness={0.86}
                        roughness={0.24}
                      />
                    </mesh>
                  ))}
                  {/* Contoured Saddle Seat */}
                  <mesh geometry={geos.stoolSaddleSeat} position={[0, 0.665, 0]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={stoolColor}
                      roughness={0.54}
                      metalness={0.04}
                      emissive={hStools.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hStools.isSelected ? 0.16 : hStools.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                  {/* Low Tailored Lumbar Backrest */}
                  <mesh
                    geometry={geos.stoolSaddleBack}
                    position={[0, 0.77, 0.155]}
                    rotation={[-0.14, 0, 0]}
                    castShadow
                  >
                    <meshStandardMaterial color={stoolColor} roughness={0.54} metalness={0.04} />
                  </mesh>
                </group>
              )}

              {/* Style 2: Brushed-Brass Swivel Pedestal Stool with Sculpted Backrest */}
              {stoolStyle === 2 && (
                <group>
                  {/* Turned Weighted Brushed-Brass Pedestal Base */}
                  <mesh geometry={STOOL_PEDESTAL_LATHE_GEO} position={[0, 0.005, 0]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.84}
                      roughness={0.25}
                    />
                  </mesh>
                  {/* Integrated Circular Brass Footrest Ring + Radial Spokes */}
                  <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.175, 0.009, 12, 28]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                    />
                  </mesh>
                  {[0, Math.PI / 2].map((ang, idx) => (
                    <mesh key={idx} position={[0, 0.24, 0]} rotation={[0, ang, Math.PI / 2]}>
                      <cylinderGeometry args={[0.006, 0.006, 0.34, 10]} />
                      <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                    </mesh>
                  ))}
                  {/* Sculpted Walnut/Contoured Swivel Seat */}
                  <mesh geometry={geos.stoolSwivelSeat} position={[0, 0.655, 0]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={stoolColor}
                      map={textures.oak}
                      roughness={0.48}
                      emissive={hStools.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hStools.isSelected ? 0.16 : hStools.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                  {/* Curved Ergonomic Backrest */}
                  <mesh
                    geometry={geos.stoolSwivelBack}
                    position={[0, 0.785, 0.165]}
                    rotation={[-0.12, 0, 0]}
                    castShadow
                  >
                    <meshStandardMaterial color={stoolColor} map={textures.oak} roughness={0.48} />
                  </mesh>
                </group>
              )}
            </group>
          ))}

          <SelectionRing
            radiusX={1.26}
            radiusZ={0.38}
            isSelected={hStools.isSelected}
            isHovered={hStools.isHovered}
          />
        </group>
      )}

      {/* 6. Sculptural Island Pendant Lighting (`pendant_island`) — 3 styles, driven by `ceiling` light group */}
      {showPendant && (
        <group
          name="slot__pendant_island"
          position={[0, ROOM_H, 0.02]}
          {...bindTarget("slot", "pendant_island")}
        >
          {/* Style 0: Linear Brushed-Brass Bar with 3 Mouth-Blown Opal Globes */}
          {pendantStyle === 0 && (
            <group>
              <mesh position={[0, -0.022, 0]}>
                <boxGeometry args={[1.44, 0.036, 0.085]} />
                <meshStandardMaterial
                  color={pendantColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {[-0.58, 0.58].map((rx) => (
                <mesh key={rx} position={[rx, -0.44, 0]}>
                  <cylinderGeometry args={[0.008, 0.008, 0.84, 10]} />
                  <meshStandardMaterial color={pendantColor} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
              <mesh position={[0, -0.86, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.013, 0.013, 1.76, 16]} />
                <meshStandardMaterial
                  color={pendantColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {[-0.68, 0, 0.68].map((gx) => (
                <group key={gx} position={[gx, -0.86, 0]}>
                  {/* Brass Gallery Collar */}
                  <mesh position={[0, -0.022, 0]}>
                    <cylinderGeometry args={[0.034, 0.04, 0.036, 16]} />
                    <meshStandardMaterial color={pendantColor} metalness={0.86} roughness={0.24} />
                  </mesh>
                  {/* Warm Opal Glass Globe */}
                  <mesh position={[0, -0.105, 0]}>
                    <sphereGeometry args={[0.102, 24, 24]} />
                    <meshStandardMaterial
                      color="#FFF9EE"
                      emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                      emissiveIntensity={pendantEmissive}
                      roughness={0.2}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Style 1: Fluted Glass Cylinder Trio with Glowing Inner Opal Cores */}
          {pendantStyle === 1 && (
            <group>
              {[-0.68, 0, 0.68].map((gx) => (
                <group key={gx} position={[gx, 0, 0]}>
                  {/* Ceiling Rose */}
                  <mesh position={[0, -0.018, 0]}>
                    <cylinderGeometry args={[0.055, 0.055, 0.032, 18]} />
                    <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.75} roughness={0.3} />
                  </mesh>
                  {/* Suspension Cord */}
                  <mesh position={[0, -0.43, 0]}>
                    <cylinderGeometry args={[0.005, 0.005, 0.82, 8]} />
                    <meshStandardMaterial color={DARK_BRONZE_HEX} metalness={0.6} roughness={0.4} />
                  </mesh>
                  {/* Brushed-Brass Cap Collar */}
                  <mesh position={[0, -0.84, 0]}>
                    <cylinderGeometry args={[0.048, 0.068, 0.045, 20]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                    />
                  </mesh>
                  {/* Inner Warm Opal Diffuser Core */}
                  <mesh position={[0, -0.96, 0]}>
                    <cylinderGeometry args={[0.036, 0.036, 0.18, 18]} />
                    <meshStandardMaterial
                      color="#FFF8EB"
                      emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFDA9E"}
                      emissiveIntensity={pendantEmissive * 1.1}
                      roughness={0.22}
                    />
                  </mesh>
                  {/* Translucent Fluted Glass Outer Cylinder (`depthWrite={false}`) */}
                  <mesh position={[0, -0.97, 0]} renderOrder={3}>
                    <cylinderGeometry args={[0.072, 0.072, 0.24, 24, 1, true]} />
                    <meshStandardMaterial
                      color="#F8F3EA"
                      map={textures.fluted}
                      transparent
                      opacity={0.42}
                      roughness={0.14}
                      metalness={0.1}
                      depthWrite={false}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Style 2: Staggered Sculptural Ceramic Dome Trio lined in Brushed Brass */}
          {pendantStyle === 2 && (
            <group>
              {(
                [
                  [-0.7, -0.96],
                  [0.0, -0.84],
                  [0.7, -0.98],
                ] as const
              ).map(([gx, dropY], idx) => {
                const cordLen = Math.abs(dropY) - 0.2;
                return (
                  <group key={idx} position={[gx, 0, 0]}>
                    {/* Ceiling Rose */}
                    <mesh position={[0, -0.018, 0]}>
                      <cylinderGeometry args={[0.052, 0.052, 0.032, 18]} />
                      <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.26} />
                    </mesh>
                    {/* Fine Suspension Rod/Cord */}
                    <mesh position={[0, -cordLen / 2 - 0.02, 0]}>
                      <cylinderGeometry args={[0.0055, 0.0055, cordLen, 10]} />
                      <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.26} />
                    </mesh>
                    {/* Sculpted Ceramic Bell Dome (`LatheGeometry`) */}
                    <mesh geometry={PENDANT_DOME_LATHE_GEO} position={[0, dropY - 0.02, 0]} castShadow>
                      <meshStandardMaterial
                        color={pendantColor}
                        map={textures.plaster}
                        roughness={0.62}
                        emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                        emissiveIntensity={hPendant.isSelected ? 0.22 : hPendant.isHovered ? 0.1 : 0}
                      />
                    </mesh>
                    {/* Warm Glowing Opal Bulb Diffuser inside Dome */}
                    <mesh position={[0, dropY + 0.02, 0]}>
                      <sphereGeometry args={[0.054, 18, 18]} />
                      <meshStandardMaterial
                        color="#FFF8EC"
                        emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFD692"}
                        emissiveIntensity={pendantEmissive * 1.15}
                        roughness={0.2}
                      />
                    </mesh>
                  </group>
                );
              })}
            </group>
          )}
        </group>
      )}

      {/* 7. Countertop Culinary Styling (`counter_decor`): Fruit Bowl, Walnut Board, Espresso Station & Canisters */}
      {showDecor && (
        <group
          name="slot__counter_decor"
          position={[-0.58, 0.944, 0.04]}
          {...bindTarget("slot", "counter_decor")}
        >
          {/* Carved Walnut Cutting Board with Handle Detail */}
          <group position={[-0.24, 0.012, 0.1]} rotation={[0, 0.14, 0]}>
            <mesh geometry={geos.cuttingBoard} castShadow receiveShadow>
              <meshStandardMaterial color="#6D4C34" map={textures.oak} roughness={0.48} />
            </mesh>
            <mesh position={[0.23, 0, 0]} castShadow>
              <boxGeometry args={[0.08, 0.02, 0.072]} />
              <meshStandardMaterial color="#6D4C34" map={textures.oak} roughness={0.48} />
            </mesh>
          </group>

          {/* Sculpted Ceramic Pedestal Fruit Bowl (`LatheGeometry`) */}
          <group position={[0.2, 0, -0.02]}>
            <mesh geometry={FRUIT_BOWL_LATHE_GEO} castShadow receiveShadow>
              <meshStandardMaterial
                color={decorColor}
                map={textures.plaster}
                roughness={0.54}
                emissive={hDecor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hDecor.isSelected ? 0.28 : hDecor.isHovered ? 0.14 : 0}
              />
            </mesh>
            {/* Curated Organic Citrus & Pear Forms */}
            <mesh position={[-0.046, 0.092, 0.022]} castShadow>
              <sphereGeometry args={[0.036, 16, 16]} />
              <meshStandardMaterial color="#CFA64E" roughness={0.58} />
            </mesh>
            <mesh position={[0.042, 0.09, -0.024]} castShadow>
              <sphereGeometry args={[0.034, 16, 16]} />
              <meshStandardMaterial color="#798759" roughness={0.62} />
            </mesh>
            <mesh position={[0.008, 0.096, 0.044]} castShadow>
              <sphereGeometry args={[0.031, 16, 16]} />
              <meshStandardMaterial color="#B86B49" roughness={0.62} />
            </mesh>
          </group>

          {/* Ceramic Stoneware Canister Trio (beside cutting board) */}
          <group position={[-0.38, 0, -0.22]}>
            <mesh geometry={CANISTER_LATHE_GEO} position={[0, 0, 0]} scale={[1, 1.15, 1]} castShadow>
              <meshStandardMaterial color={decorColor} map={textures.plaster} roughness={0.56} />
            </mesh>
            <mesh position={[0, 0.175, 0]} castShadow>
              <cylinderGeometry args={[0.046, 0.048, 0.018, 18]} />
              <meshStandardMaterial color="#6D4C34" map={textures.oak} roughness={0.48} />
            </mesh>

            <mesh geometry={CANISTER_LATHE_GEO} position={[0.13, 0, 0.04]} scale={[0.92, 0.88, 0.92]} castShadow>
              <meshStandardMaterial color="#CFC3B2" map={textures.plaster} roughness={0.58} />
            </mesh>
            <mesh position={[0.13, 0.135, 0.04]} castShadow>
              <cylinderGeometry args={[0.042, 0.044, 0.016, 18]} />
              <meshStandardMaterial color="#6D4C34" map={textures.oak} roughness={0.48} />
            </mesh>
          </group>

          {/* Sculpted Espresso Machine Station on Back Left Counter (`world x = -1.22, z = -1.80`) */}
          <group position={[-0.64, 0, -1.84]}>
            {/* Matte Charcoal Steel Chassis */}
            <mesh geometry={geos.espressoBody} position={[0, 0.165, 0]} castShadow receiveShadow>
              <meshStandardMaterial color="#272524" roughness={0.28} metalness={0.58} />
            </mesh>
            {/* Stainless Steel Drip Tray Base */}
            <mesh geometry={geos.espressoDripTray} position={[0, 0.018, 0.15]} castShadow>
              <meshStandardMaterial color="#8E8A84" metalness={0.82} roughness={0.26} />
            </mesh>
            {/* Brushed Brass Group Head & Portafilter */}
            <mesh position={[0, 0.22, 0.15]} castShadow>
              <cylinderGeometry args={[0.036, 0.032, 0.044, 18]} />
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0.045, 0.195, 0.21]} rotation={[Math.PI / 2, 0, -0.35]} castShadow>
              <cylinderGeometry args={[0.009, 0.011, 0.12, 10]} />
              <meshStandardMaterial color="#5A3E2B" roughness={0.5} />
            </mesh>
            {/* Pressure Gauge Dial */}
            <mesh position={[-0.075, 0.265, 0.138]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.008, 16]} />
              <meshStandardMaterial color="#EDE6DA" roughness={0.3} />
            </mesh>
            {/* Pair of Ceramic Espresso Cups on Top Cup Warmer */}
            {[-0.055, 0.055].map((cx) => (
              <mesh key={cx} position={[cx, 0.352, -0.02]} castShadow>
                <cylinderGeometry args={[0.024, 0.02, 0.044, 14]} />
                <meshStandardMaterial color={decorColor} roughness={0.48} />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* 7b. Subtle Framed Kitchen Gallery Print on Right Wall (displays live uploaded custom photo) */}
      {showDecor && (
        <group
          name="slot__counter_decor_art"
          position={[ROOM_W / 2 - 0.022, 1.66, -0.58]}
          rotation={[0, -Math.PI / 2, 0]}
          {...bindTarget("slot", "counter_decor")}
        >
          <mesh geometry={KITCHEN_ART_FRAME_GEO} castShadow>
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.82}
              roughness={0.28}
              emissive={hDecor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hDecor.isSelected ? 0.45 : hDecor.isHovered ? 0.22 : 0}
            />
          </mesh>
          <mesh position={[0, 0, 0.021]}>
            <planeGeometry args={[0.86, 0.62]} />
            {customArtTex ? (
              <meshStandardMaterial
                key="custom-art"
                map={customArtTex}
                color="#FFFFFF"
                roughness={0.55}
              />
            ) : (
              <meshStandardMaterial
                key="default-art"
                color="#EFE8DC"
                map={textures.plaster}
                roughness={0.9}
              />
            )}
          </mesh>
          {!customArtTex && (
            <>
              <mesh position={[-0.14, 0.03, 0.026]}>
                <circleGeometry args={[0.16, 32]} />
                <meshStandardMaterial color="#6D2337" roughness={0.84} />
              </mesh>
              <mesh position={[0.16, -0.04, 0.031]} rotation={[0, 0, 0.12]}>
                <planeGeometry args={[0.24, 0.34]} />
                <meshStandardMaterial color={GOLD_ACCENT_HEX} roughness={0.52} metalness={0.28} />
              </mesh>
            </>
          )}
        </group>
      )}

      {/* 8. Woven Kitchen Runner Rug (`runner_rug`, ADDITIVE SLOT) at `y = 0.008` — zero z-fighting */}
      {showRunner && (
        <group
          name="slot__runner_rug"
          position={[0, 0, -1.04]}
          {...bindTarget("slot", "runner_rug")}
        >
          {/* Soft Grounding AO Decal at `y = 0.004` */}
          <ContactShadowDecal width={3.02} depth={0.84} texture={textures.shadowDecal} opacity={0.48} />

          {/* Main Central Woven Field (`y = 0.008` bottom -> `0.013` center -> `0.018` top) */}
          <mesh geometry={geos.runnerField} position={[0, 0.013, 0]} receiveShadow>
            <meshStandardMaterial
              color={runnerColor}
              map={textures.rug}
              roughness={0.94}
              emissive={hRunner.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hRunner.isSelected ? 0.18 : hRunner.isHovered ? 0.09 : 0}
            />
          </mesh>

          {/* Non-Overlapping Woven Contrast End Borders abutting cleanly at `x = ±1.39` */}
          {[-1.39, 1.39].map((bx) => (
            <mesh key={bx} geometry={geos.runnerBorder} position={[bx, 0.013, 0]} receiveShadow>
              <meshStandardMaterial
                color={runnerStyle === 2 ? "#7C5B46" : "#BFA98E"}
                map={textures.rug}
                roughness={0.94}
              />
            </mesh>
          ))}

          {/* Selection Ring safely elevated above runner top (`y = 0.024`) */}
          <SelectionRing
            radiusX={1.6}
            radiusZ={0.5}
            y={0.024}
            isSelected={hRunner.isSelected}
            isHovered={hRunner.isHovered}
          />
        </group>
      )}

      {/* 9. Realistic Multi-Stem Potted Olive / Herb Tree (`plant_corner`) using `leafCardTexture()` */}
      {showPlant && (
        <group
          name="slot__plant_corner"
          position={[-2.24, 0, 1.48]}
          {...bindTarget("slot", "plant_corner")}
        >
          {/* Grounding AO Shadow Decal */}
          <ContactShadowDecal width={0.68} depth={0.68} texture={textures.shadowDecal} opacity={0.78} />

          {/* Sculpted Ribbed Limestone/Ceramic Planter (`LatheGeometry`) */}
          <mesh geometry={PLANTER_LATHE_GEO} position={[0, 0.005, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={planterColor}
              map={textures.fluted}
              roughness={0.62}
              emissive={hPlant.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hPlant.isSelected ? 0.16 : hPlant.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Organic Soil Bed */}
          <mesh position={[0, 0.435, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.195, 22]} />
            <meshStandardMaterial color="#3A2D23" roughness={0.96} />
          </mesh>

          {/* 3 Curved Branching Woody Olive Stems (`TubeGeometry`) */}
          <mesh geometry={OLIVE_STEM_A_GEO} castShadow>
            <meshStandardMaterial color="#5D4837" roughness={0.86} />
          </mesh>
          <mesh geometry={OLIVE_STEM_B_GEO} castShadow>
            <meshStandardMaterial color="#574333" roughness={0.86} />
          </mesh>
          <mesh geometry={OLIVE_STEM_C_GEO} castShadow>
            <meshStandardMaterial color="#624D3B" roughness={0.86} />
          </mesh>

          {/* Alpha-Cutout Botanical Foliage Canopy (`alphaTest={0.45}`) */}
          {textures.leafCard &&
            FOLIAGE_CARDS.map((card, idx) => (
              <mesh
                key={idx}
                geometry={LEAF_CARD_GEO}
                position={[card.pos[0], card.pos[1], card.pos[2]]}
                rotation={[card.rot[0], card.rot[1], card.rot[2]]}
                scale={card.scale}
                castShadow
              >
                <meshStandardMaterial
                  map={textures.leafCard}
                  color={card.tint}
                  alphaTest={0.45}
                  roughness={0.78}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}

          <SelectionRing
            radiusX={0.36}
            radiusZ={0.36}
            isSelected={hPlant.isSelected}
            isHovered={hPlant.isHovered}
          />
        </group>
      )}
    </group>
  );
}
