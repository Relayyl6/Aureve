"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { BEDROOM_01_DIMENSIONS } from "@/lib/rooms/bedroom-01";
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
import { getThemeArtworkTexture } from "./ThemeArtworkTextures";

export type { RoomSceneProps };

const ROOM_W = BEDROOM_01_DIMENSIONS.widthM; // 5.6 m
const ROOM_D = BEDROOM_01_DIMENSIONS.depthM; // 4.4 m
const ROOM_H = BEDROOM_01_DIMENSIONS.heightM; // 3.0 m
const SKIRT_H = BEDROOM_01_DIMENSIONS.skirtingHeightM; // 0.11 m

// Anchor X axis for the primary bed / feature wall / rug / bench / pendant symmetry line
const BED_AXIS_X = -0.35;
const BED_CENTER_Z = -0.98;

// ==================== MODULE-CACHED ARCHITECTURAL GEOMETRIES ====================

const SELECTION_RING_GEO = new THREE.RingGeometry(0.92, 1.0, 48);
const SHADOW_DECAL_GEO = new THREE.PlaneGeometry(1, 1);
const LEAF_CARD_GEO = new THREE.PlaneGeometry(0.36, 0.42);

// Floor & rug rounded slabs
const BEDROOM_RUG_GEO = createRoundedBoxGeometry(3.26, 0.008, 2.64, 0.003, 2);

// Bed Style 0 (Bouclé Platform)
const BED0_BASE_GEO = createRoundedBoxGeometry(2.06, 0.24, 2.24, 0.055, 3);
const BED0_HEADBOARD_GEO = createRoundedBoxGeometry(2.38, 1.16, 0.14, 0.045, 3);
const BED0_CUSHION_PANEL_GEO = createRoundedBoxGeometry(0.41, 1.02, 0.06, 0.026, 3);

// Bed Style 1 (Fluted Timber Frame)
const BED1_FRAME_GEO = createRoundedBoxGeometry(2.0, 0.17, 2.2, 0.022, 3);
const BED1_HEADBOARD_GEO = createRoundedBoxGeometry(2.16, 1.24, 0.1, 0.018, 2);

// Bed Style 2 (Sculptural Arch Velvet)
const BED2_BASE_GEO = createRoundedBoxGeometry(2.04, 0.23, 2.22, 0.052, 3);

// Bedding set rounded plush elements
const MATTRESS_GEO = createRoundedBoxGeometry(1.82, 0.23, 2.0, 0.058, 3);
const DUVET_MAIN_GEO = createRoundedBoxGeometry(1.88, 0.105, 1.56, 0.045, 3);
const DUVET_SIDE_DRAPE_GEO = createRoundedBoxGeometry(0.055, 0.21, 1.5, 0.024, 2);
const DUVET_CUFF_GEO = createRoundedBoxGeometry(1.9, 0.068, 0.34, 0.03, 3);
const EURO_PILLOW_GEO = createRoundedBoxGeometry(0.66, 0.44, 0.15, 0.058, 3);
const SLEEP_PILLOW_GEO = createRoundedBoxGeometry(0.58, 0.34, 0.14, 0.052, 3);
const THROW_TOP_GEO = createRoundedBoxGeometry(1.94, 0.05, 0.46, 0.022, 3);
const THROW_FLAP_GEO = createRoundedBoxGeometry(0.044, 0.3, 0.44, 0.018, 2);

// Bed bench
const BENCH_CUSHION_GEO = createRoundedBoxGeometry(1.46, 0.125, 0.44, 0.052, 3);
const BENCH_APRON_GEO = createRoundedBoxGeometry(1.42, 0.052, 0.4, 0.014, 2);

// Nightstands
const NIGHT_FLUTED_BODY_GEO = createRoundedBoxGeometry(0.5, 0.34, 0.42, 0.022, 3);
const NIGHT_TOP_SLAB_GEO = createRoundedBoxGeometry(0.52, 0.028, 0.44, 0.008, 2);
const NIGHT_FLOATING_BODY_GEO = createRoundedBoxGeometry(0.52, 0.24, 0.4, 0.018, 3);
const NIGHT_STONE_BODY_GEO = createRoundedBoxGeometry(0.5, 0.5, 0.42, 0.026, 3);
const BOOK_LARGE_GEO = createRoundedBoxGeometry(0.18, 0.026, 0.24, 0.005, 2);
const BOOK_SMALL_GEO = createRoundedBoxGeometry(0.15, 0.022, 0.2, 0.005, 2);

// Reading armchair & ottoman
const CHAIR_SEAT_GEO = createRoundedBoxGeometry(0.68, 0.155, 0.64, 0.06, 3);
const CHAIR_LUMBAR_GEO = createRoundedBoxGeometry(0.42, 0.22, 0.11, 0.045, 3);
const OTTOMAN_TOP_GEO = createRoundedBoxGeometry(0.48, 0.15, 0.48, 0.068, 3);

// Dressing table & stool
const VANITY_TOP_GEO = createRoundedBoxGeometry(1.08, 0.135, 0.42, 0.02, 3);
const VANITY_TRAY_GEO = createRoundedBoxGeometry(0.26, 0.016, 0.17, 0.006, 2);

// Wall art relief elements
const ART_RELIEF_RIB_GEO = createRoundedBoxGeometry(0.12, 0.56, 0.026, 0.01, 2);
const ART_FRAME_WIDE_GEO = createRoundedBoxGeometry(1.34, 0.8, 0.036, 0.006, 2);
const ART_FRAME_DIPTYCH_GEO = createRoundedBoxGeometry(0.6, 0.82, 0.034, 0.006, 2);

function createArchHeadboardGeometry(): THREE.ExtrudeGeometry {
  const halfW = 1.06;
  const straightH = 0.66;
  const archR = halfW;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, straightH);
  shape.absarc(0, straightH, archR, 0, Math.PI, false);
  shape.lineTo(-halfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.095,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.024,
    bevelThickness: 0.024,
    curveSegments: 36,
  });
  geo.translate(0, 0, -0.0475);
  geo.computeVertexNormals();
  return geo;
}

function createArchHeadboardRimGeometry(): THREE.TubeGeometry {
  const halfW = 1.072;
  const straightH = 0.66;
  const pts: THREE.Vector3[] = [new THREE.Vector3(-halfW, 0.04, 0), new THREE.Vector3(-halfW, straightH, 0)];
  const steps = 28;
  for (let i = 1; i < steps; i++) {
    const theta = Math.PI - (i / steps) * Math.PI;
    pts.push(new THREE.Vector3(Math.cos(theta) * halfW, straightH + Math.sin(theta) * halfW, 0));
  }
  pts.push(new THREE.Vector3(halfW, straightH, 0));
  pts.push(new THREE.Vector3(halfW, 0.04, 0));
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 52, 0.011, 10, false);
}

function createChairBackrestGeometry(): THREE.ExtrudeGeometry {
  const outerR = 0.41;
  const innerR = 0.305;
  const startAngle = -Math.PI * 0.14;
  const endAngle = Math.PI * 1.14;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.032,
    bevelThickness: 0.032,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createReadingLampArchGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0, 1.32, 0.02),
    new THREE.Vector3(0, 1.72, 0.14),
    new THREE.Vector3(0, 1.84, 0.36),
    new THREE.Vector3(0, 1.74, 0.56),
    new THREE.Vector3(0, 1.58, 0.62),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.011, 10, false);
}

function createLampBaseLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.098, 0.065),
    new THREE.Vector2(0.102, 0.135),
    new THREE.Vector2(0.072, 0.21),
    new THREE.Vector2(0.036, 0.255),
    new THREE.Vector2(0.032, 0.285),
  ];
  return new THREE.LatheGeometry(points, 24);
}

function createPlanterLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.172, 0.06),
    new THREE.Vector2(0.2, 0.18),
    new THREE.Vector2(0.208, 0.32),
    new THREE.Vector2(0.195, 0.42),
    new THREE.Vector2(0.18, 0.44),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createRattanPendantLatheGeometry(): THREE.LatheGeometry {
  const points = [
    new THREE.Vector2(0.06, 0.34),
    new THREE.Vector2(0.16, 0.31),
    new THREE.Vector2(0.29, 0.21),
    new THREE.Vector2(0.34, 0.09),
    new THREE.Vector2(0.29, -0.02),
    new THREE.Vector2(0.2, -0.06),
  ];
  return new THREE.LatheGeometry(points, 28);
}

function createArchMirrorFrameGeometry(): THREE.ExtrudeGeometry {
  const halfW = 0.31;
  const straightH = 0.62;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, straightH);
  shape.absarc(0, straightH, halfW, 0, Math.PI, false);
  shape.lineTo(-halfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.006,
    bevelThickness: 0.006,
    curveSegments: 32,
  });
  geo.computeVertexNormals();
  return geo;
}

function createArchMirrorGlassGeometry(): THREE.ShapeGeometry {
  const halfW = 0.292;
  const straightH = 0.61;
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0.016);
  shape.lineTo(halfW, 0.016);
  shape.lineTo(halfW, straightH);
  shape.absarc(0, straightH, halfW, 0, Math.PI, false);
  shape.lineTo(-halfW, 0.016);
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 32);
  // Normalize UVs cleanly into [0, 1] for diagonal sheen gradient
  const pos = geo.getAttribute("position");
  const uv = geo.getAttribute("uv");
  if (pos && uv) {
    const totalH = straightH + halfW;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + halfW) / (halfW * 2);
      const v = pos.getY(i) / totalH;
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

function createWindowArchGeometry(radius: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.absarc(0, 0, radius, 0, Math.PI, false);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 32);
}

const ARCH_HEADBOARD_GEO = createArchHeadboardGeometry();
const ARCH_HEADBOARD_RIM_GEO = createArchHeadboardRimGeometry();
const CHAIR_BACKREST_GEO = createChairBackrestGeometry();
const READING_LAMP_ARCH_GEO = createReadingLampArchGeometry();
const LAMP_BASE_LATHE_GEO = createLampBaseLatheGeometry();
const PLANTER_LATHE_GEO = createPlanterLatheGeometry();
const RATTAN_PENDANT_LATHE_GEO = createRattanPendantLatheGeometry();
const ARCH_MIRROR_FRAME_GEO = createArchMirrorFrameGeometry();
const ARCH_MIRROR_GLASS_GEO = createArchMirrorGlassGeometry();
const WINDOW_ARCH_BACK_GEO = createWindowArchGeometry(0.72);
const WINDOW_ARCH_GLASS_GEO = createWindowArchGeometry(0.71);

// Cached soft architectural gradient reflection texture for the vanity mirror (no planar mirror cost)
let cachedMirrorGradientTex: THREE.CanvasTexture | null = null;
function getMirrorReflectionTexture(): THREE.CanvasTexture | null {
  if (cachedMirrorGradientTex) return cachedMirrorGradientTex;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const base = ctx.createLinearGradient(0, 0, 256, 512);
  base.addColorStop(0.0, "#EFEAE0");
  base.addColorStop(0.32, "#D8CFC0");
  base.addColorStop(0.54, "#F8F4EC");
  base.addColorStop(0.74, "#C9BFB0");
  base.addColorStop(1.0, "#E3DACB");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 512);

  // Diagonal architectural daylight highlight band
  ctx.save();
  ctx.translate(128, 220);
  ctx.rotate(-0.42);
  const band = ctx.createLinearGradient(-180, 0, 180, 0);
  band.addColorStop(0, "rgba(255,252,246,0)");
  band.addColorStop(0.45, "rgba(255,253,249,0.52)");
  band.addColorStop(0.55, "rgba(255,253,249,0.44)");
  band.addColorStop(1, "rgba(255,252,246,0)");
  ctx.fillStyle = band;
  ctx.fillRect(-180, -320, 360, 640);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedMirrorGradientTex = tex;
  return tex;
}

// Recessed POP ceiling downlight coordinates (2 rows x 3 cols across soffit perimeter)
const DOWNLIGHT_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-1.95, -1.92],
  [-0.35, -1.92],
  [1.75, -1.92],
  [-1.95, 1.92],
  [-0.35, 1.92],
  [1.75, 1.92],
];

// Multi-stem fiddle-leaf fig botanical foliage cards (24 angled crossed alpha-cutout sprigs)
const FIDDLE_LEAF_CARDS: ReadonlyArray<{
  pos: readonly [number, number, number];
  rot: readonly [number, number, number];
  scale: number;
  tint: string;
}> = [
  { pos: [0.02, 1.08, 0.04], rot: [0.22, 0.15, 0.12], scale: 1.06, tint: "#4F6741" },
  { pos: [-0.05, 1.1, -0.02], rot: [-0.18, 1.7, -0.14], scale: 1.02, tint: "#465D39" },
  { pos: [0.16, 1.18, 0.12], rot: [0.3, 0.68, -0.24], scale: 1.08, tint: "#5C744C" },
  { pos: [0.18, 1.2, 0.09], rot: [-0.24, 2.22, 0.2], scale: 0.98, tint: "#536B44" },
  { pos: [-0.17, 1.16, 0.11], rot: [0.24, -0.76, 0.26], scale: 1.04, tint: "#445B38" },
  { pos: [-0.15, 1.19, 0.08], rot: [-0.26, 0.9, -0.22], scale: 0.96, tint: "#587049" },
  { pos: [-0.15, 1.25, -0.13], rot: [-0.28, 2.42, 0.22], scale: 1.05, tint: "#4B623E" },
  { pos: [-0.12, 1.27, -0.11], rot: [0.22, 0.96, -0.18], scale: 0.95, tint: "#617A51" },
  { pos: [0.14, 1.26, -0.14], rot: [-0.25, -2.32, -0.24], scale: 1.04, tint: "#516943" },
  { pos: [0.16, 1.28, -0.1], rot: [0.24, -0.74, 0.18], scale: 0.94, tint: "#667F55" },
  { pos: [0.01, 1.38, 0.15], rot: [0.32, 0.06, 0.08], scale: 1.0, tint: "#566E47" },
  { pos: [0.03, 1.4, 0.13], rot: [-0.18, 1.56, -0.12], scale: 0.92, tint: "#688157" },
  { pos: [-0.01, 1.4, -0.15], rot: [-0.32, 3.02, -0.08], scale: 1.02, tint: "#485E3B" },
  { pos: [-0.04, 1.42, -0.13], rot: [0.2, 1.46, 0.14], scale: 0.94, tint: "#5B734B" },
  { pos: [0.21, 1.42, 0.01], rot: [0.16, 1.52, -0.32], scale: 0.96, tint: "#627B52" },
  { pos: [0.19, 1.44, 0.03], rot: [-0.22, 0.08, 0.28], scale: 0.9, tint: "#4E6640" },
  { pos: [-0.21, 1.4, -0.02], rot: [-0.16, -1.52, 0.3], scale: 0.98, tint: "#49603C" },
  { pos: [-0.19, 1.42, 0.02], rot: [0.22, 0.14, -0.26], scale: 0.92, tint: "#5F784E" },
  { pos: [0.09, 1.54, 0.09], rot: [0.22, 0.74, -0.16], scale: 0.92, tint: "#678056" },
  { pos: [0.07, 1.56, 0.07], rot: [-0.18, 2.26, 0.15], scale: 0.88, tint: "#546C45" },
  { pos: [-0.1, 1.52, 0.08], rot: [0.2, -0.82, 0.18], scale: 0.9, tint: "#5C744C" },
  { pos: [-0.08, 1.54, -0.09], rot: [-0.22, 2.38, 0.16], scale: 0.9, tint: "#4F6741" },
  { pos: [0.08, 1.58, -0.08], rot: [-0.2, -2.24, -0.18], scale: 0.86, tint: "#6A8359" },
  { pos: [0.0, 1.66, 0.01], rot: [0.12, 0.42, -0.08], scale: 0.84, tint: "#6D865C" },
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
 * (or y = 0.020 atop the rug) with depthWrite={false} and polygonOffset.
 */
function ContactShadowDecal({
  width,
  depth,
  texture,
  opacity = 0.84,
  x = 0,
  y = 0.004,
  z = 0,
}: {
  width: number;
  depth: number;
  texture: THREE.CanvasTexture | null;
  opacity?: number;
  x?: number;
  y?: number;
  z?: number;
}) {
  return (
    <mesh
      geometry={SHADOW_DECAL_GEO}
      position={[x, y, z]}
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

// ==================== SINGLE BEDROOM SHOWROOM SCENE ====================

export function BedroomScene({
  state,
  selectedTarget,
  hoveredTarget,
  onSelectTarget,
  onHoverTarget,
}: RoomSceneProps) {
  const customArtUrl = useCustomArtUrl();
  const customArtTex = useCustomArtTexture(customArtUrl);
  const mood = getLightingMood(state.lighting.preset, state.lighting.groups);

  // Architectural surface materials
  const floorMat = resolveSurfaceMaterial(state.surfaces.floor, {
    color: "#C4A47A",
    roughness: 0.54,
    metalness: 0.02,
    textureKind: "oak",
  });
  const wallMainMat = resolveSurfaceMaterial(state.surfaces.wall_main, {
    color: "#F3EDE4",
    roughness: 0.86,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const wallFeatureMat = resolveSurfaceMaterial(state.surfaces.wall_feature, {
    color: "#E4D7C6",
    roughness: 0.72,
    metalness: 0.0,
    textureKind: "fluted",
  });
  const ceilingMat = resolveSurfaceMaterial(state.surfaces.ceiling, {
    color: "#F8F5EF",
    roughness: 0.9,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const skirtingMat = resolveSurfaceMaterial(state.surfaces.skirting, {
    color: "#F0EAE0",
    roughness: 0.62,
    metalness: 0.0,
    textureKind: "plaster",
  });

  // Memoized procedural textures
  const textures = useMemo(
    () => ({
      floor: getProceduralTexture(floorMat.textureKind, 4, 3),
      wallMain: getProceduralTexture(wallMainMat.textureKind, 3, 2),
      wallFeature: getProceduralTexture(wallFeatureMat.textureKind, 6, 1),
      ceiling: getProceduralTexture(ceilingMat.textureKind, 3, 3),
      skirting: getProceduralTexture(skirtingMat.textureKind, 6, 1),
      rug: wovenRugTexture(5, 4),
      boucle: boucleTexture(4, 4),
      boucleLarge: boucleTexture(6, 5),
      fluted: flutedPanelTexture(6, 1),
      oak: oakWoodTexture(2, 2),
      marble: marbleTexture(2, 2),
      travertine: travertineTexture(2, 2),
      plaster: plasterTexture(2, 2),
      brushedMetal: brushedMetalTexture(2, 2),
      leafCard: leafCardTexture(),
      shadowDecal: softShadowDecalTexture(),
      mirrorGradient: getMirrorReflectionTexture(),
    }),
    [
      floorMat.textureKind,
      wallMainMat.textureKind,
      wallFeatureMat.textureKind,
      ceilingMat.textureKind,
      skirtingMat.textureKind,
    ],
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

  const bedSlot = state.slots.bed_main;
  const showBed = bedSlot?.itemId !== null;
  const bedStyle = resolveGeometryStyle(bedSlot?.itemId, [
    ["platform", "upholstered", "boucle"],
    ["timber", "fluted", "oak", "walnut", "canopy"],
    ["arch", "sculptural", "curved", "velvet"],
  ]);
  const bedColor = resolveVariantColor(
    bedSlot?.variantId,
    bedStyle === 1 ? "#B8936A" : bedStyle === 2 ? "#5C1B2C" : "#E8E0D3",
  );

  const beddingSlot = state.slots.bedding_set;
  const showBedding = beddingSlot?.itemId !== null;
  const beddingStyle = resolveGeometryStyle(beddingSlot?.itemId, [
    ["linen", "washed"],
    ["sateen", "velvet", "ivory"],
    ["earth", "oatmeal", "terracotta"],
  ]);
  const beddingColor = resolveVariantColor(
    beddingSlot?.variantId,
    beddingStyle === 1 ? "#F8F4ED" : beddingStyle === 2 ? "#DDD0BE" : "#F3EDE3",
  );
  const throwAccentColor =
    beddingStyle === 2 ? "#9C5B42" : beddingStyle === 1 ? "#58222D" : "#743040";

  const bedBenchSlot = state.slots.bed_bench;
  const showBedBench = bedBenchSlot?.itemId !== null;
  const bedBenchColor = resolveVariantColor(bedBenchSlot?.variantId, "#E6DDD0");

  const nightstandsSlot = state.slots.nightstands;
  const showNightstands = nightstandsSlot?.itemId !== null;
  const nightstandStyle = resolveGeometryStyle(nightstandsSlot?.itemId, [
    ["fluted", "oak"],
    ["floating", "walnut"],
    ["stone", "travertine", "plinth"],
  ]);
  const nightstandColor = resolveVariantColor(
    nightstandsSlot?.variantId,
    nightstandStyle === 1 ? "#5C402E" : nightstandStyle === 2 ? "#DDD1BE" : "#BE9A70",
  );

  const rugSlot = state.slots.bedroom_rug;
  const showRug = rugSlot?.itemId !== null;
  const rugStyle = resolveGeometryStyle(rugSlot?.itemId, [
    ["plush", "boucle", "wool"],
    ["silk", "bamboo"],
    ["woven", "flatweave", "striped"],
  ]);
  const rugColor = resolveVariantColor(rugSlot?.variantId, "#E6DCCA");

  const chairSlot = state.slots.reading_chair;
  const showChair = chairSlot?.itemId !== null;
  const chairStyle = resolveGeometryStyle(chairSlot?.itemId, [
    ["boucle", "cloud"],
    ["oak", "linen", "timber"],
    ["velvet", "channel"],
  ]);
  const chairColor = resolveVariantColor(
    chairSlot?.variantId,
    chairStyle === 2 ? "#5C1B2C" : chairStyle === 1 ? "#D5C6B2" : "#EAE2D5",
  );

  const wardrobeSlot = state.slots.wardrobe_main;
  const showWardrobe = wardrobeSlot?.itemId !== null;
  const wardrobeStyle = resolveGeometryStyle(wardrobeSlot?.itemId, [
    ["oak", "timber", "wood"],
    ["linen", "lacquer", "matte", "plaster"],
    ["glass", "smoked", "bronze", "fluted"],
  ]);
  const wardrobeColor = resolveVariantColor(
    wardrobeSlot?.variantId,
    wardrobeStyle === 2 ? "#4A3E36" : wardrobeStyle === 1 ? "#E2D7C7" : "#C4A37B",
  );

  const dressingSlot = state.slots.dressing_table;
  const showDressingTable = dressingSlot?.itemId !== null;
  const dressingColor = resolveVariantColor(dressingSlot?.variantId, "#BE9C73");

  const pendantSlot = state.slots.pendant_main;
  const showPendant = pendantSlot?.itemId !== null;
  const pendantStyle = resolveGeometryStyle(pendantSlot?.itemId, [
    ["silk", "linen", "drum"],
    ["alabaster", "opal", "globe", "glass"],
    ["paper", "rattan", "woven", "lantern"],
  ]);
  const pendantColor = resolveVariantColor(
    pendantSlot?.variantId,
    pendantStyle === 2 ? "#D8C4A3" : "#F3ECE0",
  );

  const artSlot = state.slots.wall_art_main;
  const showArt = artSlot?.itemId !== null;
  const artStyle = resolveGeometryStyle(artSlot?.itemId, [
    ["ochre", "abstract", "canvas"],
    ["charcoal", "diptych", "botanical", "ink"],
    ["plaster", "relief", "minimalist"],
  ]);
  const artColor = resolveVariantColor(artSlot?.variantId, "#E5DBD0");
  const themeArtAccentHex =
    artSlot?.variantId &&
    /^#[0-9a-fA-F]{6}$/.test(artSlot.variantId) &&
    artSlot.variantId !== "#E5DDD0" &&
    artSlot.variantId !== "#A66B4C" &&
    artSlot.variantId !== "#B89352"
      ? artSlot.variantId
      : bedColor;
  const themeArtTex = useMemo(
    () => getThemeArtworkTexture(state.themeId, themeArtAccentHex),
    [state.themeId, themeArtAccentHex],
  );
  const activeArtTex = customArtTex ?? themeArtTex;

  const plantSlot = state.slots.plant_corner;
  const showPlant = plantSlot?.itemId !== null;
  const planterColor = resolveVariantColor(plantSlot?.variantId, "#DDD4C6");

  const curtainsSlot = state.slots.curtains;
  const showCurtains = curtainsSlot?.itemId !== null;
  const curtainsStyle = resolveGeometryStyle(curtainsSlot?.itemId, [
    ["linen", "voile"],
    ["velvet", "blackout"],
    ["sheer", "ripple"],
  ]);
  const curtainsColor = resolveVariantColor(
    curtainsSlot?.variantId,
    curtainsStyle === 1 ? "#58222D" : curtainsStyle === 2 ? "#F4EFE6" : "#DDD1BF",
  );

  // ==================== HIGHLIGHT STATES ====================

  const hFloor = getHighlightState(selectedTarget, hoveredTarget, "surface", "floor");
  const hSkirting = getHighlightState(selectedTarget, hoveredTarget, "surface", "skirting");
  const hWallMain = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_main");
  const hWallFeature = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_feature");
  const hCeiling = getHighlightState(selectedTarget, hoveredTarget, "surface", "ceiling");

  const hBed = getHighlightState(selectedTarget, hoveredTarget, "slot", "bed_main");
  const hBedding = getHighlightState(selectedTarget, hoveredTarget, "slot", "bedding_set");
  const hBedBench = getHighlightState(selectedTarget, hoveredTarget, "slot", "bed_bench");
  const hNightstands = getHighlightState(selectedTarget, hoveredTarget, "slot", "nightstands");
  const hRug = getHighlightState(selectedTarget, hoveredTarget, "slot", "bedroom_rug");
  const hChair = getHighlightState(selectedTarget, hoveredTarget, "slot", "reading_chair");
  const hWardrobe = getHighlightState(selectedTarget, hoveredTarget, "slot", "wardrobe_main");
  const hDressing = getHighlightState(selectedTarget, hoveredTarget, "slot", "dressing_table");
  const hPendant = getHighlightState(selectedTarget, hoveredTarget, "slot", "pendant_main");
  const hArt = getHighlightState(selectedTarget, hoveredTarget, "slot", "wall_art_main");
  const hPlant = getHighlightState(selectedTarget, hoveredTarget, "slot", "plant_corner");
  const hCurtains = getHighlightState(selectedTarget, hoveredTarget, "slot", "curtains");

  return (
    <group name="room__bedroom-01">
      {/* ==================== 1. ARCHITECTURAL SHELL (5.6m x 4.4m x 3.0m) ==================== */}

      {/* Floor (`surf__floor`) at y = 0.000 */}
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

      {/* Architectural Baseboard Skirting (`surf__skirting`, 11cm tall, >= 4mm proud of walls & floor) */}
      <group name="surf__skirting" {...bindTarget("surface", "skirting")}>
        {/* Back wall skirting */}
        <mesh position={[0, SKIRT_H / 2 + 0.004, -ROOM_D / 2 + 0.015]} receiveShadow>
          <boxGeometry args={[ROOM_W - 0.01, SKIRT_H, 0.022]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Left wall skirting */}
        <mesh position={[-ROOM_W / 2 + 0.015, SKIRT_H / 2 + 0.004, 0]} receiveShadow>
          <boxGeometry args={[0.022, SKIRT_H, ROOM_D - 0.01]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Right wall skirting (segmented cleanly around the interior door at z = 1.64) */}
        <mesh position={[ROOM_W / 2 - 0.015, SKIRT_H / 2 + 0.004, -0.52]} receiveShadow>
          <boxGeometry args={[0.022, SKIRT_H, 3.34]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Front wall skirting */}
        <mesh position={[0, SKIRT_H / 2 + 0.004, ROOM_D / 2 - 0.015]} receiveShadow>
          <boxGeometry args={[ROOM_W - 0.01, SKIRT_H, 0.022]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
      </group>

      {/* Back Feature Wall with Fluted Architectural Headboard Panel & Brass Inlays (`surf__wall_feature`) */}
      <group name="surf__wall_feature" {...bindTarget("surface", "wall_feature")}>
        {/* Back wall plane */}
        <mesh position={[0, ROOM_H / 2, -ROOM_D / 2]} receiveShadow>
          <planeGeometry args={[ROOM_W, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallFeature.isSelected ? 0.11 : hWallFeature.isHovered ? 0.05 : 0}
          />
        </mesh>
        {/* Fluted architectural headboard wall panel (back at -2.195, front at -2.150, above skirting) */}
        <mesh position={[BED_AXIS_X, 1.49, -ROOM_D / 2 + 0.0275]} castShadow receiveShadow>
          <boxGeometry args={[3.28, 2.74, 0.045]} />
          <meshStandardMaterial
            color={wallFeatureMat.color}
            map={textures.wallFeature}
            roughness={wallFeatureMat.roughness}
            metalness={wallFeatureMat.metalness}
            emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallFeature.isSelected ? 0.14 : hWallFeature.isHovered ? 0.07 : 0}
          />
        </mesh>
        {/* Subtle vertical brushed-brass inlay channels (cleanly >= 4mm proud of panel front) */}
        {[-1.98, -1.24, 0.54, 1.28].map((px) => (
          <mesh key={px} position={[px, 1.49, -ROOM_D / 2 + 0.056]}>
            <boxGeometry args={[0.012, 2.74, 0.008]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.26}
            />
          </mesh>
        ))}
        {/* Horizontal brass header trim rail */}
        <mesh position={[BED_AXIS_X, 2.86, -ROOM_D / 2 + 0.056]}>
          <boxGeometry args={[3.28, 0.014, 0.008]} />
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.26}
          />
        </mesh>
      </group>

      {/* Main Perimeter Walls (`surf__wall_main`) */}
      <group name="surf__wall_main" {...bindTarget("surface", "wall_main")}>
        {/* Left wall */}
        <mesh position={[-ROOM_W / 2, ROOM_H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[ROOM_D, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            emissive={hWallMain.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallMain.isSelected ? 0.12 : hWallMain.isHovered ? 0.06 : 0}
          />
        </mesh>
        {/* Right wall */}
        <mesh position={[ROOM_W / 2, ROOM_H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[ROOM_D, ROOM_H]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
            emissive={hWallMain.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallMain.isSelected ? 0.12 : hWallMain.isHovered ? 0.06 : 0}
          />
        </mesh>
        {/* Front wall (FrontSide only so rear camera orbits stay unobstructed) */}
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

      {/* Fixed Arched Daylight Window on Left Wall (glass depthWrite={false}, daylight glow backing) */}
      <group
        name="arch__window_left"
        position={[-ROOM_W / 2, 0, 0.1]}
        rotation={[0, Math.PI / 2, 0]}
      >
        {/* Honed marble sill */}
        <mesh position={[0, 0.44, 0.075]} castShadow receiveShadow>
          <boxGeometry args={[1.66, 0.052, 0.17]} />
          <meshStandardMaterial color="#E6DDD0" map={textures.marble} roughness={0.32} />
        </mesh>
        {/* Architectural plaster reveal jambs */}
        {[-0.75, 0.75].map((jx) => (
          <mesh key={jx} position={[jx, 1.24, 0.022]}>
            <boxGeometry args={[0.055, 1.56, 0.036]} />
            <meshStandardMaterial color={wallMainMat.color} roughness={0.86} />
          </mesh>
        ))}
        {/* Daylight glow backing at z = +0.012 (12mm proud of left wall) */}
        <mesh position={[0, 1.24, 0.012]}>
          <planeGeometry args={[1.44, 1.54]} />
          <meshStandardMaterial
            color={mood.windowColor}
            emissive={mood.windowColor}
            emissiveIntensity={mood.windowEmissive}
            roughness={0.22}
          />
        </mesh>
        <mesh geometry={WINDOW_ARCH_BACK_GEO} position={[0, 2.01, 0.012]}>
          <meshStandardMaterial
            color={mood.windowColor}
            emissive={mood.windowColor}
            emissiveIntensity={mood.windowEmissive}
            roughness={0.22}
          />
        </mesh>
        {/* Translucent glazing pane at z = +0.022 (10mm proud of glow, depthWrite={false}) */}
        <mesh position={[0, 1.24, 0.022]} renderOrder={2}>
          <planeGeometry args={[1.42, 1.52]} />
          <meshStandardMaterial
            color="#E8F0F6"
            transparent
            opacity={0.18}
            roughness={0.08}
            metalness={0.14}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={WINDOW_ARCH_GLASS_GEO} position={[0, 2.01, 0.022]} renderOrder={2}>
          <meshStandardMaterial
            color="#E8F0F6"
            transparent
            opacity={0.18}
            roughness={0.08}
            metalness={0.14}
            depthWrite={false}
          />
        </mesh>
        {/* Dark-bronze arched outer frame & architectural mullions at z = +0.034 */}
        <mesh position={[0, 2.01, 0.034]}>
          <ringGeometry args={[0.69, 0.745, 36, 1, 0, Math.PI]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
        {/* Side bronze stiles */}
        {[-0.715, 0.715].map((sx) => (
          <mesh key={sx} position={[sx, 1.24, 0.034]}>
            <boxGeometry args={[0.036, 1.56, 0.024]} />
            <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
          </mesh>
        ))}
        {/* Center vertical & horizontal mullions */}
        <mesh position={[0, 1.58, 0.036]}>
          <boxGeometry args={[0.026, 2.24, 0.024]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
        <mesh position={[0, 2.01, 0.036]}>
          <boxGeometry args={[1.44, 0.032, 0.024]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
        <mesh position={[0, 1.28, 0.036]}>
          <boxGeometry args={[1.44, 0.024, 0.024]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
      </group>

      {/* Interior Architectural Bedroom Door on Right Wall (`arch__door_right`) */}
      <group
        name="arch__door_right"
        position={[ROOM_W / 2, 0, 1.64]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        {/* Shadow-gap architrave casing (back at +0.004 off wall) */}
        <mesh position={[-0.455, 1.13, 0.016]} receiveShadow>
          <boxGeometry args={[0.065, 2.26, 0.024]} />
          <meshStandardMaterial color="#DFD5C6" roughness={0.62} />
        </mesh>
        <mesh position={[0.455, 1.13, 0.016]} receiveShadow>
          <boxGeometry args={[0.065, 2.26, 0.024]} />
          <meshStandardMaterial color="#DFD5C6" roughness={0.62} />
        </mesh>
        <mesh position={[0, 2.245, 0.016]} receiveShadow>
          <boxGeometry args={[0.975, 0.065, 0.024]} />
          <meshStandardMaterial color="#DFD5C6" roughness={0.62} />
        </mesh>
        {/* Solid flush vertical-grain oak door leaf */}
        <mesh position={[0, 1.11, 0.026]} castShadow receiveShadow>
          <boxGeometry args={[0.84, 2.2, 0.036]} />
          <meshStandardMaterial color="#BD9A72" map={textures.oak} roughness={0.5} />
        </mesh>
        {/* Subtle inset architectural panel mouldings (>= 4mm proud of door leaf face at 0.044) */}
        <mesh position={[0, 1.56, 0.05]}>
          <boxGeometry args={[0.62, 0.92, 0.01]} />
          <meshStandardMaterial color="#B5926A" map={textures.oak} roughness={0.54} />
        </mesh>
        <mesh position={[0, 0.58, 0.05]}>
          <boxGeometry args={[0.62, 0.72, 0.01]} />
          <meshStandardMaterial color="#B5926A" map={textures.oak} roughness={0.54} />
        </mesh>
        {/* Brushed-brass escutcheon rosette & lever handle */}
        <mesh position={[0.33, 1.02, 0.052]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.01, 18]} />
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0.33, 1.02, 0.072]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.034, 12]} />
          <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
        </mesh>
        <mesh position={[0.275, 1.02, 0.088]}>
          <boxGeometry args={[0.12, 0.016, 0.012]} />
          <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
        </mesh>
      </group>

      {/* Recessed POP Tray Ceiling with Cove LED Strip & Downlight Grid (`surf__ceiling`) */}
      <group name="surf__ceiling" {...bindTarget("surface", "ceiling")}>
        {/* Main ceiling coffer plane at y = 3.0 */}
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
        {/* 4-sided recessed POP tray soffits (bottom at y = 2.87) */}
        <mesh position={[0, ROOM_H - 0.065, -ROOM_D / 2 + 0.27]}>
          <boxGeometry args={[ROOM_W, 0.13, 0.54]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>
        <mesh position={[0, ROOM_H - 0.065, ROOM_D / 2 - 0.27]}>
          <boxGeometry args={[ROOM_W, 0.13, 0.54]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>
        <mesh position={[-ROOM_W / 2 + 0.27, ROOM_H - 0.065, 0]}>
          <boxGeometry args={[0.54, 0.13, ROOM_D - 1.08]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>
        <mesh position={[ROOM_W / 2 - 0.27, ROOM_H - 0.065, 0]}>
          <boxGeometry args={[0.54, 0.13, ROOM_D - 1.08]} />
          <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
        </mesh>

        {/* Continuous 4-sided warm LED cove strip inside tray recess */}
        <mesh position={[0, ROOM_H - 0.036, -ROOM_D / 2 + 0.555]}>
          <boxGeometry args={[ROOM_W - 1.12, 0.022, 0.022]} />
          <meshStandardMaterial
            color="#FFF3DA"
            emissive="#FFD898"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>
        <mesh position={[0, ROOM_H - 0.036, ROOM_D / 2 - 0.555]}>
          <boxGeometry args={[ROOM_W - 1.12, 0.022, 0.022]} />
          <meshStandardMaterial
            color="#FFF3DA"
            emissive="#FFD898"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>
        <mesh position={[-ROOM_W / 2 + 0.555, ROOM_H - 0.036, 0]}>
          <boxGeometry args={[0.022, 0.022, ROOM_D - 1.12]} />
          <meshStandardMaterial
            color="#FFF3DA"
            emissive="#FFD898"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>
        <mesh position={[ROOM_W / 2 - 0.555, ROOM_H - 0.036, 0]}>
          <boxGeometry args={[0.022, 0.022, ROOM_D - 1.12]} />
          <meshStandardMaterial
            color="#FFF3DA"
            emissive="#FFD898"
            emissiveIntensity={mood.coveEmissive}
          />
        </mesh>

        {/* Architectural recessed downlight grid across perimeter soffits */}
        {DOWNLIGHT_COORDS.map(([dx, dz], idx) => (
          <group key={idx} position={[dx, ROOM_H - 0.134, dz]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.036, 0.052, 20]} />
              <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.4} metalness={0.5} />
            </mesh>
            <mesh position={[0, -0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.035, 18]} />
              <meshStandardMaterial
                color="#FFF8EA"
                emissive="#FFD898"
                emissiveIntensity={mood.ceilingEmissive}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* ==================== 2. SCULPTED BEDROOM SUITE FURNITURE ==================== */}

      {/* 1. Layered Sheer Curtains & Velvet Drapes (`slot__curtains`) */}
      {showCurtains && (
        <group
          name="slot__curtains"
          position={[-ROOM_W / 2 + 0.14, 0, 0.1]}
          rotation={[0, Math.PI / 2, 0]}
          {...bindTarget("slot", "curtains")}
        >
          {/* Full-width brushed-brass rod, finials & wall brackets */}
          <mesh position={[0, 2.83, 0.01]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.013, 0.013, 2.34, 16]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.24}
            />
          </mesh>
          {[-1.18, 1.18].map((fx) => (
            <mesh key={fx} position={[fx, 2.83, 0.01]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.045, 16]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
            </mesh>
          ))}
          {[-1.08, 0, 1.08].map((bx) => (
            <mesh key={bx} position={[bx, 2.83, -0.055]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.12, 10]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
            </mesh>
          ))}

          {/* Inner layered sheer voile curtain ripples spanning the arched window */}
          {[-0.62, -0.48, -0.34, -0.2, -0.06, 0.08, 0.22, 0.36, 0.5, 0.64].map((sx, idx) => (
            <mesh
              key={`sheer-${sx}`}
              position={[sx, 1.42, -0.036 + (idx % 2 === 0 ? 0.008 : -0.008)]}
              renderOrder={3}
            >
              <cylinderGeometry args={[0.034, 0.04, 2.78, 12]} />
              <meshStandardMaterial
                color="#FAF6EF"
                roughness={0.94}
                transparent
                opacity={0.34}
                depthWrite={false}
              />
            </mesh>
          ))}

          {/* Floor-to-ceiling sculpted velvet / linen drapery stacks */}
          {[-1.05, -0.95, -0.85, -0.75, 0.75, 0.85, 0.95, 1.05].map((dx, idx) => (
            <group key={`drape-${dx}`}>
              {/* Brass curtain ring */}
              <mesh position={[dx, 2.83, 0.01]} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.02, 0.004, 8, 16]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.85} roughness={0.26} />
              </mesh>
              <mesh
                position={[dx, 1.41, idx % 2 === 0 ? 0.022 : -0.006]}
                castShadow
                receiveShadow
              >
                <cylinderGeometry args={[0.048, 0.064, 2.78, 16]} />
                <meshStandardMaterial
                  color={curtainsColor}
                  map={curtainsStyle === 1 ? undefined : textures.boucle}
                  roughness={curtainsStyle === 1 ? 0.82 : 0.92}
                  transparent={curtainsStyle === 2}
                  opacity={curtainsStyle === 2 ? 0.66 : 1}
                  emissive={hCurtains.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCurtains.isSelected ? 0.2 : hCurtains.isHovered ? 0.1 : 0}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* 2. Plush Woven Bedroom Rug (`slot__bedroom_rug`) cleanly offset at y = 0.008 */}
      {showRug && (
        <group
          name="slot__bedroom_rug"
          position={[BED_AXIS_X, 0.008, -0.36]}
          {...bindTarget("slot", "bedroom_rug")}
        >
          <mesh geometry={BEDROOM_RUG_GEO} position={[0, 0.004, 0]} receiveShadow>
            <meshStandardMaterial
              color={rugColor}
              map={rugStyle === 0 ? textures.boucleLarge : textures.rug}
              roughness={rugStyle === 1 ? 0.78 : 0.96}
              emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hRug.isSelected ? 0.16 : hRug.isHovered ? 0.08 : 0}
            />
          </mesh>
          <SelectionRing
            radiusX={1.72}
            radiusZ={1.42}
            isSelected={hRug.isSelected}
            isHovered={hRug.isHovered}
            y={0.016}
          />
        </group>
      )}

      {/* 3. Sculpted Platform / Timber / Arch Bed (`slot__bed_main`) — 3 distinct styles */}
      {showBed && (
        <group
          name="slot__bed_main"
          position={[BED_AXIS_X, 0, BED_CENTER_Z]}
          {...bindTarget("slot", "bed_main")}
        >
          <ContactShadowDecal
            width={2.36}
            depth={2.48}
            texture={textures.shadowDecal}
            opacity={0.72}
            y={showRug ? 0.02 : 0.004}
          />

          {bedStyle === 0 && (
            /* Style 0: Upholstered Bouclé Platform Bed with rounded side rails & soft headboard */
            <group>
              {/* Recessed dark timber shadow plinth */}
              <mesh position={[0, 0.055, 0]}>
                <boxGeometry args={[1.82, 0.07, 2.08]} />
                <meshStandardMaterial color="#3A2F27" roughness={0.62} />
              </mesh>
              {/* Soft rounded upholstered perimeter platform */}
              <mesh geometry={BED0_BASE_GEO} position={[0, 0.21, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={bedColor}
                  map={textures.boucle}
                  roughness={0.93}
                  emissive={hBed.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBed.isSelected ? 0.14 : hBed.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Wide architectural winged bouclé headboard */}
              <mesh
                geometry={BED0_HEADBOARD_GEO}
                position={[0, 0.78, -1.06]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color={bedColor}
                  map={textures.boucle}
                  roughness={0.93}
                  emissive={hBed.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBed.isSelected ? 0.14 : hBed.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* 5 plush rounded vertical channel cushions */}
              {[-0.86, -0.43, 0, 0.43, 0.86].map((hx) => (
                <mesh
                  key={hx}
                  geometry={BED0_CUSHION_PANEL_GEO}
                  position={[hx, 0.79, -0.975]}
                  castShadow
                >
                  <meshStandardMaterial color={bedColor} map={textures.boucle} roughness={0.95} />
                </mesh>
              ))}
              {/* Subtle brass vertical side accents */}
              {[-1.19, 1.19].map((px) => (
                <mesh key={px} position={[px, 0.78, -1.03]}>
                  <boxGeometry args={[0.012, 1.04, 0.022]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.86}
                    roughness={0.26}
                  />
                </mesh>
              ))}
            </group>
          )}

          {bedStyle === 1 && (
            /* Style 1: Fluted Timber Frame with tapered legs & brass trim */
            <group>
              {([
                [-0.9, -0.98],
                [0.9, -0.98],
                [-0.9, 1.0],
                [0.9, 1.0],
              ] as const).map(([lx, lz], i) => (
                <group key={i} position={[lx, 0, lz]}>
                  <mesh position={[0, 0.1, 0]} castShadow>
                    <cylinderGeometry args={[0.028, 0.018, 0.18, 14]} />
                    <meshStandardMaterial color="#4D3624" map={textures.oak} roughness={0.48} />
                  </mesh>
                  {/* Brushed brass leg ferrule */}
                  <mesh position={[0, 0.032, 0]}>
                    <cylinderGeometry args={[0.02, 0.018, 0.044, 14]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                </group>
              ))}
              {/* Rounded solid timber platform frame */}
              <mesh geometry={BED1_FRAME_GEO} position={[0, 0.255, 0.01]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={bedColor}
                  map={textures.oak}
                  roughness={0.5}
                  emissive={hBed.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBed.isSelected ? 0.14 : hBed.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Subtle recessed brass perimeter trim rail */}
              <mesh position={[0, 0.172, 1.114]}>
                <boxGeometry args={[1.94, 0.014, 0.01]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {/* Fluted timber headboard + brass top cap & framing stiles */}
              <mesh
                geometry={BED1_HEADBOARD_GEO}
                position={[0, 0.85, -1.06]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color={bedColor}
                  map={textures.fluted}
                  roughness={0.54}
                  emissive={hBed.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBed.isSelected ? 0.14 : hBed.isHovered ? 0.07 : 0}
                />
              </mesh>
              <mesh position={[0, 1.48, -1.06]}>
                <boxGeometry args={[2.18, 0.022, 0.115]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {[-1.08, 1.08].map((sx) => (
                <mesh key={sx} position={[sx, 0.85, -1.06]}>
                  <boxGeometry args={[0.02, 1.26, 0.112]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
            </group>
          )}

          {bedStyle === 2 && (
            /* Style 2: Sculptural Arch Velvet Headboard Bed with brushed-brass plinth base */
            <group>
              {/* Recessed brushed-brass plinth base */}
              <mesh position={[0, 0.056, 0]}>
                <boxGeometry args={[1.86, 0.08, 2.08]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.84}
                  roughness={0.28}
                />
              </mesh>
              {/* Upholstered velvet platform base */}
              <mesh geometry={BED2_BASE_GEO} position={[0, 0.21, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={bedColor}
                  roughness={0.84}
                  emissive={hBed.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBed.isSelected ? 0.14 : hBed.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Sculptural extruded arch velvet headboard */}
              <mesh
                geometry={ARCH_HEADBOARD_GEO}
                position={[0, 0.18, -1.06]}
                castShadow
                receiveShadow
              >
                <meshStandardMaterial
                  color={bedColor}
                  roughness={0.84}
                  emissive={hBed.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBed.isSelected ? 0.14 : hBed.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Tubular brushed-brass arch halo trim */}
              <mesh geometry={ARCH_HEADBOARD_RIM_GEO} position={[0, 0.18, -1.005]}>
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
            </group>
          )}

          {/* Fallback mattress when bedding_set is hidden so the bed frame still reads complete */}
          {!showBedding && (
            <mesh geometry={MATTRESS_GEO} position={[0, 0.42, 0.02]} castShadow receiveShadow>
              <meshStandardMaterial color="#F6F2EA" roughness={0.88} />
            </mesh>
          )}

          <SelectionRing
            radiusX={1.24}
            radiusZ={1.28}
            isSelected={hBed.isSelected}
            isHovered={hBed.isHovered}
            y={showRug ? 0.024 : 0.013}
          />
        </group>
      )}

      {/* 4. Plush Mattress, Quilted Duvet, Pillows & Folded Knit Throw (`slot__bedding_set`) */}
      {showBedding && (
        <group
          name="slot__bedding_set"
          position={[BED_AXIS_X, 0, BED_CENTER_Z]}
          {...bindTarget("slot", "bedding_set")}
        >
          {/* Rounded plush mattress wrapped in crisp fitted sheet */}
          <mesh geometry={MATTRESS_GEO} position={[0, 0.42, 0.02]} castShadow receiveShadow>
            <meshStandardMaterial color="#F7F3EC" map={textures.plaster} roughness={0.88} />
          </mesh>

          {/* Quilted duvet body */}
          <mesh geometry={DUVET_MAIN_GEO} position={[0, 0.565, 0.24]} castShadow receiveShadow>
            <meshStandardMaterial
              color={beddingColor}
              map={textures.plaster}
              roughness={0.92}
              emissive={hBedding.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hBedding.isSelected ? 0.16 : hBedding.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Soft rounded side overhangs hugging mattress flanks */}
          {[-0.93, 0.93].map((sx) => (
            <mesh
              key={sx}
              geometry={DUVET_SIDE_DRAPE_GEO}
              position={[sx, 0.465, 0.24]}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial color={beddingColor} map={textures.plaster} roughness={0.93} />
            </mesh>
          ))}

          {/* Soft fold-over duvet cuff */}
          <mesh geometry={DUVET_CUFF_GEO} position={[0, 0.625, -0.38]} castShadow>
            <meshStandardMaterial color="#FAF7F1" roughness={0.92} />
          </mesh>

          {/* 2 Back Euro Sham Pillows */}
          {[-0.45, 0.45].map((px) => (
            <mesh
              key={`euro-${px}`}
              geometry={EURO_PILLOW_GEO}
              position={[px, 0.74, -0.82]}
              rotation={[-0.22, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color={beddingColor} map={textures.boucle} roughness={0.93} />
            </mesh>
          ))}

          {/* 2 Plush Sleeping Pillows */}
          {[-0.42, 0.42].map((px) => (
            <mesh
              key={`sleep-${px}`}
              geometry={SLEEP_PILLOW_GEO}
              position={[px, 0.68, -0.66]}
              rotation={[-0.3, 0, 0]}
              castShadow
            >
              <meshStandardMaterial color="#DDD0BE" map={textures.plaster} roughness={0.9} />
            </mesh>
          ))}

          {/* Sculpted Bolster Lumbar Cushion */}
          <mesh position={[0, 0.635, -0.5]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.076, 0.076, 0.68, 18]} />
            <meshStandardMaterial color={throwAccentColor} map={textures.boucle} roughness={0.86} />
          </mesh>
          {/* Subtle brass button caps on bolster ends */}
          {[-0.344, 0.344].map((bx) => (
            <mesh key={bx} position={[bx, 0.635, -0.5]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.018, 0.018, 0.008, 12]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.84} roughness={0.28} />
            </mesh>
          ))}

          {/* Folded knit throw across foot of bed + tailored waterfall side flaps */}
          <mesh geometry={THROW_TOP_GEO} position={[0, 0.632, 0.76]} castShadow receiveShadow>
            <meshStandardMaterial color={throwAccentColor} map={textures.boucle} roughness={0.92} />
          </mesh>
          {[-0.96, 0.96].map((tx) => (
            <mesh key={tx} geometry={THROW_FLAP_GEO} position={[tx, 0.475, 0.76]} castShadow>
              <meshStandardMaterial color={throwAccentColor} map={textures.boucle} roughness={0.92} />
            </mesh>
          ))}
        </group>
      )}

      {/* 5. Sculpted Upholstered Bed Bench (`slot__bed_bench` — additive slot!) */}
      {showBedBench && (
        <group
          name="slot__bed_bench"
          position={[BED_AXIS_X, 0, 0.56]}
          {...bindTarget("slot", "bed_bench")}
        >
          <ContactShadowDecal
            width={1.62}
            depth={0.6}
            texture={textures.shadowDecal}
            opacity={0.7}
            y={showRug ? 0.02 : 0.004}
          />
          {/* 4 Tapered solid-oak legs with brushed-brass ferrules */}
          {([
            [-0.62, -0.15, 0.05, 0.04],
            [0.62, -0.15, -0.05, 0.04],
            [-0.62, 0.15, 0.05, -0.04],
            [0.62, 0.15, -0.05, -0.04],
          ] as const).map(([lx, lz, rz, rx], i) => (
            <group key={i} position={[lx, 0, lz]} rotation={[rx, 0, rz]}>
              <mesh position={[0, 0.175, 0]} castShadow>
                <cylinderGeometry args={[0.022, 0.015, 0.33, 14]} />
                <meshStandardMaterial color="#8E6B47" map={textures.oak} roughness={0.48} />
              </mesh>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.017, 0.015, 0.055, 14]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
            </group>
          ))}
          {/* Horizontal oak stretcher bar */}
          <mesh position={[0, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 1.22, 12]} />
            <meshStandardMaterial color="#8E6B47" map={textures.oak} roughness={0.5} />
          </mesh>
          {/* Rounded timber apron rail */}
          <mesh geometry={BENCH_APRON_GEO} position={[0, 0.335, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#A8845B" map={textures.oak} roughness={0.5} />
          </mesh>
          {/* Sculpted upholstered bouclé cushion */}
          <mesh geometry={BENCH_CUSHION_GEO} position={[0, 0.422, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={bedBenchColor}
              map={textures.boucle}
              roughness={0.92}
              emissive={hBedBench.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hBedBench.isSelected ? 0.16 : hBedBench.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Side cylindrical bolster accents on bench */}
          {[-0.63, 0.63].map((bx) => (
            <mesh key={bx} position={[bx, 0.505, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.052, 0.052, 0.38, 16]} />
              <meshStandardMaterial color={bedBenchColor} map={textures.boucle} roughness={0.94} />
            </mesh>
          ))}
          <SelectionRing
            radiusX={0.84}
            radiusZ={0.34}
            isSelected={hBedBench.isSelected}
            isHovered={hBedBench.isHovered}
            y={showRug ? 0.024 : 0.013}
          />
        </group>
      )}

      {/* 6. Twin Nightstands with Lathe Ceramic Table Lamps, Stacked Books & Scented Candles (`slot__nightstands`) */}
      {showNightstands && (
        <group
          name="slot__nightstands"
          position={[BED_AXIS_X, 0, -1.8]}
          {...bindTarget("slot", "nightstands")}
        >
          {([-1.31, 1.31] as const).map((nx, sideIdx) => (
            <group key={nx} position={[nx, 0, 0]}>
              <ContactShadowDecal
                width={0.68}
                depth={0.56}
                texture={textures.shadowDecal}
                opacity={nightstandStyle === 1 ? 0.48 : 0.78}
              />

              {nightstandStyle === 0 && (
                /* Style 0: Fluted Oak Nightstands with honed travertine top & brass legs */
                <group>
                  {([
                    [-0.19, -0.15],
                    [0.19, -0.15],
                    [-0.19, 0.15],
                    [0.19, 0.15],
                  ] as const).map(([lx, lz], i) => (
                    <mesh key={i} position={[lx, 0.105, lz]} castShadow>
                      <cylinderGeometry args={[0.013, 0.01, 0.21, 12]} />
                      <meshStandardMaterial
                        color={BRASS_HEX}
                        map={textures.brushedMetal}
                        metalness={0.86}
                        roughness={0.24}
                      />
                    </mesh>
                  ))}
                  <mesh
                    geometry={NIGHT_FLUTED_BODY_GEO}
                    position={[0, 0.375, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={nightstandColor}
                      map={textures.fluted}
                      roughness={0.54}
                      emissive={hNightstands.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={
                        hNightstands.isSelected ? 0.16 : hNightstands.isHovered ? 0.08 : 0
                      }
                    />
                  </mesh>
                  <mesh
                    geometry={NIGHT_TOP_SLAB_GEO}
                    position={[0, 0.558, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color="#E5DAC8"
                      map={textures.travertine}
                      roughness={0.34}
                    />
                  </mesh>
                  <mesh position={[0, 0.44, 0.218]}>
                    <boxGeometry args={[0.14, 0.012, 0.016]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
                  </mesh>
                </group>
              )}

              {nightstandStyle === 1 && (
                /* Style 1: Floating Walnut Drawers */
                <group>
                  <mesh
                    geometry={NIGHT_FLOATING_BODY_GEO}
                    position={[0, 0.445, -0.02]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={nightstandColor}
                      map={textures.oak}
                      roughness={0.46}
                      emissive={hNightstands.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={
                        hNightstands.isSelected ? 0.16 : hNightstands.isHovered ? 0.08 : 0
                      }
                    />
                  </mesh>
                  <mesh position={[0, 0.445, 0.19]}>
                    <boxGeometry args={[0.18, 0.012, 0.016]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
                  </mesh>
                </group>
              )}

              {nightstandStyle === 2 && (
                /* Style 2: Monolith Honed Travertine Plinths */
                <group>
                  <mesh position={[0, 0.032, 0]}>
                    <boxGeometry args={[0.42, 0.06, 0.34]} />
                    <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.5} metalness={0.4} />
                  </mesh>
                  <mesh
                    geometry={NIGHT_STONE_BODY_GEO}
                    position={[0, 0.312, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={nightstandColor}
                      map={textures.travertine}
                      roughness={0.38}
                      emissive={hNightstands.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={
                        hNightstands.isSelected ? 0.16 : hNightstands.isHovered ? 0.08 : 0
                      }
                    />
                  </mesh>
                  <mesh position={[0, 0.42, 0.216]}>
                    <boxGeometry args={[0.13, 0.011, 0.014]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                </group>
              )}

              {/* Sculpted Lathe Ceramic Table Lamp + Glowing Linen Shade (lamps group) */}
              <group position={[sideIdx === 0 ? -0.07 : 0.07, 0.57, -0.04]}>
                <mesh geometry={LAMP_BASE_LATHE_GEO} castShadow>
                  <meshStandardMaterial
                    color="#E2D8C8"
                    map={textures.plaster}
                    roughness={0.58}
                  />
                </mesh>
                <mesh position={[0, 0.295, 0]}>
                  <cylinderGeometry args={[0.022, 0.026, 0.03, 16]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
                </mesh>
                {/* Tapered linen drum shade */}
                <mesh position={[0, 0.41, 0]} castShadow>
                  <cylinderGeometry args={[0.105, 0.145, 0.22, 24, 1, true]} />
                  <meshStandardMaterial
                    color="#FFF6E8"
                    emissive="#FFCF86"
                    emissiveIntensity={mood.lampEmissive * 0.92}
                    roughness={0.78}
                    side={THREE.DoubleSide}
                  />
                </mesh>
                {/* Warm bulb glow core */}
                <mesh position={[0, 0.39, 0]}>
                  <sphereGeometry args={[0.04, 14, 14]} />
                  <meshStandardMaterial
                    color="#FFF9EE"
                    emissive="#FFD594"
                    emissiveIntensity={mood.lampEmissive * 1.1}
                  />
                </mesh>
              </group>

              {/* Editorial Props: Stacked Hardcover Books + Scented Candle */}
              {sideIdx === 0 ? (
                <group position={[0.11, 0.572, 0.06]}>
                  <mesh geometry={BOOK_LARGE_GEO} position={[0, 0.013, 0]} rotation={[0, 0.14, 0]}>
                    <meshStandardMaterial color="#DFD4C4" roughness={0.84} />
                  </mesh>
                  <mesh geometry={BOOK_SMALL_GEO} position={[0.005, 0.038, -0.005]} rotation={[0, -0.08, 0]}>
                    <meshStandardMaterial color="#6D2337" roughness={0.8} />
                  </mesh>
                  {/* Scented ceramic candle atop books */}
                  <mesh position={[0.01, 0.075, 0.01]}>
                    <cylinderGeometry args={[0.028, 0.026, 0.052, 16]} />
                    <meshStandardMaterial color="#EAE3D8" roughness={0.48} />
                  </mesh>
                  <mesh position={[0.01, 0.106, 0.01]}>
                    <sphereGeometry args={[0.008, 8, 8]} />
                    <meshStandardMaterial
                      color="#FFE6B0"
                      emissive="#FFB85C"
                      emissiveIntensity={Math.max(0.2, mood.lampEmissive * 0.95)}
                    />
                  </mesh>
                </group>
              ) : (
                <group position={[-0.12, 0.572, 0.07]}>
                  {/* Scented amber glass candle */}
                  <mesh position={[0, 0.036, 0]}>
                    <cylinderGeometry args={[0.032, 0.03, 0.072, 18]} />
                    <meshStandardMaterial color="#6A4832" roughness={0.28} metalness={0.12} />
                  </mesh>
                  <mesh position={[0, 0.076, 0]}>
                    <sphereGeometry args={[0.008, 8, 8]} />
                    <meshStandardMaterial
                      color="#FFE6B0"
                      emissive="#FFB85C"
                      emissiveIntensity={Math.max(0.2, mood.lampEmissive * 0.95)}
                    />
                  </mesh>
                  {/* Small travertine coaster & stoneware cup */}
                  <mesh position={[0.085, 0.006, 0.02]}>
                    <cylinderGeometry args={[0.042, 0.042, 0.01, 18]} />
                    <meshStandardMaterial color="#DFD3BF" map={textures.travertine} roughness={0.42} />
                  </mesh>
                  <mesh position={[0.085, 0.042, 0.02]}>
                    <cylinderGeometry args={[0.028, 0.024, 0.064, 16]} />
                    <meshStandardMaterial color="#E8E1D5" roughness={0.55} />
                  </mesh>
                </group>
              )}
            </group>
          ))}
          <SelectionRing
            radiusX={1.68}
            radiusZ={0.38}
            isSelected={hNightstands.isSelected}
            isHovered={hNightstands.isHovered}
          />
        </group>
      )}

      {/* 7. Sculpted Reading Armchair + Matching Ottoman + Arched Brass Reading Lamp (`slot__reading_chair`) */}
      {showChair && (
        <group
          name="slot__reading_chair"
          position={[-1.92, 0, 1.22]}
          rotation={[0, 0.68, 0]}
          {...bindTarget("slot", "reading_chair")}
        >
          <ContactShadowDecal
            width={0.96}
            depth={0.94}
            texture={textures.shadowDecal}
            opacity={0.78}
          />

          {/* Sculpted Reading Armchair */}
          {([
            [-0.25, -0.22, 0.06, 0.05],
            [0.25, -0.22, -0.06, 0.05],
            [-0.25, 0.22, 0.06, -0.05],
            [0.25, 0.22, -0.06, -0.05],
          ] as const).map(([lx, lz, rz, rx], i) => (
            <group key={i} position={[lx, 0, lz]} rotation={[rx, 0, rz]}>
              <mesh position={[0, 0.14, 0]} castShadow>
                <cylinderGeometry args={[0.02, 0.014, 0.28, 12]} />
                <meshStandardMaterial
                  color={chairStyle === 1 ? "#A8845B" : "#4A3525"}
                  map={textures.oak}
                  roughness={0.48}
                />
              </mesh>
              <mesh position={[0, 0.026, 0]}>
                <cylinderGeometry args={[0.016, 0.014, 0.044, 12]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
              </mesh>
            </group>
          ))}
          {/* Plush rounded seat cushion */}
          <mesh geometry={CHAIR_SEAT_GEO} position={[0, 0.34, 0.03]} castShadow receiveShadow>
            <meshStandardMaterial
              color={chairColor}
              map={chairStyle === 2 ? undefined : textures.boucle}
              roughness={chairStyle === 2 ? 0.82 : 0.92}
              emissive={hChair.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hChair.isSelected ? 0.16 : hChair.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Thick sculpted crescent wraparound backrest */}
          <mesh
            geometry={CHAIR_BACKREST_GEO}
            position={[0, 0.34, -0.02]}
            rotation={[0, -Math.PI, 0]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={chairColor}
              map={chairStyle === 2 ? undefined : textures.boucle}
              roughness={chairStyle === 2 ? 0.82 : 0.92}
              emissive={hChair.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hChair.isSelected ? 0.16 : hChair.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Accent lumbar cushion */}
          <mesh
            geometry={CHAIR_LUMBAR_GEO}
            position={[0, 0.51, -0.18]}
            rotation={[-0.2, 0, 0]}
            castShadow
          >
            <meshStandardMaterial color="#743040" map={textures.boucle} roughness={0.88} />
          </mesh>

          {/* Matching Curved Ottoman */}
          <group position={[0.04, 0, 0.68]}>
            <ContactShadowDecal
              width={0.64}
              depth={0.64}
              texture={textures.shadowDecal}
              opacity={0.72}
            />
            <mesh position={[0, 0.045, 0]}>
              <cylinderGeometry args={[0.21, 0.21, 0.08, 22]} />
              <meshStandardMaterial color="#4A3525" map={textures.oak} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry args={[0.215, 0.215, 0.016, 22]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
            </mesh>
            <mesh geometry={OTTOMAN_TOP_GEO} position={[0, 0.215, 0]} castShadow receiveShadow>
              <meshStandardMaterial
                color={chairColor}
                map={chairStyle === 2 ? undefined : textures.boucle}
                roughness={chairStyle === 2 ? 0.82 : 0.92}
              />
            </mesh>
          </group>

          {/* Slender Arched Brass Reading Lamp in Window Corner */}
          <group position={[-0.46, 0, -0.34]} rotation={[0, 0.62, 0]}>
            <ContactShadowDecal
              width={0.38}
              depth={0.38}
              texture={textures.shadowDecal}
              opacity={0.66}
            />
            <mesh position={[0, 0.028, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.14, 0.148, 0.056, 24]} />
              <meshStandardMaterial color="#E6DDD0" map={textures.marble} roughness={0.3} />
            </mesh>
            <mesh geometry={READING_LAMP_ARCH_GEO} castShadow>
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.22}
              />
            </mesh>
            {/* Spun-brass shade + warm glowing inner diffuser */}
            <mesh position={[0, 1.52, 0.62]} castShadow>
              <cylinderGeometry args={[0.048, 0.135, 0.15, 22, 1, true]} />
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.84}
                roughness={0.26}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh position={[0, 1.48, 0.62]}>
              <sphereGeometry args={[0.055, 14, 14]} />
              <meshStandardMaterial
                color="#FFF8EA"
                emissive="#FFD28A"
                emissiveIntensity={mood.lampEmissive * 1.05}
              />
            </mesh>
          </group>

          <SelectionRing
            radiusX={0.64}
            radiusZ={0.88}
            isSelected={hChair.isSelected}
            isHovered={hChair.isHovered}
          />
        </group>
      )}

      {/* 8. Floor-to-Ceiling Wardrobe (`slot__wardrobe_main` — 3 styles with 3mm door seam reveals & brass pulls) */}
      {showWardrobe && (
        <group
          name="slot__wardrobe_main"
          position={[ROOM_W / 2 - 0.3, 0, 0.05]}
          rotation={[0, -Math.PI / 2, 0]}
          {...bindTarget("slot", "wardrobe_main")}
        >
          <ContactShadowDecal
            width={2.16}
            depth={0.72}
            texture={textures.shadowDecal}
            opacity={0.74}
          />

          {/* Recessed dark-bronze shadow plinth toe-kick */}
          <mesh position={[0, 0.04, -0.02]}>
            <boxGeometry args={[1.98, 0.08, 0.52]} />
            <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.55} />
          </mesh>

          {/* Main carcass body recessed behind doors so 3mm seam reveals show authentic shadow depth */}
          <mesh position={[0, 1.46, -0.02]} castShadow receiveShadow>
            <boxGeometry args={[2.0, 2.76, 0.54]} />
            <meshStandardMaterial
              color={wardrobeStyle === 2 ? "#4A3728" : "#5A4B3E"}
              map={textures.oak}
              roughness={0.62}
            />
          </mesh>

          {/* Interior warm shelves & subtle vertical glow strip visible in Style 2 (Smoked Glass) */}
          {wardrobeStyle === 2 && (
            <group>
              {[0.65, 1.15, 1.65, 2.15].map((sy) => (
                <mesh key={sy} position={[0, sy, 0.06]}>
                  <boxGeometry args={[1.92, 0.026, 0.36]} />
                  <meshStandardMaterial color="#6D5039" map={textures.oak} roughness={0.5} />
                </mesh>
              ))}
              {[-0.94, 0, 0.94].map((lx) => (
                <mesh key={lx} position={[lx, 1.46, 0.22]}>
                  <boxGeometry args={[0.012, 2.52, 0.012]} />
                  <meshStandardMaterial
                    color="#FFE8BE"
                    emissive="#FFCE82"
                    emissiveIntensity={0.25 + mood.lampsFactor * 0.95}
                  />
                </mesh>
              ))}
            </group>
          )}

          {/* 4 Individual Full-Height Door Leaves separated by 4mm genuine reveal gaps */}
          {[-0.75, -0.25, 0.25, 0.75].map((dx, doorIdx) => (
            <group key={dx} position={[dx, 1.46, 0.27]}>
              {wardrobeStyle === 0 && (
                /* Style 0: Floor-to-Ceiling Fluted Oak */
                <mesh castShadow receiveShadow>
                  <boxGeometry args={[0.494, 2.75, 0.026]} />
                  <meshStandardMaterial
                    color={wardrobeColor}
                    map={textures.fluted}
                    roughness={0.52}
                    emissive={hWardrobe.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                    emissiveIntensity={
                      hWardrobe.isSelected ? 0.14 : hWardrobe.isHovered ? 0.07 : 0
                    }
                  />
                </mesh>
              )}

              {wardrobeStyle === 1 && (
                /* Style 1: Matte Lacquer architectural doors with slim perimeter border */
                <group>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[0.494, 2.75, 0.024]} />
                    <meshStandardMaterial
                      color={wardrobeColor}
                      map={textures.plaster}
                      roughness={0.44}
                      emissive={hWardrobe.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={
                        hWardrobe.isSelected ? 0.14 : hWardrobe.isHovered ? 0.07 : 0
                      }
                    />
                  </mesh>
                  {/* Subtle recessed linen/satin inner face */}
                  <mesh position={[0, 0, 0.015]}>
                    <boxGeometry args={[0.42, 2.62, 0.008]} />
                    <meshStandardMaterial color={wardrobeColor} roughness={0.58} />
                  </mesh>
                </group>
              )}

              {wardrobeStyle === 2 && (
                /* Style 2: Smoked Glass & Bronze Frame Doors */
                <group>
                  {/* Bronze perimeter frame stiles & rails */}
                  {[-0.233, 0.233].map((sx) => (
                    <mesh key={sx} position={[sx, 0, 0]} castShadow>
                      <boxGeometry args={[0.026, 2.75, 0.026]} />
                      <meshStandardMaterial
                        color={DARK_BRONZE_HEX}
                        roughness={0.36}
                        metalness={0.62}
                      />
                    </mesh>
                  ))}
                  {[-1.362, 1.362].map((ry) => (
                    <mesh key={ry} position={[0, ry, 0]} castShadow>
                      <boxGeometry args={[0.494, 0.026, 0.026]} />
                      <meshStandardMaterial
                        color={DARK_BRONZE_HEX}
                        roughness={0.36}
                        metalness={0.62}
                      />
                    </mesh>
                  ))}
                  {/* Translucent smoked glass pane (depthWrite={false}) */}
                  <mesh position={[0, 0, 0.004]} renderOrder={2}>
                    <planeGeometry args={[0.44, 2.69]} />
                    <meshStandardMaterial
                      color={wardrobeColor}
                      transparent
                      opacity={0.46}
                      roughness={0.14}
                      metalness={0.22}
                      depthWrite={false}
                      emissive={hWardrobe.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={
                        hWardrobe.isSelected ? 0.2 : hWardrobe.isHovered ? 0.1 : 0
                      }
                    />
                  </mesh>
                </group>
              )}

              {/* Full-height brushed-brass architectural vertical pull */}
              <group position={[doorIdx % 2 === 0 ? 0.2 : -0.2, -0.04, 0.032]}>
                <mesh castShadow>
                  <boxGeometry args={[0.012, 1.48, 0.016]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.88}
                    roughness={0.22}
                  />
                </mesh>
                {[-0.62, 0.62].map((py) => (
                  <mesh key={py} position={[0, py, -0.012]}>
                    <boxGeometry args={[0.01, 0.014, 0.02]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
                  </mesh>
                ))}
              </group>
            </group>
          ))}

          <SelectionRing
            radiusX={1.15}
            radiusZ={0.44}
            isSelected={hWardrobe.isSelected}
            isHovered={hWardrobe.isHovered}
          />
        </group>
      )}

      {/* 9. Slim Floating Vanity / Dressing Table + Arch Mirror + Velvet Stool (`slot__dressing_table` — additive slot!) */}
      {showDressingTable && (
        <group
          name="slot__dressing_table"
          position={[2.06, 0, -1.94]}
          {...bindTarget("slot", "dressing_table")}
        >
          <ContactShadowDecal
            width={1.22}
            depth={0.56}
            texture={textures.shadowDecal}
            opacity={0.68}
          />
          <ContactShadowDecal
            width={0.52}
            depth={0.52}
            texture={textures.shadowDecal}
            opacity={0.72}
            z={0.34}
          />

          {/* Slender brushed-brass side sled legs */}
          {[-0.49, 0.49].map((lx) => (
            <group key={lx} position={[lx, 0, 0]}>
              <mesh position={[0, 0.35, -0.16]} castShadow>
                <cylinderGeometry args={[0.01, 0.01, 0.69, 12]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, 0.35, 0.16]} castShadow>
                <cylinderGeometry args={[0.01, 0.01, 0.69, 12]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, 0.018, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.009, 0.009, 0.33, 10]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          ))}

          {/* Floating rounded vanity console desk with twin drawers */}
          <mesh geometry={VANITY_TOP_GEO} position={[0, 0.74, 0]} castShadow receiveShadow>
            <meshStandardMaterial
              color={dressingColor}
              map={textures.oak}
              roughness={0.48}
              emissive={hDressing.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hDressing.isSelected ? 0.16 : hDressing.isHovered ? 0.08 : 0}
            />
          </mesh>
          {/* Center drawer reveal & twin brass pulls */}
          <mesh position={[0, 0.74, 0.214]}>
            <boxGeometry args={[0.006, 0.11, 0.006]} />
            <meshStandardMaterial color="#4A392B" roughness={0.7} />
          </mesh>
          {[-0.26, 0.26].map((px) => (
            <mesh key={px} position={[px, 0.74, 0.22]}>
              <boxGeometry args={[0.11, 0.012, 0.014]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
          ))}

          {/* Editorial vanity tabletop styling: travertine tray + perfume flacon + ceramic bud vase */}
          <group position={[-0.28, 0.816, -0.02]}>
            <mesh geometry={VANITY_TRAY_GEO} receiveShadow>
              <meshStandardMaterial color="#E5DAC8" map={textures.travertine} roughness={0.36} />
            </mesh>
            {/* Glass perfume flacon + brass cap */}
            <mesh position={[-0.05, 0.048, 0.01]}>
              <cylinderGeometry args={[0.022, 0.024, 0.072, 16]} />
              <meshStandardMaterial color="#EFE3D0" roughness={0.18} metalness={0.1} />
            </mesh>
            <mesh position={[-0.05, 0.094, 0.01]}>
              <cylinderGeometry args={[0.012, 0.012, 0.02, 12]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
            {/* Ceramic bud vase */}
            <mesh position={[0.055, 0.06, -0.02]}>
              <cylinderGeometry args={[0.016, 0.032, 0.105, 18]} />
              <meshStandardMaterial color="#DED4C6" roughness={0.6} />
            </mesh>
          </group>

          {/* Sculptural Rounded-Arch Wall Mirror (subtle fake gradient reflection, zero planar mirror) */}
          <group position={[0, 1.02, -0.25]}>
            <mesh geometry={ARCH_MIRROR_FRAME_GEO} castShadow>
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.88}
                roughness={0.24}
                emissive={hDressing.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hDressing.isSelected ? 0.24 : hDressing.isHovered ? 0.12 : 0}
              />
            </mesh>
            {/* Subtle gradient reflective glass face cleanly offset 4mm proud of frame front */}
            <mesh geometry={ARCH_MIRROR_GLASS_GEO} position={[0, 0, 0.03]}>
              <meshStandardMaterial
                color="#F2ECE2"
                map={textures.mirrorGradient}
                roughness={0.12}
                metalness={0.68}
              />
            </mesh>
          </group>

          {/* Velvet Vanity Stool tucked beneath desk */}
          <group position={[0, 0, 0.34]}>
            <mesh position={[0, 0.04, 0]}>
              <torusGeometry args={[0.165, 0.008, 10, 24]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
            {([
              [-0.12, -0.12],
              [0.12, -0.12],
              [-0.12, 0.12],
              [0.12, 0.12],
            ] as const).map(([sx, sz], i) => (
              <mesh key={i} position={[sx, 0.19, sz]} castShadow>
                <cylinderGeometry args={[0.009, 0.009, 0.36, 10]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
              </mesh>
            ))}
            <mesh position={[0, 0.415, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.195, 0.19, 0.13, 28]} />
              <meshStandardMaterial color="#6D2337" roughness={0.82} />
            </mesh>
            <mesh position={[0, 0.348, 0]}>
              <cylinderGeometry args={[0.198, 0.198, 0.014, 28]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
            </mesh>
          </group>

          <SelectionRing
            radiusX={0.68}
            radiusZ={0.5}
            isSelected={hDressing.isSelected}
            isHovered={hDressing.isHovered}
          />
        </group>
      )}

      {/* 10. Sculpted Ceiling Pendant (`slot__pendant_main` — 3 styles, emissive driven by `ceiling` group) */}
      {showPendant && (
        <group
          name="slot__pendant_main"
          position={[BED_AXIS_X, ROOM_H, -0.58]}
          {...bindTarget("slot", "pendant_main")}
        >
          {/* Ceiling brass canopy & drop stem */}
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.04, 20]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.88}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.008, 0.008, 0.56, 12]} />
            <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
          </mesh>

          {pendantStyle === 0 && (
            /* Style 0: Tiered Linen Drum Shade */
            <group position={[0, -0.66, 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.31, 0.37, 0.24, 36, 1, true]} />
                <meshStandardMaterial
                  color={pendantColor}
                  map={textures.plaster}
                  emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                  emissiveIntensity={hPendant.isSelected ? 1.15 : mood.ceilingEmissive * 0.78}
                  roughness={0.82}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.37, 0.006, 10, 36]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
              </mesh>
              <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.34, 32]} />
                <meshStandardMaterial
                  color="#FFF8EC"
                  emissive="#FFD898"
                  emissiveIntensity={mood.ceilingEmissive}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}

          {pendantStyle === 1 && (
            /* Style 1: Opal Glass Globe inside Brushed-Brass Halo Ring */
            <group position={[0, -0.72, 0]}>
              <mesh castShadow>
                <sphereGeometry args={[0.19, 28, 24]} />
                <meshStandardMaterial
                  color="#FFF9F0"
                  emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                  emissiveIntensity={hPendant.isSelected ? 1.25 : mood.ceilingEmissive * 1.05}
                  roughness={0.24}
                />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.34, 0.012, 12, 42]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <cylinderGeometry args={[0.036, 0.048, 0.06, 18]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          )}

          {pendantStyle === 2 && (
            /* Style 2: Sculptural Woven Rattan Lantern */
            <group position={[0, -0.82, 0]}>
              <mesh geometry={RATTAN_PENDANT_LATHE_GEO} castShadow>
                <meshStandardMaterial
                  color={pendantColor}
                  map={textures.rug}
                  roughness={0.88}
                  side={THREE.DoubleSide}
                  emissive={hPendant.isHighlighted ? GOLD_ACCENT_HEX : "#FFCB7D"}
                  emissiveIntensity={hPendant.isSelected ? 0.8 : mood.ceilingEmissive * 0.42}
                />
              </mesh>
              <mesh position={[0, 0.14, 0]}>
                <sphereGeometry args={[0.1, 18, 16]} />
                <meshStandardMaterial
                  color="#FFF8EA"
                  emissive="#FFD58E"
                  emissiveIntensity={mood.ceilingEmissive * 1.1}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* 11. Framed Headboard Wall Art (`slot__wall_art_main` — 3 distinct styles + curated theme artwork) */}
      {showArt && (
        <group
          name="slot__wall_art_main"
          position={[BED_AXIS_X, 2.02, -ROOM_D / 2 + 0.068]}
          {...bindTarget("slot", "wall_art_main")}
        >
          {activeArtTex ? (
            /* Custom Uploaded Photo (priority) or Curated Theme Artwork framed full-bleed above the headboard */
            <group>
              <mesh geometry={ART_FRAME_WIDE_GEO} castShadow>
                <meshStandardMaterial
                  color={artStyle === 1 ? "#4A3525" : artStyle === 2 ? "#B8956C" : BRASS_HEX}
                  map={artStyle === 0 ? textures.brushedMetal : textures.oak}
                  metalness={artStyle === 0 ? 0.82 : 0.04}
                  roughness={artStyle === 0 ? 0.28 : 0.5}
                  emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.24 : 0}
                />
              </mesh>
              <mesh position={[0, 0, 0.022]}>
                <planeGeometry args={[1.24, 0.7]} />
                <meshStandardMaterial
                  key={customArtTex ? "custom-art" : `theme-art-${state.themeId}-${themeArtAccentHex}`}
                  map={activeArtTex}
                  color="#FFFFFF"
                  roughness={0.55}
                />
              </mesh>
            </group>
          ) : (
            <>
              {artStyle === 0 && (
                /* Style 0: Framed Abstract Canvas */
                <group>
                  <mesh geometry={ART_FRAME_WIDE_GEO} castShadow>
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.82}
                      roughness={0.28}
                      emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.24 : 0}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.022]}>
                    <planeGeometry args={[1.24, 0.7]} />
                    <meshStandardMaterial
                      key="default-art"
                      color={artColor}
                      map={textures.plaster}
                      roughness={0.9}
                    />
                  </mesh>
                  <mesh position={[-0.24, 0.04, 0.027]}>
                    <circleGeometry args={[0.21, 32]} />
                    <meshStandardMaterial color="#B88E60" roughness={0.86} />
                  </mesh>
                  <mesh position={[0.24, -0.05, 0.032]}>
                    <planeGeometry args={[0.38, 0.44]} />
                    <meshStandardMaterial color="#6D2337" roughness={0.84} />
                  </mesh>
                  <mesh position={[0.02, -0.14, 0.037]}>
                    <planeGeometry args={[0.56, 0.12]} />
                    <meshStandardMaterial color="#38322E" roughness={0.86} />
                  </mesh>
                </group>
              )}

              {artStyle === 1 && (
                /* Style 1: Botanical Diptych */
                <group>
                  {([-0.35, 0.35] as const).map((fx, idx) => (
                    <group key={fx} position={[fx, 0, 0]}>
                      <mesh geometry={ART_FRAME_DIPTYCH_GEO} castShadow>
                        <meshStandardMaterial
                          color="#4A3525"
                          map={textures.oak}
                          roughness={0.5}
                          emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                          emissiveIntensity={hArt.isSelected ? 0.45 : hArt.isHovered ? 0.22 : 0}
                        />
                      </mesh>
                      {/* Archival ivory mat */}
                      <mesh position={[0, 0, 0.021]}>
                        <planeGeometry args={[0.52, 0.74]} />
                        <meshStandardMaterial color="#F4EFE6" roughness={0.9} />
                      </mesh>
                      {/* Botanical silhouette card */}
                      <mesh
                        position={[0, 0, 0.026]}
                        rotation={[0, 0, idx === 0 ? 0.08 : -0.1]}
                      >
                        <planeGeometry args={[0.38, 0.48]} />
                        <meshStandardMaterial
                          color="#3C352E"
                          map={textures.leafCard}
                          alphaTest={0.35}
                          roughness={0.88}
                        />
                      </mesh>
                    </group>
                  ))}
                </group>
              )}

              {artStyle === 2 && (
                /* Style 2: Textured Plaster Relief */
                <group>
                  <mesh geometry={ART_FRAME_WIDE_GEO} castShadow>
                    <meshStandardMaterial
                      color="#B8956C"
                      map={textures.oak}
                      roughness={0.52}
                      emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hArt.isSelected ? 0.45 : hArt.isHovered ? 0.22 : 0}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.021]}>
                    <planeGeometry args={[1.24, 0.7]} />
                    <meshStandardMaterial color={artColor} map={textures.plaster} roughness={0.92} />
                  </mesh>
                  {/* Sculpted plaster architectural relief ribs */}
                  {[-0.44, -0.22, 0, 0.22, 0.44].map((rx, idx) => (
                    <mesh
                      key={rx}
                      geometry={ART_RELIEF_RIB_GEO}
                      position={[rx, idx % 2 === 0 ? 0.02 : -0.02, 0.032]}
                      castShadow
                    >
                      <meshStandardMaterial color="#EFE8DD" map={textures.plaster} roughness={0.88} />
                    </mesh>
                  ))}
                </group>
              )}
            </>
          )}
        </group>
      )}

      {/* 12. Multi-Stem Potted Fiddle-Leaf Fig (`slot__plant_corner`) */}
      {showPlant && (
        <group
          name="slot__plant_corner"
          position={[-2.36, 0, -1.76]}
          {...bindTarget("slot", "plant_corner")}
        >
          <ContactShadowDecal
            width={0.62}
            depth={0.62}
            texture={textures.shadowDecal}
            opacity={0.78}
          />
          {/* Ribbed ceramic planter (LatheGeometry) */}
          <mesh geometry={PLANTER_LATHE_GEO} castShadow receiveShadow>
            <meshStandardMaterial
              color={planterColor}
              map={textures.fluted}
              roughness={0.6}
              emissive={hPlant.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hPlant.isSelected ? 0.18 : hPlant.isHovered ? 0.09 : 0}
            />
          </mesh>
          {/* Dark potting soil */}
          <mesh position={[0, 0.425, 0]}>
            <cylinderGeometry args={[0.178, 0.178, 0.024, 20]} />
            <meshStandardMaterial color="#3B2E24" roughness={0.96} />
          </mesh>
          {/* Multi-stem woody trunks */}
          <mesh position={[0, 0.88, 0]} rotation={[0.04, 0, -0.04]} castShadow>
            <cylinderGeometry args={[0.014, 0.026, 0.94, 12]} />
            <meshStandardMaterial color="#5A4535" roughness={0.86} />
          </mesh>
          <mesh position={[0.07, 0.84, 0.05]} rotation={[0.12, 0, -0.18]} castShadow>
            <cylinderGeometry args={[0.01, 0.018, 0.84, 10]} />
            <meshStandardMaterial color="#5F4A39" roughness={0.86} />
          </mesh>
          <mesh position={[-0.07, 0.8, -0.04]} rotation={[-0.1, 0, 0.18]} castShadow>
            <cylinderGeometry args={[0.01, 0.018, 0.78, 10]} />
            <meshStandardMaterial color="#523E2F" roughness={0.86} />
          </mesh>
          {/* Alpha-cutout botanical fiddle-leaf fig foliage cards (`alphaTest={0.45}`) */}
          {FIDDLE_LEAF_CARDS.map((card, idx) => (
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
                roughness={0.68}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
          <SelectionRing
            radiusX={0.34}
            radiusZ={0.34}
            isSelected={hPlant.isSelected}
            isHovered={hPlant.isHovered}
          />
        </group>
      )}
    </group>
  );
}
