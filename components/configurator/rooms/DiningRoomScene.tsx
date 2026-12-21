"use client";

import { useMemo } from "react";
import * as THREE from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { DINING_01_DIMENSIONS } from "@/lib/rooms/dining-01";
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

const ROOM_W = DINING_01_DIMENSIONS.widthM; // 5.6 m
const ROOM_D = DINING_01_DIMENSIONS.depthM; // 4.4 m
const ROOM_H = DINING_01_DIMENSIONS.heightM; // 3.0 m
const SKIRT_H = DINING_01_DIMENSIONS.skirtingHeightM; // 0.11 m

const TABLE_CENTER_Z = 0.12;
const CREDENZA_Z = -1.86;
const FEATURE_PANEL_FRONT_Z = -ROOM_D / 2 + 0.048; // -2.152 m (48mm proud of wall plane -2.200)

// ==================== MODULE-CACHED ARCHITECTURAL GEOMETRIES ====================

const SELECTION_RING_GEO = new THREE.RingGeometry(0.92, 1.0, 48);
const SHADOW_DECAL_GEO = new THREE.PlaneGeometry(1, 1);
const LEAF_CARD_GEO = new THREE.PlaneGeometry(0.34, 0.4);

// Rug rounded slabs (height 0.008m; placed at group y = 0.008 -> world y = 0.008..0.016)
const DINING_RUG_GEO = createRoundedBoxGeometry(3.56, 0.008, 2.54, 0.003, 2);
const DINING_RUG_INNER_GEO = createRoundedBoxGeometry(3.26, 0.008, 2.24, 0.003, 2);
const DINING_RUG_BORDER_LONG_GEO = createRoundedBoxGeometry(3.56, 0.008, 0.14, 0.003, 2);
const DINING_RUG_BORDER_SIDE_GEO = createRoundedBoxGeometry(0.14, 0.008, 2.24, 0.003, 2);

// Dining Table geometries
const TABLE0_TOP_GEO = createRoundedBoxGeometry(2.28, 0.054, 1.04, 0.016, 3);
const TABLE0_APRON_GEO = createRoundedBoxGeometry(1.94, 0.036, 0.72, 0.01, 2);
const TABLE0_PLINTH_GEO = createRoundedBoxGeometry(0.18, 0.68, 0.64, 0.024, 3);
const TABLE0_PLINTH_BASE_GEO = createRoundedBoxGeometry(0.21, 0.034, 0.67, 0.008, 2);
const TABLE1_TRESTLE_LEG_GEO = createRoundedBoxGeometry(0.11, 0.71, 0.16, 0.018, 2);
const TABLE1_BEAM_GEO = createRoundedBoxGeometry(1.36, 0.075, 0.085, 0.014, 2);

// Tablescape runner & folded napkin
const TABLE_RUNNER_GEO = createRoundedBoxGeometry(1.76, 0.006, 0.34, 0.002, 2);
const NAPKIN_GEO = createRoundedBoxGeometry(0.085, 0.014, 0.15, 0.004, 2);

// Dining chair cushions
const CHAIR0_SEAT_GEO = createRoundedBoxGeometry(0.49, 0.085, 0.48, 0.036, 3);
const CHAIR1_SEAT_GEO = createRoundedBoxGeometry(0.46, 0.056, 0.45, 0.024, 3);
const CHAIR2_SEAT_GEO = createRoundedBoxGeometry(0.47, 0.068, 0.46, 0.026, 3);
const CHAIR2_BACK_GEO = createRoundedBoxGeometry(0.45, 0.33, 0.064, 0.024, 3);

// Credenza geometries (3 distinct styles)
const CRED0_BODY_GEO = createRoundedBoxGeometry(2.14, 0.56, 0.46, 0.018, 3);
const CRED0_TOP_GEO = createRoundedBoxGeometry(2.2, 0.034, 0.49, 0.01, 2);
const CRED0_DOOR_GEO = createRoundedBoxGeometry(0.49, 0.49, 0.02, 0.006, 2);

const CRED1_BODY_GEO = createRoundedBoxGeometry(1.92, 0.62, 0.45, 0.024, 3);
const CRED1_TOP_GEO = createRoundedBoxGeometry(2.22, 0.038, 0.49, 0.014, 3);
const CRED1_PLINTH_GEO = createRoundedBoxGeometry(1.96, 0.14, 0.36, 0.016, 2);

const CRED2_BODY_GEO = createRoundedBoxGeometry(2.18, 0.54, 0.46, 0.014, 2);
const CRED2_TOP_GEO = createRoundedBoxGeometry(2.2, 0.028, 0.48, 0.008, 2);
const CRED2_DOOR_GEO = createRoundedBoxGeometry(0.51, 0.48, 0.018, 0.005, 2);

// Art books on credenza
const BOOK_LARGE_GEO = createRoundedBoxGeometry(0.28, 0.03, 0.22, 0.005, 2);
const BOOK_SMALL_GEO = createRoundedBoxGeometry(0.22, 0.024, 0.18, 0.005, 2);

// Chandelier Style 1 linear beam
const CHAND_LINEAR_BEAM_GEO = createRoundedBoxGeometry(1.62, 0.056, 0.068, 0.014, 3);
const CHAND_LINEAR_CANOPY_GEO = createRoundedBoxGeometry(0.92, 0.032, 0.1, 0.008, 2);

// Wall art frames & relief ribs
const ART_DIPTYCH_FRAME_GEO = createRoundedBoxGeometry(1.0, 1.14, 0.036, 0.006, 2);
const ART_TRIPTYCH_FRAME_GEO = createRoundedBoxGeometry(0.6, 1.14, 0.034, 0.006, 2);
const ART_CUSTOM_FRAME_GEO = createRoundedBoxGeometry(1.72, 1.14, 0.036, 0.006, 2);
const ART_RELIEF_RIB_GEO = createRoundedBoxGeometry(0.11, 0.62, 0.022, 0.008, 2);

// Wall sconce backplate
const SCONCE_BACKPLATE_GEO = createRoundedBoxGeometry(0.082, 0.32, 0.022, 0.006, 2);

// Bar cart trays
const BAR_CART_TRAY_GEO = createRoundedBoxGeometry(0.76, 0.026, 0.38, 0.01, 2);
const BAR_CART_WALNUT_APRON_GEO = createRoundedBoxGeometry(0.78, 0.064, 0.4, 0.018, 3);

function boxProjectPlanarUVs(geo: THREE.BufferGeometry): void {
  const posAttr = geo.getAttribute("position");
  const normAttr = geo.getAttribute("normal");
  const uvAttr = geo.getAttribute("uv");
  if (!posAttr || !normAttr || !uvAttr) return;

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const ax = Math.abs(normAttr.getX(i));
    const ay = Math.abs(normAttr.getY(i));
    const az = Math.abs(normAttr.getZ(i));

    if (ay >= ax && ay >= az) {
      uvAttr.setXY(i, x + 0.5, z + 0.5);
    } else if (ax >= ay && ax >= az) {
      uvAttr.setXY(i, z + 0.5, y + 0.5);
    } else {
      uvAttr.setXY(i, x + 0.5, y + 0.5);
    }
  }
  uvAttr.needsUpdate = true;
}

function createOvalTableTopGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absellipse(0, 0, 1.12, 0.5, 0, Math.PI * 2, false, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 48,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();
  boxProjectPlanarUVs(geo);
  return geo;
}

function createDiningChairWrapBackGeometry(): THREE.ExtrudeGeometry {
  const outerR = 0.27;
  const innerR = 0.215;
  const startAngle = Math.PI * 0.02;
  const endAngle = Math.PI * 0.98;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.022,
    bevelThickness: 0.022,
    curveSegments: 26,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  boxProjectPlanarUVs(geo);
  return geo;
}

function createOakChairTopRailGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.225, 0.58, 0.08),
    new THREE.Vector3(-0.22, 0.72, -0.14),
    new THREE.Vector3(-0.12, 0.78, -0.22),
    new THREE.Vector3(0, 0.8, -0.24),
    new THREE.Vector3(0.12, 0.78, -0.22),
    new THREE.Vector3(0.22, 0.72, -0.14),
    new THREE.Vector3(0.225, 0.58, 0.08),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.017, 12, false);
}

function createCantileverSideFrameGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.014, -0.21),
    new THREE.Vector3(0, 0.014, 0.16),
    new THREE.Vector3(0, 0.04, 0.21),
    new THREE.Vector3(0, 0.39, 0.21),
    new THREE.Vector3(0, 0.435, 0.16),
    new THREE.Vector3(0, 0.435, -0.18),
    new THREE.Vector3(0, 0.47, -0.22),
    new THREE.Vector3(0, 0.74, -0.25),
  ]);
  return new THREE.TubeGeometry(curve, 36, 0.012, 10, false);
}

function createCenterpieceBowlGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.085, 0.0),
    new THREE.Vector2(0.092, 0.028),
    new THREE.Vector2(0.155, 0.068),
    new THREE.Vector2(0.195, 0.118),
    new THREE.Vector2(0.184, 0.124),
    new THREE.Vector2(0.14, 0.072),
    new THREE.Vector2(0.01, 0.036),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createCandlestickGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.042, 0.0),
    new THREE.Vector2(0.038, 0.014),
    new THREE.Vector2(0.014, 0.036),
    new THREE.Vector2(0.009, 0.14),
    new THREE.Vector2(0.016, 0.185),
    new THREE.Vector2(0.022, 0.21),
    new THREE.Vector2(0.014, 0.215),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function createDinnerPlateGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.005, 0.0),
    new THREE.Vector2(0.095, 0.0),
    new THREE.Vector2(0.132, 0.014),
    new THREE.Vector2(0.136, 0.02),
    new THREE.Vector2(0.128, 0.021),
    new THREE.Vector2(0.09, 0.006),
    new THREE.Vector2(0.005, 0.006),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createWineGlassGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.004, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.006, 0.012),
    new THREE.Vector2(0.004, 0.088),
    new THREE.Vector2(0.024, 0.108),
    new THREE.Vector2(0.038, 0.145),
    new THREE.Vector2(0.034, 0.19),
    new THREE.Vector2(0.031, 0.19),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createLampBaseLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.072, 0.0),
    new THREE.Vector2(0.098, 0.062),
    new THREE.Vector2(0.104, 0.142),
    new THREE.Vector2(0.074, 0.22),
    new THREE.Vector2(0.034, 0.268),
    new THREE.Vector2(0.028, 0.305),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createTallVaseLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.096, 0.085),
    new THREE.Vector2(0.088, 0.175),
    new THREE.Vector2(0.044, 0.235),
    new THREE.Vector2(0.052, 0.278),
    new THREE.Vector2(0.044, 0.278),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createLowVaseLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.092, 0.062),
    new THREE.Vector2(0.086, 0.125),
    new THREE.Vector2(0.052, 0.165),
    new THREE.Vector2(0.056, 0.185),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

function createDecanterLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.008, 0.0),
    new THREE.Vector2(0.062, 0.0),
    new THREE.Vector2(0.068, 0.06),
    new THREE.Vector2(0.062, 0.135),
    new THREE.Vector2(0.022, 0.178),
    new THREE.Vector2(0.022, 0.228),
    new THREE.Vector2(0.028, 0.236),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function createShakerLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.006, 0.0),
    new THREE.Vector2(0.032, 0.0),
    new THREE.Vector2(0.042, 0.14),
    new THREE.Vector2(0.034, 0.18),
    new THREE.Vector2(0.02, 0.21),
    new THREE.Vector2(0.018, 0.225),
    new THREE.Vector2(0.002, 0.226),
  ];
  return new THREE.LatheGeometry(pts, 18);
}

function createBarCartSideFrameGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.075, 0.195),
    new THREE.Vector3(0, 0.78, 0.195),
    new THREE.Vector3(0, 0.855, 0.135),
    new THREE.Vector3(0, 0.87, 0),
    new THREE.Vector3(0, 0.855, -0.135),
    new THREE.Vector3(0, 0.78, -0.195),
    new THREE.Vector3(0, 0.075, -0.195),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.012, 10, false);
}

function createPlanterLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.178, 0.065),
    new THREE.Vector2(0.208, 0.19),
    new THREE.Vector2(0.214, 0.34),
    new THREE.Vector2(0.2, 0.45),
    new THREE.Vector2(0.184, 0.47),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createWindowArchGeometry(radius: number): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.absarc(0, 0, radius, 0, Math.PI, false);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 32);
}

const TABLE_OVAL_TOP_GEO = createOvalTableTopGeometry();
const DINING_CHAIR_WRAP_BACK_GEO = createDiningChairWrapBackGeometry();
const OAK_CHAIR_RAIL_GEO = createOakChairTopRailGeometry();
const CANTILEVER_SIDE_FRAME_GEO = createCantileverSideFrameGeometry();
const CENTERPIECE_BOWL_GEO = createCenterpieceBowlGeometry();
const CANDLESTICK_GEO = createCandlestickGeometry();
const DINNER_PLATE_GEO = createDinnerPlateGeometry();
const WINE_GLASS_GEO = createWineGlassGeometry();
const LAMP_BASE_LATHE_GEO = createLampBaseLatheGeometry();
const TALL_VASE_GEO = createTallVaseLatheGeometry();
const LOW_VASE_GEO = createLowVaseLatheGeometry();
const DECANTER_GEO = createDecanterLatheGeometry();
const SHAKER_GEO = createShakerLatheGeometry();
const BAR_CART_SIDE_FRAME_GEO = createBarCartSideFrameGeometry();
const PLANTER_LATHE_GEO = createPlanterLatheGeometry();
const WINDOW_ARCH_BACK_GEO = createWindowArchGeometry(0.72);
const WINDOW_ARCH_GLASS_GEO = createWindowArchGeometry(0.71);

// Cached soft architectural mirror sheen texture (zero planar-mirror GPU cost)
let cachedMirrorSheenTex: THREE.CanvasTexture | null = null;
function getMirrorSheenTexture(): THREE.CanvasTexture | null {
  if (cachedMirrorSheenTex) return cachedMirrorSheenTex;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const base = ctx.createLinearGradient(0, 0, 256, 256);
  base.addColorStop(0.0, "#EFEAE0");
  base.addColorStop(0.32, "#D6CCBD");
  base.addColorStop(0.55, "#F9F5EE");
  base.addColorStop(0.76, "#C7BCB0");
  base.addColorStop(1.0, "#E4DACC");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);

  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(-0.46);
  const sheen = ctx.createLinearGradient(-150, 0, 150, 0);
  sheen.addColorStop(0, "rgba(255,253,248,0)");
  sheen.addColorStop(0.45, "rgba(255,253,249,0.54)");
  sheen.addColorStop(0.55, "rgba(255,253,249,0.42)");
  sheen.addColorStop(1, "rgba(255,253,248,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(-150, -200, 300, 400);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cachedMirrorSheenTex = tex;
  return tex;
}

// Recessed ceiling downlight coordinates (2 rows × 3 cols)
const DOWNLIGHT_COORDS: ReadonlyArray<readonly [number, number]> = [
  [-1.92, -1.88],
  [0, -1.88],
  [1.92, -1.88],
  [-1.92, 1.88],
  [0, 1.88],
  [1.92, 1.88],
];

// Six dining chair placements aligned symmetrically along the dining table
const CHAIR_PLACEMENTS: ReadonlyArray<{ x: number; z: number; rotY: number }> = [
  { x: -0.72, z: -0.64, rotY: 0 },
  { x: 0, z: -0.64, rotY: 0 },
  { x: 0.72, z: -0.64, rotY: 0 },
  { x: -0.72, z: 0.64, rotY: Math.PI },
  { x: 0, z: 0.64, rotY: Math.PI },
  { x: 0.72, z: 0.64, rotY: Math.PI },
];

// Multi-stem olive tree botanical foliage cards (24 angled crossed alpha-cutout sprigs)
const OLIVE_LEAF_CARDS: ReadonlyArray<{
  pos: readonly [number, number, number];
  rot: readonly [number, number, number];
  scale: number;
  shade: 0 | 1 | 2;
}> = [
  { pos: [0.02, 1.06, 0.04], rot: [0.22, 0.18, 0.12], scale: 1.04, shade: 0 },
  { pos: [-0.05, 1.08, -0.02], rot: [-0.18, 1.72, -0.14], scale: 1.0, shade: 1 },
  { pos: [0.16, 1.18, 0.12], rot: [0.3, 0.68, -0.24], scale: 1.06, shade: 2 },
  { pos: [0.18, 1.2, 0.09], rot: [-0.24, 2.22, 0.2], scale: 0.96, shade: 0 },
  { pos: [-0.17, 1.16, 0.11], rot: [0.24, -0.76, 0.26], scale: 1.02, shade: 1 },
  { pos: [-0.15, 1.19, 0.08], rot: [-0.26, 0.9, -0.22], scale: 0.94, shade: 2 },
  { pos: [-0.15, 1.26, -0.13], rot: [-0.28, 2.42, 0.22], scale: 1.03, shade: 0 },
  { pos: [-0.12, 1.28, -0.11], rot: [0.22, 0.96, -0.18], scale: 0.94, shade: 2 },
  { pos: [0.14, 1.27, -0.14], rot: [-0.25, -2.32, -0.24], scale: 1.02, shade: 1 },
  { pos: [0.16, 1.29, -0.1], rot: [0.24, -0.74, 0.18], scale: 0.92, shade: 2 },
  { pos: [0.01, 1.38, 0.15], rot: [0.32, 0.06, 0.08], scale: 0.98, shade: 0 },
  { pos: [0.03, 1.4, 0.13], rot: [-0.18, 1.56, -0.12], scale: 0.9, shade: 2 },
  { pos: [-0.01, 1.4, -0.15], rot: [-0.32, 3.02, -0.08], scale: 1.0, shade: 1 },
  { pos: [-0.04, 1.42, -0.13], rot: [0.2, 1.46, 0.14], scale: 0.92, shade: 0 },
  { pos: [0.21, 1.42, 0.01], rot: [0.16, 1.52, -0.32], scale: 0.94, shade: 2 },
  { pos: [0.19, 1.44, 0.03], rot: [-0.22, 0.08, 0.28], scale: 0.88, shade: 0 },
  { pos: [-0.21, 1.4, -0.02], rot: [-0.16, -1.52, 0.3], scale: 0.96, shade: 1 },
  { pos: [-0.19, 1.42, 0.02], rot: [0.22, 0.14, -0.26], scale: 0.9, shade: 2 },
  { pos: [0.09, 1.54, 0.09], rot: [0.22, 0.74, -0.16], scale: 0.9, shade: 2 },
  { pos: [0.07, 1.56, 0.07], rot: [-0.18, 2.26, 0.15], scale: 0.86, shade: 0 },
  { pos: [-0.1, 1.52, 0.08], rot: [0.2, -0.82, 0.18], scale: 0.88, shade: 1 },
  { pos: [-0.08, 1.54, -0.09], rot: [-0.22, 2.38, 0.16], scale: 0.88, shade: 0 },
  { pos: [0.08, 1.58, -0.08], rot: [-0.2, -2.24, -0.18], scale: 0.84, shade: 2 },
  { pos: [0.0, 1.66, 0.01], rot: [0.12, 0.42, -0.08], scale: 0.82, shade: 2 },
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

// ==================== DINING STUDIO SHOWROOM SCENE ====================

export function DiningRoomScene({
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
    color: "#C4A37C",
    roughness: 0.5,
    metalness: 0.02,
    textureKind: "oak",
  });
  const wallMainMat = resolveSurfaceMaterial(state.surfaces.wall_main, {
    color: "#F3EDE2",
    roughness: 0.86,
    metalness: 0.0,
    textureKind: "plaster",
  });
  const wallFeatureMat = resolveSurfaceMaterial(state.surfaces.wall_feature, {
    color: "#E6D9C6",
    roughness: 0.74,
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

  // Ceiling geometry variant: `plain` vs `tray + cove`
  const ceilingMatId = (state.surfaces.ceiling?.materialId ?? "").toLowerCase();
  const isPlainCeiling =
    ceilingMatId.includes("plain") || ceilingMatId.includes("limewash");
  const isTrayCeiling =
    !isPlainCeiling ||
    ceilingMatId.includes("tray") ||
    ceilingMatId.includes("cove") ||
    ceilingMatId.includes("coffer") ||
    ceilingMatId.includes("timber");
  const isTimberCofferCeiling = ceilingMatId.includes("timber");
  const downlightY = isTrayCeiling ? ROOM_H - 0.144 : ROOM_H - 0.006;

  // Memoized procedural textures
  const textures = useMemo(
    () => ({
      floor: getProceduralTexture(floorMat.textureKind, 4, 3),
      wallMain: getProceduralTexture(wallMainMat.textureKind, 3, 2),
      wallFeature: getProceduralTexture(
        wallFeatureMat.textureKind,
        wallFeatureMat.textureKind === "fluted" ? 6 : 3,
        wallFeatureMat.textureKind === "fluted" ? 1 : 2,
      ),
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
      mirrorSheen: getMirrorSheenTexture(),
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

  const tableSlot = state.slots.dining_table;
  const showTable = tableSlot?.itemId !== null;
  const tableStyle = resolveGeometryStyle(tableSlot?.itemId, [
    ["marble", "plinth", "stone"],
    ["walnut", "oval", "trestle", "wood", "timber"],
    ["travertine", "pedestal", "fluted"],
  ]);
  const tableColor = resolveVariantColor(
    tableSlot?.variantId,
    tableStyle === 1 ? "#5A4030" : tableStyle === 2 ? "#DFD2BE" : "#EAE4DA",
  );

  const chairsSlot = state.slots.dining_chairs;
  const showChairs = chairsSlot?.itemId !== null;
  const chairsStyle = resolveGeometryStyle(chairsSlot?.itemId, [
    ["boucle", "wrap", "curved"],
    ["oak", "cane", "timber"],
    ["velvet", "leather", "cognac", "cantilever", "sled"],
  ]);
  const chairColor = resolveVariantColor(
    chairsSlot?.variantId,
    chairsStyle === 2 ? "#9C5B42" : chairsStyle === 1 ? "#C2A178" : "#EDE6DA",
  );

  const credenzaSlot = state.slots.credenza_main;
  const showCredenza = credenzaSlot?.itemId !== null;
  const credenzaStyle = resolveGeometryStyle(credenzaSlot?.itemId, [
    ["fluted", "oak", "reeded"],
    ["travertine", "monolith", "stone"],
    ["lacquer", "walnut", "dark", "brass"],
  ]);
  const credenzaColor = resolveVariantColor(
    credenzaSlot?.variantId,
    credenzaStyle === 2 ? "#4A3426" : credenzaStyle === 1 ? "#DFD4C4" : "#BFA07A",
  );

  const chandelierSlot = state.slots.chandelier_main;
  const showChandelier = chandelierSlot?.itemId !== null;
  const chandelierStyle = resolveGeometryStyle(chandelierSlot?.itemId, [
    ["brass", "globe", "multi"],
    ["alabaster", "linear", "bar"],
    ["bronze", "halo", "ring"],
  ]);
  const chandelierColor = resolveVariantColor(
    chandelierSlot?.variantId,
    chandelierStyle === 2 ? "#5B4A3C" : BRASS_HEX,
  );

  const rugSlot = state.slots.dining_rug;
  const showRug = rugSlot?.itemId !== null;
  const rugStyle = resolveGeometryStyle(rugSlot?.itemId, [
    ["flatweave", "herringbone", "wool"],
    ["bordered", "sisal", "jute"],
    ["tonal", "silk", "blend"],
  ]);
  const rugColor = resolveVariantColor(rugSlot?.variantId, "#DDD2C1");

  const artSlot = state.slots.wall_art_main;
  const showArt = artSlot?.itemId !== null;
  const artStyle = resolveGeometryStyle(artSlot?.itemId, [
    ["plaster", "diptych", "gold"],
    ["ochre", "triptych", "earth"],
    ["charcoal", "mirror", "round"],
  ]);
  const artColor = resolveVariantColor(artSlot?.variantId, "#E5DDD0");
  const themeArtAccentHex =
    artSlot?.variantId &&
    /^#[0-9a-fA-F]{6}$/.test(artSlot.variantId) &&
    artSlot.variantId !== "#E5DDD0" &&
    artSlot.variantId !== "#A66B4C" &&
    artSlot.variantId !== "#B89352"
      ? artSlot.variantId
      : chairColor;
  const themeArtTex = useMemo(
    () => getThemeArtworkTexture(state.themeId, themeArtAccentHex),
    [state.themeId, themeArtAccentHex],
  );

  const barCartSlot = state.slots.bar_cart;
  const showBarCart = barCartSlot?.itemId !== null;
  const barCartStyle = resolveGeometryStyle(barCartSlot?.itemId, [
    ["brass", "marble"],
    ["walnut", "travertine", "fluted"],
    ["bronze", "glass", "smoked"],
  ]);
  const barCartColor = resolveVariantColor(
    barCartSlot?.variantId,
    barCartStyle === 1 ? "#5A4030" : barCartStyle === 2 ? "#5B4A3C" : BRASS_HEX,
  );

  const sconcesSlot = state.slots.wall_sconces;
  const showSconces = sconcesSlot?.itemId !== null;
  const sconceStyle = resolveGeometryStyle(sconcesSlot?.itemId, [
    ["alabaster", "fluted"],
    ["linear", "column"],
    ["disc", "halo", "backlit"],
  ]);
  const sconceColor = resolveVariantColor(
    sconcesSlot?.variantId,
    sconceStyle === 2 ? "#5B4A3C" : BRASS_HEX,
  );

  const plantSlot = state.slots.plant_corner;
  const showPlant = plantSlot?.itemId !== null;
  const plantStyle = resolveGeometryStyle(plantSlot?.itemId, [
    ["olive", "limestone"],
    ["ficus", "ceramic", "urn"],
    ["palm", "terracotta"],
  ]);
  const planterColor = resolveVariantColor(
    plantSlot?.variantId,
    plantStyle === 2 ? "#B66A4A" : "#DDD4C6",
  );

  const curtainsSlot = state.slots.curtains;
  const showCurtains = curtainsSlot?.itemId !== null;
  const curtainsStyle = resolveGeometryStyle(curtainsSlot?.itemId, [
    ["linen", "voile"],
    ["velvet", "blackout"],
    ["sheer", "ripple"],
  ]);
  const curtainsColor = resolveVariantColor(
    curtainsSlot?.variantId,
    curtainsStyle === 1 ? "#58222D" : curtainsStyle === 2 ? "#F4EFE6" : "#E5DDD0",
  );

  // Foliage tints tailored per botanical style
  const leafPalette: readonly [string, string, string] =
    plantStyle === 1
      ? ["#455E3A", "#526D45", "#5F7B50"]
      : plantStyle === 2
        ? ["#3D593A", "#4C6A46", "#5D7D54"]
        : ["#5B6A4D", "#6C7C5B", "#7C8B69"];

  // Dynamic AO / SelectionRing Y offsets for items sitting atop the dining rug
  const onRugAoY = showRug ? 0.02 : 0.004;
  const onRugRingY = showRug ? 0.028 : 0.013;

  // ==================== HIGHLIGHT STATES ====================

  const hFloor = getHighlightState(selectedTarget, hoveredTarget, "surface", "floor");
  const hSkirting = getHighlightState(selectedTarget, hoveredTarget, "surface", "skirting");
  const hWallMain = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_main");
  const hWallFeature = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall_feature");
  const hCeiling = getHighlightState(selectedTarget, hoveredTarget, "surface", "ceiling");

  const hTable = getHighlightState(selectedTarget, hoveredTarget, "slot", "dining_table");
  const hChairs = getHighlightState(selectedTarget, hoveredTarget, "slot", "dining_chairs");
  const hCredenza = getHighlightState(selectedTarget, hoveredTarget, "slot", "credenza_main");
  const hChandelier = getHighlightState(selectedTarget, hoveredTarget, "slot", "chandelier_main");
  const hRug = getHighlightState(selectedTarget, hoveredTarget, "slot", "dining_rug");
  const hArt = getHighlightState(selectedTarget, hoveredTarget, "slot", "wall_art_main");
  const hBarCart = getHighlightState(selectedTarget, hoveredTarget, "slot", "bar_cart");
  const hSconces = getHighlightState(selectedTarget, hoveredTarget, "slot", "wall_sconces");
  const hPlant = getHighlightState(selectedTarget, hoveredTarget, "slot", "plant_corner");
  const hCurtains = getHighlightState(selectedTarget, hoveredTarget, "slot", "curtains");

  return (
    <group name="room__dining-01">
      {/* ==================== 1. ARCHITECTURAL SHELL (5.6m × 4.4m × 3.0m) ==================== */}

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
        {/* Back wall skirting (back at -2.196, 4mm proud of wall plane -2.200) */}
        <mesh position={[0, SKIRT_H / 2 + 0.004, -ROOM_D / 2 + 0.016]} receiveShadow>
          <boxGeometry args={[ROOM_W - 0.06, SKIRT_H, 0.024]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Left wall skirting */}
        <mesh position={[-ROOM_W / 2 + 0.016, SKIRT_H / 2 + 0.004, 0]} receiveShadow>
          <boxGeometry args={[0.024, SKIRT_H, ROOM_D - 0.06]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Right wall skirting (segmented cleanly around interior door at z = 1.48) */}
        <mesh position={[ROOM_W / 2 - 0.016, SKIRT_H / 2 + 0.004, -0.6]} receiveShadow>
          <boxGeometry args={[0.024, SKIRT_H, 3.12]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        <mesh position={[ROOM_W / 2 - 0.016, SKIRT_H / 2 + 0.004, 2.08]} receiveShadow>
          <boxGeometry args={[0.024, SKIRT_H, 0.18]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
        {/* Front wall skirting */}
        <mesh position={[0, SKIRT_H / 2 + 0.004, ROOM_D / 2 - 0.016]} receiveShadow>
          <boxGeometry args={[ROOM_W - 0.06, SKIRT_H, 0.024]} />
          <meshStandardMaterial
            color={skirtingMat.color}
            map={textures.skirting}
            roughness={skirtingMat.roughness}
            emissive={hSkirting.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hSkirting.isSelected ? 0.18 : hSkirting.isHovered ? 0.09 : 0}
          />
        </mesh>
      </group>

      {/* Back Feature Wall with Fluted/Paneled Architectural Backdrop & Brass Inlays (`surf__wall_feature`) */}
      <group name="surf__wall_feature" {...bindTarget("surface", "wall_feature")}>
        {/* Back wall structural plane */}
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

        {/* Center monumental feature backdrop panel (back at -2.196, front at -2.152, above skirting) */}
        <mesh position={[0, 1.5, -ROOM_D / 2 + 0.026]} castShadow receiveShadow>
          <boxGeometry args={[3.44, 2.74, 0.044]} />
          <meshStandardMaterial
            color={wallFeatureMat.color}
            map={textures.wallFeature}
            roughness={wallFeatureMat.roughness}
            metalness={wallFeatureMat.metalness}
            emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWallFeature.isSelected ? 0.14 : hWallFeature.isHovered ? 0.07 : 0}
          />
        </mesh>

        {/* Flanking architectural plaster wall panels for classical dining gallery rhythm */}
        {[-2.28, 2.28].map((px) => (
          <mesh key={px} position={[px, 1.5, -ROOM_D / 2 + 0.022]} receiveShadow>
            <boxGeometry args={[0.88, 2.62, 0.032]} />
            <meshStandardMaterial
              color={wallFeatureMat.color}
              map={textures.plaster}
              roughness={0.82}
              emissive={hWallFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hWallFeature.isSelected ? 0.11 : hWallFeature.isHovered ? 0.05 : 0}
            />
          </mesh>
        ))}

        {/* Fine vertical brushed-brass architectural reveal inlays (4mm proud of feature panel front) */}
        {[-1.71, -1.18, 1.18, 1.71].map((px) => (
          <mesh key={px} position={[px, 1.5, FEATURE_PANEL_FRONT_Z + 0.008]}>
            <boxGeometry args={[0.012, 2.74, 0.008]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.26}
            />
          </mesh>
        ))}
        {/* Horizontal brushed-brass header trim rail */}
        <mesh position={[0, 2.865, FEATURE_PANEL_FRONT_Z + 0.008]}>
          <boxGeometry args={[3.44, 0.014, 0.008]} />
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
        {/* Subtle architectural wall molding panel on right wall */}
        <mesh position={[ROOM_W / 2 - 0.016, 1.54, -0.58]} receiveShadow>
          <boxGeometry args={[0.022, 2.38, 2.66]} />
          <meshStandardMaterial
            color={wallMainMat.color}
            map={textures.wallMain}
            roughness={wallMainMat.roughness}
          />
        </mesh>
      </group>

      {/* Fixed Arched Daylight Window on Left Wall (`arch__window_left`, glass depthWrite={false}) */}
      <group
        name="arch__window_left"
        position={[-ROOM_W / 2, 0, 0.05]}
        rotation={[0, Math.PI / 2, 0]}
      >
        {/* Honed marble sill */}
        <mesh position={[0, 0.44, 0.075]} castShadow receiveShadow>
          <boxGeometry args={[1.68, 0.052, 0.17]} />
          <meshStandardMaterial color="#E6DDD0" map={textures.marble} roughness={0.32} />
        </mesh>
        {/* Architectural plaster reveal jambs */}
        {[-0.75, 0.75].map((jx) => (
          <mesh key={jx} position={[jx, 1.24, 0.022]}>
            <boxGeometry args={[0.055, 1.56, 0.036]} />
            <meshStandardMaterial color={wallMainMat.color} roughness={0.86} />
          </mesh>
        ))}
        {/* Daylight glow backing at z = +0.012 (12mm proud of left wall, driven by `daylight` group) */}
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
        {/* Dark-bronze arched outer frame & architectural mullions at z = +0.036 */}
        <mesh position={[0, 2.01, 0.036]}>
          <ringGeometry args={[0.69, 0.745, 36, 1, 0, Math.PI]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
        {[-0.715, 0.715].map((sx) => (
          <mesh key={sx} position={[sx, 1.24, 0.036]}>
            <boxGeometry args={[0.036, 1.56, 0.024]} />
            <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
          </mesh>
        ))}
        <mesh position={[0, 1.58, 0.038]}>
          <boxGeometry args={[0.026, 2.24, 0.024]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
        <mesh position={[0, 2.01, 0.038]}>
          <boxGeometry args={[1.44, 0.032, 0.024]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
        <mesh position={[0, 1.28, 0.038]}>
          <boxGeometry args={[1.44, 0.024, 0.024]} />
          <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.38} metalness={0.58} />
        </mesh>
      </group>

      {/* Interior Architectural Dining Door on Right Wall (`arch__door_right`) */}
      <group
        name="arch__door_right"
        position={[ROOM_W / 2, 0, 1.48]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        {/* Shadow-gap architrave casing (back at +0.004 proud of right wall) */}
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
        {/* Inset architectural panel moldings (>= 4mm proud of leaf face at 0.044) */}
        <mesh position={[0, 1.56, 0.052]}>
          <boxGeometry args={[0.62, 0.92, 0.01]} />
          <meshStandardMaterial color="#B5926A" map={textures.oak} roughness={0.54} />
        </mesh>
        <mesh position={[0, 0.58, 0.052]}>
          <boxGeometry args={[0.62, 0.72, 0.01]} />
          <meshStandardMaterial color="#B5926A" map={textures.oak} roughness={0.54} />
        </mesh>
        {/* Brushed-brass escutcheon rosette & lever handle */}
        <mesh position={[0.33, 1.02, 0.054]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.01, 18]} />
          <meshStandardMaterial
            color={BRASS_HEX}
            map={textures.brushedMetal}
            metalness={0.86}
            roughness={0.24}
          />
        </mesh>
        <mesh position={[0.33, 1.02, 0.074]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.034, 12]} />
          <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
        </mesh>
        <mesh position={[0.275, 1.02, 0.09]}>
          <boxGeometry args={[0.12, 0.016, 0.012]} />
          <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
        </mesh>
      </group>

      {/* Architectural Ceiling (`surf__ceiling`): supports `plain` vs `tray + cove` + downlight grid */}
      <group name="surf__ceiling" {...bindTarget("surface", "ceiling")}>
        {/* Main ceiling plane at y = 3.0 */}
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
          <group name="ceiling__tray_cove">
            {/* 4-sided recessed POP tray soffits (top at 2.996, 4mm clear of plane; bottom at 2.860) */}
            <mesh position={[0, ROOM_H - 0.072, -ROOM_D / 2 + 0.3]}>
              <boxGeometry args={[ROOM_W - 0.02, 0.136, 0.58]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>
            <mesh position={[0, ROOM_H - 0.072, ROOM_D / 2 - 0.3]}>
              <boxGeometry args={[ROOM_W - 0.02, 0.136, 0.58]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>
            <mesh position={[-ROOM_W / 2 + 0.3, ROOM_H - 0.072, 0]}>
              <boxGeometry args={[0.58, 0.136, ROOM_D - 1.2]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>
            <mesh position={[ROOM_W / 2 - 0.3, ROOM_H - 0.072, 0]}>
              <boxGeometry args={[0.58, 0.136, ROOM_D - 1.2]} />
              <meshStandardMaterial color={ceilingMat.color} map={textures.ceiling} roughness={0.88} />
            </mesh>

            {/* Optional warm oak coffer inner lip when Timber-Trimmed Coffer is selected */}
            {isTimberCofferCeiling && (
              <group>
                <mesh position={[0, ROOM_H - 0.125, -ROOM_D / 2 + 0.6]}>
                  <boxGeometry args={[ROOM_W - 1.18, 0.034, 0.022]} />
                  <meshStandardMaterial color="#B58E63" map={textures.oak} roughness={0.5} />
                </mesh>
                <mesh position={[0, ROOM_H - 0.125, ROOM_D / 2 - 0.6]}>
                  <boxGeometry args={[ROOM_W - 1.18, 0.034, 0.022]} />
                  <meshStandardMaterial color="#B58E63" map={textures.oak} roughness={0.5} />
                </mesh>
                <mesh position={[-ROOM_W / 2 + 0.6, ROOM_H - 0.125, 0]}>
                  <boxGeometry args={[0.022, 0.034, ROOM_D - 1.2]} />
                  <meshStandardMaterial color="#B58E63" map={textures.oak} roughness={0.5} />
                </mesh>
                <mesh position={[ROOM_W / 2 - 0.6, ROOM_H - 0.125, 0]}>
                  <boxGeometry args={[0.022, 0.034, ROOM_D - 1.2]} />
                  <meshStandardMaterial color="#B58E63" map={textures.oak} roughness={0.5} />
                </mesh>
              </group>
            )}

            {/* Continuous 4-sided warm LED cove strip inside tray recess (driven by `ceiling` group) */}
            <mesh position={[0, ROOM_H - 0.04, -ROOM_D / 2 + 0.605]}>
              <boxGeometry args={[ROOM_W - 1.22, 0.022, 0.022]} />
              <meshStandardMaterial
                color="#FFF3DA"
                emissive="#FFD898"
                emissiveIntensity={mood.coveEmissive}
              />
            </mesh>
            <mesh position={[0, ROOM_H - 0.04, ROOM_D / 2 - 0.605]}>
              <boxGeometry args={[ROOM_W - 1.22, 0.022, 0.022]} />
              <meshStandardMaterial
                color="#FFF3DA"
                emissive="#FFD898"
                emissiveIntensity={mood.coveEmissive}
              />
            </mesh>
            <mesh position={[-ROOM_W / 2 + 0.605, ROOM_H - 0.04, 0]}>
              <boxGeometry args={[0.022, 0.022, ROOM_D - 1.22]} />
              <meshStandardMaterial
                color="#FFF3DA"
                emissive="#FFD898"
                emissiveIntensity={mood.coveEmissive}
              />
            </mesh>
            <mesh position={[ROOM_W / 2 - 0.605, ROOM_H - 0.04, 0]}>
              <boxGeometry args={[0.022, 0.022, ROOM_D - 1.22]} />
              <meshStandardMaterial
                color="#FFF3DA"
                emissive="#FFD898"
                emissiveIntensity={mood.coveEmissive}
              />
            </mesh>
          </group>
        ) : (
          /* Clean plain plaster ceiling with subtle perimeter shadow-gap cornice trim */
          <group name="ceiling__plain_trim">
            <mesh position={[0, ROOM_H - 0.02, -ROOM_D / 2 + 0.024]}>
              <boxGeometry args={[ROOM_W - 0.06, 0.032, 0.032]} />
              <meshStandardMaterial color={ceilingMat.color} roughness={0.86} />
            </mesh>
            <mesh position={[-ROOM_W / 2 + 0.024, ROOM_H - 0.02, 0]}>
              <boxGeometry args={[0.032, 0.032, ROOM_D - 0.06]} />
              <meshStandardMaterial color={ceilingMat.color} roughness={0.86} />
            </mesh>
            <mesh position={[ROOM_W / 2 - 0.024, ROOM_H - 0.02, 0]}>
              <boxGeometry args={[0.032, 0.032, ROOM_D - 0.06]} />
              <meshStandardMaterial color={ceilingMat.color} roughness={0.86} />
            </mesh>
          </group>
        )}

        {/* Recessed architectural downlight grid driven by `ceiling` light group */}
        {DOWNLIGHT_COORDS.map(([dx, dz], idx) => (
          <group key={idx} position={[dx, downlightY, dz]}>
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

      {/* ==================== 2. SCULPTED DINING STUDIO SLOTS ==================== */}

      {/* 1. Layered Sheer & Velvet Drapes (`slot__curtains`) */}
      {showCurtains && (
        <group
          name="slot__curtains"
          position={[-ROOM_W / 2 + 0.14, 0, 0.05]}
          rotation={[0, Math.PI / 2, 0]}
          {...bindTarget("slot", "curtains")}
        >
          {/* Full-width brushed-brass rod, cylindrical finials & return brackets */}
          <mesh position={[0, 2.83, 0.01]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.013, 0.013, 2.38, 16]} />
            <meshStandardMaterial
              color={BRASS_HEX}
              map={textures.brushedMetal}
              metalness={0.86}
              roughness={0.24}
            />
          </mesh>
          {[-1.2, 1.2].map((fx) => (
            <mesh key={fx} position={[fx, 2.83, 0.01]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.022, 0.022, 0.045, 16]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
            </mesh>
          ))}
          {[-1.1, 0, 1.1].map((bx) => (
            <mesh key={bx} position={[bx, 2.83, -0.055]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.008, 0.008, 0.12, 10]} />
              <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
            </mesh>
          ))}

          {/* Inner layered sheer voile ripples filtering daylight across the arched window */}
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

          {/* Floor-to-ceiling sculpted linen / velvet drapery stacks */}
          {[-1.06, -0.96, -0.86, -0.76, 0.76, 0.86, 0.96, 1.06].map((dx, idx) => (
            <group key={`drape-${dx}`}>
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

      {/* 2. Woven Wool/Jute Dining Area Rug (`slot__dining_rug`) cleanly offset at y = 0.008 */}
      {showRug && (
        <group
          name="slot__dining_rug"
          position={[0, 0.008, TABLE_CENTER_Z]}
          {...bindTarget("slot", "dining_rug")}
        >
          {rugStyle === 1 ? (
            /* Style 1: Bordered Sisal-Look Wool Rug (non-overlapping inner field + 4 perimeter border bands) */
            <group>
              <mesh geometry={DINING_RUG_INNER_GEO} position={[0, 0.004, 0]} receiveShadow>
                <meshStandardMaterial
                  color={rugColor}
                  map={textures.rug}
                  roughness={0.95}
                  emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hRug.isSelected ? 0.16 : hRug.isHovered ? 0.08 : 0}
                />
              </mesh>
              {[-1.2, 1.2].map((bz) => (
                <mesh
                  key={`border-z-${bz}`}
                  geometry={DINING_RUG_BORDER_LONG_GEO}
                  position={[0, 0.004, bz]}
                  receiveShadow
                >
                  <meshStandardMaterial
                    color="#7B6A58"
                    map={textures.rug}
                    roughness={0.92}
                    emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                    emissiveIntensity={hRug.isSelected ? 0.16 : hRug.isHovered ? 0.08 : 0}
                  />
                </mesh>
              ))}
              {[-1.71, 1.71].map((bx) => (
                <mesh
                  key={`border-x-${bx}`}
                  geometry={DINING_RUG_BORDER_SIDE_GEO}
                  position={[bx, 0.004, 0]}
                  receiveShadow
                >
                  <meshStandardMaterial
                    color="#7B6A58"
                    map={textures.rug}
                    roughness={0.92}
                    emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                    emissiveIntensity={hRug.isSelected ? 0.16 : hRug.isHovered ? 0.08 : 0}
                  />
                </mesh>
              ))}
            </group>
          ) : (
            /* Style 0: Herringbone Wool Flatweave | Style 2: Tonal Silk-Blend */
            <mesh geometry={DINING_RUG_GEO} position={[0, 0.004, 0]} receiveShadow>
              <meshStandardMaterial
                color={rugColor}
                map={rugStyle === 2 ? textures.boucleLarge : textures.rug}
                roughness={rugStyle === 2 ? 0.78 : 0.94}
                metalness={rugStyle === 2 ? 0.04 : 0}
                emissive={hRug.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hRug.isSelected ? 0.16 : hRug.isHovered ? 0.08 : 0}
              />
            </mesh>
          )}
          <SelectionRing
            radiusX={1.86}
            radiusZ={1.36}
            isSelected={hRug.isSelected}
            isHovered={hRug.isHovered}
            y={0.02}
          />
        </group>
      )}

      {/* 3. Sculpted Dining Table & Curated Tablescape (`slot__dining_table`) — 3 distinct styles */}
      {showTable && (
        <group
          name="slot__dining_table"
          position={[0, 0, TABLE_CENTER_Z]}
          {...bindTarget("slot", "dining_table")}
        >
          {/* Soft grounding AO contact shadows beneath table pedestals/plinths */}
          <ContactShadowDecal
            width={0.78}
            depth={0.96}
            texture={textures.shadowDecal}
            opacity={0.76}
            x={-0.66}
            y={onRugAoY}
          />
          <ContactShadowDecal
            width={0.78}
            depth={0.96}
            texture={textures.shadowDecal}
            opacity={0.76}
            x={0.66}
            y={onRugAoY}
          />

          {tableStyle === 0 && (
            /* Style 0: Honed Marble Double-Plinth Dining Table */
            <group>
              <mesh geometry={TABLE0_TOP_GEO} position={[0, 0.742, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={tableColor}
                  map={textures.marble}
                  roughness={0.24}
                  metalness={0.04}
                  emissive={hTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hTable.isSelected ? 0.14 : hTable.isHovered ? 0.07 : 0}
                />
              </mesh>
              <mesh geometry={TABLE0_APRON_GEO} position={[0, 0.702, 0]}>
                <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.42} metalness={0.45} />
              </mesh>
              {[-0.68, 0.68].map((px) => (
                <group key={px} position={[px, 0, 0]}>
                  <mesh
                    geometry={TABLE0_PLINTH_BASE_GEO}
                    position={[0, 0.034, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.26}
                    />
                  </mesh>
                  <mesh
                    geometry={TABLE0_PLINTH_GEO}
                    position={[0, 0.386, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={tableColor}
                      map={textures.marble}
                      roughness={0.28}
                      metalness={0.03}
                    />
                  </mesh>
                </group>
              ))}
              {/* Satin brushed-brass architectural stretcher bar & end collars */}
              <mesh position={[0, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.017, 0.017, 1.24, 16]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {[-0.58, 0.58].map((cx) => (
                <mesh key={cx} position={[cx, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.028, 0.028, 0.04, 16]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
            </group>
          )}

          {tableStyle === 1 && (
            /* Style 1: Walnut Oval Sculpted Trestle Table */
            <group>
              <mesh geometry={TABLE_OVAL_TOP_GEO} position={[0, 0.742, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={tableColor}
                  map={textures.oak}
                  roughness={0.42}
                  metalness={0.02}
                  emissive={hTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hTable.isSelected ? 0.14 : hTable.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Twin sculpted V-splayed timber trestles */}
              {[-0.64, 0.64].map((px) => (
                <group key={px} position={[px, 0, 0]}>
                  <mesh
                    geometry={TABLE1_TRESTLE_LEG_GEO}
                    position={[0, 0.365, -0.14]}
                    rotation={[0.22, 0, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial color={tableColor} map={textures.oak} roughness={0.46} />
                  </mesh>
                  <mesh
                    geometry={TABLE1_TRESTLE_LEG_GEO}
                    position={[0, 0.365, 0.14]}
                    rotation={[-0.22, 0, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial color={tableColor} map={textures.oak} roughness={0.46} />
                  </mesh>
                  {/* Brushed brass dowel accent */}
                  <mesh position={[0, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.014, 0.014, 0.15, 14]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                </group>
              ))}
              {/* Horizontal walnut trestle tie beam */}
              <mesh geometry={TABLE1_BEAM_GEO} position={[0, 0.24, 0]} castShadow receiveShadow>
                <meshStandardMaterial color={tableColor} map={textures.oak} roughness={0.46} />
              </mesh>
            </group>
          )}

          {tableStyle === 2 && (
            /* Style 2: Fluted Travertine Pedestal Table */
            <group>
              <mesh geometry={TABLE_OVAL_TOP_GEO} position={[0, 0.742, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={tableColor}
                  map={textures.travertine}
                  roughness={0.38}
                  metalness={0.02}
                  emissive={hTable.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hTable.isSelected ? 0.14 : hTable.isHovered ? 0.07 : 0}
                />
              </mesh>
              {[-0.64, 0.64].map((px) => (
                <group key={px} position={[px, 0, 0]}>
                  {/* Brushed-brass plinth collar */}
                  <mesh position={[0, 0.032, 0]} castShadow>
                    <cylinderGeometry args={[0.235, 0.245, 0.032, 32]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.26}
                    />
                  </mesh>
                  {/* Fluted travertine drum column */}
                  <mesh position={[0, 0.378, 0]} castShadow receiveShadow>
                    <cylinderGeometry args={[0.205, 0.228, 0.66, 32]} />
                    <meshStandardMaterial
                      color={tableColor}
                      map={textures.fluted}
                      roughness={0.48}
                    />
                  </mesh>
                  {/* Upper brass neck reveal */}
                  <mesh position={[0, 0.708, 0]}>
                    <cylinderGeometry args={[0.195, 0.205, 0.018, 28]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.26} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Tabletop Editorial Styling: Linen Runner, Stoneware Place Settings, Ceramic Bowl & Tapered Candlesticks */}
          <group position={[0, 0.77, 0]}>
            {/* Woven Belgian linen table runner (bottom at +0.004 above tabletop) */}
            <mesh geometry={TABLE_RUNNER_GEO} position={[0, 0.007, 0]} receiveShadow>
              <meshStandardMaterial color="#EFE7DA" map={textures.boucle} roughness={0.92} />
            </mesh>

            {/* Sculpted ceramic centerpiece bowl (`LatheGeometry`) + organic ceramic orbs */}
            <group position={[0, 0.011, 0]}>
              <mesh geometry={CENTERPIECE_BOWL_GEO} castShadow receiveShadow>
                <meshStandardMaterial color="#E8DFD2" map={textures.travertine} roughness={0.58} />
              </mesh>
              <mesh position={[-0.045, 0.072, 0.025]} castShadow>
                <sphereGeometry args={[0.038, 18, 18]} />
                <meshStandardMaterial color="#C8B49B" roughness={0.72} />
              </mesh>
              <mesh position={[0.042, 0.068, -0.02]} castShadow>
                <sphereGeometry args={[0.034, 18, 18]} />
                <meshStandardMaterial color="#6D2337" roughness={0.56} />
              </mesh>
              <mesh position={[0.006, 0.092, 0.005]} castShadow>
                <sphereGeometry args={[0.03, 18, 18]} />
                <meshStandardMaterial color="#EFE7DB" roughness={0.68} />
              </mesh>
            </group>

            {/* Twin tapered brushed-brass candlesticks with ivory beeswax tapers */}
            {(
              [
                [-0.31, 0.05, 1.0],
                [0.31, -0.05, 1.18],
              ] as const
            ).map(([cx, cz, scaleY], idx) => (
              <group key={idx} position={[cx, 0.011, cz]}>
                <mesh geometry={CANDLESTICK_GEO} scale={[1, scaleY, 1]} castShadow>
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.88}
                    roughness={0.22}
                  />
                </mesh>
                <mesh position={[0, 0.215 * scaleY + 0.072, 0]} castShadow>
                  <cylinderGeometry args={[0.01, 0.012, 0.145, 14]} />
                  <meshStandardMaterial color="#F7F1E6" roughness={0.82} />
                </mesh>
                {/* Soft candle flame glow (responds to `lamps` / evening atmosphere) */}
                <mesh position={[0, 0.215 * scaleY + 0.156, 0]}>
                  <sphereGeometry args={[0.009, 12, 12]} />
                  <meshStandardMaterial
                    color="#FFF4D6"
                    emissive="#FFB95A"
                    emissiveIntensity={Math.max(0.25, mood.lampEmissive * 1.1)}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            ))}

            {/* Six curated stoneware place settings aligned to each dining seat */}
            {CHAIR_PLACEMENTS.map((seat, idx) => {
              const plateZ = seat.z < 0 ? -0.34 : 0.34;
              const sideDir = seat.z < 0 ? -1 : 1;
              return (
                <group key={idx} position={[seat.x, 0.004, plateZ]}>
                  {/* Woven linen charger mat */}
                  <mesh position={[0, 0.002, 0]} receiveShadow>
                    <cylinderGeometry args={[0.175, 0.175, 0.004, 24]} />
                    <meshStandardMaterial color="#DFD3C0" map={textures.rug} roughness={0.94} />
                  </mesh>
                  {/* Turned stoneware dinner plate */}
                  <mesh geometry={DINNER_PLATE_GEO} position={[0, 0.005, 0]} castShadow receiveShadow>
                    <meshStandardMaterial color="#F1EAE0" roughness={0.44} />
                  </mesh>
                  {/* Smaller stoneware salad plate */}
                  <mesh
                    geometry={DINNER_PLATE_GEO}
                    position={[0, 0.014, 0]}
                    scale={[0.72, 0.9, 0.72]}
                    castShadow
                  >
                    <meshStandardMaterial color="#E5DACA" roughness={0.48} />
                  </mesh>
                  {/* Folded linen napkin */}
                  <mesh geometry={NAPKIN_GEO} position={[0, 0.028, 0]} castShadow>
                    <meshStandardMaterial color="#D8C9B5" map={textures.boucle} roughness={0.92} />
                  </mesh>
                  {/* Brushed-brass flatware */}
                  <mesh position={[-0.16 * sideDir, 0.007, 0]}>
                    <boxGeometry args={[0.009, 0.004, 0.17]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                  <mesh position={[0.16 * sideDir, 0.007, 0]}>
                    <boxGeometry args={[0.01, 0.004, 0.18]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                  {/* Stemmed crystal wine glass */}
                  <mesh
                    geometry={WINE_GLASS_GEO}
                    position={[0.14 * sideDir, 0.004, -0.14 * sideDir]}
                    renderOrder={3}
                  >
                    <meshStandardMaterial
                      color="#F5F8FA"
                      transparent
                      opacity={0.42}
                      roughness={0.08}
                      metalness={0.18}
                      depthWrite={false}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>

          <SelectionRing
            radiusX={1.34}
            radiusZ={0.72}
            isSelected={hTable.isSelected}
            isHovered={hTable.isHovered}
            y={onRugRingY}
          />
        </group>
      )}

      {/* 4. Six Sculpted Upholstered Dining Chairs (`slot__dining_chairs`) — 3 distinct styles */}
      {showChairs && (
        <group
          name="slot__dining_chairs"
          position={[0, 0, TABLE_CENTER_Z]}
          {...bindTarget("slot", "dining_chairs")}
        >
          {CHAIR_PLACEMENTS.map((pos, idx) => (
            <group key={idx} position={[pos.x, 0, pos.z]} rotation={[0, pos.rotY, 0]}>
              {/* Individual chair contact-shadow AO decal */}
              <ContactShadowDecal
                width={0.58}
                depth={0.58}
                texture={textures.shadowDecal}
                opacity={0.68}
                y={onRugAoY}
              />

              {chairsStyle === 0 && (
                /* Style 0: Curved Bouclé Wrap-Back Dining Chair */
                <group>
                  {(
                    [
                      [-0.18, -0.17, 0.05, -0.05],
                      [0.18, -0.17, 0.05, 0.05],
                      [-0.18, 0.18, -0.05, -0.05],
                      [0.18, 0.18, -0.05, 0.05],
                    ] as const
                  ).map(([lx, lz, rx, rz], li) => (
                    <group key={li} position={[lx, 0.22, lz]} rotation={[rx, 0, rz]}>
                      <mesh castShadow>
                        <cylinderGeometry args={[0.016, 0.011, 0.42, 12]} />
                        <meshStandardMaterial color="#4D3624" map={textures.oak} roughness={0.46} />
                      </mesh>
                      {/* Brushed-brass foot ferrule */}
                      <mesh position={[0, -0.185, 0]}>
                        <cylinderGeometry args={[0.012, 0.011, 0.045, 12]} />
                        <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                      </mesh>
                    </group>
                  ))}
                  {/* Plush rounded bouclé seat cushion */}
                  <mesh geometry={CHAIR0_SEAT_GEO} position={[0, 0.455, 0.01]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={chairColor}
                      map={textures.boucle}
                      roughness={0.9}
                      emissive={hChairs.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hChairs.isSelected ? 0.16 : hChairs.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                  {/* Sculpted extruded curved wrap-backrest */}
                  <mesh
                    geometry={DINING_CHAIR_WRAP_BACK_GEO}
                    position={[0, 0.5, 0.01]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={chairColor}
                      map={textures.boucle}
                      roughness={0.9}
                      emissive={hChairs.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hChairs.isSelected ? 0.16 : hChairs.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                </group>
              )}

              {chairsStyle === 1 && (
                /* Style 1: Cane & Warm Oak Dining Chair */
                <group>
                  {(
                    [
                      [-0.19, -0.18, 0.04, -0.04],
                      [0.19, -0.18, 0.04, 0.04],
                      [-0.19, 0.18, -0.04, -0.04],
                      [0.19, 0.18, -0.04, 0.04],
                    ] as const
                  ).map(([lx, lz, rx, rz], li) => (
                    <mesh key={li} position={[lx, 0.22, lz]} rotation={[rx, 0, rz]} castShadow>
                      <cylinderGeometry args={[0.015, 0.012, 0.43, 12]} />
                      <meshStandardMaterial color={chairColor} map={textures.oak} roughness={0.48} />
                    </mesh>
                  ))}
                  {/* Back uprights connecting seat frame to sculpted bentwood rail */}
                  {[-0.2, 0.2].map((ux) => (
                    <mesh key={ux} position={[ux, 0.58, -0.16]} rotation={[-0.1, 0, 0]} castShadow>
                      <cylinderGeometry args={[0.014, 0.014, 0.34, 12]} />
                      <meshStandardMaterial color={chairColor} map={textures.oak} roughness={0.48} />
                    </mesh>
                  ))}
                  {/* Sculpted bentwood curved oak top rail */}
                  <mesh geometry={OAK_CHAIR_RAIL_GEO} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={chairColor}
                      map={textures.oak}
                      roughness={0.46}
                      emissive={hChairs.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hChairs.isSelected ? 0.16 : hChairs.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                  {/* Woven cane backrest inlay panel */}
                  <mesh position={[0, 0.65, -0.205]} rotation={[-0.08, 0, 0]} castShadow>
                    <boxGeometry args={[0.36, 0.2, 0.016]} />
                    <meshStandardMaterial color="#D4BC96" map={textures.rug} roughness={0.86} />
                  </mesh>
                  {/* Tailored oak seat rim & Belgian linen pad */}
                  <mesh position={[0, 0.43, 0]} castShadow>
                    <boxGeometry args={[0.45, 0.032, 0.44]} />
                    <meshStandardMaterial color={chairColor} map={textures.oak} roughness={0.48} />
                  </mesh>
                  <mesh geometry={CHAIR1_SEAT_GEO} position={[0, 0.468, 0]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color="#EFE8DC"
                      map={textures.boucle}
                      roughness={0.9}
                      emissive={hChairs.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hChairs.isSelected ? 0.14 : hChairs.isHovered ? 0.07 : 0}
                    />
                  </mesh>
                </group>
              )}

              {chairsStyle === 2 && (
                /* Style 2: Cognac Leather Cantilever / Sled Chair */
                <group>
                  {/* Twin continuous brushed-brass cantilever sled frames */}
                  {[-0.21, 0.21].map((fx) => (
                    <mesh key={fx} geometry={CANTILEVER_SIDE_FRAME_GEO} position={[fx, 0, 0]} castShadow>
                      <meshStandardMaterial
                        color={BRASS_HEX}
                        map={textures.brushedMetal}
                        metalness={0.86}
                        roughness={0.24}
                      />
                    </mesh>
                  ))}
                  {/* Floor rear stabilizer bar & under-seat support bar */}
                  <mesh position={[0, 0.014, -0.21]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.011, 0.011, 0.42, 12]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                  <mesh position={[0, 0.435, 0.1]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.011, 0.011, 0.42, 12]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                  {/* Tailored leather seat cushion */}
                  <mesh geometry={CHAIR2_SEAT_GEO} position={[0, 0.468, 0]} castShadow receiveShadow>
                    <meshStandardMaterial
                      color={chairColor}
                      roughness={0.44}
                      metalness={0.04}
                      emissive={hChairs.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hChairs.isSelected ? 0.16 : hChairs.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                  {/* Gently reclined stitched leather backrest */}
                  <mesh
                    geometry={CHAIR2_BACK_GEO}
                    position={[0, 0.65, -0.22]}
                    rotation={[-0.12, 0, 0]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={chairColor}
                      roughness={0.44}
                      metalness={0.04}
                      emissive={hChairs.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hChairs.isSelected ? 0.16 : hChairs.isHovered ? 0.08 : 0}
                    />
                  </mesh>
                </group>
              )}
            </group>
          ))}
          <SelectionRing
            radiusX={1.52}
            radiusZ={1.08}
            isSelected={hChairs.isSelected}
            isHovered={hChairs.isHovered}
            y={onRugRingY}
          />
        </group>
      )}

      {/* 5. Sculpted Sideboard Credenza with Buffet Lamps, Vessels & Art Books (`slot__credenza_main`) */}
      {showCredenza && (
        <group
          name="slot__credenza_main"
          position={[0, 0, CREDENZA_Z]}
          {...bindTarget("slot", "credenza_main")}
        >
          <ContactShadowDecal
            width={2.38}
            depth={0.68}
            texture={textures.shadowDecal}
            opacity={0.82}
            y={0.004}
          />

          {credenzaStyle === 0 && (
            /* Style 0: Fluted Oak & Honed Marble Credenza */
            <group>
              {(
                [
                  [-0.96, -0.18],
                  [0.96, -0.18],
                  [-0.96, 0.18],
                  [0.96, 0.18],
                  [0, -0.18],
                  [0, 0.18],
                ] as const
              ).map(([lx, lz], i) => (
                <mesh key={i} position={[lx, 0.1, lz]} castShadow>
                  <cylinderGeometry args={[0.015, 0.011, 0.2, 12]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.86}
                    roughness={0.24}
                  />
                </mesh>
              ))}
              {/* Horizontal brass stretcher rail */}
              <mesh position={[0, 0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.009, 0.009, 1.92, 12]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
              </mesh>
              <mesh geometry={CRED0_BODY_GEO} position={[0, 0.48, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={credenzaColor}
                  map={textures.oak}
                  roughness={0.5}
                  emissive={hCredenza.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCredenza.isSelected ? 0.14 : hCredenza.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* 4 Fluted architectural cabinet doors */}
              {[-0.78, -0.26, 0.26, 0.78].map((dx) => (
                <mesh key={dx} geometry={CRED0_DOOR_GEO} position={[dx, 0.48, 0.232]} castShadow>
                  <meshStandardMaterial
                    color={credenzaColor}
                    map={textures.fluted}
                    roughness={0.54}
                  />
                </mesh>
              ))}
              {/* Honed marble top slab */}
              <mesh geometry={CRED0_TOP_GEO} position={[0, 0.776, 0]} castShadow receiveShadow>
                <meshStandardMaterial color="#EAE3D7" map={textures.marble} roughness={0.26} />
              </mesh>
              {/* Elongated brushed-brass vertical pulls */}
              {[-0.55, -0.49, 0.49, 0.55].map((px) => (
                <mesh key={px} position={[px, 0.49, 0.252]}>
                  <boxGeometry args={[0.012, 0.24, 0.018]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.86}
                    roughness={0.24}
                  />
                </mesh>
              ))}
            </group>
          )}

          {credenzaStyle === 1 && (
            /* Style 1: Travertine-Topped Curved Monolith Credenza */
            <group>
              <mesh geometry={CRED1_PLINTH_GEO} position={[0, 0.072, 0]} castShadow receiveShadow>
                <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.48} metalness={0.28} />
              </mesh>
              <mesh geometry={CRED1_BODY_GEO} position={[0, 0.45, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={credenzaColor}
                  map={textures.plaster}
                  roughness={0.68}
                  emissive={hCredenza.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCredenza.isSelected ? 0.14 : hCredenza.isHovered ? 0.07 : 0}
                />
              </mesh>
              {/* Soft curved semi-cylindrical end cheeks */}
              {[-0.96, 0.96].map((ex) => (
                <mesh key={ex} position={[ex, 0.45, 0]} castShadow receiveShadow>
                  <cylinderGeometry args={[0.222, 0.222, 0.62, 24]} />
                  <meshStandardMaterial color={credenzaColor} map={textures.plaster} roughness={0.68} />
                </mesh>
              ))}
              {/* Thick honed travertine top */}
              <mesh geometry={CRED1_TOP_GEO} position={[0, 0.778, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color="#E2D6C2"
                  map={textures.travertine}
                  roughness={0.38}
                />
              </mesh>
              {/* Semicircular brushed-brass half-moon pulls */}
              {[-0.44, 0.44].map((px) => (
                <mesh key={px} position={[px, 0.48, 0.236]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.042, 0.042, 0.014, 22]} />
                  <meshStandardMaterial
                    color={BRASS_HEX}
                    map={textures.brushedMetal}
                    metalness={0.86}
                    roughness={0.24}
                  />
                </mesh>
              ))}
            </group>
          )}

          {credenzaStyle === 2 && (
            /* Style 2: Dark Walnut & Brass Inlay Credenza */
            <group>
              {/* Continuous cantilevered brushed-brass base frame */}
              {[-0.98, 0.98].map((lx) => (
                <group key={lx} position={[lx, 0, 0]}>
                  <mesh position={[0, 0.018, 0]}>
                    <boxGeometry args={[0.024, 0.024, 0.4]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                  <mesh position={[0, 0.125, -0.185]}>
                    <boxGeometry args={[0.024, 0.21, 0.024]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                  <mesh position={[0, 0.125, 0.185]}>
                    <boxGeometry args={[0.024, 0.21, 0.024]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                  </mesh>
                </group>
              ))}
              <mesh geometry={CRED2_BODY_GEO} position={[0, 0.5, 0]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={credenzaColor}
                  map={textures.oak}
                  roughness={0.4}
                  emissive={hCredenza.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hCredenza.isSelected ? 0.14 : hCredenza.isHovered ? 0.07 : 0}
                />
              </mesh>
              {[-0.79, -0.265, 0.265, 0.79].map((dx) => (
                <mesh key={dx} geometry={CRED2_DOOR_GEO} position={[dx, 0.5, 0.232]} castShadow>
                  <meshStandardMaterial color={credenzaColor} map={textures.oak} roughness={0.38} />
                </mesh>
              ))}
              <mesh geometry={CRED2_TOP_GEO} position={[0, 0.782, 0]} castShadow receiveShadow>
                <meshStandardMaterial color={credenzaColor} map={textures.oak} roughness={0.36} />
              </mesh>
              {/* Recessed brass inlay dividers & slim horizontal pulls */}
              {[-0.53, 0, 0.53].map((ix) => (
                <mesh key={ix} position={[ix, 0.5, 0.244]}>
                  <boxGeometry args={[0.01, 0.48, 0.008]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
              {[-0.79, -0.265, 0.265, 0.79].map((px) => (
                <mesh key={px} position={[px, 0.66, 0.252]}>
                  <boxGeometry args={[0.14, 0.012, 0.016]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
            </group>
          )}

          {/* Credenza Styling at y = 0.798 (cleanly above top slab at 0.794) */}
          <group position={[0, 0.798, 0]}>
            {/* Twin Glowing Buffet Table Lamps (emissive driven by `lamps` group) */}
            {[-0.84, 0.84].map((lx) => (
              <group key={lx} position={[lx, 0, 0]}>
                <mesh geometry={LAMP_BASE_LATHE_GEO} castShadow>
                  <meshStandardMaterial
                    color={credenzaStyle === 1 ? "#EAE2D4" : BRASS_HEX}
                    map={credenzaStyle === 1 ? textures.travertine : textures.brushedMetal}
                    metalness={credenzaStyle === 1 ? 0.04 : 0.85}
                    roughness={credenzaStyle === 1 ? 0.42 : 0.26}
                  />
                </mesh>
                {/* Brass harp finial */}
                <mesh position={[0, 0.53, 0]}>
                  <sphereGeometry args={[0.014, 14, 14]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                </mesh>
                {/* Tailored linen drum shade */}
                <mesh position={[0, 0.41, 0]} castShadow>
                  <cylinderGeometry args={[0.115, 0.155, 0.22, 24]} />
                  <meshStandardMaterial
                    color="#FFF7E8"
                    emissive="#FFD494"
                    emissiveIntensity={mood.lampEmissive}
                    roughness={0.78}
                  />
                </mesh>
              </group>
            ))}

            {/* Curated Ceramic Vessels (`LatheGeometry`) */}
            <mesh geometry={TALL_VASE_GEO} position={[-0.22, 0, 0.02]} castShadow>
              <meshStandardMaterial color="#EFE7DB" map={textures.travertine} roughness={0.58} />
            </mesh>
            <mesh geometry={LOW_VASE_GEO} position={[-0.04, 0, -0.04]} castShadow>
              <meshStandardMaterial color="#6D2337" roughness={0.48} />
            </mesh>

            {/* Stacked Art Books & Sculptural Brass Orb */}
            <group position={[0.3, 0, 0.02]}>
              <mesh geometry={BOOK_LARGE_GEO} position={[0, 0.015, 0]} castShadow receiveShadow>
                <meshStandardMaterial color="#D8CBB8" map={textures.boucle} roughness={0.88} />
              </mesh>
              <mesh
                geometry={BOOK_SMALL_GEO}
                position={[0.01, 0.046, -0.01]}
                rotation={[0, 0.12, 0]}
                castShadow
              >
                <meshStandardMaterial color="#58222D" roughness={0.84} />
              </mesh>
              <mesh position={[0.015, 0.095, -0.01]} castShadow>
                <sphereGeometry args={[0.036, 18, 18]} />
                <meshStandardMaterial
                  color={BRASS_HEX}
                  map={textures.brushedMetal}
                  metalness={0.88}
                  roughness={0.22}
                />
              </mesh>
            </group>
          </group>

          <SelectionRing
            radiusX={1.26}
            radiusZ={0.42}
            isSelected={hCredenza.isSelected}
            isHovered={hCredenza.isHovered}
            y={0.013}
          />
        </group>
      )}

      {/* 6. Architectural Chandelier (`slot__chandelier_main`) — 3 styles, driven by `ceiling` group */}
      {showChandelier && (
        <group
          name="slot__chandelier_main"
          position={[0, ROOM_H, TABLE_CENTER_Z]}
          {...bindTarget("slot", "chandelier_main")}
        >
          {chandelierStyle === 0 && (
            /* Style 0: 6-Globe Brushed-Brass Multi-Arm Chandelier */
            <group>
              <mesh position={[0, -0.022, 0]}>
                <cylinderGeometry args={[0.105, 0.105, 0.04, 24]} />
                <meshStandardMaterial
                  color={chandelierColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              <mesh position={[0, -0.44, 0]}>
                <cylinderGeometry args={[0.012, 0.012, 0.84, 14]} />
                <meshStandardMaterial color={chandelierColor} metalness={0.86} roughness={0.24} />
              </mesh>
              {/* Sculpted central brass hub */}
              <mesh position={[0, -0.84, 0]}>
                <sphereGeometry args={[0.034, 18, 18]} />
                <meshStandardMaterial color={chandelierColor} metalness={0.88} roughness={0.22} />
              </mesh>
              {/* Main Linear Spine */}
              <mesh position={[0, -0.84, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.013, 0.013, 1.44, 14]} />
                <meshStandardMaterial color={chandelierColor} metalness={0.86} roughness={0.24} />
              </mesh>
              {/* Cross Arms */}
              {[-0.48, 0.48].map((ax) => (
                <mesh key={ax} position={[ax, -0.84, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.01, 0.01, 0.64, 12]} />
                  <meshStandardMaterial color={chandelierColor} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
              {/* 6 Mouth-Blown Opal Glass Globes with brass socket collars */}
              {(
                [
                  [-0.72, -0.84, 0],
                  [0.72, -0.84, 0],
                  [-0.48, -0.84, -0.32],
                  [-0.48, -0.84, 0.32],
                  [0.48, -0.84, -0.32],
                  [0.48, -0.84, 0.32],
                ] as const
              ).map(([gx, gy, gz], idx) => (
                <group key={idx} position={[gx, gy, gz]}>
                  <mesh position={[0, -0.07, 0]}>
                    <cylinderGeometry args={[0.028, 0.022, 0.034, 16]} />
                    <meshStandardMaterial color={chandelierColor} metalness={0.86} roughness={0.24} />
                  </mesh>
                  <mesh>
                    <sphereGeometry args={[0.088, 22, 22]} />
                    <meshStandardMaterial
                      color="#FFF9EE"
                      emissive={hChandelier.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                      emissiveIntensity={
                        hChandelier.isSelected
                          ? 1.55
                          : hChandelier.isHovered
                            ? Math.max(0.85, mood.ceilingEmissive)
                            : mood.ceilingEmissive
                      }
                      roughness={0.2}
                    />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {chandelierStyle === 1 && (
            /* Style 1: Linear Sculptural Brass Bar */
            <group>
              <mesh geometry={CHAND_LINEAR_CANOPY_GEO} position={[0, -0.018, 0]}>
                <meshStandardMaterial
                  color={chandelierColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {[-0.42, 0.42].map((rx) => (
                <mesh key={rx} position={[rx, -0.44, 0]}>
                  <cylinderGeometry args={[0.006, 0.006, 0.84, 10]} />
                  <meshStandardMaterial color={chandelierColor} metalness={0.86} roughness={0.24} />
                </mesh>
              ))}
              <mesh geometry={CHAND_LINEAR_BEAM_GEO} position={[0, -0.86, 0]} castShadow>
                <meshStandardMaterial
                  color={chandelierColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {/* Continuous glowing warm alabaster underside diffuser */}
              <mesh position={[0, -0.893, 0]}>
                <boxGeometry args={[1.54, 0.014, 0.048]} />
                <meshStandardMaterial
                  color="#FFF9EE"
                  emissive={hChandelier.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                  emissiveIntensity={
                    hChandelier.isSelected
                      ? 1.6
                      : hChandelier.isHovered
                        ? Math.max(0.9, mood.ceilingEmissive)
                        : mood.ceilingEmissive
                  }
                  roughness={0.22}
                />
              </mesh>
            </group>
          )}

          {chandelierStyle === 2 && (
            /* Style 2: Floating Brushed-Brass Halo Ring */
            <group>
              <mesh position={[0, -0.022, 0]}>
                <cylinderGeometry args={[0.11, 0.11, 0.036, 24]} />
                <meshStandardMaterial
                  color={chandelierColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {/* 3 fine angled suspension cables */}
              {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, idx) => {
                const endX = Math.cos(angle) * 0.56;
                const endZ = Math.sin(angle) * 0.56;
                return (
                  <mesh
                    key={idx}
                    position={[endX * 0.5, -0.44, endZ * 0.5]}
                    rotation={[Math.sin(angle) * 0.54, 0, -Math.cos(angle) * 0.54]}
                  >
                    <cylinderGeometry args={[0.003, 0.003, 0.99, 8]} />
                    <meshStandardMaterial color={chandelierColor} metalness={0.85} roughness={0.26} />
                  </mesh>
                );
              })}
              {/* Outer brushed-brass sculptural halo ring */}
              <mesh position={[0, -0.84, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.56, 0.022, 16, 56]} />
                <meshStandardMaterial
                  color={chandelierColor}
                  map={textures.brushedMetal}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              {/* Glowing recessed inner/bottom diffuser ring */}
              <mesh position={[0, -0.858, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.56, 0.012, 12, 56]} />
                <meshStandardMaterial
                  color="#FFF9EE"
                  emissive={hChandelier.isHighlighted ? GOLD_ACCENT_HEX : "#FFD99B"}
                  emissiveIntensity={
                    hChandelier.isSelected
                      ? 1.6
                      : hChandelier.isHovered
                        ? Math.max(0.9, mood.ceilingEmissive)
                        : mood.ceilingEmissive
                  }
                  roughness={0.2}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* 7. Monumental Wall Art / Mirror (`slot__wall_art_main`) — 3 distinct styles + curated theme artwork */}
      {showArt && (
        <group
          name="slot__wall_art_main"
          position={[0, 1.82, FEATURE_PANEL_FRONT_Z + 0.024]}
          {...bindTarget("slot", "wall_art_main")}
        >
          {customArtTex ? (
            /* Live Custom Uploaded Photo framed full-bleed above the dining credenza */
            <group>
              <mesh geometry={ART_CUSTOM_FRAME_GEO} castShadow>
                <meshStandardMaterial
                  color={artStyle === 1 ? "#4A3426" : BRASS_HEX}
                  map={artStyle === 1 ? textures.oak : textures.brushedMetal}
                  metalness={artStyle === 1 ? 0.04 : 0.82}
                  roughness={artStyle === 1 ? 0.44 : 0.28}
                  emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.24 : 0}
                />
              </mesh>
              <mesh position={[0, 0, 0.024]}>
                <planeGeometry args={[1.6, 1.02]} />
                <meshStandardMaterial
                  key="custom-art"
                  map={customArtTex}
                  color="#FFFFFF"
                  roughness={0.55}
                />
              </mesh>
            </group>
          ) : artStyle !== 2 && themeArtTex ? (
            /* Curated Theme Artwork framed full-bleed above the dining credenza (Style 2 round mirror preserved below) */
            <group>
              <mesh geometry={ART_CUSTOM_FRAME_GEO} castShadow>
                <meshStandardMaterial
                  color={artStyle === 1 ? "#4A3426" : BRASS_HEX}
                  map={artStyle === 1 ? textures.oak : textures.brushedMetal}
                  metalness={artStyle === 1 ? 0.04 : 0.82}
                  roughness={artStyle === 1 ? 0.44 : 0.28}
                  emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.24 : 0}
                />
              </mesh>
              <mesh position={[0, 0, 0.024]}>
                <planeGeometry args={[1.6, 1.02]} />
                <meshStandardMaterial
                  key={`theme-art-${state.themeId}-${themeArtAccentHex}`}
                  map={themeArtTex}
                  color="#FFFFFF"
                  roughness={0.55}
                />
              </mesh>
            </group>
          ) : (
            <>
              {artStyle === 0 && (
                /* Style 0: Large Gold-Framed Architectural Diptych */
                <group>
                  {[-0.56, 0.56].map((dx, idx) => (
                    <group key={dx} position={[dx, 0, 0]}>
                      <mesh geometry={ART_DIPTYCH_FRAME_GEO} castShadow>
                        <meshStandardMaterial
                          color={BRASS_HEX}
                          map={textures.brushedMetal}
                          metalness={0.82}
                          roughness={0.28}
                          emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                          emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.24 : 0}
                        />
                      </mesh>
                      {/* Textured plaster canvas field (front at +0.024) */}
                      <mesh position={[0, 0, 0.024]}>
                        <planeGeometry args={[0.91, 1.05]} />
                        <meshStandardMaterial
                          key="default-art"
                          color={artColor}
                          map={textures.plaster}
                          roughness={0.9}
                        />
                      </mesh>
                      {/* Sculpted plaster relief ribs (>= 4mm proud of canvas) */}
                      {[-0.2, 0, 0.2].map((rx, ri) => (
                        <mesh
                          key={ri}
                          geometry={ART_RELIEF_RIB_GEO}
                          position={[rx + (idx === 0 ? -0.05 : 0.05), -0.04, 0.036]}
                        >
                          <meshStandardMaterial color={artColor} map={textures.plaster} roughness={0.86} />
                        </mesh>
                      ))}
                      {/* Warm Auréve burgundy & brushed-gold geometric accent */}
                      <mesh position={[idx === 0 ? 0.14 : -0.14, 0.16, 0.052]}>
                        <circleGeometry args={[0.21, 32]} />
                        <meshStandardMaterial
                          color={idx === 0 ? "#6D2337" : GOLD_ACCENT_HEX}
                          roughness={idx === 0 ? 0.78 : 0.34}
                          metalness={idx === 0 ? 0 : 0.72}
                        />
                      </mesh>
                    </group>
                  ))}
                </group>
              )}

              {artStyle === 1 && (
                /* Style 1: Bold Architectural Earth & Gold Triptych */
                <group>
                  {[-0.7, 0, 0.7].map((tx, idx) => (
                    <group key={tx} position={[tx, 0, 0]}>
                      <mesh geometry={ART_TRIPTYCH_FRAME_GEO} castShadow>
                        <meshStandardMaterial
                          color="#4A3426"
                          map={textures.oak}
                          roughness={0.44}
                          emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                          emissiveIntensity={hArt.isSelected ? 0.45 : hArt.isHovered ? 0.22 : 0}
                        />
                      </mesh>
                      <mesh position={[0, 0, 0.022]}>
                        <planeGeometry args={[0.53, 1.06]} />
                        <meshStandardMaterial color="#EFE7DA" map={textures.plaster} roughness={0.9} />
                      </mesh>
                      <mesh position={[0, idx === 1 ? 0.12 : -0.1, 0.028]}>
                        <planeGeometry args={[0.38, 0.52]} />
                        <meshStandardMaterial
                          color={idx === 0 ? artColor : idx === 1 ? "#3C322B" : "#C9A255"}
                          roughness={0.82}
                        />
                      </mesh>
                      <mesh position={[0, idx === 1 ? -0.26 : 0.28, 0.034]}>
                        <circleGeometry args={[0.14, 28]} />
                        <meshStandardMaterial
                          color={idx === 1 ? "#9C5B42" : "#6D2337"}
                          roughness={0.78}
                        />
                      </mesh>
                    </group>
                  ))}
                </group>
              )}

              {artStyle === 2 && (
                /* Style 2: Oversized Round Brushed-Brass Gallery Mirror */
                <group>
                  {/* Deep sculpted brushed-brass bezel ring */}
                  <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.62, 0.62, 0.044, 48]} />
                    <meshStandardMaterial
                      color={BRASS_HEX}
                      map={textures.brushedMetal}
                      metalness={0.88}
                      roughness={0.22}
                      emissive={hArt.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hArt.isSelected ? 0.5 : hArt.isHovered ? 0.24 : 0}
                    />
                  </mesh>
                  {/* Outer chamfered brass torus rim */}
                  <mesh position={[0, 0, 0.022]}>
                    <torusGeometry args={[0.605, 0.018, 16, 56]} />
                    <meshStandardMaterial color={BRASS_HEX} metalness={0.88} roughness={0.2} />
                  </mesh>
                  {/* Soft architectural sheen reflection surface (zero planar mirror perf cost) */}
                  <mesh position={[0, 0, 0.028]}>
                    <circleGeometry args={[0.585, 48]} />
                    <meshStandardMaterial
                      color="#F2ECE2"
                      map={textures.mirrorSheen}
                      metalness={0.58}
                      roughness={0.14}
                    />
                  </mesh>
                </group>
              )}
            </>
          )}
        </group>
      )}

      {/* 8. Twin Architectural Brushed-Brass Wall Sconces (`slot__wall_sconces`, driven by `lamps` group) */}
      {showSconces && (
        <group
          name="slot__wall_sconces"
          position={[0, 1.82, FEATURE_PANEL_FRONT_Z + 0.016]}
          {...bindTarget("slot", "wall_sconces")}
        >
          {[-1.44, 1.44].map((sx) => (
            <group key={sx} position={[sx, 0, 0]}>
              {sconceStyle === 0 && (
                /* Style 0: Fluted Alabaster & Brushed-Brass Sconce */
                <group>
                  <mesh geometry={SCONCE_BACKPLATE_GEO} castShadow>
                    <meshStandardMaterial
                      color={sconceColor}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                      emissive={hSconces.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hSconces.isSelected ? 0.45 : hSconces.isHovered ? 0.22 : 0}
                    />
                  </mesh>
                  {/* Upper & lower brass mounting arms & collars */}
                  {[-0.14, 0.14].map((ay) => (
                    <group key={ay} position={[0, ay, 0.05]}>
                      <mesh rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.008, 0.008, 0.075, 10]} />
                        <meshStandardMaterial color={sconceColor} metalness={0.86} roughness={0.24} />
                      </mesh>
                      <mesh position={[0, 0, 0.036]}>
                        <cylinderGeometry args={[0.032, 0.032, 0.028, 18]} />
                        <meshStandardMaterial color={sconceColor} metalness={0.86} roughness={0.24} />
                      </mesh>
                    </group>
                  ))}
                  {/* Glowing carved alabaster diffuser cylinder */}
                  <mesh position={[0, 0, 0.086]} castShadow>
                    <cylinderGeometry args={[0.028, 0.028, 0.28, 20]} />
                    <meshStandardMaterial
                      color="#FFF7E8"
                      emissive={hSconces.isHighlighted ? GOLD_ACCENT_HEX : "#FFD494"}
                      emissiveIntensity={
                        hSconces.isSelected
                          ? 1.55
                          : hSconces.isHovered
                            ? Math.max(0.85, mood.lampEmissive)
                            : mood.lampEmissive
                      }
                      roughness={0.32}
                    />
                  </mesh>
                </group>
              )}

              {sconceStyle === 1 && (
                /* Style 1: Linear Brass Column Sconce */
                <group>
                  <mesh position={[0, 0, 0.012]} castShadow>
                    <boxGeometry args={[0.055, 0.42, 0.02]} />
                    <meshStandardMaterial
                      color={sconceColor}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                    />
                  </mesh>
                  <mesh position={[0, 0, 0.058]}>
                    <cylinderGeometry args={[0.018, 0.018, 0.44, 16]} />
                    <meshStandardMaterial
                      color="#FFF8EB"
                      emissive={hSconces.isHighlighted ? GOLD_ACCENT_HEX : "#FFD494"}
                      emissiveIntensity={
                        hSconces.isSelected
                          ? 1.55
                          : hSconces.isHovered
                            ? Math.max(0.85, mood.lampEmissive)
                            : mood.lampEmissive
                      }
                      roughness={0.24}
                    />
                  </mesh>
                  {/* Central brass clasp band */}
                  <mesh position={[0, 0, 0.058]}>
                    <cylinderGeometry args={[0.024, 0.024, 0.05, 16]} />
                    <meshStandardMaterial color={sconceColor} metalness={0.88} roughness={0.22} />
                  </mesh>
                </group>
              )}

              {sconceStyle === 2 && (
                /* Style 2: Halo Backlit Brass Disc Sconce */
                <group>
                  {/* Warm glowing halo disc behind front brass shield */}
                  <mesh position={[0, 0, 0.018]}>
                    <circleGeometry args={[0.145, 32]} />
                    <meshStandardMaterial
                      color="#FFF3D8"
                      emissive={hSconces.isHighlighted ? GOLD_ACCENT_HEX : "#FFD08A"}
                      emissiveIntensity={
                        hSconces.isSelected
                          ? 1.6
                          : hSconces.isHovered
                            ? Math.max(0.9, mood.lampEmissive)
                            : mood.lampEmissive
                      }
                      roughness={0.25}
                    />
                  </mesh>
                  {/* Standoff stem */}
                  <mesh position={[0, 0, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.024, 0.024, 0.045, 16]} />
                    <meshStandardMaterial color={sconceColor} metalness={0.84} roughness={0.28} />
                  </mesh>
                  {/* Sculpted circular brass front shield */}
                  <mesh position={[0, 0, 0.068]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[0.128, 0.132, 0.016, 32]} />
                    <meshStandardMaterial
                      color={sconceColor}
                      map={textures.brushedMetal}
                      metalness={0.86}
                      roughness={0.24}
                      emissive={hSconces.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                      emissiveIntensity={hSconces.isSelected ? 0.45 : hSconces.isHovered ? 0.22 : 0}
                    />
                  </mesh>
                </group>
              )}
            </group>
          ))}
        </group>
      )}

      {/* 9. Sculpted Two-Tier Brushed-Brass & Stone Bar Cart (`slot__bar_cart`) */}
      {showBarCart && (
        <group
          name="slot__bar_cart"
          position={[-2.04, 0, -1.8]}
          rotation={[0, 0.24, 0]}
          {...bindTarget("slot", "bar_cart")}
        >
          <ContactShadowDecal
            width={0.96}
            depth={0.56}
            texture={textures.shadowDecal}
            opacity={0.78}
            y={0.004}
          />

          {/* 4 Brass Caster Wheels & Forks */}
          {(
            [
              [-0.38, -0.195],
              [0.38, -0.195],
              [-0.38, 0.195],
              [0.38, 0.195],
            ] as const
          ).map(([wx, wz], idx) => (
            <group key={idx} position={[wx, 0.034, wz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.03, 0.03, 0.016, 18]} />
                <meshStandardMaterial color={DARK_BRONZE_HEX} roughness={0.44} metalness={0.5} />
              </mesh>
              <mesh position={[0, 0.025, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.038, 10]} />
                <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
              </mesh>
            </group>
          ))}

          {/* Left & Right Curved Tubular Side Handle Loops */}
          {[-0.38, 0.38].map((fx) => (
            <mesh key={fx} geometry={BAR_CART_SIDE_FRAME_GEO} position={[fx, 0, 0]} castShadow>
              <meshStandardMaterial
                color={barCartStyle === 2 ? DARK_BRONZE_HEX : BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.86}
                roughness={0.24}
                emissive={hBarCart.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                emissiveIntensity={hBarCart.isSelected ? 0.35 : hBarCart.isHovered ? 0.16 : 0}
              />
            </mesh>
          ))}

          {/* Upper & Lower Horizontal Guardrails */}
          {[-0.195, 0.195].map((gz) => (
            <group key={gz}>
              <mesh position={[0, 0.76, gz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.007, 0.007, 0.76, 10]} />
                <meshStandardMaterial
                  color={barCartStyle === 2 ? DARK_BRONZE_HEX : BRASS_HEX}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
              <mesh position={[0, 0.28, gz]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.007, 0.007, 0.76, 10]} />
                <meshStandardMaterial
                  color={barCartStyle === 2 ? DARK_BRONZE_HEX : BRASS_HEX}
                  metalness={0.86}
                  roughness={0.24}
                />
              </mesh>
            </group>
          ))}

          {/* Two-Tier Serving Decks (Marble / Walnut+Travertine / Smoked Glass) */}
          {[0.21, 0.7].map((ty) => (
            <group key={ty} position={[0, ty, 0]}>
              {barCartStyle === 1 && (
                <mesh geometry={BAR_CART_WALNUT_APRON_GEO} position={[0, -0.022, 0]} castShadow>
                  <meshStandardMaterial color={barCartColor} map={textures.fluted} roughness={0.48} />
                </mesh>
              )}
              <mesh geometry={BAR_CART_TRAY_GEO} castShadow receiveShadow>
                <meshStandardMaterial
                  color={
                    barCartStyle === 2
                      ? "#3C3835"
                      : barCartStyle === 1
                        ? "#E2D5C2"
                        : "#EAE4DA"
                  }
                  map={
                    barCartStyle === 2
                      ? undefined
                      : barCartStyle === 1
                        ? textures.travertine
                        : textures.marble
                  }
                  transparent={barCartStyle === 2}
                  opacity={barCartStyle === 2 ? 0.48 : 1}
                  depthWrite={barCartStyle !== 2}
                  roughness={barCartStyle === 2 ? 0.12 : 0.28}
                  metalness={barCartStyle === 2 ? 0.2 : 0.04}
                  emissive={hBarCart.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hBarCart.isSelected ? 0.16 : hBarCart.isHovered ? 0.08 : 0}
                />
              </mesh>
            </group>
          ))}

          {/* Top-Tier Crystal Decanter, Cocktail Shaker & Glassware (y = 0.716) */}
          <group position={[0, 0.716, 0]}>
            {/* Crystal Decanter with Amber Spirit & Stopper */}
            <group position={[-0.22, 0, -0.04]}>
              <mesh geometry={DECANTER_GEO} castShadow renderOrder={3}>
                <meshStandardMaterial
                  color="#F4F6F8"
                  transparent
                  opacity={0.48}
                  roughness={0.08}
                  metalness={0.18}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 0.056, 0]}>
                <cylinderGeometry args={[0.055, 0.052, 0.09, 18]} />
                <meshStandardMaterial color="#A85E24" roughness={0.22} metalness={0.08} />
              </mesh>
              <mesh position={[0, 0.256, 0]}>
                <sphereGeometry args={[0.022, 16, 16]} />
                <meshStandardMaterial
                  color="#F8FAFC"
                  transparent
                  opacity={0.62}
                  roughness={0.08}
                  depthWrite={false}
                />
              </mesh>
            </group>

            {/* Brushed-Brass Cocktail Shaker */}
            <mesh geometry={SHAKER_GEO} position={[-0.04, 0, -0.07]} castShadow>
              <meshStandardMaterial
                color={BRASS_HEX}
                map={textures.brushedMetal}
                metalness={0.9}
                roughness={0.2}
              />
            </mesh>

            {/* 4 Crystal Stemmed Coupe / Rocks Glasses */}
            {(
              [
                [0.14, -0.06],
                [0.26, -0.06],
                [0.14, 0.07],
                [0.26, 0.07],
              ] as const
            ).map(([gx, gz], idx) => (
              <mesh key={idx} position={[gx, 0.042, gz]} renderOrder={3}>
                <cylinderGeometry args={[0.036, 0.032, 0.084, 16]} />
                <meshStandardMaterial
                  color="#F5F8FA"
                  transparent
                  opacity={0.44}
                  roughness={0.08}
                  metalness={0.16}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>

          {/* Lower-Tier Vintage Reserve Bottles (y = 0.226) */}
          <group position={[0, 0.226, 0]}>
            {(
              [
                [-0.22, -0.03, "#2D4735"],
                [-0.1, 0.04, "#5E232D"],
                [0.04, -0.02, "#3A4E3F"],
              ] as const
            ).map(([bx, bz, col], idx) => (
              <group key={idx} position={[bx, 0, bz]}>
                <mesh position={[0, 0.1, 0]} castShadow>
                  <cylinderGeometry args={[0.036, 0.038, 0.2, 16]} />
                  <meshStandardMaterial color={col} roughness={0.24} metalness={0.08} />
                </mesh>
                <mesh position={[0, 0.24, 0]}>
                  <cylinderGeometry args={[0.012, 0.015, 0.09, 12]} />
                  <meshStandardMaterial color={col} roughness={0.24} />
                </mesh>
                <mesh position={[0, 0.285, 0]}>
                  <cylinderGeometry args={[0.013, 0.013, 0.024, 12]} />
                  <meshStandardMaterial color={BRASS_HEX} metalness={0.86} roughness={0.24} />
                </mesh>
              </group>
            ))}
          </group>

          <SelectionRing
            radiusX={0.54}
            radiusZ={0.34}
            isSelected={hBarCart.isSelected}
            isHovered={hBarCart.isHovered}
            y={0.013}
          />
        </group>
      )}

      {/* 10. Multi-Stem Potted Olive Tree (`slot__plant_corner`) with alpha-cutout foliage cards */}
      {showPlant && (
        <group
          name="slot__plant_corner"
          position={[2.16, 0, -1.68]}
          {...bindTarget("slot", "plant_corner")}
        >
          <ContactShadowDecal
            width={0.68}
            depth={0.68}
            texture={textures.shadowDecal}
            opacity={0.78}
            y={0.004}
          />

          {/* Sculpted ribbed ceramic planter (`LatheGeometry`) */}
          <mesh geometry={PLANTER_LATHE_GEO} castShadow receiveShadow>
            <meshStandardMaterial
              color={planterColor}
              map={textures.fluted}
              roughness={0.62}
              emissive={hPlant.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hPlant.isSelected ? 0.18 : hPlant.isHovered ? 0.09 : 0}
            />
          </mesh>
          {/* Dark organic potting soil */}
          <mesh position={[0, 0.44, 0]}>
            <cylinderGeometry args={[0.184, 0.184, 0.028, 20]} />
            <meshStandardMaterial color="#3B2E24" roughness={0.96} />
          </mesh>

          {/* Multi-stem woody olive tree trunks & lateral branches */}
          <mesh position={[0, 0.88, 0]} rotation={[0.04, 0, -0.05]} castShadow>
            <cylinderGeometry args={[0.016, 0.028, 0.92, 12]} />
            <meshStandardMaterial color="#5A4636" roughness={0.88} />
          </mesh>
          <mesh position={[0.07, 0.96, 0.04]} rotation={[0.18, 0, -0.24]} castShadow>
            <cylinderGeometry args={[0.011, 0.019, 0.72, 10]} />
            <meshStandardMaterial color="#5E4A39" roughness={0.88} />
          </mesh>
          <mesh position={[-0.08, 0.94, -0.04]} rotation={[-0.16, 0, 0.24]} castShadow>
            <cylinderGeometry args={[0.011, 0.018, 0.68, 10]} />
            <meshStandardMaterial color="#564333" roughness={0.88} />
          </mesh>

          {/* 24 Crossed Alpha-Cutout Botanical Foliage Cards (`alphaTest={0.45}`) */}
          {OLIVE_LEAF_CARDS.map((card, idx) => (
            <mesh
              key={idx}
              geometry={LEAF_CARD_GEO}
              position={[card.pos[0], card.pos[1], card.pos[2]]}
              rotation={[card.rot[0], card.rot[1], card.rot[2]]}
              scale={[card.scale, card.scale, 1]}
              castShadow
            >
              <meshStandardMaterial
                map={textures.leafCard}
                color={leafPalette[card.shade]}
                alphaTest={0.45}
                roughness={0.76}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}

          <SelectionRing
            radiusX={0.36}
            radiusZ={0.36}
            isSelected={hPlant.isSelected}
            isHovered={hPlant.isHovered}
            y={0.013}
          />
        </group>
      )}
    </group>
  );
}
