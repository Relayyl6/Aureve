"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import type { DesignState } from "@/lib/configurator/schema";
import { useCustomArtUrl } from "@/lib/design-session";
import { LIVING_01_DIMENSIONS } from "@/lib/rooms/living-01";
import {
  BRASS_HEX,
  DARK_BRONZE_HEX,
  GOLD_ACCENT_HEX,
  brushedMetalTexture,
  createRoundedBoxGeometry,
  getHighlightState,
  getLightingMood,
  getProceduralTexture,
  leafCardTexture,
  resolveGeometryStyle,
  resolveSurfaceMaterial,
  resolveVariantColor,
  softShadowDecalTexture,
  useCustomArtTexture,
  type RoomSceneProps,
  type RoomTarget,
} from "./ProceduralMaterials";
import {
  getKilimRugTexture,
  getMonochromePhotoTexture,
  getNeroMarbleTexture,
  getThemeArtworkTexture,
} from "./ThemeArtworkTextures";
import { ThemeSetDressing } from "./ThemeSetDressing";

export type { RoomSceneProps };

const ROOM_W = LIVING_01_DIMENSIONS.widthM; // 5.4 m
const ROOM_D = LIVING_01_DIMENSIONS.depthM; // 4.2 m
const ROOM_H = LIVING_01_DIMENSIONS.heightM; // 2.9 m
const SKIRT_H = LIVING_01_DIMENSIONS.skirtingHeightM; // 0.11 m

// Shared cached architectural geometries (allocated once, reused cleanly with zero render churn)
const SELECTION_RING_GEO = new THREE.RingGeometry(0.92, 1.0, 48);
const SHADOW_DECAL_GEO = new THREE.PlaneGeometry(1, 1);
const LEAF_CARD_GEO = new THREE.PlaneGeometry(0.38, 0.44);

// Japandi oversized ribbed rice-paper washi lantern pendant geometries (cached once)
const WASHI_SPHERE_GEO = new THREE.SphereGeometry(0.34, 36, 28);
const WASHI_CORE_GEO = new THREE.SphereGeometry(0.068, 16, 16);
const WASHI_COLLAR_GEO = new THREE.CylinderGeometry(0.088, 0.088, 0.022, 24);
const WASHI_CORD_GEO = new THREE.CylinderGeometry(0.0045, 0.0045, 0.46, 10);
const WASHI_RIBS: ReadonlyArray<{ y: number; geo: THREE.TorusGeometry }> = [
  -0.78, -0.52, -0.26, 0, 0.26, 0.52, 0.78,
].map((t) => ({
  y: t * 0.34 * 0.72,
  geo: new THREE.TorusGeometry(0.34 * Math.sqrt(1 - t * t) + 0.002, 0.0032, 8, 48),
}));

// Themes that install their own bespoke back-wall hero composition (suppress overlapping defaults)
const HIDE_TV_THEMES = new Set<string>([
  "sports",
  "anime",
  "oak-heritage",
  "lifestyle-music",
  "lifestyle-film",
  "lifestyle-travel",
  "lifestyle-art",
  "contemporary-luxury",
  "bespoke",
]);
const HIDE_BOOKSHELF_THEMES = new Set<string>([
  "anime",
  "sports",
  "contemporary-luxury",
  "lifestyle-music",
  "lifestyle-film",
  "lifestyle-travel",
]);
const HIDE_MIRROR_THEMES = new Set<string>([
  "sports",
  "anime",
  "lifestyle-film",
  "lifestyle-travel",
  "lifestyle-art",
  "contemporary-luxury",
  "bespoke",
  "lifestyle-music",
  "oak-heritage",
]);
const HIDE_MEDIA_THEMES = new Set<string>([
  "anime",
  "lifestyle-travel",
  "contemporary-luxury",
]);
const HIDE_SOUNDBAR_THEMES = new Set<string>([
  "anime",
  "lifestyle-travel",
  "contemporary-luxury",
  "lifestyle-music",
  "oak-heritage",
  "sports",
]);
const HIDE_DEFAULT_PILASTERS_THEMES = new Set<string>([
  "sports",
  "anime",
  "oak-heritage",
  "lifestyle-music",
  "lifestyle-film",
  "lifestyle-travel",
  "lifestyle-art",
  "japandi",
  "contemporary-luxury",
  "bespoke",
]);
const DARK_FRAME_THEMES = new Set<string>(["bespoke", "anime", "lifestyle-film"]);
const WOOD_FRAME_THEMES = new Set<string>([
  "oak-heritage",
  "japandi",
  "lifestyle-music",
  "lifestyle-art",
]);

function createPlanterLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.175, 0.06),
    new THREE.Vector2(0.205, 0.18),
    new THREE.Vector2(0.215, 0.32),
    new THREE.Vector2(0.202, 0.42),
    new THREE.Vector2(0.185, 0.44),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createSideTablePedestalGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.18, 0.0),
    new THREE.Vector2(0.17, 0.04),
    new THREE.Vector2(0.11, 0.16),
    new THREE.Vector2(0.095, 0.27),
    new THREE.Vector2(0.125, 0.39),
    new THREE.Vector2(0.215, 0.49),
    new THREE.Vector2(0.225, 0.53),
    new THREE.Vector2(0.21, 0.54),
    new THREE.Vector2(0.01, 0.54),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createLampBaseLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.112, 0.07),
    new THREE.Vector2(0.116, 0.15),
    new THREE.Vector2(0.082, 0.23),
    new THREE.Vector2(0.042, 0.28),
    new THREE.Vector2(0.036, 0.31),
  ];
  return new THREE.LatheGeometry(points, 24);
}

function createVaseLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.088, 0.07),
    new THREE.Vector2(0.082, 0.14),
    new THREE.Vector2(0.044, 0.2),
    new THREE.Vector2(0.048, 0.24),
  ];
  return new THREE.LatheGeometry(points, 22);
}

function createBowlLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.118, 0.035),
    new THREE.Vector2(0.128, 0.072),
    new THREE.Vector2(0.116, 0.076),
    new THREE.Vector2(0.095, 0.038),
    new THREE.Vector2(0.01, 0.022),
  ];
  return new THREE.LatheGeometry(points, 24);
}

function createFloorLampArchGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, 0),
    new THREE.Vector3(0, 1.38, 0.02),
    new THREE.Vector3(0, 1.76, 0.14),
    new THREE.Vector3(0, 1.88, 0.38),
    new THREE.Vector3(0, 1.78, 0.62),
    new THREE.Vector3(0, 1.62, 0.7),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.012, 12, false);
}

const PLANTER_LATHE_GEO = createPlanterLatheGeometry();
const SIDE_TABLE_LATHE_GEO = createSideTablePedestalGeometry();
const LAMP_BASE_LATHE_GEO = createLampBaseLatheGeometry();
const VASE_LATHE_GEO = createVaseLatheGeometry();
const BOWL_LATHE_GEO = createBowlLatheGeometry();
const FLOOR_LAMP_ARCH_GEO = createFloorLampArchGeometry();

// Pre-computed botanical leaf card placements (26 crossed/angled sprig planes for lush canopy)
const FOLIAGE_CARDS: ReadonlyArray<{
  pos: readonly [number, number, number];
  rot: readonly [number, number, number];
  scale: number;
  tint: string;
}> = [
  { pos: [0.02, 1.16, 0.02], rot: [0.18, 0.1, 0.12], scale: 1.05, tint: "#556B45" },
  { pos: [-0.04, 1.18, -0.02], rot: [-0.15, 1.65, -0.1], scale: 1.02, tint: "#4D6240" },
  { pos: [0.16, 1.24, 0.12], rot: [0.28, 0.65, -0.22], scale: 1.08, tint: "#637951" },
  { pos: [0.18, 1.26, 0.1], rot: [-0.22, 2.2, 0.18], scale: 0.98, tint: "#5A6F49" },
  { pos: [-0.16, 1.22, 0.12], rot: [0.22, -0.78, 0.25], scale: 1.04, tint: "#4B603E" },
  { pos: [-0.15, 1.24, 0.09], rot: [-0.25, 0.88, -0.2], scale: 0.96, tint: "#60754E" },
  { pos: [-0.14, 1.28, -0.14], rot: [-0.28, 2.45, 0.22], scale: 1.06, tint: "#516643" },
  { pos: [-0.12, 1.3, -0.12], rot: [0.22, 0.95, -0.18], scale: 0.95, tint: "#687E56" },
  { pos: [0.14, 1.3, -0.14], rot: [-0.26, -2.35, -0.24], scale: 1.05, tint: "#586E47" },
  { pos: [0.16, 1.32, -0.11], rot: [0.24, -0.75, 0.19], scale: 0.94, tint: "#6D825A" },
  { pos: [0.0, 1.42, 0.16], rot: [0.32, 0.08, 0.06], scale: 1.0, tint: "#5D734C" },
  { pos: [0.02, 1.44, 0.14], rot: [-0.18, 1.58, -0.12], scale: 0.92, tint: "#6E845C" },
  { pos: [0.0, 1.44, -0.16], rot: [-0.32, 3.05, -0.08], scale: 1.02, tint: "#4E6340" },
  { pos: [-0.03, 1.46, -0.14], rot: [0.2, 1.48, 0.14], scale: 0.94, tint: "#627850" },
  { pos: [0.22, 1.46, 0.0], rot: [0.16, 1.52, -0.32], scale: 0.96, tint: "#697F56" },
  { pos: [0.2, 1.48, 0.02], rot: [-0.22, 0.05, 0.28], scale: 0.9, tint: "#546A44" },
  { pos: [-0.22, 1.44, -0.02], rot: [-0.14, -1.55, 0.3], scale: 0.98, tint: "#506542" },
  { pos: [-0.2, 1.46, 0.02], rot: [0.22, 0.12, -0.26], scale: 0.92, tint: "#667C54" },
  { pos: [0.09, 1.58, 0.09], rot: [0.22, 0.72, -0.16], scale: 0.92, tint: "#6E845C" },
  { pos: [0.08, 1.6, 0.07], rot: [-0.18, 2.28, 0.15], scale: 0.88, tint: "#5B714A" },
  { pos: [-0.1, 1.56, 0.08], rot: [0.2, -0.82, 0.18], scale: 0.9, tint: "#627850" },
  { pos: [-0.08, 1.58, -0.09], rot: [-0.22, 2.38, 0.16], scale: 0.9, tint: "#556B45" },
  { pos: [0.09, 1.6, -0.08], rot: [-0.2, -2.25, -0.18], scale: 0.86, tint: "#71875E" },
  { pos: [0.0, 1.7, 0.01], rot: [0.1, 0.35, -0.08], scale: 0.84, tint: "#728960" },
  { pos: [-0.01, 1.72, -0.01], rot: [-0.12, 1.92, 0.1], scale: 0.82, tint: "#637951" },
  { pos: [0.04, 1.66, -0.02], rot: [0.14, 1.15, -0.12], scale: 0.8, tint: "#6C8259" },
];

// Downlight grid coordinates across the 5.4m x 4.2m ceiling
const DOWNLIGHT_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-1.75, -1.25],
  [0.0, -1.25],
  [1.75, -1.25],
  [-1.75, 1.25],
  [0.0, 1.25],
  [1.75, 1.25],
];

function resolveSlotEntry(
  slots: DesignState["slots"],
  primaryId: string,
  aliasId?: string,
): { activeId: string; slot: DesignState["slots"][string] | undefined } {
  if (primaryId in slots) {
    return { activeId: primaryId, slot: slots[primaryId] };
  }
  if (aliasId && aliasId in slots) {
    return { activeId: aliasId, slot: slots[aliasId] };
  }
  return { activeId: primaryId, slot: undefined };
}

function getAliasedHighlight(
  selectedTarget: RoomTarget | null,
  hoveredTarget: RoomTarget | null,
  primaryId: string,
  aliasId?: string,
) {
  const h1 = getHighlightState(selectedTarget, hoveredTarget, "slot", primaryId);
  if (!aliasId) return h1;
  const h2 = getHighlightState(selectedTarget, hoveredTarget, "slot", aliasId);
  return {
    isSelected: h1.isSelected || h2.isSelected,
    isHovered: h1.isHovered || h2.isHovered,
    isHighlighted: h1.isHighlighted || h2.isHighlighted,
  };
}

/**
 * Persistent gold selection ring that toggles `visible` instead of unmounting/remounting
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
  opacity = 0.85,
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

export function LivingRoomScene({
  state,
  selectedTarget,
  hoveredTarget,
  onSelectTarget,
  onHoverTarget,
}: RoomSceneProps) {
  const customArtUrl = useCustomArtUrl();
  const customArtTex = useCustomArtTexture(customArtUrl);
  const themeId = state.themeId || "neutral";
  const mood = getLightingMood(state.lighting.preset, state.lighting.groups);

  // Surface materials
  const floorMat = resolveSurfaceMaterial(state.surfaces.floor, {
    color: "#C4A47A",
    roughness: 0.52,
    metalness: 0.02,
    textureKind: "oak",
  });
  const wallMainMat = resolveSurfaceMaterial(state.surfaces.wall_main, {
    color: "#F4EEE3",
    roughness: 0.86,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const wallFeatureMat = resolveSurfaceMaterial(state.surfaces.wall_feature, {
    color: "#E6D8BF",
    roughness: 0.78,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const ceilingMat = resolveSurfaceMaterial(state.surfaces.ceiling, {
    color: "#FAF7F2",
    roughness: 0.9,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const skirtingMat = resolveSurfaceMaterial(state.surfaces.skirting, {
    color: "#EFE9DF",
    roughness: 0.62,
    metalness: 0.0,
    textureKind: "plaster",
  });

  // Ceiling geometry variant: `plain` vs `tray + cove`
  const ceilingMatId = (state.surfaces.ceiling?.materialId ?? "").toLowerCase();
  const coveSlot = state.slots.cove;
  const isTrayCeiling =
    ceilingMatId.includes("tray") ||
    ceilingMatId.includes("cove") ||
    ceilingMatId.includes("coffer") ||
    ceilingMatId.includes("pop") ||
    Boolean(coveSlot?.itemId);

  const coveColor = resolveVariantColor(coveSlot?.variantId, "#FFDFAA");

  const textures = useMemo(
    () => ({
      floor: getProceduralTexture(floorMat.textureKind, 4, 3),
      wallMain: getProceduralTexture(wallMainMat.textureKind, 3, 2),
      wallFeature: getProceduralTexture(wallFeatureMat.textureKind, 4, 2),
      ceiling: getProceduralTexture(ceilingMat.textureKind, 3, 3),
      skirting: getProceduralTexture(skirtingMat.textureKind, 4, 1),
      rug: getProceduralTexture("rug", 5, 4),
      marble: getProceduralTexture("marble", 2, 2),
      travertine: getProceduralTexture("travertine", 2, 2),
      fluted: getProceduralTexture("fluted", 6, 1),
      oak: getProceduralTexture("oak", 2, 2),
      boucle: getProceduralTexture("boucle", 4, 4),
      plaster: getProceduralTexture("plaster", 2, 2),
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

  // Cached rounded-box geometries for sculpted furniture & architectural fixtures
  const geos = useMemo(
    () => ({
      // Sofa Style 0 (Curved Bouclé)
      sofaPlinth0: createRoundedBoxGeometry(2.08, 0.12, 0.82, 0.025, 2),
      sofaSeat0: createRoundedBoxGeometry(1.48, 0.25, 0.9, 0.065, 3),
      sofaBack0: createRoundedBoxGeometry(1.48, 0.42, 0.26, 0.07, 3),
      sofaSideBack0: createRoundedBoxGeometry(0.68, 0.38, 0.24, 0.065, 3),
      // Sofa Style 1 (Modular L-Sectional)
      sofaBase1: createRoundedBoxGeometry(2.34, 0.16, 0.92, 0.03, 2),
      sofaChaiseBase1: createRoundedBoxGeometry(0.84, 0.16, 0.78, 0.03, 2),
      sofaSeatCush1: createRoundedBoxGeometry(0.72, 0.19, 0.82, 0.055, 3),
      sofaChaiseCush1: createRoundedBoxGeometry(0.76, 0.19, 1.48, 0.055, 3),
      sofaBackFrame1: createRoundedBoxGeometry(2.34, 0.52, 0.18, 0.04, 2),
      sofaArm1: createRoundedBoxGeometry(0.18, 0.42, 0.9, 0.045, 3),
      sofaBackCush1: createRoundedBoxGeometry(0.68, 0.36, 0.17, 0.055, 3),
      // Sofa Style 2 (Channel-Tufted Velvet)
      sofaBase2: createRoundedBoxGeometry(2.22, 0.16, 0.88, 0.03, 2),
      sofaBenchCush2: createRoundedBoxGeometry(0.95, 0.17, 0.78, 0.05, 3),
      sofaArm2: createRoundedBoxGeometry(0.18, 0.36, 0.84, 0.045, 3),
      // Scatter Cushions & Throw
      scatterPillow: createRoundedBoxGeometry(0.38, 0.36, 0.13, 0.052, 3),
      lumbarPillow: createRoundedBoxGeometry(0.46, 0.24, 0.12, 0.048, 3),
      throwTop: createRoundedBoxGeometry(0.46, 0.045, 0.68, 0.02, 2),
      throwDrop: createRoundedBoxGeometry(0.46, 0.38, 0.045, 0.02, 2),
      // Coffee Tables
      tablePlinthBase: createRoundedBoxGeometry(0.96, 0.1, 0.52, 0.018, 2),
      tablePlinthTop: createRoundedBoxGeometry(1.22, 0.26, 0.68, 0.032, 3),
      tableOakTop: createRoundedBoxGeometry(1.24, 0.05, 0.68, 0.018, 2),
      tableOakShelf: createRoundedBoxGeometry(1.12, 0.032, 0.56, 0.012, 2),
      bookLarge: createRoundedBoxGeometry(0.3, 0.036, 0.23, 0.006, 2),
      bookSmall: createRoundedBoxGeometry(0.24, 0.026, 0.19, 0.005, 2),
      // Media Unit & TV & Soundbar
      mediaBody: createRoundedBoxGeometry(1.82, 0.38, 0.44, 0.016, 2),
      mediaTop: createRoundedBoxGeometry(1.86, 0.032, 0.47, 0.01, 2),
      soundbar: createRoundedBoxGeometry(0.94, 0.068, 0.095, 0.018, 2),
      tvFrame: createRoundedBoxGeometry(1.26, 0.73, 0.032, 0.008, 2),
      // Accent Chair Lumbar
      chairLumbar: createRoundedBoxGeometry(0.36, 0.2, 0.1, 0.04, 3),
      // Split A/C Unit
      acUnit: createRoundedBoxGeometry(0.92, 0.24, 0.19, 0.036, 3),
      // Bookshelf Frame
      bookshelfSide: createRoundedBoxGeometry(0.036, 1.96, 0.32, 0.008, 2),
      bookshelfShelf: createRoundedBoxGeometry(0.8, 0.028, 0.3, 0.006, 2),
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

  // Resolve slots (supporting both canonical LIVING_01_ROOM_PACK IDs and legacy aliases seamlessly)
  const sofaRes = resolveSlotEntry(state.slots, "sofa_main");
  const showSofa = sofaRes.slot?.itemId !== null;
  const sofaStyle = resolveGeometryStyle(sofaRes.slot?.itemId, [
    ["curved", "boucle", "crescent", "0002"],
    ["sectional", "modular", "l-shape", "chaise"],
    ["tufted", "velvet", "chester"],
  ]);
  const sofaColor = resolveVariantColor(
    sofaRes.slot?.variantId,
    sofaStyle === 2 ? "#5C1B2C" : sofaStyle === 1 ? "#D5C8B8" : "#EFE8DC",
  );

  const cushionsRes = resolveSlotEntry(state.slots, "cushions_sofa");
  const showCushions = cushionsRes.slot?.itemId !== null;
  const cushionPrimaryColor = resolveVariantColor(cushionsRes.slot?.variantId, "#8E5B45");

  const throwRes = resolveSlotEntry(state.slots, "throw_sofa");
  const showThrow = throwRes.slot?.itemId !== null;
  const throwColor = resolveVariantColor(throwRes.slot?.variantId, "#DDD3C2");

  const tableRes = resolveSlotEntry(state.slots, "coffee_table");
  const showTable = tableRes.slot?.itemId !== null;
  const tableStyle = resolveGeometryStyle(tableRes.slot?.itemId, [
    ["marble", "plinth", "block", "0042"],
    ["travertine", "oval", "walnut", "drum", "round"],
    ["oak", "slat", "wood", "timber", "nesting"],
  ]);
  const tableColor = resolveVariantColor(
    tableRes.slot?.variantId,
    tableStyle === 2 ? "#B58D60" : tableStyle === 1 ? "#DFD3BF" : "#E5DAC8",
  );

  const rugRes = resolveSlotEntry(state.slots, "rug", "rug_main");
  const showRug = rugRes.slot?.itemId !== null;
  const rugColor = resolveVariantColor(rugRes.slot?.variantId, "#E3D8C6");

  const chairRes = resolveSlotEntry(state.slots, "chair_a", "accent_chair");
  const showChair = chairRes.slot?.itemId !== null;
  const chairColor = resolveVariantColor(chairRes.slot?.variantId, "#C2A68C");

  const sideRes = resolveSlotEntry(state.slots, "side_a");
  const showSideTable = sideRes.slot?.itemId !== null;
  const sideTableColor = resolveVariantColor(sideRes.slot?.variantId, "#DFD3BF");

  const tableLampRes = resolveSlotEntry(state.slots, "lamp_table");
  const showTableLamp = tableLampRes.slot?.itemId !== null && showSideTable;
  const tableLampColor = resolveVariantColor(tableLampRes.slot?.variantId, "#D8CEBE");

  const mediaRes = resolveSlotEntry(state.slots, "media_unit", "sideboard_tv");
  const showMedia = mediaRes.slot?.itemId !== null;
  const mediaColor = resolveVariantColor(mediaRes.slot?.variantId, "#6B4E37");

  const tvRes = resolveSlotEntry(state.slots, "tv");
  const showTv = tvRes.slot?.itemId !== null;
  const tvFrameColor = resolveVariantColor(tvRes.slot?.variantId, DARK_BRONZE_HEX);

  const soundbarRes = resolveSlotEntry(state.slots, "soundbar");
  const showSoundbar = soundbarRes.slot?.itemId !== null && showMedia;
  const soundbarColor = resolveVariantColor(soundbarRes.slot?.variantId, "#2C2927");

  const floorLampRes = resolveSlotEntry(state.slots, "lamp_floor", "floor_lamp");
  const showFloorLamp = floorLampRes.slot?.itemId !== null;
  const floorLampColor = resolveVariantColor(floorLampRes.slot?.variantId, BRASS_HEX);

  const pendantRes = resolveSlotEntry(state.slots, "pendant", "pendant_main");
  const showPendant = pendantRes.slot?.itemId !== null;
  const pendantStyle = resolveGeometryStyle(pendantRes.slot?.itemId, [
    ["globe", "opal", "alabaster", "cluster", "0345"],
    ["linen", "drum", "lantern"],
    ["brass", "ring", "halo", "linear"],
  ]);
  const pendantColor = resolveVariantColor(
    pendantRes.slot?.variantId,
    pendantStyle === 1 ? "#E8DDCC" : BRASS_HEX,
  );

  const artRes = resolveSlotEntry(state.slots, "art_main", "wall_art_main");
  const showArt = artRes.slot?.itemId !== null;
  const artStyle = resolveGeometryStyle(artRes.slot?.itemId, [
    ["plaster", "abstract", "canvas"],
    ["ochre", "triptych", "gallery"],
    ["botanical", "ink", "mirror"],
  ]);
  const artColor = resolveVariantColor(artRes.slot?.variantId, "#E3D8C8");

  const plantRes = resolveSlotEntry(state.slots, "plant_a", "plant_corner");
  const showPlant = plantRes.slot?.itemId !== null;
  const planterColor = resolveVariantColor(plantRes.slot?.variantId, "#DDD4C6");

  const sheerRes = resolveSlotEntry(state.slots, "curtain_sheer");
  const drapeRes = resolveSlotEntry(state.slots, "curtain_drape", "curtains");
  const rodRes = resolveSlotEntry(state.slots, "curtain_rod");
  const showSheers = sheerRes.slot?.itemId !== null;
  const showDrapes = drapeRes.slot?.itemId !== null;
  const showCurtainRod = rodRes.slot?.itemId !== null && (showSheers || showDrapes);
  const sheerColor = resolveVariantColor(sheerRes.slot?.variantId, "#F7F3EC");
  const drapeColor = resolveVariantColor(drapeRes.slot?.variantId, "#D6C8B4");
  const rodColor = resolveVariantColor(rodRes.slot?.variantId, BRASS_HEX);

  const doorRes = resolveSlotEntry(state.slots, "door");
  const doorColor = resolveVariantColor(doorRes.slot?.variantId, "#B9956B");

  const windowFramesRes = resolveSlotEntry(state.slots, "window_frames");
  const windowFrameColor = resolveVariantColor(windowFramesRes.slot?.variantId, DARK_BRONZE_HEX);

  const acRes = resolveSlotEntry(state.slots, "ac");
  const showAc = acRes.slot?.itemId !== null;
  const acColor = resolveVariantColor(acRes.slot?.variantId, "#F2EDE4");

  const downlightsRes = resolveSlotEntry(state.slots, "downlights");
  const showDownlights = downlightsRes.slot?.itemId !== null;
  const downlightTrimColor = resolveVariantColor(downlightsRes.slot?.variantId, "#EAE4DA");

  const decorRes = resolveSlotEntry(state.slots, "decor_coffee");
  const showDecorCoffee = decorRes.slot?.itemId !== null;
  const decorColor = resolveVariantColor(decorRes.slot?.variantId, "#D8CFC0");

  const scentRes = resolveSlotEntry(state.slots, "scent");
  const showScent = scentRes.slot?.itemId !== null;
  const scentColor = resolveVariantColor(scentRes.slot?.variantId, "#EAE2D4");

  // Optional showcase slots: shown whenever present in state OR actively selected/hovered
  const bookshelfRes = resolveSlotEntry(state.slots, "bookshelf");
  const hBookshelf = getAliasedHighlight(selectedTarget, hoveredTarget, "bookshelf");
  const bookshelfColor = resolveVariantColor(bookshelfRes.slot?.variantId, "#D8CEBE");

  const mirrorRes = resolveSlotEntry(state.slots, "mirror");
  const hMirror = getAliasedHighlight(selectedTarget, hoveredTarget, "mirror");
  const mirrorColor = resolveVariantColor(mirrorRes.slot?.variantId, BRASS_HEX);

  const footrestRes = resolveSlotEntry(state.slots, "footrest");
  const hFootrest = getAliasedHighlight(selectedTarget, hoveredTarget, "footrest");
  const showFootrest = Boolean(footrestRes.slot?.itemId) || hFootrest.isHighlighted;
  const footrestColor = resolveVariantColor(footrestRes.slot?.variantId, "#E5DDD0");

  // Surface highlights
  const hFloor = getHighlightState(selectedTarget, hoveredTarget, "surface", "floor");
  const hWallMain = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_main");
  const hWallFeature = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_feature");
  const hCeiling = getHighlightState(selectedTarget, hoveredTarget, "surface", "ceiling");
  const hSkirting = getHighlightState(selectedTarget, hoveredTarget, "surface", "skirting");

  // Slot highlights
  const hSofa = getAliasedHighlight(selectedTarget, hoveredTarget, "sofa_main");
  const hCushions = getAliasedHighlight(selectedTarget, hoveredTarget, "cushions_sofa");
  const hThrow = getAliasedHighlight(selectedTarget, hoveredTarget, "throw_sofa");
  const hTable = getAliasedHighlight(selectedTarget, hoveredTarget, "coffee_table");
  const hRug = getAliasedHighlight(selectedTarget, hoveredTarget, "rug", "rug_main");
  const hChair = getAliasedHighlight(selectedTarget, hoveredTarget, "chair_a", "accent_chair");
  const hSideTable = getAliasedHighlight(selectedTarget, hoveredTarget, "side_a");
  const hTableLamp = getAliasedHighlight(selectedTarget, hoveredTarget, "lamp_table");
  const hMedia = getAliasedHighlight(selectedTarget, hoveredTarget, "media_unit", "sideboard_tv");
  const hTv = getAliasedHighlight(selectedTarget, hoveredTarget, "tv");
  const hSoundbar = getAliasedHighlight(selectedTarget, hoveredTarget, "soundbar");
  const hFloorLamp = getAliasedHighlight(selectedTarget, hoveredTarget, "lamp_floor", "floor_lamp");
  const hPendant = getAliasedHighlight(selectedTarget, hoveredTarget, "pendant", "pendant_main");
  const hArt = getAliasedHighlight(selectedTarget, hoveredTarget, "art_main", "wall_art_main");
  const hPlant = getAliasedHighlight(selectedTarget, hoveredTarget, "plant_a", "plant_corner");
  const hSheers = getAliasedHighlight(selectedTarget, hoveredTarget, "curtain_sheer");
  const hDrapes = getAliasedHighlight(selectedTarget, hoveredTarget, "curtain_drape", "curtains");
  const hRod = getAliasedHighlight(selectedTarget, hoveredTarget, "curtain_rod");
  const hDoor = getAliasedHighlight(selectedTarget, hoveredTarget, "door");
  const hWinFrames = getAliasedHighlight(selectedTarget, hoveredTarget, "window_frames");
  const hAc = getAliasedHighlight(selectedTarget, hoveredTarget, "ac");
  const hDownlights = getAliasedHighlight(selectedTarget, hoveredTarget, "downlights");
  const hCove = getAliasedHighlight(selectedTarget, hoveredTarget, "cove");
  const hDecor = getAliasedHighlight(selectedTarget, hoveredTarget, "decor_coffee");
  const hScent = getAliasedHighlight(selectedTarget, hoveredTarget, "scent");

  const isFeatureFluted = wallFeatureMat.textureKind === "fluted";
  const downlightY = isTrayCeiling ? ROOM_H - 0.146 : ROOM_H - 0.006;

  // Theme-matched bespoke procedural textures (cached via useMemo)
  const themeArtTex = useMemo(
    () => getThemeArtworkTexture(themeId, sofaColor),
    [themeId, sofaColor],
  );
  const neroMarbleTex = useMemo(
    () => (themeId === "contemporary-luxury" ? getNeroMarbleTexture() : null),
    [themeId],
  );
  const kilimRugTex = useMemo(
    () => (themeId === "lifestyle-travel" ? getKilimRugTexture() : null),
    [themeId],
  );
  const bespokeLeftPhotos = useMemo(
    () =>
      themeId === "bespoke"
        ? ([0, 1, 2] as const).map((i) => getMonochromePhotoTexture(i))
        : null,
    [themeId],
  );

  // Smart non-overlapping back-wall visibility (always reveals if user explicitly selects/hovers)
  const renderMedia = showMedia && (!HIDE_MEDIA_THEMES.has(themeId) || hMedia.isHighlighted);
  const renderTv = showTv && (!HIDE_TV_THEMES.has(themeId) || hTv.isHighlighted);
  const renderSoundbar =
    showSoundbar && renderMedia && (!HIDE_SOUNDBAR_THEMES.has(themeId) || hSoundbar.isHighlighted);
  const renderBookshelf =
    (Boolean(bookshelfRes.slot?.itemId) && !HIDE_BOOKSHELF_THEMES.has(themeId)) ||
    hBookshelf.isHighlighted;
  const renderMirror =
    (Boolean(mirrorRes.slot?.itemId) && !HIDE_MIRROR_THEMES.has(themeId)) ||
    hMirror.isHighlighted;
  const showDefaultPilasters = !HIDE_DEFAULT_PILASTERS_THEMES.has(themeId);
  const isNeroMarbleFeature = themeId === "contemporary-luxury" && Boolean(neroMarbleTex);
  const isKilimRug = themeId === "lifestyle-travel" && Boolean(kilimRugTex);
  const isDarkArtFrame = DARK_FRAME_THEMES.has(themeId);
  const isWoodArtFrame = WOOD_FRAME_THEMES.has(themeId);
  const coffeeTableTopY = tableStyle === 0 ? 0.365 : 0.408;

  return (
    <group name="room__living-01">
      {/* ==================== ARCHITECTURAL SHELL (5.4m × 4.2m × 2.9m) ==================== */}

      {/* Floor (y = 0) */}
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

      {/* Media Feature Wall (`surf__wall_feature`) on Back Wall right/center (x = -1.35..+2.70, z = -2.1) */}
      <group name="surf__wall_feature" {...bindTarget("surface", "wall_feature")}>
        <mesh position={[0.675, ROOM_H / 2, -ROOM_D / 2]} receiveShadow>
          <planeGeometry args={[4.05, ROOM_H]} />
          <meshStandardMaterial
            color={isNeroMarbleFeature ? wallMainMat.color : wallFeatureMat.color}
            map={isNeroMarbleFeature ? textures.wallMain : textures.wallFeature}
            roughness={isNeroMarbleFeature ? wallMainMat.roughness : wallFeatureMat.roughness}
            metalness={isNeroMarbleFeature ? wallMainMat.metalness : wallFeatureMat.metalness}
            emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallFeature.isSelected ? 0.12 : hWallFeature.isHovered ? 0.06 : 0}
          />
        </mesh>
        {/* Contemporary Luxury Nero Marquina Black Marble Center Feature Slab (x = -0.68..+1.52) */}
        {isNeroMarbleFeature && neroMarbleTex && (
          <mesh position={[0.42, ROOM_H / 2, -ROOM_D / 2 + 0.009]} receiveShadow>
            <planeGeometry args={[2.2, ROOM_H]} />
            <meshStandardMaterial
              color="#FFFFFF"
              map={neroMarbleTex}
              roughness={0.22}
              metalness={0.06}
              emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hWallFeature.isSelected ? 0.12 : hWallFeature.isHovered ? 0.06 : 0}
            />
          </mesh>
        )}
        {/* Subtle vertical architectural shadow-joint pilasters framing the media zone (neutral only) */}
        {showDefaultPilasters &&
          [-0.68, 1.52].map((px) => (
            <mesh key={px} position={[px, ROOM_H / 2, -ROOM_D / 2 + 0.022]} castShadow receiveShadow>
              <boxGeometry args={[0.04, ROOM_H - 0.24, 0.032]} />
              <meshStandardMaterial
                color={isFeatureFluted ? BRASS_HEX : wallFeatureMat.color}
                map={isFeatureFluted ? textures.brushedMetal : textures.wallFeature}
                roughness={isFeatureFluted ? 0.34 : 0.78}
                metalness={isFeatureFluted ? 0.78 : 0.02}
              />
            </mesh>
          ))}
      </group>

      {/* Main Perimeter Walls (`surf__wall_main`) */}
      <group name="surf__wall_main" {...bindTarget("surface", "wall_main")}>
        {/* Back-Left Wall Pier (housing the interior door, x = -2.70..-1.35) */}
        <mesh position={[-2.025, ROOM_H / 2, -ROOM_D / 2]} receiveShadow>
          <planeGeometry args={[1.35, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            metalness={wallMainMat.metalness}
            emissive={hWallMain.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallMain.isSelected ? 0.12 : hWallMain.isHovered ? 0.06 : 0}
          />
        </mesh>
        {/* Left Short Wall (x = -2.7) */}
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
        {/* Right Window Wall (x = +2.7) */}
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
        {/* Cutaway Front Wall (z = +2.1, visible only from inside so entry camera is unobstructed) */}
        <mesh position={[0, ROOM_H / 2, ROOM_D / 2]} rotation={[0, Math.PI, 0]} receiveShadow>
          <planeGeometry args={[ROOM_W, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            side={THREE.FrontSide}
          />
        </mesh>
      </group>

      {/* Architectural 11 cm Perimeter Skirting (`surf__skirting`), offset >= 4mm from wall planes */}
      <group name="surf__skirting" {...bindTarget("surface", "skirting")}>
        {/* Back wall right of door (x = -1.54..+2.68) */}
        <mesh position={[0.57, SKIRT_H / 2, -ROOM_D / 2 + 0.016]} receiveShadow>
          <boxGeometry args={[4.22, SKIRT_H, 0.024]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.22 : hSkirting.isHovered ? 0.1 : 0}
          />
        </mesh>
        {/* Back wall far-left corner beside door (x = -2.68..-2.48) */}
        <mesh position={[-2.58, SKIRT_H / 2, -ROOM_D / 2 + 0.016]} receiveShadow>
          <boxGeometry args={[0.2, SKIRT_H, 0.024]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.22 : hSkirting.isHovered ? 0.1 : 0}
          />
        </mesh>
        {/* Left short wall full run */}
        <mesh position={[-ROOM_W / 2 + 0.016, SKIRT_H / 2, 0]} receiveShadow>
          <boxGeometry args={[0.024, SKIRT_H, ROOM_D - 0.06]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.22 : hSkirting.isHovered ? 0.1 : 0}
          />
        </mesh>
        {/* Right window wall piers flanking the 3.0m floor-to-ceiling glazing */}
        <mesh position={[ROOM_W / 2 - 0.016, SKIRT_H / 2, -1.79]} receiveShadow>
          <boxGeometry args={[0.024, SKIRT_H, 0.56]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.22 : hSkirting.isHovered ? 0.1 : 0}
          />
        </mesh>
        <mesh position={[ROOM_W / 2 - 0.016, SKIRT_H / 2, 1.81]} receiveShadow>
          <boxGeometry args={[0.024, SKIRT_H, 0.52]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.22 : hSkirting.isHovered ? 0.1 : 0}
          />
        </mesh>
      </group>

      {/* Ceiling (`surf__ceiling`) — supports `plain` vs `tray + cove` geometry variants */}
      <group name="surf__ceiling" {...bindTarget("surface", "ceiling")}>
        {/* Main upper ceiling plane (y = 2.9m) */}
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

        {isTrayCeiling ? (
          /* Variant B: Recessed POP Tray Ceiling with glowing perimeter Cove LED Strip */
          <group name="ceiling__tray_cove">
            {/* 4 Perimeter Drop Soffits (y = 2.756..2.896, 4mm clear of upper plane) */}
            <mesh position={[0, ROOM_H - 0.074, -ROOM_D / 2 + 0.34]}>
              <boxGeometry args={[ROOM_W - 0.02, 0.14, 0.66]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>
            <mesh position={[0, ROOM_H - 0.074, ROOM_D / 2 - 0.34]}>
              <boxGeometry args={[ROOM_W - 0.02, 0.14, 0.66]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>
            <mesh position={[-ROOM_W / 2 + 0.34, ROOM_H - 0.074, 0]}>
              <boxGeometry args={[0.66, 0.14, ROOM_D - 1.36]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>
            <mesh position={[ROOM_W / 2 - 0.34, ROOM_H - 0.074, 0]}>
              <boxGeometry args={[0.66, 0.14, ROOM_D - 1.36]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>

            {/* Continuous Glowing Cove LED Strip (`slot__cove`) around all 4 tray recesses */}
            <group name="slot__cove" {...bindTarget("slot", "cove")}>
              <mesh position={[0, ROOM_H - 0.042, -ROOM_D / 2 + 0.68]}>
                <boxGeometry args={[ROOM_W - 1.38, 0.022, 0.02]} />
                <meshStandardMaterial
                  color="#FFF4DF"
                  emissive={hCove.isHighlighted ? GOLD_ACCENT_HEX : coveColor}
                  emissiveIntensity={hCove.isSelected ? 1.4 : Math.max(0.18, mood.coveEmissive)}
                />
              </mesh>
              <mesh position={[0, ROOM_H - 0.042, ROOM_D / 2 - 0.68]}>
                <boxGeometry args={[ROOM_W - 1.38, 0.022, 0.02]} />
                <meshStandardMaterial
                  color="#FFF4DF"
                  emissive={hCove.isHighlighted ? GOLD_ACCENT_HEX : coveColor}
                  emissiveIntensity={hCove.isSelected ? 1.4 : Math.max(0.18, mood.coveEmissive)}
                />
              </mesh>
              <mesh position={[-ROOM_W / 2 + 0.68, ROOM_H - 0.042, 0]}>
                <boxGeometry args={[0.02, 0.022, ROOM_D - 1.38]} />
                <meshStandardMaterial
                  color="#FFF4DF"
                  emissive={hCove.isHighlighted ? GOLD_ACCENT_HEX : coveColor}
                  emissiveIntensity={hCove.isSelected ? 1.4 : Math.max(0.18, mood.coveEmissive)}
                />
              </mesh>
              <mesh position={[ROOM_W / 2 - 0.68, ROOM_H - 0.042, 0]}>
                <boxGeometry args={[0.02, 0.022, ROOM_D - 1.38]} />
                <meshStandardMaterial
                  color="#FFF4DF"
                  emissive={hCove.isHighlighted ? GOLD_ACCENT_HEX : coveColor}
                  emissiveIntensity={hCove.isSelected ? 1.4 : Math.max(0.18, mood.coveEmissive)}
                />
              </mesh>
            </group>
          </group>
        ) : (
          /* Variant A: Clean Plain Plaster Ceiling with subtle architectural shadow-gap perimeter trim */
          <group name="ceiling__plain_trim">
            <mesh position={[0, ROOM_H - 0.02, -ROOM_D / 2 + 0.025]}>
              <boxGeometry args={[ROOM_W - 0.04, 0.032, 0.032]} />
              <meshStandardMaterial color={ceilingMat.color} roughness={0.86} />
            </mesh>
            <mesh position={[-ROOM_W / 2 + 0.025, ROOM_H - 0.02, 0]}>
              <boxGeometry args={[0.032, 0.032, ROOM_D - 0.04]} />
              <meshStandardMaterial color={ceilingMat.color} roughness={0.86} />
            </mesh>
            <mesh position={[ROOM_W / 2 - 0.025, ROOM_H - 0.02, 0]}>
              <boxGeometry args={[0.032, 0.032, ROOM_D - 0.04]} />
              <meshStandardMaterial color={ceilingMat.color} roughness={0.86} />
            </mesh>
          </group>
        )}
      </group>

      {/* Recessed Ceiling Downlight Grid (`slot__downlights`) responding to `ceiling` light group */}
      {showDownlights && (
        <group name="slot__downlights" {...bindTarget("slot", "downlights")}>
          {DOWNLIGHT_COORDS.map(([dx, dz], i) => (
            <group key={i} position={[dx, downlightY, dz]}>
              {/* Outer architectural trim bezel */}
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.042, 0.062, 24]} />
                <meshStandardMaterial
                  color={downlightTrimColor}
                  roughness={0.4}
                  metalness={0.35}
                />
              </mesh>
              {/* Emissive LED lens disc (offset 2mm below bezel) */}
              <mesh position={[0, -0.002, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.042, 24]} />
                <meshStandardMaterial
                  color="#FFF9EE"
                  emissive={hDownlights.isHighlighted ? GOLD_ACCENT_HEX : "#FFE1B0"}
                  emissiveIntensity={hDownlights.isSelected ? 1.6 : mood.ceilingEmissive}
                  roughness={0.2}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* ==================== ARCHITECTURAL OPENINGS & FIXTURES ==================== */}

      {/* Fixed 3.0m Floor-to-Ceiling Window (Right Wall) + 1.2m × 1.4m Casement Window (Left Wall) */}
      <group name="slot__window_frames" {...bindTarget("slot", "window_frames")}>
        {/* 1. Right Wall 3.0m Floor-to-Ceiling Window (x = +2.7, z = +0.02, width 3.0m, y = 0.06..2.44) */}
        <group position={[ROOM_W / 2, 0, 0.02]} rotation={[0, -Math.PI / 2, 0]}>
          {/* Daylight glow backing plane (offset 12mm inside wall) */}
          <mesh position={[0, 1.25, 0.012]}>
            <planeGeometry args={[2.94, 2.34]} />
            <meshStandardMaterial
              color={mood.windowColor}
              emissive={mood.windowColor}
              emissiveIntensity={mood.windowEmissive}
              roughness={0.2}
            />
          </mesh>
          {/* Subtle architectural glass pane (`depthWrite={false}`, offset 28mm) */}
          <mesh position={[0, 1.25, 0.028]}>
            <planeGeometry args={[2.94, 2.34]} />
            <meshStandardMaterial
              color="#EBF2F7"
              transparent
              opacity={0.14}
              roughness={0.08}
              metalness={0.2}
              depthWrite={false}
            />
          </mesh>
          {/* Outer Perimeter Frame (Head, Sill, Left/Right Jambs) */}
          <mesh position={[0, 2.43, 0.036]} castShadow>
            <boxGeometry args={[3.04, 0.055, 0.065]} />
            <meshStandardMaterial
              color={windowFrameColor}
              roughness={0.38}
              metalness={0.48}
              emissive={hWinFrames.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hWinFrames.isSelected ? 0.35 : hWinFrames.isHovered ? 0.16 : 0}
            />
          </mesh>
          <mesh position={[0, 0.065, 0.04]} receiveShadow>
            <boxGeometry args={[3.06, 0.055, 0.08]} />
            <meshStandardMaterial
              color={windowFrameColor}
              roughness={0.38}
              metalness={0.48}
            />
          </mesh>
          {[-1.49, 1.49].map((jx) => (
            <mesh key={jx} position={[jx, 1.25, 0.036]} castShadow>
              <boxGeometry args={[0.055, 2.38, 0.065]} />
              <meshStandardMaterial
                color={windowFrameColor}
                roughness={0.38}
                metalness={0.48}
                emissive={hWinFrames.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hWinFrames.isSelected ? 0.35 : hWinFrames.isHovered ? 0.16 : 0}
              />
            </mesh>
          ))}
          {/* 2 Slim Vertical Mullions + Upper Transom */}
          {[-0.5, 0.5].map((mx) => (
            <mesh key={mx} position={[mx, 1.25, 0.038]} castShadow>
              <boxGeometry args={[0.036, 2.34, 0.048]} />
              <meshStandardMaterial color={windowFrameColor} roughness={0.38} metalness={0.48} />
            </mesh>
          ))}
          <mesh position={[0, 1.98, 0.038]} castShadow>
            <boxGeometry args={[2.94, 0.032, 0.042]} />
            <meshStandardMaterial color={windowFrameColor} roughness={0.38} metalness={0.48} />
          </mesh>
        </group>

        {/* 2. Left Short Wall 1.2m × 1.4m Casement Window (x = -2.7, z = -1.30, y = 0.95..2.35) */}
        <group position={[-ROOM_W / 2, 0, -1.3]} rotation={[0, Math.PI / 2, 0]}>
          {/* Travertine Window Sill */}
          <mesh position={[0, 0.93, 0.055]} castShadow receiveShadow>
            <boxGeometry args={[1.32, 0.044, 0.14]} />
            <meshStandardMaterial color="#E5DACA" map={textures.travertine} roughness={0.38} />
          </mesh>
          {/* Daylight glow backing plane */}
          <mesh position={[0, 1.65, 0.012]}>
            <planeGeometry args={[1.14, 1.34]} />
            <meshStandardMaterial
              color={mood.windowColor}
              emissive={mood.windowColor}
              emissiveIntensity={mood.windowEmissive * 0.92}
              roughness={0.2}
            />
          </mesh>
          {/* Subtle glass pane (`depthWrite={false}`) */}
          <mesh position={[0, 1.65, 0.026]}>
            <planeGeometry args={[1.14, 1.34]} />
            <meshStandardMaterial
              color="#EBF2F7"
              transparent
              opacity={0.14}
              roughness={0.08}
              metalness={0.2}
              depthWrite={false}
            />
          </mesh>
          {/* Outer Casement Frame */}
          <mesh position={[0, 2.34, 0.034]}>
            <boxGeometry args={[1.24, 0.05, 0.06]} />
            <meshStandardMaterial
              color={windowFrameColor}
              roughness={0.38}
              metalness={0.48}
              emissive={hWinFrames.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hWinFrames.isSelected ? 0.35 : hWinFrames.isHovered ? 0.16 : 0}
            />
          </mesh>
          <mesh position={[0, 0.97, 0.034]}>
            <boxGeometry args={[1.24, 0.045, 0.06]} />
            <meshStandardMaterial color={windowFrameColor} roughness={0.38} metalness={0.48} />
          </mesh>
          {[-0.59, 0.59].map((jx) => (
            <mesh key={jx} position={[jx, 1.655, 0.034]}>
              <boxGeometry args={[0.05, 1.4, 0.06]} />
              <meshStandardMaterial color={windowFrameColor} roughness={0.38} metalness={0.48} />
            </mesh>
          ))}
          {/* Center Casement Mullion & Transom */}
          <mesh position={[0, 1.655, 0.036]}>
            <boxGeometry args={[0.034, 1.34, 0.045]} />
            <meshStandardMaterial color={windowFrameColor} roughness={0.38} metalness={0.48} />
          </mesh>
          <mesh position={[0, 1.98, 0.036]}>
            <boxGeometry args={[1.14, 0.028, 0.04]} />
            <meshStandardMaterial color={windowFrameColor} roughness={0.38} metalness={0.48} />
          </mesh>
        </group>
      </group>

      {/* Interior Door (`slot__door`) on Back Wall left of the media wall (x = -2.02, z = -2.075) */}
      <group
        name="slot__door"
        position={[-2.02, 0, -ROOM_D / 2 + 0.025]}
        {...bindTarget("slot", "door")}
      >
        {/* Architectural Architrave Casing */}
        <mesh position={[-0.45, 1.07, 0.015]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 2.14, 0.045]} />
          <meshStandardMaterial color={doorColor} map={textures.oak} roughness={0.55} />
        </mesh>
        <mesh position={[0.45, 1.07, 0.015]} castShadow receiveShadow>
          <boxGeometry args={[0.07, 2.14, 0.045]} />
          <meshStandardMaterial color={doorColor} map={textures.oak} roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.13, 0.015]} castShadow receiveShadow>
          <boxGeometry args={[0.97, 0.07, 0.045]} />
          <meshStandardMaterial color={doorColor} map={textures.oak} roughness={0.55} />
        </mesh>
        {/* Solid Architectural Door Leaf */}
        <mesh position={[0, 1.05, 0.008]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 2.09, 0.036]} />
          <meshStandardMaterial
            color={doorColor}
            map={textures.oak}
            roughness={0.54}
            emissive={hDoor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hDoor.isSelected ? 0.22 : hDoor.isHovered ? 0.1 : 0}
          />
        </mesh>
        {/* Upper & Lower Recessed Panel Mouldings (offset 6mm proud of leaf) */}
        <mesh position={[0, 1.52, 0.03]}>
          <boxGeometry args={[0.6, 0.82, 0.014]} />
          <meshStandardMaterial color={doorColor} map={textures.oak} roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.56, 0.03]}>
          <boxGeometry args={[0.6, 0.72, 0.014]} />
          <meshStandardMaterial color={doorColor} map={textures.oak} roughness={0.62} />
        </mesh>
        {/* Brushed Brass Lever Handle & Rosette */}
        <mesh position={[0.33, 1.0, 0.036]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.012, 18]} />
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0.28, 1.0, 0.068]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.12, 12]} />
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
      </group>

      {/* Sleek Split Air Conditioner (`slot__ac`) mounted high above the 3.0m window wall */}
      {showAc && (
        <group
          name="slot__ac"
          position={[ROOM_W / 2 - 0.105, 2.66, 0.02]}
          rotation={[0, -Math.PI / 2, 0]}
          {...bindTarget("slot", "ac")}
        >
          <mesh geometry={geos.acUnit} castShadow receiveShadow>
            <meshStandardMaterial
              color={acColor}
              roughness={0.42}
              metalness={0.08}
              emissive={hAc.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hAc.isSelected ? 0.25 : hAc.isHovered ? 0.12 : 0}
            />
          </mesh>
          {/* Recessed Horizontal Airflow Louver Vent */}
          <mesh position={[0, -0.065, 0.098]}>
            <boxGeometry args={[0.8, 0.034, 0.01]} />
            <meshStandardMaterial color="#3A3836" roughness={0.65} />
          </mesh>
          {/* Subtle Warm LED Power Indicator */}
          <mesh position={[0.34, 0.04, 0.098]}>
            <boxGeometry args={[0.038, 0.008, 0.006]} />
            <meshStandardMaterial
              color="#EDE8DD"
              emissive="#D9F0D8"
              emissiveIntensity={0.65}
            />
          </mesh>
        </group>
      )}

      {/* ==================== LAYERED WINDOW TREATMENTS ==================== */}

      {/* Curtain Rod (`slot__curtain_rod`) */}
      {showCurtainRod && (
        <group
          name="slot__curtain_rod"
          position={[ROOM_W / 2 - 0.15, 2.46, 0.02]}
          rotation={[0, -Math.PI / 2, 0]}
          {...bindTarget("slot", "curtain_rod")}
        >
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 3.3, 16]} />
            <meshStandardMaterial
              color={rodColor}
              map={textures.brushedMetal}
              metalness={0.84}
              roughness={0.26}
              emissive={hRod.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hRod.isSelected ? 0.45 : hRod.isHovered ? 0.2 : 0}
            />
          </mesh>
          {[-1.67, 1.67].map((fx) => (
            <mesh key={fx} position={[fx, 0, 0]} castShadow>
              <cylinderGeometry args={[0.022, 0.022, 0.045, 16]} />
              <meshStandardMaterial
                color={rodColor}
                map={textures.brushedMetal}
                metalness={0.84}
                roughness={0.26}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Translucent Ripple-Fold Sheer Curtains (`slot__curtain_sheer`) */}
      {showSheers && (
        <group
          name="slot__curtain_sheer"
          position={[ROOM_W / 2 - 0.11, 0, 0.02]}
          rotation={[0, -Math.PI / 2, 0]}
          {...bindTarget("slot", "curtain_sheer")}
        >
          {[-1.12, -0.84, -0.56, -0.28, 0, 0.28, 0.56, 0.84, 1.12].map((sx, idx) => (
            <mesh
              key={sx}
              position={[sx, 1.23, idx % 2 === 0 ? 0.012 : -0.01]}
              receiveShadow
            >
              <cylinderGeometry args={[0.095, 0.105, 2.42, 12, 1, true]} />
              <meshStandardMaterial
                color={sheerColor}
                roughness={0.94}
                transparent
                opacity={0.44}
                depthWrite={false}
                side={THREE.DoubleSide}
                emissive={hSheers.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hSheers.isSelected ? 0.25 : hSheers.isHovered ? 0.12 : 0}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Layered Velvet / Linen Side Drapes (`slot__curtain_drape` / `curtains`) */}
      {showDrapes && (
        <group
          name={`slot__${drapeRes.activeId}`}
          position={[ROOM_W / 2 - 0.19, 0, 0.02]}
          rotation={[0, -Math.PI / 2, 0]}
          {...bindTarget("slot", drapeRes.activeId)}
        >
          {[-1.52, -1.41, -1.3, -1.19, 1.19, 1.3, 1.41, 1.52].map((dx, idx) => (
            <mesh
              key={dx}
              position={[dx, 1.23, idx % 2 === 0 ? 0.02 : -0.016]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.056, 0.072, 2.44, 14]} />
              <meshStandardMaterial
                color={drapeColor}
                map={textures.boucle}
                roughness={0.9}
                emissive={hDrapes.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hDrapes.isSelected ? 0.22 : hDrapes.isHovered ? 0.11 : 0}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== FURNITURE & DECOR SLOTS ==================== */}

      {/* 1. Woven Area Rug (`slot__rug` / `rug_main`) cleanly at y = 0.008 (above floor + AO decals) */}
      {showRug && (
        <group
          name={`slot__${rugRes.activeId}`}
          position={[-0.32, 0.008, 0.28]}
          {...bindTarget("slot", rugRes.activeId)}
        >
          <mesh position={[0, 0.008, 0]} receiveShadow>
            <boxGeometry args={[3.0, 0.016, 2.1]} />
            <meshStandardMaterial
              color={isKilimRug ? "#B87A56" : rugColor}
              map={textures.rug}
              roughness={0.95}
              emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hRug.isSelected ? 0.16 : hRug.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Subtle woven inset pile layer (5mm above rug base, zero coplanar z-fighting) */}
          <mesh position={[0, 0.0185, 0]} receiveShadow>
            <boxGeometry args={isKilimRug ? [2.94, 0.005, 2.04] : [2.82, 0.005, 1.92]} />
            <meshStandardMaterial
              color={isKilimRug ? "#FFFFFF" : rugColor}
              map={isKilimRug && kilimRugTex ? kilimRugTex : textures.boucle}
              roughness={0.95}
              emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hRug.isSelected ? 0.14 : hRug.isHovered ? 0.07 : 0}
            />
          </mesh>
          <SelectionRing
            radiusX={1.6}
            radiusZ={1.16}
            isSelected={hRug.isSelected}
            isHovered={hRug.isHovered}
            y={0.028}
          />
        </group>
      )}

      {/* 2. Hero Sofa (`slot__sofa_main`) — 3 distinct sculpted styles + clickable Cushions & Throw */}
      {showSofa && (
        <group
          name="slot__sofa_main"
          position={[-1.96, 0, 0.35]}
          rotation={[0, Math.PI / 2, 0]}
          {...bindTarget("slot", "sofa_main")}
        >
          <ContactShadowDecal
            width={2.65}
            depth={sofaStyle === 1 ? 1.85 : 1.3}
            z={sofaStyle === 1 ? 0.25 : 0.04}
            texture={textures.shadowDecal}
            opacity={0.78}
          />

          {sofaStyle === 0 && (
            /* Style 0: Curved Bouclé Sculptural Sofa with rounded bolster arms */
            <group>
              {/* Recessed Smoked Walnut Plinth */}
              <mesh geometry={geos.sofaPlinth0} position={[0, 0.06, 0.02]} castShadow receiveShadow>
                <meshStandardMaterial color="#4A3423" map={textures.oak} roughness={0.52} />
              </mesh>
              {/* Sculpted Rounded Seat Deck + Curved Organic End Lobes */}
              <mesh geometry={geos.sofaSeat0} position={[0, 0.245, 0.06]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={sofaColor}
                  map={textures.boucle}
                  roughness={0.92}
                  emissive={hSofa.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hSofa.isSelected ? 0.14 : hSofa.isHovered ? 0.07 : 0}
                />
              </mesh>
              <mesh position={[-0.78, 0.245, 0.12]} castShadow receiveShadow>
                <cylinderGeometry args={[0.44, 0.46, 0.24, 28]} />
                <meshStandardMaterial
                  color={sofaColor}
                  map={textures.boucle}
                  roughness={0.92}
                  emissive={hSofa.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hSofa.isSelected ? 0.14 : hSofa.isHovered ? 0.07 : 0}
                />
              </mesh>
              <mesh position={[0.78, 0.245, 0.12]} castShadow receiveShadow>
                <cylinderGeometry args={[0.44, 0.46, 0.24, 28]} />
                <meshStandardMaterial
                  color={sofaColor}
                  map={textures.boucle}
                  roughness={0.92}
                  emissive={hSofa.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hSofa.isSelected ? 0.14 : hSofa.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Curved Embracing Backrest & Rounded Bolster Arms */}
              <mesh geometry={geos.sofaBack0} position={[0, 0.56, -0.26]} castShadow receiveShadow>
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
              </mesh>
              <mesh
                geometry={geos.sofaSideBack0}
                position={[-0.86, 0.53, -0.09]}
                rotation={[0, 0.46, 0]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
              </mesh>
              <mesh
                geometry={geos.sofaSideBack0}
                position={[0.86, 0.53, -0.09]}
                rotation={[0, -0.46, 0]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
              </mesh>
              {/* Continuous Sculpted Crest Roll */}
              <mesh position={[0, 0.75, -0.26]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.125, 0.125, 1.48, 22]} />
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
              </mesh>
            </group>
          )}

          {sofaStyle === 1 && (
            /* Style 1: Deep Modular L-Sectional Sofa with Left-Front Chaise */
            <group>
              {/* Dark Bronze Tapered Legs */}
              {([
                [-1.1, -0.36],
                [1.1, -0.36],
                [1.1, 0.4],
                [-0.36, 0.4],
                [-1.1, 1.06],
                [-0.36, 1.06],
              ] as const).map(([lx, lz], i) => (
                <mesh key={i} position={[lx, 0.055, lz]} castShadow>
                  <cylinderGeometry args={[0.022, 0.016, 0.11, 12]} />
                  <meshStandardMaterial
                    color={DARK_BRONZE_HEX}
                    metalness={0.62}
                    roughness={0.34}
                  />
                </mesh>
              ))}
              {/* Main Chassis & Chaise Extension */}
              <mesh geometry={geos.sofaBase1} position={[0, 0.18, 0.04]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={sofaColor}
                  map={textures.boucle}
                  roughness={0.9}
                  emissive={hSofa.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hSofa.isSelected ? 0.14 : hSofa.isHovered ? 0.07 : 0}
                />
              </mesh>
              <mesh
                geometry={geos.sofaChaiseBase1}
                position={[-0.75, 0.18, 0.72]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.9} />
              </mesh>
              {/* Plush Rounded Seat Cushions + Chaise Cushion */}
              {[0.0, 0.75].map((cx) => (
                <mesh
                  key={cx}
                  geometry={geos.sofaSeatCush1}
                  position={[cx, 0.34, 0.08]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
                </mesh>
              ))}
              <mesh
                geometry={geos.sofaChaiseCush1}
                position={[-0.75, 0.34, 0.39]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
              </mesh>
              {/* Architectural Backrest & Wide Arms */}
              <mesh
                geometry={geos.sofaBackFrame1}
                position={[0, 0.51, -0.36]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.9} />
              </mesh>
              <mesh
                geometry={geos.sofaArm1}
                position={[-1.09, 0.42, 0.04]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.9} />
              </mesh>
              <mesh
                geometry={geos.sofaArm1}
                position={[1.09, 0.42, 0.04]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.9} />
              </mesh>
              {/* 3 Tailored Back Cushions */}
              {[-0.72, 0, 0.72].map((bx) => (
                <mesh
                  key={bx}
                  geometry={geos.sofaBackCush1}
                  position={[bx, 0.57, -0.2]}
                  rotation={[-0.14, 0, 0]}
                  castShadow
                >
                  <meshStandardMaterial color={sofaColor} map={textures.boucle} roughness={0.92} />
                </mesh>
              ))}
            </group>
          )}

          {sofaStyle === 2 && (
            /* Style 2: Channel-Tufted Velvet Sofa with Tapered Brass-Capped Legs */
            <group>
              {([
                [-1.0, -0.35],
                [1.0, -0.35],
                [-1.0, 0.35],
                [1.0, 0.35],
              ] as const).map(([lx, lz], i) => (
                <group key={i} position={[lx, 0, lz]}>
                  <mesh position={[0, 0.09, 0]} castShadow>
                    <cylinderGeometry args={[0.024, 0.016, 0.18, 12]} />
                    <meshStandardMaterial color="#4A3423" roughness={0.45} />
                  </mesh>
                  <mesh position={[0, 0.025, 0]}>
                    <cylinderGeometry args={[0.02, 0.016, 0.05, 12]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                    />
                  </mesh>
                </group>
              ))}
              {/* Velvet Chassis */}
              <mesh geometry={geos.sofaBase2} position={[0, 0.24, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={sofaColor}
                  roughness={0.72}
                  emissive={hSofa.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hSofa.isSelected ? 0.14 : hSofa.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Twin Rounded Bench Seat Cushions */}
              {[-0.49, 0.49].map((cx) => (
                <mesh
                  key={cx}
                  geometry={geos.sofaBenchCush2}
                  position={[cx, 0.39, 0.04]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial color={sofaColor} roughness={0.72} />
                </mesh>
              ))}
              {/* 9 Sculpted Vertical Channel-Tufted Backrest Ribs */}
              {[-0.92, -0.69, -0.46, -0.23, 0, 0.23, 0.46, 0.69, 0.92].map((tx) => (
                <mesh key={tx} position={[tx, 0.6, -0.33]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.115, 0.115, 0.54, 16]} />
                  <meshStandardMaterial color={sofaColor} roughness={0.7} />
                </mesh>
              ))}
              {/* Sculpted Rolled Arms */}
              {[-1.06, 1.06].map((ax) => (
                <group key={ax} position={[ax, 0.47, 0.02]}>
                  <mesh geometry={geos.sofaArm2} castShadow receiveShadow>
                    <meshStandardMaterial color={sofaColor} roughness={0.72} />
                  </mesh>
                  <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.095, 0.095, 0.84, 16]} />
                    <meshStandardMaterial color={sofaColor} roughness={0.7} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Clickable Scatter Cushions (`slot__cushions_sofa`) */}
          {showCushions && (
            <group name="slot__cushions_sofa" {...bindTarget("slot", "cushions_sofa")}>
              <mesh
                geometry={geos.scatterPillow}
                position={[-0.72, 0.54, 0.04]}
                rotation={[-0.18, 0.42, 0.1]}
                castShadow
              >
                <meshStandardMaterial
                  color={cushionPrimaryColor}
                  map={textures.boucle}
                  roughness={0.88}
                  emissive={hCushions.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCushions.isSelected ? 0.28 : hCushions.isHovered ? 0.14 : 0}
                />
              </mesh>
              <mesh
                geometry={geos.scatterPillow}
                position={[0.7, 0.54, 0.04]}
                rotation={[-0.18, -0.38, -0.09]}
                castShadow
              >
                <meshStandardMaterial
                  color={sofaStyle === 2 ? "#EFE8DB" : "#5C1B2C"}
                  roughness={0.84}
                  emissive={hCushions.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCushions.isSelected ? 0.28 : hCushions.isHovered ? 0.14 : 0}
                />
              </mesh>
              <mesh
                geometry={geos.lumbarPillow}
                position={[0.06, 0.5, -0.04]}
                rotation={[-0.22, -0.06, 0.04]}
                castShadow
              >
                <meshStandardMaterial
                  color="#D8C6AB"
                  map={textures.boucle}
                  roughness={0.9}
                  emissive={hCushions.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCushions.isSelected ? 0.28 : hCushions.isHovered ? 0.14 : 0}
                />
              </mesh>
            </group>
          )}

          {/* Clickable Draped Knitted Throw Blanket (`slot__throw_sofa`) */}
          {showThrow && (
            <group
              name="slot__throw_sofa"
              position={[0.56, 0.41, 0.22]}
              rotation={[0, -0.14, 0]}
              {...bindTarget("slot", "throw_sofa")}
            >
              <mesh geometry={geos.throwTop} position={[0, 0.05, -0.08]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={throwColor}
                  map={textures.boucle}
                  roughness={0.94}
                  emissive={hThrow.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hThrow.isSelected ? 0.28 : hThrow.isHovered ? 0.14 : 0}
                />
              </mesh>
              <mesh
                geometry={geos.throwDrop}
                position={[0, -0.12, 0.25]}
                rotation={[-0.12, 0, 0]}
                castShadow
              >
                <meshStandardMaterial
                  color={throwColor}
                  map={textures.boucle}
                  roughness={0.94}
                  emissive={hThrow.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hThrow.isSelected ? 0.28 : hThrow.isHovered ? 0.14 : 0}
                />
              </mesh>
            </group>
          )}

          <SelectionRing
            radiusX={1.38}
            radiusZ={sofaStyle === 1 ? 0.96 : 0.72}
            isSelected={hSofa.isSelected}
            isHovered={hSofa.isHovered}
            y={0.028}
          />
        </group>
      )}

      {/* 3. Sculptural Coffee Table (`slot__coffee_table`) — 3 distinct styles + Editorial Styling */}
      {showTable && (
        <group
          name="slot__coffee_table"
          position={[-0.45, 0, 0.2]}
          rotation={[0, Math.PI / 2, 0]}
          {...bindTarget("slot", "coffee_table")}
        >
          <ContactShadowDecal
            width={1.5}
            depth={0.94}
            texture={textures.shadowDecal}
            opacity={0.72}
          />

          {tableStyle === 0 && (
            /* Style 0: Honed Marble / Travertine Monolithic Plinth Table */
            <group>
              <mesh
                geometry={geos.tablePlinthBase}
                position={[0, 0.05, 0]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial color="#37322F" roughness={0.5} />
              </mesh>
              <mesh
                geometry={geos.tablePlinthTop}
                position={[0, 0.23, 0]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color={tableColor}
                  map={textures.marble}
                  roughness={0.28}
                  metalness={0.04}
                  emissive={hTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hTable.isSelected ? 0.16 : hTable.isHovered ? 0.08 : 0}
                />
              </mesh>
            </group>
          )}

          {tableStyle === 1 && (
            /* Style 1: Honed Travertine Oval Pedestal / Fluted Drum Coffee Table */
            <group>
              <mesh position={[-0.34, 0.18, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.16, 0.18, 0.36, 26]} />
                <meshStandardMaterial color={tableColor} map={textures.fluted} roughness={0.46} />
              </mesh>
              <mesh position={[0.34, 0.18, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.16, 0.18, 0.36, 26]} />
                <meshStandardMaterial color={tableColor} map={textures.fluted} roughness={0.46} />
              </mesh>
              <mesh position={[0, 0.38, 0]} scale={[1.34, 1, 0.74]} castShadow receiveShadow>
                <cylinderGeometry args={[0.46, 0.46, 0.056, 36]} />
                <meshStandardMaterial
                  color={tableColor}
                  map={textures.travertine}
                  roughness={0.38}
                  emissive={hTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hTable.isSelected ? 0.16 : hTable.isHovered ? 0.08 : 0}
                />
              </mesh>
            </group>
          )}

          {tableStyle === 2 && (
            /* Style 2: Slatted Architectural Oak Coffee Table */
            <group>
              <mesh geometry={geos.tableOakTop} position={[0, 0.38, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={tableColor}
                  map={textures.oak}
                  roughness={0.48}
                  emissive={hTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hTable.isSelected ? 0.16 : hTable.isHovered ? 0.08 : 0}
                />
              </mesh>
              <mesh geometry={geos.tableOakShelf} position={[0, 0.12, 0]} castShadow receiveShadow>
                <meshStandardMaterial color={tableColor} map={textures.oak} roughness={0.52} />
              </mesh>
              {[-0.5, -0.34, -0.17, 0, 0.17, 0.34, 0.5].map((sx) => (
                <group key={sx}>
                  <mesh position={[sx, 0.2, -0.27]} castShadow>
                    <boxGeometry args={[0.03, 0.34, 0.03]} />
                    <meshStandardMaterial color={tableColor} map={textures.oak} roughness={0.5} />
                  </mesh>
                  <mesh position={[sx, 0.2, 0.27]} castShadow>
                    <boxGeometry args={[0.03, 0.34, 0.03]} />
                    <meshStandardMaterial color={tableColor} map={textures.oak} roughness={0.5} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Tabletop Editorial Styling (`slot__decor_coffee`): Art Books, Ceramic Bowl & Vase */}
          {showDecorCoffee && (
            <group
              name="slot__decor_coffee"
              position={[0, tableStyle === 0 ? 0.365 : 0.408, 0]}
              {...bindTarget("slot", "decor_coffee")}
            >
              {/* Stacked Art Books */}
              <group position={[-0.28, 0, 0.05]}>
                <mesh
                  geometry={geos.bookLarge}
                  position={[0, 0.018, 0]}
                  rotation={[0, 0.09, 0]}
                  castShadow
                >
                  <meshStandardMaterial color="#EFE9DF" roughness={0.78} />
                </mesh>
                <mesh
                  geometry={geos.bookSmall}
                  position={[0.01, 0.048, -0.01]}
                  rotation={[0, -0.07, 0]}
                  castShadow
                >
                  <meshStandardMaterial color="#5E1D2F" roughness={0.72} />
                </mesh>
              </group>
              {/* Sculptural Stoneware Ceramic Bowl */}
              <mesh
                geometry={BOWL_LATHE_GEO}
                position={[0.04, 0, -0.14]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color={decorColor}
                  map={textures.plaster}
                  roughness={0.65}
                  emissive={hDecor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hDecor.isSelected ? 0.28 : hDecor.isHovered ? 0.14 : 0}
                />
              </mesh>
              {/* Hand-Thrown Ceramic Vase (replaced by dark Raku branch vase in Japandi) */}
              {themeId !== "japandi" && (
                <mesh geometry={VASE_LATHE_GEO} position={[0.3, 0, -0.04]} castShadow>
                  <meshStandardMaterial color={decorColor} map={textures.plaster} roughness={0.58} />
                </mesh>
              )}
            </group>
          )}

          {/* Scented Candle on Brass Coaster (`slot__scent`) */}
          {showScent && (
            <group
              name="slot__scent"
              position={[0.16, tableStyle === 0 ? 0.365 : 0.408, 0.14]}
              {...bindTarget("slot", "scent")}
            >
              <mesh position={[0, 0.006, 0]} castShadow>
                <cylinderGeometry args={[0.068, 0.064, 0.012, 24]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.85}
                  roughness={0.26}
                />
              </mesh>
              <mesh position={[0, 0.052, 0]} castShadow>
                <cylinderGeometry args={[0.042, 0.04, 0.082, 20]} />
                <meshStandardMaterial
                  color={scentColor}
                  roughness={0.45}
                  emissive={hScent.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hScent.isSelected ? 0.3 : hScent.isHovered ? 0.15 : 0}
                />
              </mesh>
              {/* Warm Candle Glow */}
              <mesh position={[0, 0.104, 0]}>
                <sphereGeometry args={[0.009, 10, 10]} />
                <meshStandardMaterial
                  color="#FFF2CC"
                  emissive="#FFB95A"
                  emissiveIntensity={Math.max(0.6, mood.lampEmissive * 1.1)}
                />
              </mesh>
            </group>
          )}

          <SelectionRing
            radiusX={0.8}
            radiusZ={0.5}
            isSelected={hTable.isSelected}
            isHovered={hTable.isHovered}
            y={0.028}
          />
        </group>
      )}

      {/* 4. Fluted Media Console (`slot__media_unit` / `sideboard_tv`) on Back Feature Wall */}
      {renderMedia && (
        <group
          name={`slot__${mediaRes.activeId}`}
          position={[0.42, 0, -ROOM_D / 2 + 0.27]}
          {...bindTarget("slot", mediaRes.activeId)}
        >
          <ContactShadowDecal width={2.05} depth={0.68} texture={textures.shadowDecal} opacity={0.74} />
          {/* Tapered Brushed Brass Legs */}
          {([
            [-0.82, -0.16],
            [0.82, -0.16],
            [-0.82, 0.16],
            [0.82, 0.16],
            [0, -0.16],
            [0, 0.16],
          ] as const).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.06, lz]} castShadow>
              <cylinderGeometry args={[0.014, 0.011, 0.12, 10]} />
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.84}
                roughness={0.26}
              />
            </mesh>
          ))}
          {/* Fluted Timber Cabinet Body */}
          <mesh geometry={geos.mediaBody} position={[0, 0.31, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={mediaColor}
              map={textures.fluted}
              roughness={0.54}
              emissive={hMedia.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hMedia.isSelected ? 0.16 : hMedia.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Honed Travertine / Marble Top Slab */}
          <mesh geometry={geos.mediaTop} position={[0, 0.515, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#EAE3D7" map={textures.travertine} roughness={0.32} />
          </mesh>
          {/* Vertical Brushed Brass Door Pulls */}
          {[-0.46, -0.4, 0.4, 0.46].map((px) => (
            <mesh key={px} position={[px, 0.32, 0.228]} castShadow>
              <boxGeometry args={[0.012, 0.16, 0.018]} />
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
          ))}
          {/* Accent Ceramic Vessel on Console Left */}
          <mesh geometry={VASE_LATHE_GEO} position={[-0.72, 0.532, 0.02]} castShadow>
            <meshStandardMaterial color="#EAE2D6" map={textures.plaster} roughness={0.6} />
          </mesh>
          <SelectionRing
            radiusX={1.08}
            radiusZ={0.38}
            isSelected={hMedia.isSelected}
            isHovered={hMedia.isHovered}
          />
        </group>
      )}

      {/* 55" Thin-Bezel Generic Television (`slot__tv`) above Media Console (no logos) */}
      {renderTv && (
        <group
          name="slot__tv"
          position={[0.42, 1.28, -ROOM_D / 2 + 0.048]}
          {...bindTarget("slot", "tv")}
        >
          <mesh geometry={geos.tvFrame} castShadow>
            <meshStandardMaterial
              color={tvFrameColor}
              roughness={0.38}
              metalness={0.45}
              emissive={hTv.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hTv.isSelected ? 0.32 : hTv.isHovered ? 0.15 : 0}
            />
          </mesh>
          {/* Low-Glare Matte Dark Screen (offset 20mm proud of frame center, 4mm ahead of front face) */}
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.2, 0.67]} />
            <meshStandardMaterial color="#19181A" roughness={0.22} metalness={0.14} />
          </mesh>
        </group>
      )}

      {/* Architectural Soundbar (`slot__soundbar`) centered on Media Console */}
      {renderSoundbar && (
        <group
          name="slot__soundbar"
          position={[0.42, 0.566, -ROOM_D / 2 + 0.34]}
          {...bindTarget("slot", "soundbar")}
        >
          <mesh geometry={geos.soundbar} castShadow receiveShadow>
            <meshStandardMaterial
              color={soundbarColor}
              roughness={0.78}
              metalness={0.15}
              emissive={hSoundbar.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hSoundbar.isSelected ? 0.28 : hSoundbar.isHovered ? 0.14 : 0}
            />
          </mesh>
        </group>
      )}

      {/* 5. Curved Sculptural Accent Armchair (`slot__chair_a` / `accent_chair`) */}
      {showChair && (
        <group
          name={`slot__${chairRes.activeId}`}
          position={[0.92, 0, 0.72]}
          rotation={[0, -2.18, 0]}
          {...bindTarget("slot", chairRes.activeId)}
        >
          <ContactShadowDecal width={1.06} depth={1.02} texture={textures.shadowDecal} opacity={0.7} />
          {/* Tapered Walnut Legs with Brass Caps */}
          {([
            [-0.27, -0.25],
            [0.27, -0.25],
            [-0.27, 0.25],
            [0.27, 0.25],
          ] as const).map(([lx, lz], i) => (
            <group key={i} position={[lx, 0, lz]}>
              <mesh position={[0, 0.14, 0]} castShadow>
                <cylinderGeometry args={[0.021, 0.014, 0.28, 12]} />
                <meshStandardMaterial color="#4D3624" map={textures.oak} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.022, 0]}>
                <cylinderGeometry args={[0.017, 0.014, 0.044, 12]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.25} />
              </mesh>
            </group>
          ))}
          {/* Sculpted Rounded Seat Cushion */}
          <mesh position={[0, 0.34, 0.02]} castShadow receiveShadow>
            <cylinderGeometry args={[0.38, 0.36, 0.16, 28]} />
            <meshStandardMaterial
              color={chairColor}
              map={textures.boucle}
              roughness={0.88}
              emissive={hChair.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hChair.isSelected ? 0.18 : hChair.isHovered ? 0.09 : 0}
            />
          </mesh>
          {/* Embracing Barrel Backrest */}
          <mesh
            position={[0, 0.55, -0.02]}
            rotation={[0, Math.PI * 0.72, 0]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[0.4, 0.39, 0.39, 28, 1, true, 0, Math.PI * 1.15]} />
            <meshStandardMaterial
              color={chairColor}
              map={textures.boucle}
              roughness={0.88}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Top Rim Bolster Roll */}
          <mesh position={[0, 0.745, -0.02]} rotation={[Math.PI / 2, 0, -0.7]} castShadow>
            <torusGeometry args={[0.38, 0.052, 12, 28, Math.PI * 1.15]} />
            <meshStandardMaterial color={chairColor} map={textures.boucle} roughness={0.88} />
          </mesh>
          {/* Ivory Lumbar Pillow */}
          <mesh
            geometry={geos.chairLumbar}
            position={[0, 0.49, -0.14]}
            rotation={[-0.2, 0, 0]}
            castShadow
          >
            <meshStandardMaterial color="#EFE8DB" map={textures.boucle} roughness={0.9} />
          </mesh>
          <SelectionRing
            radiusX={0.56}
            radiusZ={0.56}
            isSelected={hChair.isSelected}
            isHovered={hChair.isHovered}
            y={0.028}
          />
        </group>
      )}

      {/* 6. Sculpted Turned Pedestal Side Table (`slot__side_a`) beside Sofa under Casement Window */}
      {showSideTable && (
        <group
          name="slot__side_a"
          position={[-2.05, 0, -1.08]}
          {...bindTarget("slot", "side_a")}
        >
          <ContactShadowDecal width={0.62} depth={0.62} texture={textures.shadowDecal} opacity={0.68} />
          <mesh geometry={SIDE_TABLE_LATHE_GEO} castShadow receiveShadow>
            <meshStandardMaterial
              color={sideTableColor}
              map={textures.travertine}
              roughness={0.4}
              metalness={0.04}
              emissive={hSideTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hSideTable.isSelected ? 0.2 : hSideTable.isHovered ? 0.1 : 0}
            />
          </mesh>
          <SelectionRing
            radiusX={0.34}
            radiusZ={0.34}
            isSelected={hSideTable.isSelected}
            isHovered={hSideTable.isHovered}
          />
        </group>
      )}

      {/* 7. Hand-Thrown Ceramic Table Lamp (`slot__lamp_table`) on Side Table */}
      {showTableLamp && (
        <group
          name="slot__lamp_table"
          position={[-2.05, 0.542, -1.08]}
          {...bindTarget("slot", "lamp_table")}
        >
          {/* Ceramic Amphora Base */}
          <mesh geometry={LAMP_BASE_LATHE_GEO} castShadow receiveShadow>
            <meshStandardMaterial
              color={tableLampColor}
              map={textures.plaster}
              roughness={0.58}
              emissive={hTableLamp.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hTableLamp.isSelected ? 0.25 : hTableLamp.isHovered ? 0.12 : 0}
            />
          </mesh>
          {/* Brass Neck Collar */}
          <mesh position={[0, 0.32, 0]}>
            <cylinderGeometry args={[0.022, 0.028, 0.04, 16]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.25}
            />
          </mesh>
          {/* Tailored Natural Linen Drum Shade */}
          <mesh position={[0, 0.44, 0]} castShadow>
            <cylinderGeometry args={[0.145, 0.17, 0.22, 24, 1, true]} />
            <meshStandardMaterial
              color="#F5EFE4"
              emissive="#FFD598"
              emissiveIntensity={
                hTableLamp.isSelected ? 1.2 : Math.max(0.12, mood.lampEmissive * 0.72)
              }
              roughness={0.85}
              side={THREE.DoubleSide}
            />
          </mesh>
          {/* Inner Warm Bulb Core */}
          <mesh position={[0, 0.41, 0]}>
            <sphereGeometry args={[0.036, 14, 14]} />
            <meshStandardMaterial
              color="#FFF8E8"
              emissive="#FFCC80"
              emissiveIntensity={Math.max(0.25, mood.lampEmissive * 1.15)}
            />
          </mesh>
        </group>
      )}

      {/* 8. Arched Brushed-Brass Floor Lamp (`slot__lamp_floor` / `floor_lamp`) */}
      {showFloorLamp && (
        <group
          name={`slot__${floorLampRes.activeId}`}
          position={[-1.98, 0, 1.66]}
          rotation={[0, 2.38, 0]}
          {...bindTarget("slot", floorLampRes.activeId)}
        >
          <ContactShadowDecal width={0.52} depth={0.52} texture={textures.shadowDecal} opacity={0.68} />
          {/* Honed Travertine Counterweight Base */}
          <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.16, 0.17, 0.12, 24]} />
            <meshStandardMaterial color="#E2D7C5" map={textures.travertine} roughness={0.4} />
          </mesh>
          {/* Sculpted Sweeping Brushed-Brass Arch Arm (`TubeGeometry`) */}
          <mesh geometry={FLOOR_LAMP_ARCH_GEO} castShadow>
            <meshStandardMaterial
              color={floorLampColor}
              map={textures.brushedMetal}
              metalness={0.85}
              roughness={0.24}
              emissive={hFloorLamp.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hFloorLamp.isSelected ? 0.3 : hFloorLamp.isHovered ? 0.15 : 0}
            />
          </mesh>
          {/* Brass Socket Cap */}
          <mesh position={[0, 1.62, 0.7]}>
            <cylinderGeometry args={[0.024, 0.034, 0.05, 16]} />
            <meshStandardMaterial
              color={floorLampColor}
              map={textures.brushedMetal}
              metalness={0.85}
              roughness={0.24}
            />
          </mesh>
          {/* Glowing Frosted Opal Glass Globe (driven by `lamps` light group) */}
          <mesh position={[0, 1.5, 0.7]} castShadow>
            <sphereGeometry args={[0.125, 24, 24]} />
            <meshStandardMaterial
              color="#FFF9EE"
              emissive="#FFD59A"
              emissiveIntensity={hFloorLamp.isSelected ? 1.5 : mood.lampEmissive}
              roughness={0.22}
            />
          </mesh>
          <SelectionRing
            radiusX={0.32}
            radiusZ={0.32}
            isSelected={hFloorLamp.isSelected}
            isHovered={hFloorLamp.isHovered}
          />
        </group>
      )}

      {/* 9. Sculptural Chandelier / Pendant (`slot__pendant` / `pendant_main`) — 3 distinct styles + Japandi Washi Lantern */}
      {showPendant && (
        <group
          name={`slot__${pendantRes.activeId}`}
          position={[-0.45, ROOM_H, 0.2]}
          {...bindTarget("slot", pendantRes.activeId)}
        >
          {themeId === "japandi" ? (
            /* Japandi Signature: Oversized Glowing Ribbed Rice-Paper Washi Lantern Pendant */
            <group>
              <mesh position={[0, -0.02, 0]}>
                <cylinderGeometry args={[0.072, 0.072, 0.036, 20]} />
                <meshStandardMaterial color="#3A3128" roughness={0.55} />
              </mesh>
              <mesh geometry={WASHI_CORD_GEO} position={[0, -0.25, 0]}>
                <meshStandardMaterial color="#3A3128" roughness={0.78} />
              </mesh>
              <group position={[0, -0.7, 0]}>
                {/* Translucent Warm Cream Oblate Washi Paper Lantern */}
                <mesh geometry={WASHI_SPHERE_GEO} scale={[1, 0.72, 1]} castShadow>
                  <meshStandardMaterial
                    color="#FAF3E6"
                    emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFDC9E"}
                    emissiveIntensity={
                      hPendant.isSelected ? 1.25 : Math.max(0.32, mood.ceilingEmissive * 0.85)
                    }
                    roughness={0.92}
                    transparent
                    opacity={0.94}
                  />
                </mesh>
                {/* Warm Inner Glow Bulb Core */}
                <mesh geometry={WASHI_CORE_GEO}>
                  <meshStandardMaterial
                    color="#FFF8E8"
                    emissive="#FFCC82"
                    emissiveIntensity={Math.max(0.65, mood.ceilingEmissive * 1.35)}
                  />
                </mesh>
                {/* 7 Delicate Horizontal Bamboo Rib Rings */}
                {WASHI_RIBS.map((rib, idx) => (
                  <mesh
                    key={idx}
                    geometry={rib.geo}
                    position={[0, rib.y, 0]}
                    rotation={[Math.PI / 2, 0, 0]}
                  >
                    <meshStandardMaterial color="#C8B294" roughness={0.78} />
                  </mesh>
                ))}
                {/* Top & Bottom Natural Wood Lantern Collars */}
                <mesh geometry={WASHI_COLLAR_GEO} position={[0, 0.242, 0]}>
                  <meshStandardMaterial color="#6C523B" map={textures.oak} roughness={0.58} />
                </mesh>
                <mesh geometry={WASHI_COLLAR_GEO} position={[0, -0.242, 0]}>
                  <meshStandardMaterial color="#6C523B" map={textures.oak} roughness={0.58} />
                </mesh>
              </group>
            </group>
          ) : (
            <>
              {/* Ceiling Canopy & Downrod */}
              <mesh position={[0, -0.022, 0]}>
                <cylinderGeometry args={[0.085, 0.085, 0.04, 20]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.85}
                  roughness={0.25}
                />
              </mesh>
              <mesh position={[0, -0.34, 0]}>
                <cylinderGeometry args={[0.009, 0.009, 0.62, 12]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.85}
                  roughness={0.25}
                />
              </mesh>

              {pendantStyle === 0 && (
                /* Style 0: Opal Globe Cluster Chandelier */
                <group>
                  <mesh position={[0, -0.65, 0]} rotation={[0, 0.35, Math.PI / 2]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.92, 12]} />
                    <meshStandardMaterial
                      color={pendantColor}
                      map={textures.brushedMetal}
                      metalness={0.85}
                      roughness={0.25}
                    />
                  </mesh>
                  <mesh position={[0, -0.65, 0]} rotation={[0, -0.92, Math.PI / 2]}>
                    <cylinderGeometry args={[0.008, 0.008, 0.8, 12]} />
                    <meshStandardMaterial
                      color={pendantColor}
                      map={textures.brushedMetal}
                      metalness={0.85}
                      roughness={0.25}
                    />
                  </mesh>
                  {([
                    [0, -0.71, 0, 0.105],
                    [-0.42, -0.63, -0.16, 0.09],
                    [0.42, -0.63, 0.16, 0.09],
                    [-0.23, -0.69, 0.32, 0.085],
                    [0.23, -0.69, -0.32, 0.085],
                  ] as const).map(([gx, gy, gz, gr], idx) => (
                    <mesh key={idx} position={[gx, gy, gz]}>
                      <sphereGeometry args={[gr, 20, 20]} />
                      <meshStandardMaterial
                        color="#FFF8EC"
                        emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                        emissiveIntensity={
                          hPendant.isSelected ? 1.55 : Math.max(0.22, mood.ceilingEmissive)
                        }
                        roughness={0.2}
                      />
                    </mesh>
                  ))}
                </group>
              )}

              {pendantStyle === 1 && (
                /* Style 1: Sculpted Organic Linen Drum Lantern */
                <group position={[0, -0.68, 0]}>
                  <mesh castShadow>
                    <cylinderGeometry args={[0.34, 0.38, 0.28, 32, 1, true]} />
                    <meshStandardMaterial
                      color={pendantColor}
                      map={textures.boucle}
                      roughness={0.88}
                      side={THREE.DoubleSide}
                      emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFE0A8"}
                      emissiveIntensity={
                        hPendant.isSelected ? 0.95 : Math.max(0.15, mood.ceilingEmissive * 0.6)
                      }
                    />
                  </mesh>
                  {/* Frosted Bottom Diffuser Disc */}
                  <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <circleGeometry args={[0.33, 32]} />
                    <meshStandardMaterial
                      color="#FFF8EC"
                      emissive="#FFDC9E"
                      emissiveIntensity={Math.max(0.2, mood.ceilingEmissive * 1.1)}
                      side={THREE.DoubleSide}
                    />
                  </mesh>
                </group>
              )}

              {pendantStyle === 2 && (
                /* Style 2: Architectural Brushed-Brass Halo Ring Chandelier */
                <group position={[0, -0.66, 0]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.42, 0.02, 16, 48]} />
                    <meshStandardMaterial
                      color={pendantColor}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.22}
                      emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hPendant.isSelected ? 0.45 : hPendant.isHovered ? 0.2 : 0}
                    />
                  </mesh>
                  {/* Glowing Inner Diffuser Halo */}
                  <mesh position={[0, -0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
                    <torusGeometry args={[0.398, 0.011, 12, 48]} />
                    <meshStandardMaterial
                      color="#FFF9EE"
                      emissive="#FFDCA0"
                      emissiveIntensity={
                        hPendant.isSelected ? 1.6 : Math.max(0.24, mood.ceilingEmissive * 1.2)
                      }
                    />
                  </mesh>
                  {/* 3 Fine Suspension Spokes */}
                  {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
                    <mesh
                      key={i}
                      position={[Math.cos(ang) * 0.2, 0.14, Math.sin(ang) * 0.2]}
                      rotation={[0, -ang, 0.85]}
                    >
                      <cylinderGeometry args={[0.003, 0.003, 0.48, 8]} />
                      <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.25} />
                    </mesh>
                  ))}
                </group>
              )}
            </>
          )}
        </group>
      )}

      {/* 10. Framed Gallery Artwork (`slot__art_main` / `wall_art_main`) on Left Wall above Sofa */}
      {showArt && (
        <group
          name={`slot__${artRes.activeId}`}
          position={[-ROOM_W / 2 + 0.032, 1.66, 0.35]}
          rotation={[0, Math.PI / 2, 0]}
          {...bindTarget("slot", artRes.activeId)}
        >
          {customArtTex ? (
            /* Live Custom Uploaded Photo framed full-bleed inside the museum gallery frame */
            <group>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[1.38, 0.94, 0.04]} />
                <meshStandardMaterial
                  color={artStyle === 1 ? "#6E4F37" : BRASS_HEX}
                  map={artStyle === 1 ? textures.oak : textures.brushedMetal}
                  metalness={artStyle === 1 ? 0.04 : 0.82}
                  roughness={artStyle === 1 ? 0.48 : 0.28}
                  emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.22 : 0}
                />
              </mesh>
              <mesh position={[0, 0, 0.024]}>
                <planeGeometry args={[1.28, 0.84]} />
                <meshStandardMaterial
                  key="custom-art"
                  map={customArtTex}
                  color="#FFFFFF"
                  roughness={0.55}
                />
              </mesh>
            </group>
          ) : (
            <>
              {artStyle === 0 && (
                /* Style 0: Theme-Matched Curated Museum Gallery Canvas */
                <group>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[1.38, 0.94, 0.04]} />
                    <meshStandardMaterial
                      color={isDarkArtFrame ? "#232120" : isWoodArtFrame ? "#6A4C34" : BRASS_HEX}
                      map={
                        isDarkArtFrame
                          ? textures.plaster
                          : isWoodArtFrame
                            ? textures.oak
                            : textures.brushedMetal
                      }
                      metalness={isDarkArtFrame ? 0.18 : isWoodArtFrame ? 0.04 : 0.82}
                      roughness={isDarkArtFrame ? 0.44 : isWoodArtFrame ? 0.48 : 0.28}
                      emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.22 : 0}
                    />
                  </mesh>
                  {/* Crisp Archival Mat Board */}
                  <mesh position={[0, 0, 0.023]}>
                    <planeGeometry args={[1.3, 0.86]} />
                    <meshStandardMaterial color={artColor} roughness={0.92} />
                  </mesh>
                  {/* Theme-Matched Gallery Artwork Canvas */}
                  <mesh position={[0, 0, 0.027]}>
                    <planeGeometry args={[1.22, 0.78]} />
                    <meshStandardMaterial
                      key={`theme-art-${themeId}`}
                      map={themeArtTex}
                      color="#FFFFFF"
                      roughness={0.56}
                    />
                  </mesh>
                </group>
              )}

              {artStyle === 1 && (
                /* Style 1: Architectural Gallery Triptych (3 crisp framed fine-art panels) */
                <group>
                  {([-0.48, 0, 0.48] as const).map((tx, idx) => (
                    <group key={tx} position={[tx, 0, 0]}>
                      <mesh castShadow>
                        <boxGeometry args={[0.42, 0.82, 0.036]} />
                        <meshStandardMaterial
                          color={isDarkArtFrame ? "#232120" : "#6E4F37"}
                          map={isDarkArtFrame ? textures.plaster : textures.oak}
                          roughness={0.48}
                          emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                          emissiveIntensity={hArt.isSelected ? 0.4 : hArt.isHovered ? 0.2 : 0}
                        />
                      </mesh>
                      <mesh position={[0, 0, 0.021]}>
                        <planeGeometry args={[0.36, 0.76]} />
                        <meshStandardMaterial color={artColor} roughness={0.92} />
                      </mesh>
                      <mesh position={[0, 0, 0.025]}>
                        <planeGeometry args={[0.31, 0.68]} />
                        <meshStandardMaterial
                          key={`triptych-${themeId}-${idx}`}
                          map={bespokeLeftPhotos?.[idx] ?? themeArtTex}
                          color="#FFFFFF"
                          roughness={0.58}
                        />
                      </mesh>
                    </group>
                  ))}
                </group>
              )}

              {artStyle === 2 && (
                /* Style 2: Round Brushed-Brass Architectural Gallery Mirror / Medallion */
                <group>
                  <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.46, 0.46, 0.04, 40]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                      emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hArt.isSelected ? 0.45 : hArt.isHovered ? 0.2 : 0}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.024]}>
                    <circleGeometry args={[0.42, 40]} />
                    <meshStandardMaterial color="#D8DDE2" metalness={0.88} roughness={0.1} />
                  </mesh>
                </group>
              )}
            </>
          )}
        </group>
      )}

      {/* 11. Realistic Multi-Stem Botanical Tree (`slot__plant_a` / `plant_corner`) using alpha-cutout leaf cards */}
      {showPlant && (
        <group
          name={`slot__${plantRes.activeId}`}
          position={[2.06, 0, -1.58]}
          {...bindTarget("slot", plantRes.activeId)}
        >
          <ContactShadowDecal width={0.68} depth={0.68} texture={textures.shadowDecal} opacity={0.72} />
          {/* Mid-Century Timber Plant Stand */}
          {([
            [0.17, 0.14],
            [-0.17, 0.14],
            [0.17, -0.14],
            [-0.17, -0.14],
          ] as const).map(([sx, sz], i) => (
            <mesh key={i} position={[sx, 0.16, sz]} castShadow>
              <cylinderGeometry args={[0.014, 0.012, 0.32, 10]} />
              <meshStandardMaterial color="#6A4D35" map={textures.oak} roughness={0.55} />
            </mesh>
          ))}
          <mesh position={[0, 0.12, 0]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.44, 0.024, 0.028]} />
            <meshStandardMaterial color="#6A4D35" map={textures.oak} roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.12, 0]} rotation={[0, -Math.PI / 4, 0]}>
            <boxGeometry args={[0.44, 0.024, 0.028]} />
            <meshStandardMaterial color="#6A4D35" map={textures.oak} roughness={0.55} />
          </mesh>

          {/* Ribbed Sculpted Ceramic Planter (`LatheGeometry`) */}
          <mesh geometry={PLANTER_LATHE_GEO} position={[0, 0.12, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={planterColor}
              map={textures.fluted}
              roughness={0.6}
              emissive={hPlant.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hPlant.isSelected ? 0.22 : hPlant.isHovered ? 0.1 : 0}
            />
          </mesh>
          {/* Dark Organic Soil */}
          <mesh position={[0, 0.54, 0]}>
            <cylinderGeometry args={[0.18, 0.18, 0.03, 20]} />
            <meshStandardMaterial color="#382B21" roughness={0.96} />
          </mesh>

          {/* Sculpted Multi-Stem Branching Timber Trunk */}
          <mesh position={[0, 0.94, 0]} rotation={[0.04, 0, -0.05]} castShadow>
            <cylinderGeometry args={[0.018, 0.032, 0.84, 10]} />
            <meshStandardMaterial color="#5A4535" roughness={0.86} />
          </mesh>
          <mesh position={[0.09, 1.18, 0.06]} rotation={[0.24, 0, -0.42]} castShadow>
            <cylinderGeometry args={[0.01, 0.016, 0.44, 8]} />
            <meshStandardMaterial color="#5A4535" roughness={0.86} />
          </mesh>
          <mesh position={[-0.1, 1.16, -0.06]} rotation={[-0.22, 0, 0.4]} castShadow>
            <cylinderGeometry args={[0.01, 0.016, 0.42, 8]} />
            <meshStandardMaterial color="#5A4535" roughness={0.86} />
          </mesh>
          <mesh position={[-0.08, 1.24, 0.08]} rotation={[0.26, 0, 0.34]} castShadow>
            <cylinderGeometry args={[0.009, 0.014, 0.36, 8]} />
            <meshStandardMaterial color="#5A4535" roughness={0.86} />
          </mesh>
          <mesh position={[0.08, 1.28, -0.08]} rotation={[-0.24, 0, -0.34]} castShadow>
            <cylinderGeometry args={[0.009, 0.014, 0.36, 8]} />
            <meshStandardMaterial color="#5A4535" roughness={0.86} />
          </mesh>

          {/* 26 Alpha-Cutout Botanical Foliage Cards (crisp realistic leaves, zero cartoon spheres) */}
          {FOLIAGE_CARDS.map((card, idx) => (
            <mesh
              key={idx}
              geometry={LEAF_CARD_GEO}
              position={[card.pos[0], card.pos[1], card.pos[2]]}
              rotation={[card.rot[0], card.rot[1], card.rot[2]]}
              scale={card.scale}
              castShadow
            >
              <meshStandardMaterial
                color={card.tint}
                map={textures.leafCard}
                alphaTest={0.45}
                roughness={0.66}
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

      {/* ==================== OPTIONAL SPEC SLOTS (Bookshelf, Mirror, Footrest) ==================== */}

      {/* 12. Arched Library Bookshelf (`slot__bookshelf`) left of Media Console */}
      {renderBookshelf && (
        <group
          name="slot__bookshelf"
          position={[-1.02, 0, -ROOM_D / 2 + 0.2]}
          {...bindTarget("slot", "bookshelf")}
        >
          <ContactShadowDecal width={0.98} depth={0.48} texture={textures.shadowDecal} opacity={0.7} />
          <mesh geometry={geos.bookshelfSide} position={[-0.4, 0.98, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={bookshelfColor}
              map={textures.oak}
              roughness={0.55}
              emissive={hBookshelf.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hBookshelf.isSelected ? 0.2 : hBookshelf.isHovered ? 0.1 : 0}
            />
          </mesh>
          <mesh geometry={geos.bookshelfSide} position={[0.4, 0.98, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={bookshelfColor} map={textures.oak} roughness={0.55} />
          </mesh>
          {[0.08, 0.48, 0.88, 1.28, 1.66, 1.95].map((sy) => (
            <mesh
              key={sy}
              geometry={geos.bookshelfShelf}
              position={[0, sy, 0]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={bookshelfColor} map={textures.oak} roughness={0.55} />
            </mesh>
          ))}
          {/* Curated Hardcover Book Row */}
          {([-0.26, -0.2, -0.14, -0.07, 0.16, 0.22, 0.28] as const).map((bx, i) => (
            <mesh key={bx} position={[bx, 1.02, 0.02]} castShadow>
              <boxGeometry args={[0.042, 0.22 + (i % 3) * 0.025, 0.18]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? "#5C1B2C" : i % 3 === 1 ? "#E8DFD0" : "#8E6F52"}
                roughness={0.78}
              />
            </mesh>
          ))}
          <SelectionRing
            radiusX={0.52}
            radiusZ={0.28}
            isSelected={hBookshelf.isSelected}
            isHovered={hBookshelf.isHovered}
          />
        </group>
      )}

      {/* 13. Round Brass Wall Mirror (`slot__mirror`) on Feature Wall right of TV */}
      {renderMirror && (
        <group
          name="slot__mirror"
          position={[1.68, 1.56, -ROOM_D / 2 + 0.036]}
          {...bindTarget("slot", "mirror")}
        >
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.39, 0.39, 0.038, 36]} />
            <meshStandardMaterial
              color={mirrorColor}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.24}
              emissive={hMirror.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hMirror.isSelected ? 0.45 : hMirror.isHovered ? 0.2 : 0}
            />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <circleGeometry args={[0.355, 36]} />
            <meshStandardMaterial color="#D9DFE4" metalness={0.9} roughness={0.08} />
          </mesh>
        </group>
      )}

      {/* 14. Sculpted Bouclé / Leather Pouf Ottoman (`slot__footrest`) */}
      {showFootrest && (
        <group
          name="slot__footrest"
          position={[0.68, 0, -0.35]}
          {...bindTarget("slot", "footrest")}
        >
          <ContactShadowDecal width={0.78} depth={0.78} texture={textures.shadowDecal} opacity={0.7} />
          {/* Recessed Brushed Brass Shadow Plinth */}
          <mesh position={[0, 0.035, 0]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.07, 28]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.85}
              roughness={0.26}
            />
          </mesh>
          {/* Upholstered Cylindrical Ottoman Body */}
          <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.3, 0.29, 0.34, 32]} />
            <meshStandardMaterial
              color={footrestColor}
              map={textures.boucle}
              roughness={0.9}
              emissive={hFootrest.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hFootrest.isSelected ? 0.2 : hFootrest.isHovered ? 0.1 : 0}
            />
          </mesh>
          <SelectionRing
            radiusX={0.4}
            radiusZ={0.4}
            isSelected={hFootrest.isSelected}
            isHovered={hFootrest.isHovered}
            y={0.028}
          />
        </group>
      )}
      {/* ==================== THEME-SPECIFIC ARCHITECTURAL SET DRESSING ==================== */}
      <ThemeSetDressing
        themeId={themeId}
        accentHex={sofaColor}
        mood={mood}
        textures={textures}
        coffeeTableTopY={coffeeTableTopY}
        showCoffeeTable={showTable}
        showMediaConsole={renderMedia}
      />
    </group>
  );
}
