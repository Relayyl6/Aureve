"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  CATALOG_BY_ID,
  MATERIALS_BY_ID,
  type CatalogEntry,
} from "@/lib/scene/catalog";
import type {
  ParametricPart,
  RoomOpening,
  SceneDocument,
  SceneObject,
} from "@/lib/scene/schema";
import {
  resolveOpeningPolygonPlacements,
  type OpeningPolygonPlacement,
  type SpatialWarning,
} from "@/lib/scene/spatial";
import {
  BRASS_HEX,
  DARK_BRONZE_HEX,
  GOLD_ACCENT_HEX,
  createRoundedBoxGeometry,
  getLightingMood,
  getProceduralPbrMaps,
  getProceduralTexture,
  leafCardTexture,
  resolvePairedPbrForTexture,
  softShadowDecalTexture,
  useCustomArtTexture,
} from "@/components/configurator/rooms/ProceduralMaterials";
import {
  getMonochromePhotoTexture,
  getThemeArtworkTexture,
} from "@/components/configurator/rooms/ThemeArtworkTextures";

export type SceneObjectsLayerProps = {
  doc: SceneDocument;
  fitWarnings?: SpatialWarning[];
  selectedObjectId?: string | null;
  hoveredObjectId?: string | null;
  readOnly?: boolean;
  orbitLockRef?: { current: boolean };
  onSelectObject?: (id: string) => void;
  onToggleMovingPart?: (id: string) => void;
  onHoverObject?: (obj: SceneObject | null, exitedId?: string) => void;
  onBeginDrag?: (id: string) => void;
  onDragMove?: (id: string, pos: [number, number, number]) => void;
  onCommitDrag?: (
    finalPosition?: [number, number, number],
    finalRotationY?: number,
  ) => void;
  onCancelDrag?: () => void;
  onCommitRotate?: (id: string, rotationY: number) => void;
  onDragActiveChange?: (active: boolean) => void;
};

type ResolvedPartMaterial = {
  color: string;
  roughness: number;
  metalness: number;
  opacity: number;
  transparent: boolean;
  map: THREE.CanvasTexture | null;
};

const AMBER_WARN_HEX = "#D9822B";

// ==================== MODULE-CACHED GEOMETRIES & TEXTURES ====================

const SHADOW_DECAL_GEO = new THREE.PlaneGeometry(1, 1);
const LEAF_CARD_GEO = new THREE.PlaneGeometry(0.36, 0.42);
const RING_HALO_GEO = new THREE.RingGeometry(0.92, 1.0, 48);

function createPlanterLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.145, 0.0),
    new THREE.Vector2(0.178, 0.06),
    new THREE.Vector2(0.205, 0.18),
    new THREE.Vector2(0.215, 0.32),
    new THREE.Vector2(0.202, 0.42),
    new THREE.Vector2(0.185, 0.44),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createVaseLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.088, 0.07),
    new THREE.Vector2(0.082, 0.14),
    new THREE.Vector2(0.042, 0.2),
    new THREE.Vector2(0.048, 0.24),
  ];
  return new THREE.LatheGeometry(pts, 22);
}

function createTrophyCupLatheGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.048, 0.02),
    new THREE.Vector2(0.016, 0.035),
    new THREE.Vector2(0.018, 0.09),
    new THREE.Vector2(0.065, 0.14),
    new THREE.Vector2(0.075, 0.22),
    new THREE.Vector2(0.062, 0.22),
    new THREE.Vector2(0.01, 0.14),
  ];
  return new THREE.LatheGeometry(pts, 24);
}

function createArcLampTubeGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0, 1.38, 0.02),
    new THREE.Vector3(0, 1.76, 0.14),
    new THREE.Vector3(0, 1.86, 0.38),
    new THREE.Vector3(0, 1.74, 0.6),
    new THREE.Vector3(0, 1.56, 0.66),
  ]);
  return new THREE.TubeGeometry(curve, 28, 0.012, 10, false);
}

function createPebbleMirrorShape(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.44);
  shape.bezierCurveTo(0.32, -0.46, 0.38, -0.1, 0.34, 0.18);
  shape.bezierCurveTo(0.3, 0.44, 0.04, 0.48, -0.18, 0.42);
  shape.bezierCurveTo(-0.38, 0.34, -0.36, -0.04, -0.28, -0.26);
  shape.bezierCurveTo(-0.22, -0.42, -0.1, -0.43, 0, -0.44);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 24,
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

function createArchFrameGeometry(w: number, h: number, depth: number): THREE.ExtrudeGeometry {
  const halfW = w / 2;
  const archR = halfW;
  const straightH = Math.max(0.2, h - archR);
  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, straightH);
  shape.absarc(0, straightH, archR, 0, Math.PI, false);
  shape.lineTo(-halfW, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.008,
    bevelThickness: 0.008,
    curveSegments: 24,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

const PLANTER_LATHE_GEO = createPlanterLatheGeometry();
const VASE_LATHE_GEO = createVaseLatheGeometry();
const TROPHY_CUP_GEO = createTrophyCupLatheGeometry();
const ARC_LAMP_TUBE_GEO = createArcLampTubeGeometry();
const PEBBLE_MIRROR_GEO = createPebbleMirrorShape();
const ARCH_MIRROR_GEO = createArchFrameGeometry(0.74, 1.86, 0.036);
const ARCH_MIRROR_GLASS_GEO = createArchFrameGeometry(0.68, 1.81, 0.008);

const curvedShellGeoCache = new Map<string, THREE.ExtrudeGeometry>();
function getCurvedShellGeometry(
  outerR: number,
  innerR: number,
  arcRad: number,
  height: number,
  bevel = 0.02,
): THREE.ExtrudeGeometry {
  const key = `shell:${outerR.toFixed(3)}:${innerR.toFixed(3)}:${arcRad.toFixed(3)}:${height.toFixed(3)}:${bevel.toFixed(3)}`;
  const cached = curvedShellGeoCache.get(key);
  if (cached) return cached;

  const halfA = Math.min(Math.PI * 0.92, Math.max(0.25, arcRad / 2));
  const startA = Math.PI / 2 - halfA;
  const endA = Math.PI / 2 + halfA;
  const midR = (outerR + innerR) / 2;
  const capR = Math.max(0.01, (outerR - innerR) / 2);

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startA, endA, false);
  // Rounded left armrest front cap
  shape.absarc(Math.cos(endA) * midR, Math.sin(endA) * midR, capR, endA, endA + Math.PI, false);
  shape.absarc(0, 0, innerR, endA, startA, true);
  // Rounded right armrest front cap
  shape.absarc(Math.cos(startA) * midR, Math.sin(startA) * midR, capR, startA + Math.PI, startA + Math.PI * 2, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, height - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 28,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  curvedShellGeoCache.set(key, geo);
  return geo;
}

/**
 * Uniform-thickness architectural crescent band (used for true-proportion curved bouclé sofas).
 * Sweeps [-halfA, +halfA] around arc center (0, +centerZ) in 3D XZ space so the backrest sits at -Z
 * and the open lounge seat curves gently toward +Z without any squished oval distortion.
 */
function getCrescentBandGeometry(
  outerR: number,
  innerR: number,
  halfA: number,
  centerZ: number,
  height: number,
  bevel = 0.024,
): THREE.ExtrudeGeometry {
  const key = `crescent:${outerR.toFixed(3)}:${innerR.toFixed(3)}:${halfA.toFixed(3)}:${centerZ.toFixed(3)}:${height.toFixed(3)}:${bevel.toFixed(3)}`;
  const cached = curvedShellGeoCache.get(key);
  if (cached) return cached;

  const startA = Math.PI / 2 - halfA;
  const endA = Math.PI / 2 + halfA;
  const cy = -centerZ;
  const midR = (outerR + innerR) / 2;
  const capR = Math.max(0.015, (outerR - innerR) / 2);

  const shape = new THREE.Shape();
  shape.absarc(0, cy, outerR, startA, endA, false);
  // Smooth rounded left end-cap
  shape.absarc(
    Math.cos(endA) * midR,
    cy + Math.sin(endA) * midR,
    capR,
    endA,
    endA + Math.PI,
    false,
  );
  shape.absarc(0, cy, innerR, endA, startA, true);
  // Smooth rounded right end-cap
  shape.absarc(
    Math.cos(startA) * midR,
    cy + Math.sin(startA) * midR,
    capR,
    startA + Math.PI,
    startA + Math.PI * 2,
    false,
  );
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.03, height - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  geo.computeVertexNormals();
  curvedShellGeoCache.set(key, geo);
  return geo;
}

const beveledDiscGeoCache = new Map<string, THREE.ExtrudeGeometry>();
function getBeveledDiscGeometry(
  radius: number,
  height: number,
  bevel = 0.018,
): THREE.ExtrudeGeometry {
  const key = `disc:${radius.toFixed(3)}:${height.toFixed(3)}:${bevel.toFixed(3)}`;
  const cached = beveledDiscGeoCache.get(key);
  if (cached) return cached;

  const rCore = Math.max(0.04, radius - bevel);
  const shape = new THREE.Shape();
  shape.absarc(0, 0, rCore, 0, Math.PI * 2, false);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.012, height - bevel * 2),
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: bevel,
    bevelThickness: bevel,
    curveSegments: 32,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  geo.computeVertexNormals();
  beveledDiscGeoCache.set(key, geo);
  return geo;
}

const waveDrapeGeoCache = new Map<string, THREE.ExtrudeGeometry>();
function getWaveDrapeGeometry(panelW: number, height: number, pleats = 5): THREE.ExtrudeGeometry {
  const key = `drape:${panelW.toFixed(3)}:${height.toFixed(3)}:${pleats}`;
  const cached = waveDrapeGeoCache.get(key);
  if (cached) return cached;

  const steps = Math.max(24, pleats * 8);
  const amp = 0.036;
  const thick = 0.012;
  const shape = new THREE.Shape();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = (t - 0.5) * panelW;
    const z = Math.sin(t * pleats * Math.PI) * amp;
    if (i === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const x = (t - 0.5) * panelW;
    const z = Math.sin(t * pleats * Math.PI) * amp - thick;
    shape.lineTo(x, z);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.4, height),
    bevelEnabled: false,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  waveDrapeGeoCache.set(key, geo);
  return geo;
}

const windowExteriorTexCache = new Map<string, THREE.CanvasTexture>();
function getWindowExteriorTexture(preset: string): THREE.CanvasTexture | null {
  const key = `win_ext:${preset}`;
  const existing = windowExteriorTexCache.get(key);
  if (existing) return existing;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const isDarkSky = preset === "night" || preset === "evening";
  const isGolden = preset === "golden";
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  if (preset === "night") {
    sky.addColorStop(0, "#0E1626");
    sky.addColorStop(0.65, "#1C2942");
    sky.addColorStop(1, "#2A3244");
  } else if (preset === "evening") {
    sky.addColorStop(0, "#2B3756");
    sky.addColorStop(0.55, "#746273");
    sky.addColorStop(1, "#D29B74");
  } else if (isGolden) {
    sky.addColorStop(0, "#8FB4D8");
    sky.addColorStop(0.55, "#E9CFA4");
    sky.addColorStop(1, "#FCE6C4");
  } else {
    sky.addColorStop(0, "#A9CBE8");
    sky.addColorStop(0.58, "#DFECF5");
    sky.addColorStop(1, "#F7F1E4");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit cirrus clouds & atmospheric horizon glow
  if (!isDarkSky) {
    const sunGlow = ctx.createRadialGradient(365, 130, 8, 365, 130, 240);
    sunGlow.addColorStop(0, isGolden ? "rgba(255,222,162,0.85)" : "rgba(255,253,246,0.78)");
    sunGlow.addColorStop(0.45, isGolden ? "rgba(255,205,140,0.28)" : "rgba(255,252,245,0.24)");
    sunGlow.addColorStop(1, "rgba(255,252,245,0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, 512, 380);
  }

  // Distant Abuja architectural ridge / Aso monolith silhouette softened by atmospheric perspective
  ctx.fillStyle =
    preset === "night"
      ? "rgba(26,34,52,0.78)"
      : preset === "evening"
        ? "rgba(74,64,84,0.65)"
        : isGolden
          ? "rgba(182,152,126,0.55)"
          : "rgba(176,192,206,0.52)";
  ctx.beginPath();
  ctx.moveTo(0, 326);
  ctx.bezierCurveTo(95, 290, 175, 252, 268, 286);
  ctx.bezierCurveTo(352, 316, 430, 272, 512, 298);
  ctx.lineTo(512, 420);
  ctx.lineTo(0, 420);
  ctx.closePath();
  ctx.fill();

  // Midground sculpted courtyard architectural pavilion roofline
  ctx.fillStyle =
    preset === "night"
      ? "#1B1E28"
      : preset === "evening"
        ? "#4C4452"
        : isGolden
          ? "#C8AE92"
          : "#D8D0C4";
  ctx.fillRect(38, 324, 152, 86);
  ctx.fillRect(334, 336, 138, 74);
  ctx.fillStyle =
    preset === "night" ? "rgba(255,214,148,0.42)" : "rgba(255,250,240,0.26)";
  ctx.fillRect(62, 344, 36, 26);
  ctx.fillRect(114, 344, 36, 26);
  ctx.fillRect(362, 354, 42, 24);

  // Layered lush manicured courtyard greenery & warm sunlit tree crowns
  const drawCanopy = (cx: number, cy: number, rx: number, ry: number, tone: string) => {
    ctx.fillStyle = tone;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const backFoliage = preset === "night" ? "#121D17" : isGolden ? "#556442" : "#5F764F";
  const midFoliage = preset === "night" ? "#1A2820" : isGolden ? "#6E7F52" : "#779161";
  const litFoliage = preset === "night" ? "#223329" : isGolden ? "#8FA068" : "#95AD7A";
  drawCanopy(88, 366, 98, 56, backFoliage);
  drawCanopy(254, 358, 128, 66, backFoliage);
  drawCanopy(432, 368, 108, 58, backFoliage);
  drawCanopy(152, 382, 92, 48, midFoliage);
  drawCanopy(352, 380, 102, 50, midFoliage);
  drawCanopy(244, 370, 68, 32, litFoliage);

  // Foreground terrace limestone parapet with recessed shadow reveal
  ctx.fillStyle = preset === "night" ? "#212026" : isGolden ? "#D6C5AE" : "#E1D8C8";
  ctx.fillRect(0, 412, 512, 100);
  ctx.fillStyle = isDarkSky ? "#35313B" : "#C4B6A1";
  ctx.fillRect(0, 412, 512, 9);
  ctx.fillStyle = "rgba(28,22,18,0.16)";
  ctx.fillRect(0, 421, 512, 7);

  // Subtle architectural reveal vignette around edges of the window opening
  const vig = ctx.createRadialGradient(256, 256, 150, 256, 256, 360);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(18,15,14,0.28)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  windowExteriorTexCache.set(key, tex);
  return tex;
}

const dynamicScreenTexCache = new Map<string, THREE.CanvasTexture>();

function getDisplayScreenTexture(mode: "cinema" | "gallery" | "oled"): THREE.CanvasTexture | null {
  const key = `tv_screen:${mode}`;
  const existing = dynamicScreenTexCache.get(key);
  if (existing) return existing;
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  if (mode === "cinema") {
    const grad = ctx.createLinearGradient(0, 0, 512, 288);
    grad.addColorStop(0, "#101622");
    grad.addColorStop(0.5, "#1E2D24");
    grad.addColorStop(1, "#161118");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 288);

    // Subtle stadium floodlit pitch glow
    const glow = ctx.createRadialGradient(256, 170, 12, 256, 170, 220);
    glow.addColorStop(0, "rgba(197, 160, 89, 0.34)");
    glow.addColorStop(0.5, "rgba(42, 92, 62, 0.25)");
    glow.addColorStop(1, "rgba(12, 14, 18, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 512, 288);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 52, 424, 184);
    ctx.beginPath();
    ctx.arc(256, 144, 42, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mode === "gallery") {
    ctx.fillStyle = "#EFE8DC";
    ctx.fillRect(0, 0, 512, 288);
    ctx.fillStyle = "#58222D";
    ctx.beginPath();
    ctx.arc(200, 148, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#C5A059";
    ctx.fillRect(250, 74, 130, 150);
  } else {
    const grad = ctx.createRadialGradient(256, 130, 10, 256, 144, 240);
    grad.addColorStop(0, "#2E3548");
    grad.addColorStop(0.6, "#181B24");
    grad.addColorStop(1, "#0D0E12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 288);

    ctx.fillStyle = "rgba(197,160,89,0.22)";
    ctx.beginPath();
    ctx.arc(256, 144, 54, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  dynamicScreenTexCache.set(key, tex);
  return tex;
}

// ==================== PART MATERIAL RESOLUTION ====================

function resolvePartMaterialProps(
  obj: SceneObject,
  partId: string,
  catalogEntry: CatalogEntry | undefined,
  fallbackColor = "#E5DAC8",
): ResolvedPartMaterial {
  const choice = obj.parts[partId];
  const catPart =
    catalogEntry?.parts.find((p) => p.id === partId) ?? catalogEntry?.parts[0];
  const matId = choice?.materialId ?? catPart?.defaultMaterialId ?? "mat_linen";
  const matDef = MATERIALS_BY_ID.get(matId);

  const color =
    choice?.customColor ??
    choice?.tint ??
    catPart?.defaultColor ??
    matDef?.defaultHex ??
    fallbackColor;

  const roughness = choice?.customMaterial?.roughness ?? matDef?.roughness ?? 0.68;
  const metalness = choice?.customMaterial?.metalness ?? matDef?.metalness ?? 0.04;
  const opacity = choice?.customMaterial?.opacity ?? matDef?.opacity ?? 1;
  const transparent = opacity < 0.99;

  const family = choice?.customMaterial?.family ?? matDef?.family;
  let map: THREE.CanvasTexture | null = null;
  if (!transparent) {
    if (family === "boucle" || family === "velvet") {
      map = getProceduralTexture("boucle", 3.5, 3.5);
    } else if (family === "linen") {
      map = getProceduralTexture("boucle", 5, 5);
    } else if (family === "leather" || matId.includes("leather")) {
      map = getProceduralTexture("leather", 3, 3);
    } else if (family === "wood") {
      map = getProceduralTexture(matId.includes("flut") ? "fluted" : "oak", 2, 2);
    } else if (family === "marble") {
      map = getProceduralTexture("marble", 2, 2);
    } else if (family === "travertine") {
      map = getProceduralTexture("travertine", 2, 2);
    } else if (family === "plaster") {
      map = getProceduralTexture("plaster", 2, 2);
    } else if (family === "wool-weave" || family === "jute") {
      map = getProceduralTexture("rug", 4.5, 4.5);
    } else if (family === "metal") {
      map = getProceduralTexture("brushedMetal", 2, 2);
    }
  }

  return { color, roughness, metalness, opacity, transparent, map };
}

function getSelectionEmissive(
  isSelected: boolean,
  isHovered: boolean,
  hasWarning: boolean,
): { emissive: string; emissiveIntensity: number } {
  if (isSelected) return { emissive: GOLD_ACCENT_HEX, emissiveIntensity: 0.15 };
  if (isHovered) return { emissive: "#D7B46E", emissiveIntensity: 0.09 };
  if (hasWarning) return { emissive: AMBER_WARN_HEX, emissiveIntensity: 0.07 };
  return { emissive: "#000000", emissiveIntensity: 0 };
}

function intersectRoomInteriorWalls(
  ray: THREE.Ray,
  dims: { widthM: number; depthM: number; heightM: number },
): [number, number, number] | null {
  const halfW = dims.widthM / 2;
  const halfD = dims.depthM / 2;
  let bestT = Infinity;
  let bestPoint: [number, number, number] | null = null;

  const tryPlaneZ = (zCoord: number) => {
    if (Math.abs(ray.direction.z) < 0.04) return;
    const t = (zCoord - ray.origin.z) / ray.direction.z;
    if (t <= 0.05 || t >= bestT || t > 30) return;
    const x = ray.origin.x + ray.direction.x * t;
    const y = ray.origin.y + ray.direction.y * t;
    if (x >= -halfW - 0.2 && x <= halfW + 0.2 && y >= -0.2 && y <= dims.heightM + 0.3) {
      bestT = t;
      bestPoint = [x, y, zCoord];
    }
  };

  const tryPlaneX = (xCoord: number) => {
    if (Math.abs(ray.direction.x) < 0.04) return;
    const t = (xCoord - ray.origin.x) / ray.direction.x;
    if (t <= 0.05 || t >= bestT || t > 30) return;
    const z = ray.origin.z + ray.direction.z * t;
    const y = ray.origin.y + ray.direction.y * t;
    if (z >= -halfD - 0.2 && z <= halfD + 0.2 && y >= -0.2 && y <= dims.heightM + 0.3) {
      bestT = t;
      bestPoint = [xCoord, y, z];
    }
  };

  tryPlaneZ(-halfD);
  tryPlaneZ(halfD);
  tryPlaneX(-halfW);
  tryPlaneX(halfW);

  return bestPoint;
}

function findAncestorPrefixId(
  object: THREE.Object3D | null,
  prefix: string,
): string | null {
  let cur: THREE.Object3D | null = object;
  while (cur) {
    if (cur.name && cur.name.startsWith(prefix)) {
      return cur.name.slice(prefix.length);
    }
    cur = cur.parent;
  }
  return null;
}

// ==================== SHARED BEVELED & HOLLOW CABINETRY HELPERS ====================

type BeveledBoxProps = {
  args: [number, number, number];
  radius?: number;
  smoothness?: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  children?: React.ReactNode;
};

/**
 * Chamfered architectural box built from cached extruded rounded-box geometry.
 * Eliminates harsh 90-degree CG edges across furniture cushions, joinery slabs, and trim.
 */
function BeveledBox({
  args: [w, h, d],
  radius,
  smoothness = 3,
  position,
  rotation,
  castShadow = false,
  receiveShadow = false,
  children,
}: BeveledBoxProps) {
  const geo = useMemo(() => {
    const r = radius ?? Math.min(0.022, Math.min(w, h, d) * 0.16);
    return createRoundedBoxGeometry(w, h, d, r, smoothness);
  }, [w, h, d, radius, smoothness]);

  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      geometry={geo}
    >
      {children}
    </mesh>
  );
}

/**
 * 5-wall hollow cabinet carcass forming a true recessed interior cavity when drawers
 * slide forward or doors swing open.
 */
function HollowCabinetCarcass({
  w,
  h,
  d,
  wallT = 0.02,
  shelfCount = 0,
  mat,
  interiorColor = "#5B4635",
  emissive,
  emissiveIntensity,
}: {
  w: number;
  h: number;
  d: number;
  wallT?: number;
  shelfCount?: number;
  mat: { color: string; map: THREE.CanvasTexture | null; roughness: number; metalness: number };
  interiorColor?: string;
  emissive: string;
  emissiveIntensity: number;
}) {
  const innerH = Math.max(0.04, h - wallT * 2);
  const innerW = Math.max(0.04, w - wallT * 2);
  const innerD = Math.max(0.04, d - wallT);

  return (
    <group>
      {/* Top & bottom structural plates */}
      <BeveledBox args={[w, wallT, d]} radius={0.006} castShadow receiveShadow position={[0, h - wallT / 2, 0]}>
        <meshStandardMaterial color={mat.color} map={mat.map} roughness={mat.roughness} metalness={mat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </BeveledBox>
      <BeveledBox args={[w, wallT, d]} radius={0.006} castShadow receiveShadow position={[0, wallT / 2, 0]}>
        <meshStandardMaterial color={mat.color} map={mat.map} roughness={mat.roughness} metalness={mat.metalness} />
      </BeveledBox>
      {/* Left & right side cheeks */}
      <BeveledBox args={[wallT, innerH, d]} radius={0.005} castShadow receiveShadow position={[-w / 2 + wallT / 2, h / 2, 0]}>
        <meshStandardMaterial color={mat.color} map={mat.map} roughness={mat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </BeveledBox>
      <BeveledBox args={[wallT, innerH, d]} radius={0.005} castShadow receiveShadow position={[w / 2 - wallT / 2, h / 2, 0]}>
        <meshStandardMaterial color={mat.color} map={mat.map} roughness={mat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </BeveledBox>
      {/* Interior recessed back panel */}
      <BeveledBox args={[innerW, innerH, wallT]} radius={0.004} receiveShadow position={[0, h / 2, -d / 2 + wallT / 2]}>
        <meshStandardMaterial color={interiorColor} roughness={0.78} />
      </BeveledBox>
      {/* Optional interior shelves inside cavity */}
      {shelfCount > 0 &&
        Array.from({ length: shelfCount }).map((_, idx) => {
          const sy = wallT + ((idx + 1) / (shelfCount + 1)) * innerH;
          return (
            <BeveledBox
              key={idx}
              args={[innerW - 0.004, 0.016, innerD - 0.025]}
              radius={0.004}
              receiveShadow
              position={[0, sy, -wallT * 0.4]}
            >
              <meshStandardMaterial color={interiorColor} roughness={0.72} />
            </BeveledBox>
          );
        })}
    </group>
  );
}

/**
 * Genuine 5-sided open-top hollow drawer tray + beveled front panel + brass standoff pull.
 */
function HollowDrawerBox({
  w,
  h,
  d,
  frontColor,
  frontMap,
  frontRoughness,
  hwMat,
  interiorColor = "#B49A7B",
}: {
  w: number;
  h: number;
  d: number;
  frontColor: string;
  frontMap: THREE.CanvasTexture | null;
  frontRoughness: number;
  hwMat: { color: string; roughness: number; metalness: number };
  interiorColor?: string;
}) {
  const boxW = Math.max(0.08, w - 0.045);
  const boxH = Math.max(0.06, h - 0.03);
  const boxD = Math.max(0.08, d - 0.04);
  const sideT = 0.012;
  const frontZ = d / 2 - 0.012;

  return (
    <group>
      {/* Beveled drawer fascia front */}
      <BeveledBox args={[w, h, 0.022]} radius={0.006} castShadow receiveShadow position={[0, 0, frontZ]}>
        <meshStandardMaterial color={frontColor} map={frontMap} roughness={frontRoughness} />
      </BeveledBox>
      {/* Hollow open-top drawer box (bottom, left, right, back walls) */}
      <BeveledBox args={[boxW, 0.012, boxD]} radius={0.003} receiveShadow position={[0, -boxH / 2 + 0.006, -0.016]}>
        <meshStandardMaterial color={interiorColor} roughness={0.74} />
      </BeveledBox>
      <BeveledBox args={[sideT, boxH, boxD]} radius={0.003} castShadow position={[-boxW / 2 + sideT / 2, -0.006, -0.016]}>
        <meshStandardMaterial color={interiorColor} roughness={0.72} />
      </BeveledBox>
      <BeveledBox args={[sideT, boxH, boxD]} radius={0.003} castShadow position={[boxW / 2 - sideT / 2, -0.006, -0.016]}>
        <meshStandardMaterial color={interiorColor} roughness={0.72} />
      </BeveledBox>
      <BeveledBox args={[boxW - sideT * 2, boxH, sideT]} radius={0.003} position={[0, -0.006, -boxD / 2 - 0.01]}>
        <meshStandardMaterial color={interiorColor} roughness={0.72} />
      </BeveledBox>
      {/* Brushed brass bar pull + 2 cylindrical standoffs */}
      <BeveledBox args={[Math.min(0.16, w * 0.34), 0.011, 0.014]} radius={0.004} position={[0, 0.006, frontZ + 0.022]}>
        <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
      </BeveledBox>
      {[-0.04, 0.04].map((px, i) => (
        <mesh key={i} position={[px, 0.006, frontZ + 0.014]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.004, 0.004, 0.014, 8]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </mesh>
      ))}
    </group>
  );
}

// ==================== PARAMETRIC AI OBJECTS ====================

function ParametricPartMesh({
  part,
  emissive,
  emissiveIntensity,
}: {
  part: ParametricPart;
  emissive: string;
  emissiveIntensity: number;
}) {
  const [w, h, d] = part.size;
  const isBoxLike = part.shape === "box" || part.shape === "rounded-box";
  const roundedGeo = useMemo(() => {
    if (!isBoxLike || Math.min(w, h, d) < 0.014) return null;
    const ratio = part.shape === "rounded-box" ? 0.16 : 0.11;
    const cap = part.shape === "rounded-box" ? 0.036 : 0.018;
    return createRoundedBoxGeometry(w, h, d, Math.min(cap, Math.min(w, h, d) * ratio), 3);
  }, [isBoxLike, part.shape, w, h, d]);

  const inferredPbr = useMemo(() => {
    if (part.metalness > 0.55) return getProceduralPbrMaps("brushedMetal", 2, 2);
    if (part.roughness >= 0.82) return getProceduralPbrMaps("boucle", 3.5, 3.5);
    if (part.roughness >= 0.45 && part.roughness <= 0.72) return getProceduralPbrMaps("oak", 2, 2);
    if (part.roughness >= 0.36 && part.roughness < 0.45 && part.metalness < 0.15) {
      return getProceduralPbrMaps("leather", 3, 3);
    }
    if (part.roughness < 0.36 && part.metalness < 0.15) return getProceduralPbrMaps("marble", 2, 2);
    return null;
  }, [part.metalness, part.roughness]);

  const envIntensity =
    part.metalness >= 0.6
      ? 1.35
      : part.roughness <= 0.35
        ? 1.12
        : part.roughness >= 0.78
          ? 0.52
          : 0.85;

  return (
    <mesh
      position={part.position}
      rotation={part.rotation}
      castShadow
      receiveShadow
      geometry={roundedGeo ?? undefined}
    >
      {isBoxLike && !roundedGeo && <boxGeometry args={[w, h, d]} />}
      {part.shape === "cylinder" && (
        <cylinderGeometry args={[Math.max(0.004, w / 2), Math.max(0.004, w / 2), h, 24]} />
      )}
      {part.shape === "sphere" && (
        <sphereGeometry args={[Math.max(0.004, Math.min(w, h, d) / 2), 24, 18]} />
      )}
      {part.shape === "cone" && (
        <coneGeometry args={[Math.max(0.004, w / 2), h, 24]} />
      )}
      {part.shape === "torus" && (
        <torusGeometry
          args={[
            Math.max(0.03, w / 2 - d / 4),
            Math.max(0.008, Math.min(h, d) / 2),
            16,
            32,
          ]}
        />
      )}
      {part.shape === "plane" && <planeGeometry args={[w, h]} />}
      <meshStandardMaterial
        color={part.color}
        map={inferredPbr?.map ?? null}
        bumpMap={inferredPbr?.bumpMap ?? null}
        bumpScale={inferredPbr?.bumpScale ?? 0}
        roughnessMap={inferredPbr?.roughnessMap ?? null}
        roughness={part.roughness}
        metalness={part.metalness}
        envMapIntensity={envIntensity}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

// ==================== ARTWORK WITH CUSTOM IMAGE TEXTURE ====================

function ArtworkMesh({
  obj,
  cat,
  themeId,
  emissive,
  emissiveIntensity,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  themeId: string;
  emissive: string;
  emissiveIntensity: number;
}) {
  const customTex = useCustomArtTexture(obj.customArtUrl ?? null);
  const frameMat = resolvePartMaterialProps(obj, "frame", cat, BRASS_HEX);
  const fabricMat = resolvePartMaterialProps(obj, "fabric", cat, "#8F1D24");
  const style = cat?.meshStyle ?? "art_single_frame";
  const { w, h, d } = obj.dimsM;

  const fallbackThemeTex = useMemo(
    () => getThemeArtworkTexture(themeId, fabricMat.color),
    [themeId, fabricMat.color],
  );
  const monoTex0 = useMemo(() => getMonochromePhotoTexture(0), []);
  const monoTex1 = useMemo(() => getMonochromePhotoTexture(1), []);

  const displayTex = customTex ?? (style === "art_monochrome_print" ? monoTex0 : fallbackThemeTex);

  if (style === "art_jersey_shadowbox") {
    return (
      <group>
        {/* Outer deep shadowbox frame */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={frameMat.color}
            roughness={frameMat.roughness}
            metalness={frameMat.metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Dark archival mat backing */}
        <mesh position={[0, 0, d * 0.14]}>
          <boxGeometry args={[w - 0.07, h - 0.07, d * 0.45]} />
          <meshStandardMaterial color="#18171A" roughness={0.88} />
        </mesh>
        {/* Sculpted Match Jersey */}
        <group position={[0, 0.02, d * 0.42]}>
          {customTex ? (
            <mesh>
              <planeGeometry args={[w - 0.14, h - 0.14]} />
              <meshStandardMaterial map={customTex} roughness={0.62} />
            </mesh>
          ) : (
            <>
              {/* Jersey torso */}
              <mesh castShadow position={[0, -0.04, 0]}>
                <boxGeometry args={[0.42, 0.56, 0.024]} />
                <meshStandardMaterial color={fabricMat.color} roughness={0.82} />
              </mesh>
              {/* Left & right sleeves */}
              <mesh castShadow position={[-0.26, 0.12, 0]} rotation={[0, 0, 0.42]}>
                <boxGeometry args={[0.2, 0.16, 0.022]} />
                <meshStandardMaterial color={fabricMat.color} roughness={0.82} />
              </mesh>
              <mesh castShadow position={[0.26, 0.12, 0]} rotation={[0, 0, -0.42]}>
                <boxGeometry args={[0.2, 0.16, 0.022]} />
                <meshStandardMaterial color={fabricMat.color} roughness={0.82} />
              </mesh>
              {/* Collar & center number/crest accent */}
              <mesh position={[0, 0.23, 0.013]}>
                <torusGeometry args={[0.065, 0.012, 8, 20, Math.PI]} />
                <meshStandardMaterial color="#F5EFE4" roughness={0.65} />
              </mesh>
              <mesh position={[0, -0.02, 0.014]}>
                <boxGeometry args={[0.14, 0.22, 0.004]} />
                <meshStandardMaterial color="#FAF6EE" roughness={0.5} />
              </mesh>
            </>
          )}
        </group>
        {/* Physical gallery glass glazing catching soft room reflections */}
        <mesh position={[0, 0, d * 0.52]}>
          <planeGeometry args={[w - 0.06, h - 0.06]} />
          <meshPhysicalMaterial
            color="#EDF4F8"
            roughness={0.05}
            metalness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.04}
            envMapIntensity={1.45}
            transparent
            opacity={0.14}
          />
        </mesh>
      </group>
    );
  }

  if (style === "art_diptych" || style === "art_triptych") {
    const count = style === "art_triptych" ? 3 : 2;
    const gap = 0.06;
    const panelW = (w - gap * (count - 1)) / count;
    const wallShadowTex = softShadowDecalTexture();
    return (
      <group>
        {Array.from({ length: count }).map((_, idx) => {
          const offsetX = (idx - (count - 1) / 2) * (panelW + gap);
          const tex =
            customTex ?? (idx % 2 === 0 ? displayTex : monoTex1 ?? displayTex);
          return (
            <group key={idx} position={[offsetX, 0, 0]}>
              {wallShadowTex ? (
                <mesh position={[0.012, -0.022, -d / 2 - 0.002]} raycast={() => null}>
                  <planeGeometry args={[panelW * 1.12, h * 1.1]} />
                  <meshBasicMaterial map={wallShadowTex} transparent opacity={0.34} depthWrite={false} />
                </mesh>
              ) : null}
              <BeveledBox args={[panelW, h, d]} radius={0.006} castShadow receiveShadow>
                <meshStandardMaterial
                  color={frameMat.color}
                  roughness={frameMat.roughness}
                  metalness={frameMat.metalness}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </BeveledBox>
              <mesh position={[0, 0, d / 2 + 0.002]}>
                <planeGeometry args={[panelW - 0.06, h - 0.06]} />
                <meshStandardMaterial
                  color="#FFFFFF"
                  map={tex ?? undefined}
                  roughness={0.78}
                />
              </mesh>
              <mesh position={[0, 0, d / 2 + 0.004]}>
                <planeGeometry args={[panelW - 0.055, h - 0.055]} />
                <meshPhysicalMaterial
                  color="#F0F5F8"
                  roughness={0.05}
                  clearcoat={1}
                  clearcoatRoughness={0.05}
                  envMapIntensity={1.25}
                  transparent
                  opacity={0.11}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }

  // art_single_frame & art_monochrome_print — chamfered museum frame + gallery mat + clearcoat glazing + wall shadow
  const singleShadowTex = softShadowDecalTexture();
  return (
    <group>
      {singleShadowTex ? (
        <mesh position={[0.014, -0.024, -d / 2 - 0.002]} raycast={() => null}>
          <planeGeometry args={[w * 1.14, h * 1.12]} />
          <meshBasicMaterial map={singleShadowTex} transparent opacity={0.36} depthWrite={false} />
        </mesh>
      ) : null}
      <BeveledBox args={[w, h, d]} radius={0.006} castShadow receiveShadow>
        <meshStandardMaterial
          color={frameMat.color}
          roughness={frameMat.roughness}
          metalness={frameMat.metalness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </BeveledBox>
      {/* Linen gallery mat */}
      <mesh position={[0, 0, d / 2 + 0.001]}>
        <planeGeometry args={[w - 0.06, h - 0.06]} />
        <meshStandardMaterial color="#F6F1E8" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0, d / 2 + 0.003]}>
        <planeGeometry args={[w - 0.14, h - 0.14]} />
        <meshStandardMaterial
          color="#FFFFFF"
          map={displayTex ?? undefined}
          roughness={0.74}
        />
      </mesh>
      <mesh position={[0, 0, d / 2 + 0.005]}>
        <planeGeometry args={[w - 0.055, h - 0.055]} />
        <meshPhysicalMaterial
          color="#F0F5F8"
          roughness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.05}
          envMapIntensity={1.25}
          transparent
          opacity={0.11}
        />
      </mesh>
    </group>
  );
}

// ==================== TV DISPLAY WITH CUSTOM ART SUPPORT ====================

function TvMesh({
  obj,
  cat,
  themeId,
  emissive,
  emissiveIntensity,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  themeId: string;
  emissive: string;
  emissiveIntensity: number;
}) {
  const customTex = useCustomArtTexture(obj.customArtUrl ?? null);
  const frameMat = resolvePartMaterialProps(obj, "frame", cat, "#1B1B1E");
  const style = cat?.meshStyle ?? "tv_slim_oled_65";
  const { w, h, d } = obj.dimsM;

  const screenTex = useMemo(() => {
    if (customTex) return customTex;
    if (style === "tv_gallery_frame") return getDisplayScreenTexture("gallery");
    if (style === "tv_cinema_screen" || themeId === "sports") {
      return getDisplayScreenTexture("cinema");
    }
    return getDisplayScreenTexture("oled");
  }, [customTex, style, themeId]);

  const bezelThickness = style === "tv_gallery_frame" ? 0.055 : 0.022;

  return (
    <group>
      {/* Slim chassis & architectural bezel */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={frameMat.color}
          roughness={frameMat.roughness}
          metalness={frameMat.metalness}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Display panel — glossy clearcoat OLED glass vs matte anti-glare gallery canvas */}
      <mesh position={[0, 0, d / 2 + 0.002]}>
        <planeGeometry args={[w - bezelThickness * 2, h - bezelThickness * 2]} />
        <meshPhysicalMaterial
          color="#FFFFFF"
          map={screenTex ?? undefined}
          roughness={style === "tv_gallery_frame" ? 0.68 : 0.09}
          metalness={0.04}
          clearcoat={style === "tv_gallery_frame" ? 0.08 : 1}
          clearcoatRoughness={0.04}
          envMapIntensity={style === "tv_gallery_frame" ? 0.45 : 1.45}
          emissive="#FFFFFF"
          emissiveMap={screenTex ?? undefined}
          emissiveIntensity={style === "tv_gallery_frame" ? 0.24 : 0.4}
        />
      </mesh>
      {/* Subtle cinema bias glow backing */}
      {style === "tv_cinema_screen" && (
        <mesh position={[0, 0, -d / 2 - 0.004]}>
          <planeGeometry args={[w + 0.08, h + 0.08]} />
          <meshStandardMaterial
            color="#FFE2B3"
            emissive="#FFCE8A"
            emissiveIntensity={0.45}
            transparent
            opacity={0.3}
          />
        </mesh>
      )}
    </group>
  );
}

// ==================== ANIMATED / MOVING PARTS SUB-COMPONENTS ====================

function AnimatedDrawerCase({
  obj,
  cat,
  emissive,
  emissiveIntensity,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  emissive: string;
  emissiveIntensity: number;
}) {
  const drawerRef = useRef<THREE.Group>(null);
  const openProgressRef = useRef(obj.state?.drawerOpen ? 1 : 0);
  const invalidate = useThree((s) => s.invalidate);

  const targetOpen = obj.state?.drawerOpen ? 1 : 0;

  useEffect(() => {
    invalidate();
  }, [targetOpen, invalidate]);

  useFrame((_, delta) => {
    const group = drawerRef.current;
    if (!group) return;
    const diff = targetOpen - openProgressRef.current;
    if (Math.abs(diff) < 0.003) {
      openProgressRef.current = targetOpen;
      group.position.z = targetOpen * 0.24;
      return;
    }
    const step = Math.min(1, delta * 9);
    openProgressRef.current += diff * step;
    group.position.z = openProgressRef.current * 0.24;
    invalidate();
  });

  const style = cat?.meshStyle ?? "bedside_fluted_drawer";
  const topMat = resolvePartMaterialProps(obj, "top", cat, "#DDD0BC");
  const baseMat = resolvePartMaterialProps(obj, "base", cat, "#C4A47A");
  const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
  const { w, h, d } = obj.dimsM;

  if (style === "bedside_floating_drawer") {
    return (
      <group>
        {/* Hollow wall-hung cabinet outer carcass (recessed pocket reveals hollow drawer inside) */}
        <group position={[0, 0, -0.015]}>
          <HollowCabinetCarcass
            w={w}
            h={h}
            d={d - 0.03}
            wallT={0.02}
            mat={baseMat}
            interiorColor="#5D4736"
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </group>
        {/* Sliding genuine hollow 5-wall drawer */}
        <group ref={drawerRef} position={[0, h / 2, 0]}>
          <HollowDrawerBox
            w={w - 0.026}
            h={h - 0.034}
            d={d - 0.025}
            frontColor={baseMat.color}
            frontMap={baseMat.map}
            frontRoughness={baseMat.roughness}
            hwMat={hwMat}
            interiorColor="#A58A6C"
          />
        </group>
      </group>
    );
  }

  if (style === "bedside_pedestal_stone") {
    const bodyH = h - 0.04;
    return (
      <group>
        <BeveledBox args={[w - 0.06, 0.04, d - 0.06]} radius={0.008} castShadow receiveShadow position={[0, 0.02, 0]}>
          <meshStandardMaterial color="#2C2826" roughness={0.6} />
        </BeveledBox>
        <group position={[0, 0.04, -0.01]}>
          <HollowCabinetCarcass
            w={w}
            h={bodyH}
            d={d - 0.02}
            wallT={0.024}
            shelfCount={1}
            mat={topMat}
            interiorColor="#544437"
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </group>
        <group ref={drawerRef} position={[0, h * 0.72, 0]}>
          <HollowDrawerBox
            w={w - 0.044}
            h={0.14}
            d={d - 0.04}
            frontColor={baseMat.color}
            frontMap={baseMat.map}
            frontRoughness={baseMat.roughness}
            hwMat={hwMat}
            interiorColor="#9A7E60"
          />
        </group>
      </group>
    );
  }

  // bedside_fluted_drawer (2-drawer fluted oak with chamfered stone top & tapered legs with brass ferrules)
  return (
    <group>
      {(
        [
          [-w / 2 + 0.05, -d / 2 + 0.05],
          [w / 2 - 0.05, -d / 2 + 0.05],
          [-w / 2 + 0.05, d / 2 - 0.05],
          [w / 2 - 0.05, d / 2 - 0.05],
        ] as const
      ).map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 0, lz]}>
          <mesh castShadow position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.017, 0.012, 0.12, 14]} />
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
          </mesh>
          <mesh castShadow position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.012, 0.01, 0.03, 12]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
        </group>
      ))}
      {/* Open-front hollow nightstand carcass (0.14 .. 0.50m) */}
      <group position={[0, 0.14, -0.012]}>
        <HollowCabinetCarcass
          w={w}
          h={0.36}
          d={d - 0.025}
          wallT={0.02}
          shelfCount={1}
          mat={baseMat}
          interiorColor="#5D4736"
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </group>
      {/* Chamfered top stone slab */}
      <BeveledBox args={[w + 0.022, 0.036, d + 0.018]} radius={0.009} castShadow receiveShadow position={[0, h - 0.018, 0]}>
        <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} metalness={topMat.metalness} />
      </BeveledBox>
      {/* Lower closed drawer fascia + brass standoff pull */}
      <group position={[0, 0.23, 0]}>
        <BeveledBox args={[w - 0.044, 0.145, 0.022]} radius={0.005} castShadow position={[0, 0, d / 2 - 0.01]}>
          <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
        </BeveledBox>
        <BeveledBox args={[0.13, 0.012, 0.014]} radius={0.004} position={[0, 0, d / 2 + 0.01]}>
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </BeveledBox>
      </group>
      {/* Upper sliding hollow drawer box */}
      <group ref={drawerRef} position={[0, 0.41, 0]}>
        <HollowDrawerBox
          w={w - 0.044}
          h={0.145}
          d={d - 0.035}
          frontColor={baseMat.color}
          frontMap={baseMat.map}
          frontRoughness={baseMat.roughness}
          hwMat={hwMat}
          interiorColor="#AC9172"
        />
      </group>
    </group>
  );
}

/**
 * Interactive hollow storage / wardrobe / media cabinet whose hinged doors pivot open
 * on concealed pins (when `obj.state.doorOpen` is true) to reveal a true recessed cavity
 * with interior shelves, or whose center drawer slides out cleanly (when `drawerOpen`).
 */
function AnimatedHingedCabinet({
  obj,
  cat,
  variant,
  emissive,
  emissiveIntensity,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  variant: "wardrobe" | "credenza" | "media";
  emissive: string;
  emissiveIntensity: number;
}) {
  const leftDoorRef = useRef<THREE.Group>(null);
  const rightDoorRef = useRef<THREE.Group>(null);
  const mediaDrawerRef = useRef<THREE.Group>(null);
  const doorProgressRef = useRef(obj.state?.doorOpen ? 1 : 0);
  const drawerProgressRef = useRef(obj.state?.drawerOpen ? 1 : 0);
  const invalidate = useThree((s) => s.invalidate);

  const targetDoor = obj.state?.doorOpen ? 1 : 0;
  const targetDrawer = obj.state?.drawerOpen ? 1 : 0;

  useEffect(() => {
    invalidate();
  }, [targetDoor, targetDrawer, invalidate]);

  useFrame((_, delta) => {
    const step = Math.min(1, delta * 8);
    let dirty = false;

    if (Math.abs(targetDoor - doorProgressRef.current) > 0.002) {
      doorProgressRef.current += (targetDoor - doorProgressRef.current) * step;
      dirty = true;
    } else if (doorProgressRef.current !== targetDoor) {
      doorProgressRef.current = targetDoor;
      dirty = true;
    }

    if (Math.abs(targetDrawer - drawerProgressRef.current) > 0.002) {
      drawerProgressRef.current += (targetDrawer - drawerProgressRef.current) * step;
      dirty = true;
    } else if (drawerProgressRef.current !== targetDrawer) {
      drawerProgressRef.current = targetDrawer;
      dirty = true;
    }

    const angle = doorProgressRef.current * (Math.PI * 0.42);
    if (leftDoorRef.current) leftDoorRef.current.rotation.y = -angle;
    if (rightDoorRef.current) rightDoorRef.current.rotation.y = angle;
    if (mediaDrawerRef.current) mediaDrawerRef.current.position.z = drawerProgressRef.current * 0.24;

    if (dirty) invalidate();
  });

  const frameMat = resolvePartMaterialProps(obj, "frame", cat, "#5A4030");
  const topMat = resolvePartMaterialProps(obj, "top", cat, "#DDD0BC");
  const baseMat = resolvePartMaterialProps(obj, "base", cat, frameMat.color);
  const glassMat = resolvePartMaterialProps(obj, "glass", cat, "#DCE7ED");
  const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
  const { w, h, d } = obj.dimsM;
  const style = cat?.meshStyle ?? "";

  if (variant === "wardrobe") {
    const isGlass = style === "wardrobe_smoked_glass";
    const doorW = (w - 0.05) / 2;
    const doorH = h - 0.055;
    return (
      <group>
        <HollowCabinetCarcass
          w={w}
          h={h}
          d={d}
          wallT={0.024}
          shelfCount={2}
          mat={frameMat}
          interiorColor="#4E3A2B"
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
        {/* Brushed brass hanging rail inside cavity */}
        <mesh position={[0, h * 0.78, 0.02]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, w - 0.08, 12]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </mesh>
        {/* Left hinged wardrobe door pivoted at outer stile */}
        <group ref={leftDoorRef} position={[-w / 2 + 0.022, h / 2, d / 2 - 0.008]}>
          <BeveledBox args={[doorW, doorH, 0.022]} radius={0.006} castShadow receiveShadow position={[doorW / 2, 0, 0]}>
            <meshStandardMaterial
              color={isGlass ? glassMat.color : frameMat.color}
              map={isGlass ? null : frameMat.map}
              roughness={isGlass ? 0.14 : frameMat.roughness}
              transparent={isGlass}
              opacity={isGlass ? 0.58 : 1}
            />
          </BeveledBox>
          <BeveledBox args={[0.012, 0.4, 0.02]} radius={0.004} position={[doorW - 0.055, -0.02, 0.02]}>
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </BeveledBox>
        </group>
        {/* Right hinged wardrobe door */}
        <group ref={rightDoorRef} position={[w / 2 - 0.022, h / 2, d / 2 - 0.008]}>
          <BeveledBox args={[doorW, doorH, 0.022]} radius={0.006} castShadow receiveShadow position={[-doorW / 2, 0, 0]}>
            <meshStandardMaterial
              color={isGlass ? glassMat.color : frameMat.color}
              map={isGlass ? null : frameMat.map}
              roughness={isGlass ? 0.14 : frameMat.roughness}
              transparent={isGlass}
              opacity={isGlass ? 0.58 : 1}
            />
          </BeveledBox>
          <BeveledBox args={[0.012, 0.4, 0.02]} radius={0.004} position={[-doorW + 0.055, -0.02, 0.02]}>
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </BeveledBox>
        </group>
      </group>
    );
  }

  // Media unit & Storage credenza (chamfered top slab, tapered plinth/legs, hollow carcass + hinged doors or slide drawers)
  const legH = 0.12;
  const bodyH = Math.max(0.26, h - legH - 0.036);
  const doorW = (w - 0.05) / 2;
  const doorH = bodyH - 0.036;
  const bodyCenterY = legH + bodyH / 2;

  return (
    <group>
      {/* 4 tapered architectural legs with brass shoes */}
      {(
        [
          [-w / 2 + 0.08, -d / 2 + 0.06],
          [w / 2 - 0.08, -d / 2 + 0.06],
          [-w / 2 + 0.08, d / 2 - 0.06],
          [w / 2 - 0.08, d / 2 - 0.06],
        ] as const
      ).map(([lx, lz], idx) => (
        <group key={idx} position={[lx, 0, lz]}>
          <mesh castShadow position={[0, legH / 2, 0]}>
            <cylinderGeometry args={[0.018, 0.012, legH, 12]} />
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
          </mesh>
          <mesh position={[0, 0.014, 0]}>
            <cylinderGeometry args={[0.013, 0.011, 0.028, 12]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
        </group>
      ))}

      {/* Hollow cabinet carcass revealing recessed interior shelf when opened */}
      <group position={[0, legH, -0.008]}>
        <HollowCabinetCarcass
          w={w}
          h={bodyH}
          d={d - 0.018}
          wallT={0.02}
          shelfCount={1}
          mat={baseMat}
          interiorColor="#5B4535"
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </group>

      {/* Beveled architectural stone / timber top slab */}
      <BeveledBox args={[w + 0.018, 0.036, d + 0.014]} radius={0.009} castShadow receiveShadow position={[0, h - 0.018, 0]}>
        <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} metalness={topMat.metalness} />
      </BeveledBox>

      {cat?.movingPart === "drawer" ? (
        <group ref={mediaDrawerRef} position={[0, bodyCenterY, 0]}>
          <HollowDrawerBox
            w={w - 0.05}
            h={bodyH - 0.044}
            d={d - 0.03}
            frontColor={baseMat.color}
            frontMap={baseMat.map}
            frontRoughness={baseMat.roughness}
            hwMat={hwMat}
            interiorColor="#A58A6C"
          />
        </group>
      ) : (
        <group>
          <group ref={leftDoorRef} position={[-w / 2 + 0.022, bodyCenterY, d / 2 - 0.008]}>
            <BeveledBox args={[doorW, doorH, 0.02]} radius={0.005} castShadow receiveShadow position={[doorW / 2, 0, 0]}>
              <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
            </BeveledBox>
            <BeveledBox args={[0.012, Math.min(0.14, doorH * 0.48), 0.016]} radius={0.004} position={[doorW - 0.04, 0.02, 0.016]}>
              <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
            </BeveledBox>
          </group>
          <group ref={rightDoorRef} position={[w / 2 - 0.022, bodyCenterY, d / 2 - 0.008]}>
            <BeveledBox args={[doorW, doorH, 0.02]} radius={0.005} castShadow receiveShadow position={[-doorW / 2, 0, 0]}>
              <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
            </BeveledBox>
            <BeveledBox args={[0.012, Math.min(0.14, doorH * 0.48), 0.016]} radius={0.004} position={[-doorW + 0.04, 0.02, 0.016]}>
              <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
            </BeveledBox>
          </group>
        </group>
      )}
    </group>
  );
}

function AnimatedWindowCovering({
  obj,
  cat,
  emissive,
  emissiveIntensity,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  emissive: string;
  emissiveIntensity: number;
}) {
  const leftPanelRef = useRef<THREE.Group>(null);
  const rightPanelRef = useRef<THREE.Group>(null);
  const blindStackRef = useRef<THREE.Group>(null);
  const openRef = useRef(obj.state?.curtainOpen ?? 0.35);
  const invalidate = useThree((s) => s.invalidate);

  const targetOpen = obj.state?.curtainOpen ?? 0.35;
  const style = cat?.meshStyle ?? "curtain_linen_sheer";
  const isBlinds = obj.category === "blinds" || style.startsWith("blinds_");

  const fabricMat = resolvePartMaterialProps(obj, "fabric", cat, "#FAF7F2");
  const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
  const { w, h, d } = obj.dimsM;

  const halfPanelW = w * 0.49;
  const pleats = 5;
  const drapeGeo = useMemo(
    () => getWaveDrapeGeometry(halfPanelW, h - 0.07, pleats),
    [halfPanelW, h],
  );

  useEffect(() => {
    invalidate();
  }, [targetOpen, invalidate]);

  useFrame((_, delta) => {
    const diff = targetOpen - openRef.current;
    if (Math.abs(diff) > 0.003) {
      openRef.current += diff * Math.min(1, delta * 8);
      invalidate();
    } else {
      openRef.current = targetOpen;
    }

    const t = openRef.current;
    if (isBlinds) {
      if (blindStackRef.current) {
        const scaleY = Math.max(0.14, 1 - t * 0.84);
        blindStackRef.current.scale.y = scaleY;
        blindStackRef.current.position.y = h * (1 - scaleY);
      }
    } else {
      const panelScaleX = Math.max(0.24, 1 - t * 0.72);
      const edgeX = (w / 2) * (1 - panelScaleX * 0.5);
      if (leftPanelRef.current) {
        leftPanelRef.current.scale.x = panelScaleX;
        leftPanelRef.current.position.x = -edgeX;
      }
      if (rightPanelRef.current) {
        rightPanelRef.current.scale.x = panelScaleX;
        rightPanelRef.current.position.x = edgeX;
      }
    }
  });

  if (isBlinds) {
    const slatCount = style === "blinds_sleek_roller" ? 1 : 14;
    return (
      <group>
        {/* Top pelmet / headrail */}
        <mesh castShadow position={[0, h - 0.03, 0]}>
          <boxGeometry args={[w + 0.04, 0.06, d + 0.02]} />
          <meshStandardMaterial
            color={hwMat.color}
            roughness={hwMat.roughness}
            metalness={hwMat.metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <group ref={blindStackRef}>
          {style === "blinds_sleek_roller" ? (
            <mesh position={[0, h / 2 - 0.03, 0]}>
              <boxGeometry args={[w, h - 0.06, 0.014]} />
              <meshStandardMaterial
                color={fabricMat.color}
                roughness={fabricMat.roughness}
                transparent
                opacity={0.84}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
              />
            </mesh>
          ) : (
            Array.from({ length: slatCount }).map((_, idx) => {
              const sy = ((idx + 0.5) / slatCount) * (h - 0.08);
              return (
                <mesh
                  key={idx}
                  castShadow
                  position={[0, sy, 0]}
                  rotation={[style === "blinds_wood_venetian" ? 0.28 : 0.05, 0, 0]}
                >
                  <boxGeometry
                    args={[
                      w - 0.02,
                      style === "blinds_woven_bamboo_roman" ? (h - 0.08) / slatCount * 0.92 : 0.012,
                      style === "blinds_woven_bamboo_roman" ? 0.022 : 0.048,
                    ]}
                  />
                  <meshStandardMaterial
                    color={fabricMat.color}
                    map={fabricMat.map}
                    roughness={fabricMat.roughness}
                    emissive={emissive}
                    emissiveIntensity={emissiveIntensity}
                  />
                </mesh>
              );
            })
          )}
        </group>
      </group>
    );
  }

  // Curtains: top brass rod + finials + brackets + moving brass rings + S-wave extruded fabric panels
  const ringCount = 5;
  const initScaleX = Math.max(0.24, 1 - targetOpen * 0.72);
  const initEdgeX = (w / 2) * (1 - initScaleX * 0.5);

  const renderPleatPanel = () => (
    <group>
      {/* Continuous sinuous S-wave draped cloth */}
      <mesh castShadow receiveShadow position={[0, 0.01, 0]} geometry={drapeGeo}>
        <meshStandardMaterial
          color={fabricMat.color}
          map={fabricMat.map}
          roughness={fabricMat.roughness}
          transparent={fabricMat.transparent}
          opacity={fabricMat.opacity}
          side={THREE.DoubleSide}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {/* Machined brass curtain eyelet rings along top edge */}
      {Array.from({ length: ringCount }).map((_, rIdx) => {
        const rx = ((rIdx + 0.5) / ringCount - 0.5) * halfPanelW * 0.92;
        return (
          <mesh key={rIdx} position={[rx, h - 0.028, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.022, 0.004, 8, 18]} />
            <meshStandardMaterial
              color={hwMat.color}
              roughness={hwMat.roughness}
              metalness={hwMat.metalness}
            />
          </mesh>
        );
      })}
    </group>
  );

  return (
    <group>
      {/* Brushed brass / matte rod + finials + wall brackets */}
      <mesh castShadow position={[0, h - 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.013, 0.013, w + 0.22, 16]} />
        <meshStandardMaterial
          color={hwMat.color}
          roughness={hwMat.roughness}
          metalness={hwMat.metalness}
        />
      </mesh>
      {[-(w / 2 + 0.12), w / 2 + 0.12].map((fx, i) => (
        <group key={i} position={[fx, h - 0.02, 0]}>
          <mesh>
            <sphereGeometry args={[0.024, 14, 12]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          <mesh position={[i === 0 ? 0.06 : -0.06, 0, -0.025]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.014, 0.018, 0.045, 12]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
        </group>
      ))}
      {/* Soft luminous sheer backing voile so daylight diffuses gently */}
      <mesh position={[0, (h - 0.08) / 2 + 0.01, -0.046]}>
        <planeGeometry args={[w * 0.96, h - 0.08]} />
        <meshStandardMaterial
          color="#FAF7F0"
          roughness={0.94}
          transparent
          opacity={style === "curtain_double_layered" ? 0.36 : 0.18}
          side={THREE.DoubleSide}
        />
      </mesh>
      <group ref={leftPanelRef} position={[-initEdgeX, 0, 0]} scale={[initScaleX, 1, 1]}>
        {renderPleatPanel()}
      </group>
      <group ref={rightPanelRef} position={[initEdgeX, 0, 0]} scale={[initScaleX, 1, 1]}>
        {renderPleatPanel()}
      </group>
    </group>
  );
}

function AnimatedCeilingFan({
  obj,
  cat,
  emissive,
  emissiveIntensity,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  emissive: string;
  emissiveIntensity: number;
}) {
  const rotorRef = useRef<THREE.Group>(null);
  const invalidate = useThree((s) => s.invalidate);
  const spinning = Boolean(obj.state?.fanSpinning);

  const style = cat?.meshStyle ?? "fan_oak_3blade";
  const bladesMat = resolvePartMaterialProps(obj, "blades", cat, "#6E4E37");
  const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
  const bladeCount = style === "fan_black_5blade" ? 5 : 3;
  const radius = obj.dimsM.w / 2;

  useEffect(() => {
    if (spinning) invalidate();
  }, [spinning, invalidate]);

  useFrame((_, delta) => {
    if (!spinning || !rotorRef.current) return;
    rotorRef.current.rotation.y += delta * 2.4;
    invalidate();
  });

  if (style === "fan_brass_caged") {
    return (
      <group>
        {/* Downrod & canopy */}
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.04, 20]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.14, 12]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </mesh>
        {/* Outer architectural brass drum cage */}
        <mesh position={[0, -0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 0.92, 0.016, 12, 36]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 0.92, 0.012, 10, 36]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </mesh>
        <group ref={rotorRef} position={[0, -0.25, 0]}>
          <mesh>
            <cylinderGeometry args={[0.06, 0.06, 0.06, 18]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const ang = (i * Math.PI * 2) / 3;
            return (
              <group key={i} rotation={[0, ang, 0]}>
                <mesh position={[radius * 0.42, 0, 0]} rotation={[0.25, 0, 0]}>
                  <boxGeometry args={[radius * 0.65, 0.012, 0.1]} />
                  <meshStandardMaterial color={bladesMat.color} map={bladesMat.map} roughness={bladesMat.roughness} />
                </mesh>
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  return (
    <group>
      {/* Canopy & downrod (hanging down from y = 0 ceiling) */}
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.075, 0.085, 0.04, 20]} />
        <meshStandardMaterial
          color={hwMat.color}
          roughness={hwMat.roughness}
          metalness={hwMat.metalness}
        />
      </mesh>
      <mesh position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.22, 12]} />
        <meshStandardMaterial
          color={hwMat.color}
          roughness={hwMat.roughness}
          metalness={hwMat.metalness}
        />
      </mesh>
      <group ref={rotorRef} position={[0, -0.26, 0]}>
        {/* Motor hub */}
        <mesh castShadow>
          <cylinderGeometry args={[0.11, 0.1, 0.09, 24]} />
          <meshStandardMaterial
            color={hwMat.color}
            roughness={hwMat.roughness}
            metalness={hwMat.metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Integrated subtle warm LED center disc for modern 5-blade */}
        {style === "fan_black_5blade" && (
          <mesh position={[0, -0.05, 0]}>
            <cylinderGeometry args={[0.075, 0.075, 0.016, 20]} />
            <meshStandardMaterial
              color="#FFF6E5"
              emissive="#FFE4B5"
              emissiveIntensity={0.65}
            />
          </mesh>
        )}
        {/* Pitched sculpted blades */}
        {Array.from({ length: bladeCount }).map((_, idx) => {
          const ang = (idx * Math.PI * 2) / bladeCount;
          return (
            <group key={idx} rotation={[0, ang, 0]}>
              <mesh castShadow position={[radius * 0.54, 0, 0]} rotation={[0.16, 0, 0]}>
                <boxGeometry args={[radius * 0.84, 0.012, 0.13]} />
                <meshStandardMaterial
                  color={bladesMat.color}
                  map={bladesMat.map}
                  roughness={bladesMat.roughness}
                  metalness={bladesMat.metalness}
                  emissive={emissive}
                  emissiveIntensity={emissiveIntensity}
                />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

// ==================== PROCEDURAL SILHOUETTES FOR ALL CATALOG ITEMS ====================

function CatalogObjectSilhouette({
  obj,
  cat,
  doc,
  isSelected,
  isHovered,
  hasWarning,
}: {
  obj: SceneObject;
  cat: CatalogEntry | undefined;
  doc: SceneDocument;
  isSelected: boolean;
  isHovered: boolean;
  hasWarning: boolean;
}) {
  const mood = getLightingMood(doc.lighting.preset, doc.lighting.groups);
  const { emissive, emissiveIntensity } = getSelectionEmissive(
    isSelected,
    isHovered,
    hasWarning,
  );

  if (obj.parametricSpec && obj.parametricSpec.parts.length > 0) {
    return (
      <group>
        {obj.parametricSpec.parts.map((part) => (
          <ParametricPartMesh
            key={part.id}
            part={part}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        ))}
      </group>
    );
  }

  const style = cat?.meshStyle ?? "";
  const category = obj.category;
  const { w, d, h } = obj.dimsM;

  // 1. Artwork & Custom Photo Frames
  if (category === "artwork" || style.startsWith("art_")) {
    return (
      <ArtworkMesh
        obj={obj}
        cat={cat}
        themeId={doc.themeId}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  // 2. TVs
  if (category === "tv" || style.startsWith("tv_")) {
    return (
      <TvMesh
        obj={obj}
        cat={cat}
        themeId={doc.themeId}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  // 3. Bedside Stands (Animated Drawer!)
  if (
    category === "bedside-table" ||
    style.startsWith("bedside_")
  ) {
    return (
      <AnimatedDrawerCase
        obj={obj}
        cat={cat}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  // 4. Curtains & Blinds (Animated Open/Close!)
  if (category === "curtain" || category === "blinds" || style.startsWith("curtain_") || style.startsWith("blinds_")) {
    return (
      <AnimatedWindowCovering
        obj={obj}
        cat={cat}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  // 5. Ceiling Fans (Animated Spin!)
  if (category === "fan" || style.startsWith("fan_")) {
    return (
      <AnimatedCeilingFan
        obj={obj}
        cat={cat}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  // 6. Chandeliers, Pendants & Flush Ceiling Lights (Origin at ceiling y = 0, hanging down)
  if (
    category === "chandelier" ||
    category === "pendant" ||
    category === "flush-light" ||
    style.startsWith("chandelier_") ||
    style.startsWith("pendant_") ||
    style.startsWith("flush_")
  ) {
    const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
    const shadeMat = resolvePartMaterialProps(obj, "shade", cat, "#FFF6E5");
    const lightActive = (obj.state?.lightOn ?? true) && mood.ceilingFactor > 0.04;
    const glowStrength = lightActive ? Math.max(0.45, mood.ceilingEmissive * 0.9) : 0.04;

    if (style === "chandelier_tiered_crystal") {
      return (
        <group>
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.03, 20]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.4, 10]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          {[
            { y: -0.44, r: w * 0.46, globes: 10 },
            { y: -0.62, r: w * 0.3, globes: 6 },
          ].map((tier, tIdx) => (
            <group key={tIdx} position={[0, tier.y, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[tier.r, 0.014, 12, 40]} />
                <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
              </mesh>
              {Array.from({ length: tier.globes }).map((_, gIdx) => {
                const ang = (gIdx * Math.PI * 2) / tier.globes;
                return (
                  <mesh key={gIdx} position={[Math.cos(ang) * tier.r, -0.04, Math.sin(ang) * tier.r]}>
                    <cylinderGeometry args={[0.022, 0.012, 0.09, 10]} />
                    <meshStandardMaterial
                      color={shadeMat.color}
                      roughness={0.14}
                      transparent
                      opacity={0.85}
                      emissive="#FFE4B5"
                      emissiveIntensity={glowStrength}
                    />
                  </mesh>
                );
              })}
            </group>
          ))}
        </group>
      );
    }

    if (style === "chandelier_sputnik_linear") {
      return (
        <group>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.36, 10]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          <mesh position={[0, -0.36, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.014, 0.014, w * 0.9, 12]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          {[-0.42, -0.16, 0.16, 0.42].map((ax, idx) => (
            <group key={idx} position={[ax, -0.36, 0]} rotation={[idx % 2 === 0 ? 0.35 : -0.35, 0, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.008, 0.008, d * 0.95, 8]} />
                <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
              </mesh>
              {[-d * 0.48, d * 0.48].map((gz, zIdx) => (
                <mesh key={zIdx} position={[0, 0, gz]}>
                  <sphereGeometry args={[0.055, 16, 14]} />
                  <meshStandardMaterial color={shadeMat.color} emissive="#FFE4B5" emissiveIntensity={glowStrength * 1.1} roughness={0.25} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      );
    }

    if (style === "chandelier_alabaster_halo") {
      const r = w * 0.44;
      return (
        <group>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
            <mesh key={i} position={[Math.cos(ang) * r, -0.28, Math.sin(ang) * r]}>
              <cylinderGeometry args={[0.003, 0.003, 0.56, 6]} />
              <meshStandardMaterial color={hwMat.color} roughness={0.3} metalness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.036, 16, 48]} />
            <meshStandardMaterial
              color={shadeMat.color}
              roughness={0.35}
              emissive="#FFE4B5"
              emissiveIntensity={glowStrength * 0.9}
            />
          </mesh>
          <mesh position={[0, -0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r + 0.022, 0.009, 10, 48]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    }

    if (style === "chandelier_drum_linen" || style === "pendant_linen_drum") {
      const r = w * 0.46;
      return (
        <group>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.4, 10]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          {/* Translucent linen drum shade + top/bottom brass trim rings + frosted acrylic diffuser */}
          <mesh castShadow position={[0, -0.48, 0]}>
            <cylinderGeometry args={[r, r * 1.03, 0.24, 32, 1, true]} />
            <meshStandardMaterial
              color={shadeMat.color}
              roughness={0.85}
              side={THREE.DoubleSide}
              emissive="#FFE2B3"
              emissiveIntensity={glowStrength * 0.6}
            />
          </mesh>
          {[-0.36, -0.6].map((ry, idx) => (
            <mesh key={idx} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[idx === 0 ? r : r * 1.03, 0.006, 8, 36]} />
              <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
            </mesh>
          ))}
          <mesh position={[0, -0.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[r * 0.99, 28]} />
            <meshStandardMaterial color="#FFF7EA" emissive="#FFE4B5" emissiveIntensity={glowStrength * 0.9} />
          </mesh>
        </group>
      );
    }

    if (style === "pendant_washi_lantern") {
      const r = w * 0.46;
      return (
        <group>
          <mesh position={[0, -0.2, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.4, 8]} />
            <meshStandardMaterial color={hwMat.color} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.46, 0]} scale={[1, 0.85, 1]}>
            <sphereGeometry args={[r, 28, 22]} />
            <meshStandardMaterial
              color={shadeMat.color}
              roughness={0.92}
              emissive="#FFE1B0"
              emissiveIntensity={glowStrength * 0.85}
            />
          </mesh>
          {[-0.5, 0, 0.5].map((t, idx) => (
            <mesh key={idx} position={[0, -0.46 + t * r * 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r * Math.sqrt(1 - t * t) + 0.002, 0.003, 6, 36]} />
              <meshStandardMaterial color="#8A765E" roughness={0.8} />
            </mesh>
          ))}
        </group>
      );
    }

    if (style === "pendant_ribbed_globe") {
      const r = w * 0.46;
      return (
        <group>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.44, 8]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          <mesh position={[0, -0.44, 0]}>
            <cylinderGeometry args={[0.045, 0.055, 0.06, 16]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          <mesh position={[0, -0.46 - r, 0]}>
            <sphereGeometry args={[r, 20, 16]} />
            <meshStandardMaterial
              color={shadeMat.color}
              roughness={0.14}
              transparent
              opacity={0.55}
              emissive="#FFE5B8"
              emissiveIntensity={glowStrength * 0.5}
            />
          </mesh>
          <mesh position={[0, -0.46 - r, 0]}>
            <sphereGeometry args={[0.05, 14, 12]} />
            <meshStandardMaterial color="#FFF6E0" emissive="#FFDF9E" emissiveIntensity={glowStrength * 1.4} />
          </mesh>
        </group>
      );
    }

    if (style === "pendant_sculptural_cone" || style === "pendant_woven_rattan") {
      const r = w * 0.46;
      return (
        <group>
          <mesh position={[0, -0.22, 0]}>
            <cylinderGeometry args={[0.006, 0.006, 0.44, 8]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          <mesh castShadow position={[0, -0.52, 0]}>
            <coneGeometry args={[r, 0.28, 28, 1, true]} />
            <meshStandardMaterial
              color={shadeMat.color}
              map={shadeMat.map}
              roughness={shadeMat.roughness}
              metalness={shadeMat.metalness}
              side={THREE.DoubleSide}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.055, 14, 12]} />
            <meshStandardMaterial color="#FFF4DA" emissive="#FFE0A6" emissiveIntensity={glowStrength * 1.2} />
          </mesh>
        </group>
      );
    }

    if (style === "flush_track_spots") {
      return (
        <group>
          <mesh position={[0, -0.025, 0]}>
            <boxGeometry args={[w, 0.04, 0.05]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          {[-w * 0.34, 0, w * 0.34].map((sx, idx) => (
            <group key={idx} position={[sx, -0.09, 0]} rotation={[0.35, 0, idx === 0 ? 0.25 : idx === 2 ? -0.25 : 0]}>
              <mesh castShadow>
                <cylinderGeometry args={[0.04, 0.04, 0.11, 16]} />
                <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
              </mesh>
              <mesh position={[0, -0.058, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.036, 14]} />
                <meshStandardMaterial color="#FFF6E5" emissive="#FFE3B0" emissiveIntensity={glowStrength * 1.2} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    if (style === "flush_recessed_arch") {
      return (
        <group>
          {(
            [
              [-w * 0.3, -d * 0.3],
              [w * 0.3, -d * 0.3],
              [-w * 0.3, d * 0.3],
              [w * 0.3, d * 0.3],
            ] as const
          ).map(([dx, dz], idx) => (
            <group key={idx} position={[dx, -0.015, dz]}>
              <mesh>
                <cylinderGeometry args={[0.065, 0.065, 0.02, 18]} />
                <meshStandardMaterial color={hwMat.color} roughness={0.6} />
              </mesh>
              <mesh position={[0, -0.012, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.046, 16]} />
                <meshStandardMaterial color="#FFF8EC" emissive="#FFE5B8" emissiveIntensity={glowStrength * 1.3} />
              </mesh>
            </group>
          ))}
        </group>
      );
    }

    // flush_brass_disc / flush_opal_dome
    return (
      <group>
        <mesh position={[0, -0.02, 0]}>
          <cylinderGeometry args={[w * 0.48, w * 0.48, 0.03, 28]} />
          <meshStandardMaterial
            color={hwMat.color}
            roughness={hwMat.roughness}
            metalness={hwMat.metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <sphereGeometry args={[w * 0.38, 24, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial
            color={shadeMat.color}
            roughness={0.25}
            emissive="#FFE4B5"
            emissiveIntensity={glowStrength}
          />
        </mesh>
      </group>
    );
  }

  // 7. Floor Lamps
  if (category === "floor-lamp" || style.startsWith("floor_lamp_")) {
    const baseMat = resolvePartMaterialProps(obj, "base", cat, "#C4A47A");
    const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
    const shadeMat = resolvePartMaterialProps(obj, "shade", cat, "#F4EDE0");
    const lightActive = (obj.state?.lightOn ?? true) && mood.lampsFactor > 0.04;
    const glow = lightActive ? Math.max(0.4, mood.lampEmissive * 0.75) : 0.04;

    if (style === "floor_lamp_tripod") {
      return (
        <group>
          {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((ang, i) => (
            <mesh
              key={i}
              castShadow
              position={[Math.cos(ang) * 0.14, 0.64, Math.sin(ang) * 0.14]}
              rotation={[Math.sin(ang) * -0.18, 0, Math.cos(ang) * 0.18]}
            >
              <cylinderGeometry args={[0.015, 0.012, 1.32, 10]} />
              <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
            </mesh>
          ))}
          <mesh castShadow position={[0, 1.42, 0]}>
            <cylinderGeometry args={[0.2, 0.24, 0.32, 24, 1, true]} />
            <meshStandardMaterial
              color={shadeMat.color}
              roughness={0.86}
              side={THREE.DoubleSide}
              emissive="#FFE2B3"
              emissiveIntensity={glow}
            />
          </mesh>
          {[-0.16, 0.16].map((dy, i) => (
            <mesh key={i} position={[0, 1.42 + dy, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[dy > 0 ? 0.2 : 0.24, 0.005, 8, 28]} />
              <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
            </mesh>
          ))}
          <mesh position={[0, 1.4, 0]}>
            <sphereGeometry args={[0.045, 14, 12]} />
            <meshStandardMaterial color="#FFF6E2" emissive="#FFE2B3" emissiveIntensity={glow * 1.4} />
          </mesh>
        </group>
      );
    }

    if (style === "floor_lamp_alabaster_column") {
      return (
        <group>
          {/* Heavy stepped bronze plinth + brushed brass collar */}
          <mesh castShadow receiveShadow position={[0, 0.005, 0]} geometry={getBeveledDiscGeometry(0.165, 0.055, 0.012)}>
            <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          <mesh castShadow position={[0, 0.06, 0]} geometry={getBeveledDiscGeometry(0.12, 0.045, 0.01)}>
            <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.85} />
          </mesh>
          {/* Slender central brass core rod */}
          <mesh castShadow position={[0, 0.78, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 1.38, 16]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.86} />
          </mesh>
          {/* 3 stacked sculptural glowing alabaster lantern tiers separated by brass accent collars */}
          {([0.36, 0.78, 1.20] as const).map((ty, idx) => (
            <group key={idx} position={[0, ty, 0]}>
              <mesh castShadow receiveShadow>
                <cylinderGeometry args={[0.088 - idx * 0.005, 0.096 - idx * 0.005, 0.34, 28]} />
                <meshStandardMaterial
                  color={shadeMat.color}
                  roughness={0.42}
                  emissive="#FFE1AE"
                  emissiveIntensity={Math.max(0.28, glow * 0.85)}
                />
              </mesh>
              <mesh position={[0, -0.175, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.094 - idx * 0.005, 0.008, 10, 28]} />
                <meshStandardMaterial color={BRASS_HEX} roughness={0.25} metalness={0.88} />
              </mesh>
              <mesh position={[0, 0.175, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.088 - idx * 0.005, 0.008, 10, 28]} />
                <meshStandardMaterial color={BRASS_HEX} roughness={0.25} metalness={0.88} />
              </mesh>
            </group>
          ))}
          {/* Domed brushed brass crown cap & finial */}
          <mesh castShadow position={[0, 1.39, 0]} geometry={getBeveledDiscGeometry(0.086, 0.032, 0.009)}>
            <meshStandardMaterial color={BRASS_HEX} roughness={0.24} metalness={0.9} />
          </mesh>
          <mesh position={[0, 1.44, 0]}>
            <sphereGeometry args={[0.02, 16, 12]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.22} metalness={0.92} />
          </mesh>
        </group>
      );
    }

    // floor_lamp_arch
    return (
      <group>
        <mesh castShadow receiveShadow position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.16, 0.17, 0.12, 24]} />
          <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
        </mesh>
        <mesh castShadow geometry={ARC_LAMP_TUBE_GEO}>
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh castShadow position={[0, 1.48, 0.66]}>
          <cylinderGeometry args={[0.18, 0.21, 0.24, 24, 1, true]} />
          <meshStandardMaterial
            color="#F5EFE4"
            roughness={0.86}
            side={THREE.DoubleSide}
            emissive="#FFE2B3"
            emissiveIntensity={glow}
          />
        </mesh>
        {[-0.12, 0.12].map((dy, i) => (
          <mesh key={i} position={[0, 1.48 + dy, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[dy > 0 ? 0.18 : 0.21, 0.005, 8, 28]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
        ))}
        <mesh position={[0, 1.46, 0.66]}>
          <sphereGeometry args={[0.042, 14, 12]} />
          <meshStandardMaterial color="#FFF6E2" emissive="#FFE2B3" emissiveIntensity={glow * 1.4} />
        </mesh>
      </group>
    );
  }

  // 8. Table Lamps
  if (category === "table-lamp" || style.startsWith("table_lamp_")) {
    const baseMat = resolvePartMaterialProps(obj, "base", cat, "#D8CBB8");
    const shadeMat = resolvePartMaterialProps(obj, "shade", cat, "#F5EFE4");
    const lightActive = (obj.state?.lightOn ?? true) && mood.lampsFactor > 0.04;
    const glow = lightActive ? Math.max(0.4, mood.lampEmissive * 0.8) : 0.04;

    if (style === "table_lamp_mushroom") {
      return (
        <group>
          <mesh castShadow position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.045, 0.07, 0.28, 20]} />
            <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          <mesh castShadow position={[0, 0.28, 0]}>
            <sphereGeometry args={[0.15, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={shadeMat.color} roughness={0.22} emissive="#FFE3B0" emissiveIntensity={glow} />
          </mesh>
        </group>
      );
    }

    if (style === "table_lamp_brass_library") {
      return (
        <group>
          <mesh castShadow position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.1, 0.11, 0.04, 20]} />
            <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          <mesh castShadow position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.012, 0.014, 0.34, 12]} />
            <meshStandardMaterial color={shadeMat.color} roughness={shadeMat.roughness} metalness={shadeMat.metalness} />
          </mesh>
          <mesh castShadow position={[0, 0.37, 0.02]}>
            <sphereGeometry args={[0.14, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={shadeMat.color} roughness={shadeMat.roughness} metalness={shadeMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[0, 0.35, 0.02]}>
            <sphereGeometry args={[0.04, 12, 10]} />
            <meshStandardMaterial color="#FFF6E5" emissive="#FFE3B0" emissiveIntensity={glow * 1.2} />
          </mesh>
        </group>
      );
    }

    // table_lamp_ceramic_pleated
    return (
      <group>
        <mesh castShadow geometry={VASE_LATHE_GEO}>
          <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
        </mesh>
        <mesh castShadow position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.1, 0.17, 0.22, 24, 1, true]} />
          <meshStandardMaterial
            color={shadeMat.color}
            roughness={0.86}
            side={THREE.DoubleSide}
            emissive="#FFE3B0"
            emissiveIntensity={glow}
          />
        </mesh>
      </group>
    );
  }

  // 9. Wall Sconces
  if (category === "wall-sconce" || style.startsWith("sconce_")) {
    const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
    const shadeMat = resolvePartMaterialProps(obj, "shade", cat, "#F4EDE0");
    const glow = Math.max(0.35, mood.lampEmissive * 0.75);

    if (style === "sconce_minimal_halo") {
      return (
        <group>
          <mesh castShadow position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[w / 2, w / 2, 0.024, 28]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <ringGeometry args={[w * 0.45, w * 0.56, 28]} />
            <meshStandardMaterial color="#FFE3B0" emissive="#FFDB99" emissiveIntensity={glow} side={THREE.DoubleSide} />
          </mesh>
        </group>
      );
    }

    if (style === "sconce_double_brass") {
      return (
        <group>
          <mesh castShadow position={[0, 0, 0.01]}>
            <boxGeometry args={[0.07, 0.14, 0.02]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
          </mesh>
          {[-0.035, 0.035].map((tx, idx) => (
            <mesh key={idx} position={[tx, 0, 0.045]}>
              <cylinderGeometry args={[0.016, 0.016, h, 14]} />
              <meshStandardMaterial color={shadeMat.color} roughness={0.22} emissive="#FFE3B0" emissiveIntensity={glow} />
            </mesh>
          ))}
        </group>
      );
    }

    // sconce_fluted_alabaster
    return (
      <group>
        <mesh castShadow position={[0, 0, 0.01]}>
          <boxGeometry args={[0.08, h * 0.9, 0.02]} />
          <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
        </mesh>
        <mesh castShadow position={[0, 0, 0.04]}>
          <cylinderGeometry args={[w * 0.44, w * 0.44, h, 16, 1, false, -Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color={shadeMat.color} roughness={0.36} emissive="#FFE3B0" emissiveIntensity={glow} />
        </mesh>
      </group>
    );
  }

  // 10. Sofas
  if (category === "sofa" || style.startsWith("sofa_")) {
    const uphMat = resolvePartMaterialProps(obj, "upholstery", cat, "#EDE6DA");
    const legMat = resolvePartMaterialProps(obj, "legs", cat, "#4E3626");

    if (style === "sofa_modular_l") {
      return (
        <group>
          {/* Main sofa base + chaise extension */}
          <BeveledBox args={[w, 0.16, d * 0.58]} radius={0.026} castShadow receiveShadow position={[0, 0.12, -d * 0.18]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          <BeveledBox args={[w * 0.36, 0.16, d * 0.54]} radius={0.026} castShadow receiveShadow position={[-w * 0.32, 0.12, d * 0.22]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          {/* Plush individual rounded seat cushions */}
          <BeveledBox args={[w * 0.31, 0.17, d * 0.48]} radius={0.038} castShadow receiveShadow position={[0, 0.28, -d * 0.14]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          <BeveledBox args={[w * 0.31, 0.17, d * 0.48]} radius={0.038} castShadow receiveShadow position={[w * 0.32, 0.28, -d * 0.14]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          <BeveledBox args={[w * 0.33, 0.17, d * 0.82]} radius={0.038} castShadow receiveShadow position={[-w * 0.32, 0.28, d * 0.05]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          {/* Chamfered backrest, sculpted arm & throw cushions seated on deck */}
          <BeveledBox args={[w * 0.98, 0.54, 0.19]} radius={0.04} castShadow receiveShadow position={[0, 0.48, -d * 0.41]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          <BeveledBox args={[0.15, 0.44, d * 0.54]} radius={0.034} castShadow position={[w * 0.45, 0.36, -d * 0.18]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          {[-w * 0.28, w * 0.26].map((px, i) => (
            <BeveledBox key={i} args={[0.36, 0.28, 0.11]} radius={0.036} castShadow position={[px, 0.45, -d * 0.28]} rotation={[-0.18, i === 0 ? 0.08 : -0.08, 0]}>
              <meshStandardMaterial color="#DFD5C5" roughness={0.9} />
            </BeveledBox>
          ))}
          {(
            [
              [-w * 0.44, -d * 0.42],
              [w * 0.44, -d * 0.42],
              [-w * 0.44, d * 0.42],
              [w * 0.44, d * 0.04],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.025, lz]}>
              <cylinderGeometry args={[0.024, 0.018, 0.05, 12]} />
              <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
            </mesh>
          ))}
        </group>
      );
    }

    if (style === "sofa_tufted_velvet") {
      return (
        <group>
          <BeveledBox args={[w - 0.06, 0.08, d - 0.08]} radius={0.014} castShadow position={[0, 0.04, 0]}>
            <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
          </BeveledBox>
          <BeveledBox args={[w, 0.26, d - 0.08]} radius={0.036} castShadow receiveShadow position={[0, 0.22, 0.04]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          {/* Split seat crown cushions */}
          {[-w * 0.2, w * 0.2].map((cx, i) => (
            <BeveledBox key={i} args={[w * 0.39, 0.12, d - 0.22]} radius={0.034} castShadow position={[cx, 0.38, 0.06]}>
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
            </BeveledBox>
          ))}
          {/* Fluted velvet channel back strictly inside depth bound */}
          {Array.from({ length: 7 }).map((_, i) => {
            const rx = ((i - 3) / 3) * (w * 0.37);
            return (
              <mesh key={i} castShadow position={[rx, 0.54, -d * 0.34]}>
                <cylinderGeometry args={[Math.min(0.11, w * 0.052), Math.min(0.11, w * 0.052), 0.52, 14]} />
                <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
              </mesh>
            );
          })}
          {[-w * 0.28, w * 0.28].map((px, i) => (
            <BeveledBox key={i} args={[0.34, 0.26, 0.1]} radius={0.032} castShadow position={[px, 0.48, -d * 0.2]} rotation={[-0.16, i === 0 ? 0.1 : -0.1, 0]}>
              <meshStandardMaterial color="#EFE7DA" roughness={0.88} />
            </BeveledBox>
          ))}
          {[-w / 2 + 0.09, w / 2 - 0.09].map((ax, i) => (
            <BeveledBox key={i} args={[0.18, 0.52, d * 0.96]} radius={0.038} castShadow position={[ax, 0.48, 0]}>
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
            </BeveledBox>
          ))}
        </group>
      );
    }

    if (style === "sofa_loveseat_2s") {
      return (
        <group>
          {(
            [
              [-w / 2 + 0.08, -d / 2 + 0.08],
              [w / 2 - 0.08, -d / 2 + 0.08],
              [-w / 2 + 0.08, d / 2 - 0.08],
              [w / 2 - 0.08, d / 2 - 0.08],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} castShadow position={[lx, 0.08, lz]}>
              <cylinderGeometry args={[0.022, 0.015, 0.16, 12]} />
              <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
            </mesh>
          ))}
          <BeveledBox args={[w * 0.98, 0.18, d * 0.92]} radius={0.032} castShadow receiveShadow position={[0, 0.24, 0.02]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          {[-w * 0.21, w * 0.21].map((cx, i) => (
            <BeveledBox key={i} args={[w * 0.4, 0.11, d * 0.72]} radius={0.03} castShadow position={[cx, 0.36, 0.05]}>
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
            </BeveledBox>
          ))}
          <BeveledBox args={[w * 0.98, 0.44, 0.17]} radius={0.036} castShadow position={[0, 0.52, -d * 0.37]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          {[-w * 0.26, w * 0.26].map((px, i) => (
            <BeveledBox key={i} args={[0.32, 0.26, 0.1]} radius={0.032} castShadow position={[px, 0.49, -d * 0.22]} rotation={[-0.16, i === 0 ? 0.12 : -0.12, 0]}>
              <meshStandardMaterial color="#EFE7DA" roughness={0.9} />
            </BeveledBox>
          ))}
          {[-w / 2 + 0.07, w / 2 - 0.07].map((ax, i) => (
            <BeveledBox key={i} args={[0.14, 0.32, d * 0.92]} radius={0.03} castShadow position={[ax, 0.42, 0]}>
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
            </BeveledBox>
          ))}
        </group>
      );
    }

    // sofa_curved_boucle — true uniform-thickness architectural crescent sofa (no squished oval)
    const halfA = 0.46;
    const outerR = (w * 0.47) / Math.sin(halfA);
    const seatDepth = Math.min(d * 0.72, 0.76);
    const innerR = Math.max(0.6, outerR - seatDepth);
    const backThick = Math.min(0.22, seatDepth * 0.34);
    const backInnerR = outerR - backThick;
    const centerZ = (outerR + innerR * Math.cos(halfA)) * 0.5;
    const pillowR = backInnerR - 0.068;

    return (
      <group>
        {/* Recessed curved walnut plinth */}
        <mesh
          castShadow
          position={[0, 0.01, 0]}
          geometry={getCrescentBandGeometry(outerR - 0.055, innerR + 0.055, halfA * 0.96, centerZ, 0.09, 0.012)}
        >
          <meshStandardMaterial color={legMat.color} map={legMat.map} roughness={legMat.roughness} metalness={legMat.metalness} />
        </mesh>
        {/* Plush full-depth curved bouclé seat deck with physical textile sheen */}
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.1, 0]}
          geometry={getCrescentBandGeometry(outerR, innerR, halfA, centerZ, 0.27, 0.036)}
        >
          <meshPhysicalMaterial
            color={uphMat.color}
            map={uphMat.map}
            roughness={uphMat.roughness}
            sheen={0.58}
            sheenRoughness={0.76}
            sheenColor="#FFF8EE"
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {/* Continuous uniform-thickness curved backrest & bolster arms */}
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.28, 0]}
          geometry={getCrescentBandGeometry(outerR, backInnerR, halfA, centerZ, 0.48, 0.028)}
        >
          <meshPhysicalMaterial
            color={uphMat.color}
            map={uphMat.map}
            roughness={uphMat.roughness}
            sheen={0.58}
            sheenRoughness={0.76}
            sheenColor="#FFF8EE"
          />
        </mesh>
        {/* Layered throw pillows nestled flush along the inner curved backrest & resting on the seat deck */}
        {([-0.26, 0.26] as const).map((ang, i) => (
          <BeveledBox
            key={i}
            args={[0.38, 0.30, 0.105]}
            radius={0.036}
            castShadow
            position={[
              Math.sin(ang) * pillowR,
              0.49,
              centerZ - Math.cos(ang) * pillowR,
            ]}
            rotation={[-0.18, -ang, 0]}
          >
            <meshStandardMaterial color="#EFE9DE" roughness={0.9} />
          </BeveledBox>
        ))}
        <BeveledBox
          args={[0.34, 0.25, 0.095]}
          radius={0.034}
          castShadow
          position={[0, 0.47, centerZ - (pillowR - 0.045)]}
          rotation={[-0.22, 0, 0]}
        >
          <meshStandardMaterial color="#C99A63" roughness={0.86} />
        </BeveledBox>
      </group>
    );
  }

  // 11. Chairs & Stools
  if (category === "chair" || style.startsWith("chair_")) {
    const uphMat = resolvePartMaterialProps(obj, "upholstery", cat, "#DDD3C2");
    const legMat = resolvePartMaterialProps(obj, "legs", cat, "#4A3C31");

    if (style === "chair_bar_stool") {
      return (
        <group>
          {(
            [
              [-0.16, -0.16],
              [0.16, -0.16],
              [-0.16, 0.16],
              [0.16, 0.16],
            ] as const
          ).map(([lx, lz], i) => (
            <group key={i}>
              <mesh castShadow position={[lx, 0.34, lz]}>
                <cylinderGeometry args={[0.015, 0.01, 0.68, 12]} />
                <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
              </mesh>
              <mesh position={[lx, 0.018, lz]}>
                <cylinderGeometry args={[0.011, 0.01, 0.036, 10]} />
                <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.88} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.17, 0.009, 10, 28]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.88} />
          </mesh>
          <mesh castShadow position={[0, 0.66, 0]} geometry={getBeveledDiscGeometry(0.195, 0.085, 0.02)}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh castShadow position={[0, 0.72, 0]} geometry={getCurvedShellGeometry(0.195, 0.14, Math.PI * 0.85, 0.22, 0.016)}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </mesh>
        </group>
      );
    }

    if (style === "chair_dining_oak") {
      return (
        <group>
          {(
            [
              [-0.19, -0.19],
              [0.19, -0.19],
              [-0.19, 0.19],
              [0.19, 0.19],
            ] as const
          ).map(([lx, lz], i) => (
            <group key={i}>
              <mesh castShadow position={[lx, 0.22, lz]}>
                <cylinderGeometry args={[0.018, 0.012, 0.44, 12]} />
                <meshStandardMaterial color={legMat.color} map={legMat.map} roughness={legMat.roughness} />
              </mesh>
              <mesh position={[lx, 0.015, lz]}>
                <cylinderGeometry args={[0.013, 0.012, 0.03, 12]} />
                <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.86} />
              </mesh>
            </group>
          ))}
          {/* Tapered timber seat rail + contoured beveled upholstered seat pad */}
          <BeveledBox args={[w * 0.82, 0.035, d * 0.8]} radius={0.01} castShadow position={[0, 0.425, 0]}>
            <meshStandardMaterial color={legMat.color} map={legMat.map} roughness={legMat.roughness} />
          </BeveledBox>
          <BeveledBox args={[w * 0.8, 0.065, d * 0.78]} radius={0.024} castShadow position={[0, 0.465, 0.01]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          {/* Solid twin rear uprights + steam-bent thick extruded timber crest rail */}
          {[-w * 0.34, w * 0.34].map((rx, idx) => (
            <mesh key={idx} castShadow position={[rx, 0.56, -d * 0.34]} rotation={[-0.08, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.017, 0.3, 12]} />
              <meshStandardMaterial color={legMat.color} map={legMat.map} roughness={legMat.roughness} />
            </mesh>
          ))}
          <mesh castShadow position={[0, 0.62, 0.02]} geometry={getCurvedShellGeometry(w * 0.43, w * 0.36, Math.PI * 0.82, 0.19, 0.016)}>
            <meshStandardMaterial color={legMat.color} map={legMat.map} roughness={legMat.roughness} />
          </mesh>
        </group>
      );
    }

    if (style === "chair_wing_lounge") {
      return (
        <group>
          {(
            [
              [-0.28, -0.28],
              [0.28, -0.28],
              [-0.28, 0.28],
              [0.28, 0.28],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} castShadow position={[lx, 0.11, lz]}>
              <cylinderGeometry args={[0.018, 0.012, 0.22, 10]} />
              <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
            </mesh>
          ))}
          <BeveledBox args={[w * 0.88, 0.22, d * 0.8]} radius={0.036} castShadow position={[0, 0.32, 0.04]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          <BeveledBox args={[w * 0.82, 0.62, 0.16]} radius={0.034} castShadow position={[0, 0.64, -d * 0.32]}>
            <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
          </BeveledBox>
          {/* Wing arms clear of seat & backrest */}
          {[-w * 0.4, w * 0.4].map((wx, i) => (
            <BeveledBox key={i} args={[0.1, 0.54, 0.26]} radius={0.026} castShadow position={[wx, 0.60, -d * 0.12]}>
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
            </BeveledBox>
          ))}
        </group>
      );
    }

    if (style === "chair_oak_sling") {
      return (
        <group>
          {[-w * 0.42, w * 0.42].map((ax, i) => (
            <group key={i} position={[ax, 0, 0]}>
              <BeveledBox args={[0.045, 0.56, d * 0.82]} radius={0.012} castShadow position={[0, 0.28, 0]}>
                <meshStandardMaterial color={legMat.color} map={legMat.map} roughness={legMat.roughness} />
              </BeveledBox>
            </group>
          ))}
          <BeveledBox args={[w * 0.78, 0.12, d * 0.72]} radius={0.026} castShadow position={[0, 0.34, 0.04]} rotation={[-0.14, 0, 0]}>
            <meshStandardMaterial color={uphMat.color} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          <BeveledBox args={[w * 0.76, 0.44, 0.1]} radius={0.026} castShadow position={[0, 0.58, -d * 0.28]} rotation={[-0.26, 0, 0]}>
            <meshStandardMaterial color={uphMat.color} roughness={uphMat.roughness} />
          </BeveledBox>
        </group>
      );
    }

    // chair_barrel_swivel — sculpted beveled swivel base + drum + crowned round cushion + extruded horseshoe wrap backrest
    const outerR = Math.max(0.32, Math.min(w, d) * 0.48);
    const innerR = outerR * 0.68;
    return (
      <group>
        {/* Brushed brass / walnut swivel floor ring plinth */}
        <mesh castShadow receiveShadow position={[0, 0, 0]} geometry={getBeveledDiscGeometry(outerR * 0.78, 0.055, 0.01)}>
          <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
        </mesh>
        {/* Recessed brass swivel neck collar */}
        <mesh position={[0, 0.068, 0]}>
          <cylinderGeometry args={[outerR * 0.58, outerR * 0.64, 0.03, 24]} />
          <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.86} />
        </mesh>
        {/* Upholstered lower drum body */}
        <mesh castShadow receiveShadow position={[0, 0.075, 0]} geometry={getBeveledDiscGeometry(outerR * 0.96, 0.24, 0.024)}>
          <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Crowned plush round seat cushion + stitched welt ring */}
        <mesh castShadow receiveShadow position={[0, 0.305, 0.015]} geometry={getBeveledDiscGeometry(outerR * 0.88, 0.13, 0.032)}>
          <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Extruded thick wrap-around barrel backrest & armrests — zero paper-thin edges or gap */}
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.28, 0]}
          geometry={getCurvedShellGeometry(outerR, innerR, Math.PI * 1.18, Math.max(0.42, h - 0.29), 0.024)}
        >
          <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Soft lumbar accent pillow nestled cleanly inside the barrel curve without clipping */}
        <BeveledBox args={[outerR * 0.72, 0.24, 0.095]} radius={0.032} castShadow position={[0, 0.47, -innerR * 0.38]} rotation={[-0.18, 0, 0]}>
          <meshStandardMaterial color="#EFE9DF" roughness={0.9} />
        </BeveledBox>
      </group>
    );
  }

  // 12. Footrests / Ottomans
  if (category === "footrest" || style.startsWith("footrest_")) {
    const uphMat = resolvePartMaterialProps(obj, "upholstery", cat, "#E5DDD0");
    const legMat = resolvePartMaterialProps(obj, "legs", cat, BRASS_HEX);
    if (style === "footrest_bench") {
      return (
        <group>
          {(
            [
              [-w * 0.42, -d * 0.36],
              [w * 0.42, -d * 0.36],
              [-w * 0.42, d * 0.36],
              [w * 0.42, d * 0.36],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} castShadow position={[lx, 0.12, lz]}>
              <cylinderGeometry args={[0.02, 0.015, 0.24, 10]} />
              <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
            </mesh>
          ))}
          <BeveledBox args={[w, 0.16, d]} radius={0.032} castShadow receiveShadow position={[0, 0.31, 0]}>
            <meshStandardMaterial color={uphMat.color} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
        </group>
      );
    }
    return (
      <group>
        {/* Recessed brushed brass / timber plinth ring */}
        <mesh castShadow position={[0, 0.005, 0]} geometry={getBeveledDiscGeometry(w * 0.43, 0.055, 0.01)}>
          <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
        </mesh>
        {/* Plush rounded bouclé drum cushion */}
        <mesh
          castShadow
          receiveShadow
          position={[0, 0.055, 0]}
          geometry={getBeveledDiscGeometry(w * 0.47, Math.max(0.24, h - 0.065), 0.048)}
        >
          <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        {/* Sculpted vertical channel pleats around perimeter */}
        {Array.from({ length: 12 }).map((_, idx) => {
          const ang = (idx / 12) * Math.PI * 2;
          const r = w * 0.455;
          return (
            <mesh
              key={idx}
              castShadow
              position={[Math.cos(ang) * r, 0.055 + Math.max(0.24, h - 0.065) * 0.5, Math.sin(ang) * r]}
            >
              <capsuleGeometry args={[0.026, Math.max(0.12, h - 0.19), 6, 10]} />
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={uphMat.roughness} />
            </mesh>
          );
        })}
      </group>
    );
  }

  // 13. Beds
  if (category === "bed" || style.startsWith("bed_")) {
    const uphMat = resolvePartMaterialProps(obj, "upholstery", cat, "#DFD5C5");
    const frameMat = resolvePartMaterialProps(obj, "frame", cat, "#C4A47A");
    const legMat = resolvePartMaterialProps(obj, "legs", cat, "#4E3626");

    return (
      <group>
        {/* Base / Platform */}
        <BeveledBox args={[w, 0.24, d - 0.12]} radius={0.022} castShadow receiveShadow position={[0, 0.16, 0]}>
          <meshStandardMaterial
            color={style === "bed_platform_oak" ? frameMat.color : uphMat.color}
            map={style === "bed_platform_oak" ? frameMat.map : uphMat.map}
            roughness={0.75}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </BeveledBox>
        {/* Plump Chamfered Mattress & Layered Crisp Duvet */}
        <BeveledBox args={[w - 0.14, 0.22, d - 0.22]} radius={0.04} castShadow receiveShadow position={[0, 0.36, 0.02]}>
          <meshStandardMaterial color="#F7F3EC" roughness={0.9} />
        </BeveledBox>
        <BeveledBox args={[w - 0.08, 0.13, d * 0.66]} radius={0.036} castShadow receiveShadow position={[0, 0.44, 0.22]}>
          <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={0.88} />
        </BeveledBox>
        {/* Twin Soft Pillows */}
        {[-w * 0.22, w * 0.22].map((px, i) => (
          <BeveledBox key={i} args={[w * 0.34, 0.12, 0.38]} radius={0.038} castShadow position={[px, 0.52, -d * 0.34]}>
            <meshStandardMaterial color="#FAF7F2" roughness={0.9} />
          </BeveledBox>
        ))}
        {/* Sculpted Headboard */}
        <BeveledBox args={[w + 0.1, h * 0.9, 0.12]} radius={0.03} castShadow receiveShadow position={[0, h * 0.5, -d / 2 + 0.06]}>
          <meshStandardMaterial
            color={style === "bed_platform_oak" ? frameMat.color : uphMat.color}
            map={style === "bed_platform_oak" ? frameMat.map : uphMat.map}
            roughness={0.8}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </BeveledBox>
        {/* Wingback side ears */}
        {style === "bed_wingback_tufted" &&
          [-w / 2 - 0.02, w / 2 + 0.02].map((wx, i) => (
            <BeveledBox key={i} args={[0.1, h * 0.88, 0.28]} radius={0.028} castShadow position={[wx, h * 0.5, -d / 2 + 0.2]}>
              <meshStandardMaterial color={uphMat.color} map={uphMat.map} roughness={0.82} />
            </BeveledBox>
          ))}
        {/* 4-Poster Canopy Frame */}
        {style === "bed_canopy" && (
          <group>
            {(
              [
                [-w / 2 + 0.04, -d / 2 + 0.04],
                [w / 2 - 0.04, -d / 2 + 0.04],
                [-w / 2 + 0.04, d / 2 - 0.04],
                [w / 2 - 0.04, d / 2 - 0.04],
              ] as const
            ).map(([px, pz], i) => (
              <mesh key={i} castShadow position={[px, h / 2, pz]}>
                <boxGeometry args={[0.065, h, 0.065]} />
                <meshStandardMaterial color={frameMat.color} map={frameMat.map} roughness={frameMat.roughness} metalness={frameMat.metalness} />
              </mesh>
            ))}
            {(
              [
                [0, h - 0.03, -d / 2 + 0.04, w, 0.06, 0.06],
                [0, h - 0.03, d / 2 - 0.04, w, 0.06, 0.06],
                [-w / 2 + 0.04, h - 0.03, 0, 0.06, 0.06, d],
                [w / 2 - 0.04, h - 0.03, 0, 0.06, 0.06, d],
              ] as const
            ).map(([rx, ry, rz, rw, rh, rd], i) => (
              <mesh key={i} position={[rx, ry, rz]}>
                <boxGeometry args={[rw, rh, rd]} />
                <meshStandardMaterial color={frameMat.color} map={frameMat.map} roughness={frameMat.roughness} metalness={frameMat.metalness} />
              </mesh>
            ))}
          </group>
        )}
        {/* Feet */}
        {style !== "bed_platform_oak" &&
          (
            [
              [-w / 2 + 0.1, d / 2 - 0.14],
              [w / 2 - 0.1, d / 2 - 0.14],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} position={[lx, 0.03, lz]}>
              <cylinderGeometry args={[0.025, 0.02, 0.06, 10]} />
              <meshStandardMaterial color={legMat.color} roughness={legMat.roughness} metalness={legMat.metalness} />
            </mesh>
          ))}
      </group>
    );
  }

  // 14. Coffee Tables, Dining Tables, Desks
  if (
    category === "coffee-table" ||
    category === "dining-table" ||
    category === "desk" ||
    style.startsWith("coffee_table_") ||
    style.startsWith("dining_table_") ||
    style.startsWith("desk_")
  ) {
    const topMat = resolvePartMaterialProps(obj, "top", cat, "#DDD0BC");
    const baseMat = resolvePartMaterialProps(obj, "base", cat, "#5A4030");

    if (style === "coffee_table_glass_round") {
      return (
        <group>
          <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[w * 0.42, 0.012, 10, 36]} />
            <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          <mesh position={[0, h - 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[w * 0.47, 0.014, 10, 36]} />
            <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          {[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].map((ang, i) => (
            <mesh key={i} castShadow position={[Math.cos(ang) * w * 0.42, h / 2, Math.sin(ang) * w * 0.42]}>
              <cylinderGeometry args={[0.011, 0.011, h - 0.02, 10]} />
              <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
            </mesh>
          ))}
          <mesh receiveShadow position={[0, h - 0.015, 0]}>
            <cylinderGeometry args={[w * 0.48, w * 0.48, 0.018, 32]} />
            <meshStandardMaterial
              color={topMat.color}
              roughness={topMat.roughness}
              metalness={topMat.metalness}
              transparent
              opacity={0.48}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        </group>
      );
    }

    if (style === "coffee_table_round_oak") {
      return (
        <group>
          <mesh castShadow receiveShadow position={[0, 0, 0]} geometry={getBeveledDiscGeometry(w * 0.36, h - 0.06, 0.014)}>
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
          </mesh>
          <mesh position={[0, h - 0.065, 0]}>
            <cylinderGeometry args={[w * 0.37, w * 0.37, 0.014, 28]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.86} />
          </mesh>
          <mesh castShadow receiveShadow position={[0, h - 0.056, 0]} geometry={getBeveledDiscGeometry(w * 0.49, 0.056, 0.015)}>
            <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    }

    if (style === "coffee_table_nesting") {
      return (
        <group>
          {/* Taller primary table — solid beveled drum pedestal + chamfered stone top */}
          <mesh castShadow receiveShadow position={[-w * 0.16, 0, 0]} geometry={getBeveledDiscGeometry(0.27, h - 0.04, 0.014)}>
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          <mesh castShadow receiveShadow position={[-w * 0.16, h - 0.04, 0]} geometry={getBeveledDiscGeometry(0.36, 0.04, 0.012)}>
            <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          {/* Lower nested companion */}
          <mesh castShadow receiveShadow position={[w * 0.22, 0, 0.08]} geometry={getBeveledDiscGeometry(0.225, h * 0.72 - 0.036, 0.012)}>
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} metalness={baseMat.metalness} />
          </mesh>
          <mesh castShadow receiveShadow position={[w * 0.22, h * 0.72 - 0.036, 0.08]} geometry={getBeveledDiscGeometry(0.295, 0.038, 0.012)}>
            <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    }

    if (style === "desk_l_studio") {
      return (
        <group>
          <BeveledBox args={[w, 0.036, d * 0.5]} radius={0.01} castShadow receiveShadow position={[0, h - 0.02, -d * 0.24]}>
            <meshStandardMaterial color={topMat.color} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          <BeveledBox args={[w * 0.42, 0.036, d * 0.48]} radius={0.01} castShadow receiveShadow position={[-w * 0.28, h - 0.02, d * 0.22]}>
            <meshStandardMaterial color={topMat.color} roughness={topMat.roughness} />
          </BeveledBox>
          <BeveledBox args={[0.72, 0.022, 0.22]} radius={0.006} castShadow position={[0.14, h + 0.045, -d * 0.38]}>
            <meshStandardMaterial color={baseMat.color} roughness={0.4} metalness={0.5} />
          </BeveledBox>
          {(
            [
              [-w * 0.46, -d * 0.44],
              [w * 0.46, -d * 0.44],
              [w * 0.46, -d * 0.04],
              [-w * 0.46, d * 0.42],
              [-w * 0.1, d * 0.42],
            ] as const
          ).map(([lx, lz], i) => (
            <BeveledBox key={i} args={[0.04, h - 0.04, 0.04]} radius={0.008} castShadow position={[lx, h / 2 - 0.02, lz]}>
              <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
            </BeveledBox>
          ))}
        </group>
      );
    }

    if (style.startsWith("desk_")) {
      return (
        <group>
          <BeveledBox args={[w, 0.042, d]} radius={0.012} castShadow receiveShadow position={[0, h - 0.022, 0]}>
            <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          <BeveledBox args={[w - 0.08, 0.1, d - 0.08]} radius={0.01} castShadow position={[0, h - 0.09, 0]}>
            <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} />
          </BeveledBox>
          {(
            [
              [-w / 2 + 0.06, -d / 2 + 0.06],
              [w / 2 - 0.06, -d / 2 + 0.06],
              [-w / 2 + 0.06, d / 2 - 0.06],
              [w / 2 - 0.06, d / 2 - 0.06],
            ] as const
          ).map(([lx, lz], i) => (
            <mesh key={i} castShadow position={[lx, (h - 0.04) / 2, lz]}>
              <cylinderGeometry args={[0.02, 0.014, h - 0.04, 14]} />
              <meshStandardMaterial color={baseMat.color} roughness={baseMat.roughness} metalness={baseMat.metalness} />
            </mesh>
          ))}
        </group>
      );
    }

    // Travertine plinth coffee table & Dining pedestal tables
    return (
      <group>
        {[-w * 0.28, w * 0.28].map((px, i) => (
          <mesh key={i} castShadow receiveShadow position={[px, (h - 0.05) / 2, 0]}>
            <cylinderGeometry args={[d * 0.24, d * 0.26, h - 0.05, 24]} />
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
          </mesh>
        ))}
        <BeveledBox args={[w, 0.055, d]} radius={0.016} castShadow receiveShadow position={[0, h - 0.03, 0]}>
          <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </BeveledBox>
      </group>
    );
  }

  // 15. Shelves, Trophy Vitrines, Collector Shelves, Storage, Wardrobes, Media Units, Kitchen Islands, Cabinetry
  if (
    category === "shelf" ||
    category === "storage" ||
    category === "wardrobe" ||
    category === "media-unit" ||
    category === "kitchen-island" ||
    category === "cabinetry"
  ) {
    const frameMat = resolvePartMaterialProps(obj, "frame", cat, "#5A4030");
    const topMat = resolvePartMaterialProps(obj, "top", cat, "#DDD0BC");
    const baseMat = resolvePartMaterialProps(obj, "base", cat, "#5A4030");
    const glassMat = resolvePartMaterialProps(obj, "glass", cat, "#DCE7ED");
    const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);

    if (style === "shelf_trophy_vitrine" || style === "shelf_collector_vitrine") {
      const shelfLevels = [0.42, 0.84, 1.26, 1.66];
      const isTrophy = style === "shelf_trophy_vitrine";
      return (
        <group>
          {/* Back & side carcass */}
          <mesh castShadow receiveShadow position={[0, h / 2, -d * 0.44]}>
            <boxGeometry args={[w, h, 0.036]} />
            <meshStandardMaterial color={frameMat.color} map={frameMat.map} roughness={frameMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          {[-w / 2 + 0.02, w / 2 - 0.02].map((sx, i) => (
            <mesh key={i} castShadow position={[sx, h / 2, 0]}>
              <boxGeometry args={[0.035, h, d]} />
              <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} />
            </mesh>
          ))}
          {/* Top & bottom */}
          <mesh castShadow position={[0, h - 0.02, 0]}>
            <boxGeometry args={[w, 0.04, d]} />
            <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} />
          </mesh>
          <mesh castShadow position={[0, 0.06, 0]}>
            <boxGeometry args={[w, 0.12, d]} />
            <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} />
          </mesh>
          {/* Warm LED interior strip */}
          <mesh position={[0, h - 0.05, -d * 0.18]}>
            <boxGeometry args={[w - 0.1, 0.015, 0.02]} />
            <meshStandardMaterial color="#FFF4DC" emissive="#FFDB99" emissiveIntensity={1.1} />
          </mesh>
          {/* Shelves + Trophies or Collector Objects */}
          {shelfLevels.map((sy, sIdx) => (
            <group key={sIdx} position={[0, sy, 0]}>
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[w - 0.08, 0.016, d - 0.06]} />
                <meshStandardMaterial color={glassMat.color} roughness={0.14} transparent opacity={0.45} />
              </mesh>
              {isTrophy ? (
                [-w * 0.24, 0, w * 0.24].map((tx, tIdx) => (
                  <mesh key={tIdx} castShadow position={[tx, 0.01, 0]} geometry={TROPHY_CUP_GEO}>
                    <meshStandardMaterial color="#D4AE5E" roughness={0.22} metalness={0.9} />
                  </mesh>
                ))
              ) : (
                [-w * 0.28, -w * 0.08, w * 0.12, w * 0.3].map((bx, bIdx) => (
                  <mesh key={bIdx} castShadow position={[bx, 0.11, 0]}>
                    <boxGeometry args={[0.08, 0.2, 0.14]} />
                    <meshStandardMaterial color={bIdx % 2 === 0 ? "#D8D2C6" : "#4A526B"} roughness={0.75} />
                  </mesh>
                ))
              )}
            </group>
          ))}
          {/* Front glass door */}
          <mesh position={[0, h / 2, d / 2 - 0.01]}>
            <planeGeometry args={[w - 0.08, h - 0.16]} />
            <meshStandardMaterial color={glassMat.color} roughness={0.08} transparent opacity={0.2} />
          </mesh>
        </group>
      );
    }

    if (style === "shelf_arched_brass") {
      return (
        <group>
          {[-w / 2 + 0.02, w / 2 - 0.02].map((sx, i) => (
            <mesh key={i} castShadow position={[sx, (h - w / 2) / 2, 0]}>
              <boxGeometry args={[0.024, h - w / 2, d]} />
              <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} metalness={frameMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
            </mesh>
          ))}
          <mesh position={[0, h - w / 2, d / 2 - 0.015]}>
            <torusGeometry args={[w / 2 - 0.02, 0.014, 10, 28, Math.PI]} />
            <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} metalness={frameMat.metalness} />
          </mesh>
          {[0.24, 0.64, 1.04, 1.44].map((sy, i) => (
            <mesh key={i} castShadow receiveShadow position={[0, sy, 0]}>
              <boxGeometry args={[w - 0.04, 0.028, d - 0.02]} />
              <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} />
            </mesh>
          ))}
        </group>
      );
    }

    if (style === "shelf_floating_ledges") {
      return (
        <group>
          {[-0.28, 0.04, 0.34].map((ly, i) => (
            <mesh key={i} castShadow receiveShadow position={[0, ly, 0]}>
              <boxGeometry args={[w, 0.036, d]} />
              <meshStandardMaterial color={frameMat.color} map={frameMat.map} roughness={frameMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
            </mesh>
          ))}
        </group>
      );
    }

    if (category === "wardrobe") {
      return (
        <AnimatedHingedCabinet
          obj={obj}
          cat={cat}
          variant="wardrobe"
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      );
    }

    if (category === "kitchen-island") {
      return (
        <group>
          <group position={[0, 0, -0.06]}>
            <HollowCabinetCarcass
              w={w - 0.08}
              h={h - 0.05}
              d={d - 0.18}
              wallT={0.022}
              shelfCount={1}
              mat={baseMat}
              interiorColor="#574535"
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </group>
          {/* Three sculpted front island drawer fascias + brass pulls */}
          {[-0.31, 0, 0.31].map((rx, idx) => (
            <group key={idx} position={[rx * (w - 0.12), (h - 0.05) * 0.72, (d - 0.18) / 2 - 0.05]}>
              <BeveledBox args={[(w - 0.14) / 3.15, 0.18, 0.022]} radius={0.006} castShadow>
                <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
              </BeveledBox>
              <BeveledBox args={[0.14, 0.012, 0.014]} radius={0.004} position={[0, 0.03, 0.018]}>
                <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
              </BeveledBox>
            </group>
          ))}
          {/* Overhanging chamfered stone countertop */}
          <BeveledBox args={[w, 0.05, d]} radius={0.012} castShadow receiveShadow position={[0, h - 0.025, 0]}>
            <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </BeveledBox>
          {style === "kitchen_island_waterfall" &&
            [-w / 2 + 0.025, w / 2 - 0.025].map((wx, i) => (
              <BeveledBox key={i} args={[0.048, h, d]} radius={0.01} castShadow position={[wx, h / 2, 0]}>
                <meshStandardMaterial color={topMat.color} map={topMat.map} roughness={topMat.roughness} />
              </BeveledBox>
            ))}
        </group>
      );
    }

    if (category === "cabinetry") {
      return (
        <group>
          <HollowCabinetCarcass
            w={w}
            h={0.88}
            d={d}
            wallT={0.024}
            shelfCount={1}
            mat={frameMat}
            interiorColor="#5D4736"
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
          {[-w * 0.25, w * 0.25].map((dx, i) => (
            <group key={i} position={[dx, 0.44, d / 2 - 0.008]}>
              <BeveledBox args={[w * 0.48, 0.82, 0.02]} radius={0.006} castShadow>
                <meshStandardMaterial color={frameMat.color} map={frameMat.map} roughness={frameMat.roughness} />
              </BeveledBox>
              <BeveledBox args={[0.014, 0.16, 0.016]} radius={0.004} position={[i === 0 ? w * 0.18 : -w * 0.18, 0.18, 0.016]}>
                <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} />
              </BeveledBox>
            </group>
          ))}
          <BeveledBox args={[w + 0.02, 0.036, d + 0.02]} radius={0.009} receiveShadow position={[0, 0.895, 0]}>
            <meshStandardMaterial color="#ECE7DF" roughness={0.26} />
          </BeveledBox>
          <BeveledBox args={[w, 0.84, d * 0.56]} radius={0.014} castShadow receiveShadow position={[0, 1.92, -d * 0.22]}>
            <meshStandardMaterial color={frameMat.color} map={frameMat.map} roughness={frameMat.roughness} />
          </BeveledBox>
        </group>
      );
    }

    // Media unit & Storage credenza — true hollow cabinet interior + animated drawers/hinged doors
    return (
      <AnimatedHingedCabinet
        obj={obj}
        cat={cat}
        variant={category === "media-unit" ? "media" : "credenza"}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    );
  }

  // 16. Rugs — chamfered woven pile with subtle perimeter binding border
  if (category === "rug" || style.startsWith("rug_")) {
    const fabMat = resolvePartMaterialProps(obj, "fabric", cat, "#DFD5C5");
    return (
      <group>
        <BeveledBox
          args={[w, Math.max(0.014, h), d]}
          radius={0.006}
          smoothness={2}
          receiveShadow
          position={[0, Math.max(0.014, h) / 2, 0]}
        >
          <meshStandardMaterial
            color={fabMat.color}
            map={fabMat.map}
            roughness={Math.max(0.88, fabMat.roughness)}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </BeveledBox>
        {style === "rug_flatweave_jute" && (
          <BeveledBox
            args={[w - 0.14, 0.004, d - 0.14]}
            radius={0.0015}
            receiveShadow
            position={[0, Math.max(0.014, h) + 0.001, 0]}
          >
            <meshStandardMaterial color={fabMat.color} map={fabMat.map} roughness={0.97} />
          </BeveledBox>
        )}
      </group>
    );
  }

  // 17. Mirrors — true high-reflectivity silvered mirror glass catching architectural HDRI IBL
  if (category === "mirror" || style.startsWith("mirror_")) {
    const frameMat = resolvePartMaterialProps(obj, "frame", cat, BRASS_HEX);
    if (style === "mirror_arch_tall") {
      return (
        <group>
          <mesh castShadow geometry={ARCH_MIRROR_GEO}>
            <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} metalness={frameMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          {/* True arched silvered mirror glass sitting cleanly proud of the brass bezel face (z > 0.026) */}
          <mesh position={[0, 0.028, 0.026]} geometry={ARCH_MIRROR_GLASS_GEO}>
            <meshPhysicalMaterial
              color="#E7EEF2"
              roughness={0.03}
              metalness={0.96}
              clearcoat={1}
              clearcoatRoughness={0.02}
              envMapIntensity={1.65}
            />
          </mesh>
        </group>
      );
    }
    if (style === "mirror_organic_pebble") {
      return (
        <group>
          {/* Slim sculpted backing frame in the chosen rim finish */}
          <mesh castShadow position={[0, 0, -0.007]} scale={[1.045, 1.035, 0.78]} geometry={PEBBLE_MIRROR_GEO}>
            <meshStandardMaterial
              color={frameMat.color}
              roughness={frameMat.roughness}
              metalness={frameMat.metalness}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
          <mesh castShadow geometry={PEBBLE_MIRROR_GEO}>
            <meshPhysicalMaterial
              color="#EEF2F5"
              roughness={0.03}
              metalness={0.96}
              clearcoat={1}
              clearcoatRoughness={0.02}
              envMapIntensity={1.65}
              emissive={emissive}
              emissiveIntensity={emissiveIntensity}
            />
          </mesh>
        </group>
      );
    }
    // mirror_round_brass
    return (
      <group>
        <mesh castShadow>
          <torusGeometry args={[w * 0.48, 0.018, 12, 40]} />
          <meshStandardMaterial color={frameMat.color} roughness={frameMat.roughness} metalness={frameMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh position={[0, 0, 0.004]}>
          <circleGeometry args={[w * 0.47, 36]} />
          <meshPhysicalMaterial
            color="#EEF2F5"
            roughness={0.03}
            metalness={0.96}
            clearcoat={1}
            clearcoatRoughness={0.02}
            envMapIntensity={1.65}
          />
        </mesh>
      </group>
    );
  }

  // 18. Plants
  if (category === "plant" || style.startsWith("plant_")) {
    const potMat = resolvePartMaterialProps(obj, "pot", cat, "#B56A4A");
    const leafTex = leafCardTexture();

    if (style === "plant_bonsai_raku") {
      return (
        <group>
          <mesh castShadow position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.14, 0.11, 0.09, 20]} />
            <meshStandardMaterial color={potMat.color} roughness={potMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh castShadow position={[-0.02, 0.16, 0]} rotation={[0, 0, 0.25]}>
            <cylinderGeometry args={[0.016, 0.024, 0.18, 10]} />
            <meshStandardMaterial color="#584432" roughness={0.88} />
          </mesh>
          {(
            [
              [-0.06, 0.26, 0.02, 0.11],
              [0.08, 0.22, -0.02, 0.09],
              [0, 0.32, 0, 0.12],
            ] as const
          ).map(([fx, fy, fz, fr], i) => (
            <mesh key={i} castShadow position={[fx, fy, fz]} scale={[1.3, 0.55, 1.1]}>
              <sphereGeometry args={[fr, 14, 10]} />
              <meshStandardMaterial color="#4A643F" roughness={0.84} />
            </mesh>
          ))}
        </group>
      );
    }

    if (style === "plant_dried_palms") {
      return (
        <group>
          <mesh castShadow geometry={PLANTER_LATHE_GEO}>
            <meshStandardMaterial color={potMat.color} roughness={potMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          {[-0.25, 0, 0.25].map((ang, i) => (
            <mesh key={i} position={[ang * 0.4, 0.92, 0]} rotation={[0.1, 0, ang]}>
              <coneGeometry args={[0.18, 0.72, 6]} />
              <meshStandardMaterial color="#D6C4A6" roughness={0.92} />
            </mesh>
          ))}
        </group>
      );
    }

    // plant_olive_terracotta & plant_fiddle_stone
    return (
      <group>
        <mesh castShadow receiveShadow geometry={PLANTER_LATHE_GEO}>
          <meshStandardMaterial color={potMat.color} map={potMat.map} roughness={potMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.02, 18]} />
          <meshStandardMaterial color="#3B2E24" roughness={0.95} />
        </mesh>
        <mesh castShadow position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.018, 0.028, 0.9, 10]} />
          <meshStandardMaterial color="#5D4A36" roughness={0.86} />
        </mesh>
        {[0, 1.1, 2.2, 3.3, 4.4, 5.4].map((ang, i) => (
          <mesh
            key={i}
            position={[Math.cos(ang) * 0.11, 1.18 + (i % 3) * 0.14, Math.sin(ang) * 0.11]}
            rotation={[0.25, ang, 0.2]}
            geometry={LEAF_CARD_GEO}
          >
            <meshStandardMaterial
              map={leafTex ?? undefined}
              color={style === "plant_fiddle_stone" ? "#6F8A5A" : "#98A886"}
              alphaTest={0.35}
              side={THREE.DoubleSide}
              roughness={0.72}
            />
          </mesh>
        ))}
      </group>
    );
  }

  // 19. Decor (Vessels, Books & Candle, Trophy Set, Turntable)
  if (category === "decor" || style.startsWith("decor_")) {
    const bodyMat = resolvePartMaterialProps(obj, "body", cat, "#D8CBB8");
    const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
    const baseMat = resolvePartMaterialProps(obj, "base", cat, "#3D2B20");

    if (style === "decor_vinyl_turntable") {
      return (
        <group>
          <mesh castShadow receiveShadow position={[0, 0.045, 0]}>
            <boxGeometry args={[w, 0.09, d]} />
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[-0.04, 0.098, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 0.014, 28]} />
            <meshStandardMaterial color="#18181A" roughness={0.34} />
          </mesh>
          <mesh position={[0.15, 0.11, -0.02]} rotation={[0, 0.22, Math.PI / 2]}>
            <cylinderGeometry args={[0.004, 0.004, 0.2, 8]} />
            <meshStandardMaterial color={hwMat.color} roughness={0.24} metalness={0.88} />
          </mesh>
        </group>
      );
    }

    if (style === "decor_trophy_set") {
      return (
        <group>
          <mesh castShadow position={[0, 0.03, 0]}>
            <boxGeometry args={[w, 0.06, d]} />
            <meshStandardMaterial color={baseMat.color} map={baseMat.map} roughness={baseMat.roughness} />
          </mesh>
          {[-0.13, 0, 0.13].map((tx, i) => (
            <mesh key={i} castShadow position={[tx, 0.06, 0]} scale={[1, i === 1 ? 1.25 : 0.9, 1]} geometry={TROPHY_CUP_GEO}>
              <meshStandardMaterial color={hwMat.color} roughness={0.22} metalness={0.9} emissive={emissive} emissiveIntensity={emissiveIntensity} />
            </mesh>
          ))}
        </group>
      );
    }

    if (style === "decor_books_candle") {
      return (
        <group>
          <BeveledBox args={[0.24, 0.036, 0.18]} radius={0.005} castShadow position={[-0.04, 0.02, 0]}>
            <meshStandardMaterial color={bodyMat.color} roughness={0.85} />
          </BeveledBox>
          <BeveledBox args={[0.21, 0.028, 0.16]} radius={0.005} castShadow position={[-0.04, 0.052, 0]} rotation={[0, 0.08, 0]}>
            <meshStandardMaterial color="#58222D" roughness={0.82} />
          </BeveledBox>
          <mesh castShadow position={[0.09, 0.05, 0.02]}>
            <cylinderGeometry args={[0.042, 0.042, 0.1, 18]} />
            <meshStandardMaterial color={hwMat.color} roughness={hwMat.roughness} metalness={hwMat.metalness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
        </group>
      );
    }

    // decor_vessel_trio
    return (
      <group>
        <mesh castShadow position={[-0.09, 0, 0]} geometry={VASE_LATHE_GEO}>
          <meshStandardMaterial color={bodyMat.color} roughness={bodyMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
        </mesh>
        <mesh castShadow position={[0.08, 0, 0.03]} scale={[0.75, 0.65, 0.75]} geometry={VASE_LATHE_GEO}>
          <meshStandardMaterial color={bodyMat.color} roughness={bodyMat.roughness} />
        </mesh>
      </group>
    );
  }

  // 20. Split AC & Ceiling Cassette AC
  if (category === "ac" || style.startsWith("ac_")) {
    const bodyMat = resolvePartMaterialProps(obj, "body", cat, "#F2EFEA");
    if (style === "ac_ceiling_cassette") {
      return (
        <group>
          <mesh position={[0, -0.025, 0]}>
            <boxGeometry args={[w, 0.05, d]} />
            <meshStandardMaterial color={bodyMat.color} roughness={bodyMat.roughness} emissive={emissive} emissiveIntensity={emissiveIntensity} />
          </mesh>
          <mesh position={[0, -0.052, 0]}>
            <boxGeometry args={[w * 0.56, 0.008, d * 0.56]} />
            <meshStandardMaterial color="#D8D4CC" roughness={0.7} />
          </mesh>
        </group>
      );
    }

    // ac_split_matte / ac_split_obsidian (chamfered rounded fascia & louvre)
    return (
      <group>
        <BeveledBox args={[w, h, d]} radius={0.028} smoothness={4} castShadow receiveShadow>
          <meshStandardMaterial
            color={bodyMat.color}
            roughness={bodyMat.roughness}
            metalness={bodyMat.metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </BeveledBox>
        <BeveledBox args={[w - 0.1, 0.024, 0.036]} radius={0.005} position={[0, -h * 0.34, d * 0.42]}>
          <meshStandardMaterial color="#18181A" roughness={0.6} />
        </BeveledBox>
        {/* Subtle digital temp indicator */}
        <mesh position={[w * 0.34, 0, d / 2 + 0.002]}>
          <planeGeometry args={[0.05, 0.02]} />
          <meshStandardMaterial color="#DCEAF2" emissive="#9EC8E0" emissiveIntensity={0.8} />
        </mesh>
      </group>
    );
  }

  // 21. Wall Sockets & Switches
  if (category === "wall-socket" || style.startsWith("socket_")) {
    const hwMat = resolvePartMaterialProps(obj, "hardware", cat, BRASS_HEX);
    return (
      <group>
        <mesh castShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={hwMat.color}
            roughness={hwMat.roughness}
            metalness={hwMat.metalness}
            emissive={emissive}
            emissiveIntensity={emissiveIntensity}
          />
        </mesh>
        {[-0.036, 0.036].map((ox, i) => (
          <mesh key={i} position={[ox, 0, d / 2 + 0.002]}>
            <boxGeometry args={[0.026, 0.036, 0.005]} />
            <meshStandardMaterial color="#202024" roughness={0.5} />
          </mesh>
        ))}
      </group>
    );
  }

  // Generic crisp fallback
  const fallbackMat = resolvePartMaterialProps(obj, "primary", cat, "#DFD5C5");
  const geoY = obj.anchor === "ceiling" ? -h / 2 : h / 2;
  return (
    <mesh castShadow receiveShadow position={[0, geoY, 0]}>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial
        color={fallbackMat.color}
        map={fallbackMat.map}
        roughness={fallbackMat.roughness}
        metalness={fallbackMat.metalness}
        emissive={emissive}
        emissiveIntensity={emissiveIntensity}
      />
    </mesh>
  );
}

// ==================== ROOM OPENINGS (DOORS / WINDOWS / ARCHWAYS) ====================

function RoomOpeningMesh({
  opening,
  roomDims,
  polygonPlacement,
  mood,
  lightingPreset,
}: {
  opening: RoomOpening;
  roomDims: { widthM: number; depthM: number; heightM: number };
  polygonPlacement?: OpeningPolygonPlacement;
  mood: ReturnType<typeof getLightingMood>;
  lightingPreset: string;
}) {
  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;

  let pos: [number, number, number] = [0, 0, 0];
  let rotY = 0;

  if (polygonPlacement) {
    pos = [polygonPlacement.xM, 0, polygonPlacement.zM];
    rotY = polygonPlacement.rotY;
  } else if (opening.wall === "north") {
    pos = [opening.offsetM, 0, -halfD + 0.016];
    rotY = 0;
  } else if (opening.wall === "south") {
    pos = [opening.offsetM, 0, halfD - 0.016];
    rotY = Math.PI;
  } else if (opening.wall === "east") {
    pos = [halfW - 0.016, 0, opening.offsetM];
    rotY = -Math.PI / 2;
  } else {
    pos = [-halfW + 0.016, 0, opening.offsetM];
    rotY = Math.PI / 2;
  }

  const frameColor = opening.frameColor ?? (opening.kind === "door" ? "#5A4030" : DARK_BRONZE_HEX);
  const w = polygonPlacement?.fitWidthM ?? opening.widthM;
  const h = opening.heightM;
  const sill = opening.sillHeightM;

  if (opening.kind === "door") {
    const isGlassDoor = opening.variantId === "itm_door_glass_steel";
    const doorWoodPbr = getProceduralPbrMaps("oak", 1.2, 2.2);
    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        {/* Chamfered jambs, architrave & lintel with crisp wall reveal shadow */}
        <BeveledBox args={[0.064, h, 0.076]} radius={0.009} castShadow receiveShadow position={[-w / 2 - 0.028, h / 2, 0.014]}>
          <meshStandardMaterial color={frameColor} map={doorWoodPbr.map} roughness={0.48} />
        </BeveledBox>
        <BeveledBox args={[0.064, h, 0.076]} radius={0.009} castShadow receiveShadow position={[w / 2 + 0.028, h / 2, 0.014]}>
          <meshStandardMaterial color={frameColor} map={doorWoodPbr.map} roughness={0.48} />
        </BeveledBox>
        <BeveledBox args={[w + 0.128, 0.064, 0.076]} radius={0.009} castShadow receiveShadow position={[0, h + 0.028, 0.014]}>
          <meshStandardMaterial color={frameColor} map={doorWoodPbr.map} roughness={0.48} />
        </BeveledBox>
        {/* Solid architectural door leaf + dual stile-and-rail recessed molding panels */}
        <BeveledBox args={[w - 0.012, h - 0.012, 0.042]} radius={0.007} castShadow receiveShadow position={[0, h / 2, 0.002]}>
          {isGlassDoor ? (
            <meshPhysicalMaterial
              color="#635B54"
              roughness={0.08}
              metalness={0.08}
              clearcoat={1}
              clearcoatRoughness={0.05}
              transparent
              opacity={0.48}
              envMapIntensity={1.5}
            />
          ) : (
            <meshStandardMaterial
              color="#B99164"
              map={doorWoodPbr.map}
              roughness={0.48}
            />
          )}
        </BeveledBox>
        {!isGlassDoor && (
          <>
            <BeveledBox args={[w * 0.64, h * 0.44, 0.014]} radius={0.004} receiveShadow position={[0, h * 0.69, 0.02]}>
              <meshStandardMaterial color="#AA8256" map={doorWoodPbr.map} roughness={0.5} />
            </BeveledBox>
            <BeveledBox args={[w * 0.64, h * 0.25, 0.014]} radius={0.004} receiveShadow position={[0, h * 0.24, 0.02]}>
              <meshStandardMaterial color="#AA8256" map={doorWoodPbr.map} roughness={0.5} />
            </BeveledBox>
          </>
        )}
        {/* Brushed brass barrel hinge knuckles along left jamb */}
        {[h * 0.18, h * 0.5, h * 0.84].map((hy, idx) => (
          <mesh key={idx} position={[-w / 2 + 0.006, hy, 0.028]}>
            <cylinderGeometry args={[0.007, 0.007, 0.068, 12]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.24} metalness={0.9} />
          </mesh>
        ))}
        {/* Architectural brass lever handle, key escutcheon & rose */}
        <mesh position={[w * 0.36, 1.02, 0.026]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.026, 0.01, 18]} />
          <meshStandardMaterial color={BRASS_HEX} roughness={0.24} metalness={0.88} />
        </mesh>
        <mesh position={[w * 0.36, 0.94, 0.025]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.017, 0.017, 0.008, 16]} />
          <meshStandardMaterial color={BRASS_HEX} roughness={0.24} metalness={0.88} />
        </mesh>
        <BeveledBox args={[0.115, 0.018, 0.016]} radius={0.005} position={[w * 0.36 - 0.042, 1.02, 0.046]}>
          <meshStandardMaterial color={BRASS_HEX} roughness={0.22} metalness={0.9} />
        </BeveledBox>
      </group>
    );
  }

  if (opening.kind === "archway") {
    return (
      <group position={pos} rotation={[0, rotY, 0]}>
        <BeveledBox args={[0.064, h, 0.072]} radius={0.012} position={[-w / 2, h / 2, 0.01]}>
          <meshStandardMaterial color="#DFD6C7" roughness={0.7} />
        </BeveledBox>
        <BeveledBox args={[0.064, h, 0.072]} radius={0.012} position={[w / 2, h / 2, 0.01]}>
          <meshStandardMaterial color="#DFD6C7" roughness={0.7} />
        </BeveledBox>
        <mesh position={[0, h / 2, -0.005]}>
          <planeGeometry args={[w - 0.04, h]} />
          <meshStandardMaterial color="#231D1A" roughness={0.95} />
        </mesh>
      </group>
    );
  }

  // Architectural Recessed Window: deep plaster reveal box + Abuja exterior courtyard vista
  // + physical clearcoat double glazing + slim bronze thermally-broken mullions + honed travertine sill
  const exteriorTex = getWindowExteriorTexture(lightingPreset);
  const sillPbr = getProceduralPbrMaps("travertine", 1.5, 0.6);
  const revealDepth = 0.095;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* Deep recessed masonry reveal surround (gives true architectural wall thickness) */}
      <mesh position={[-w / 2 + 0.012, sill + h / 2, revealDepth * 0.38]} receiveShadow>
        <boxGeometry args={[0.024, h + 0.04, revealDepth]} />
        <meshStandardMaterial color="#EAE3D8" roughness={0.84} />
      </mesh>
      <mesh position={[w / 2 - 0.012, sill + h / 2, revealDepth * 0.38]} receiveShadow>
        <boxGeometry args={[0.024, h + 0.04, revealDepth]} />
        <meshStandardMaterial color="#EAE3D8" roughness={0.84} />
      </mesh>
      <mesh position={[0, sill + h - 0.012, revealDepth * 0.38]} receiveShadow>
        <boxGeometry args={[w + 0.04, 0.024, revealDepth]} />
        <meshStandardMaterial color="#DFD7CA" roughness={0.86} />
      </mesh>

      {/* Exterior Abuja sky, ridge, courtyard greenery & sunlit limestone terrace */}
      <mesh position={[0, sill + h / 2, -0.012]}>
        <planeGeometry args={[w - 0.04, h - 0.04]} />
        <meshStandardMaterial
          map={exteriorTex ?? undefined}
          color={exteriorTex ? "#FFFFFF" : mood.windowColor}
          emissive={mood.windowColor}
          emissiveIntensity={mood.windowEmissive * 0.22}
          roughness={0.85}
        />
      </mesh>

      {/* Physical double-glazed window glass catching crisp HDRI room reflections */}
      <mesh position={[0, sill + h / 2, 0.012]}>
        <planeGeometry args={[w - 0.03, h - 0.03]} />
        <meshPhysicalMaterial
          color="#EAF3FA"
          roughness={0.04}
          metalness={0.04}
          reflectivity={0.94}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.7}
          transparent
          opacity={0.16}
        />
      </mesh>

      {/* Slim anodized bronze perimeter casement frame */}
      <BeveledBox args={[0.046, h, 0.056]} radius={0.007} castShadow position={[-w / 2 + 0.018, sill + h / 2, 0.03]}>
        <meshStandardMaterial color={frameColor} roughness={0.34} metalness={0.58} />
      </BeveledBox>
      <BeveledBox args={[0.046, h, 0.056]} radius={0.007} castShadow position={[w / 2 - 0.018, sill + h / 2, 0.03]}>
        <meshStandardMaterial color={frameColor} roughness={0.34} metalness={0.58} />
      </BeveledBox>
      <BeveledBox args={[w + 0.04, 0.046, 0.056]} radius={0.007} castShadow position={[0, sill + h - 0.01, 0.03]}>
        <meshStandardMaterial color={frameColor} roughness={0.34} metalness={0.58} />
      </BeveledBox>

      {/* Protruding honed vein-cut travertine window sill + underside shadow reveal */}
      <BeveledBox args={[w + 0.14, 0.048, 0.145]} radius={0.009} castShadow receiveShadow position={[0, sill, 0.056]}>
        <meshStandardMaterial
          color="#DFD4C2"
          map={sillPbr.map}
          roughness={0.44}
        />
      </BeveledBox>
      <mesh position={[0, sill - 0.028, 0.03]}>
        <boxGeometry args={[w + 0.11, 0.009, 0.075]} />
        <meshStandardMaterial color="#1F1A17" roughness={0.95} />
      </mesh>

      {/* Vertical center mullion + upper transom bar + satin brass casement espagnolette handle */}
      <BeveledBox args={[0.03, h, 0.046]} radius={0.005} castShadow position={[0, sill + h / 2, 0.03]}>
        <meshStandardMaterial color={frameColor} roughness={0.34} metalness={0.58} />
      </BeveledBox>
      <BeveledBox args={[w - 0.04, 0.025, 0.042]} radius={0.004} castShadow position={[0, sill + h * 0.74, 0.03]}>
        <meshStandardMaterial color={frameColor} roughness={0.34} metalness={0.58} />
      </BeveledBox>
      <BeveledBox args={[0.014, 0.09, 0.022]} radius={0.004} position={[0.03, sill + h * 0.42, 0.058]}>
        <meshStandardMaterial color={BRASS_HEX} roughness={0.24} metalness={0.9} />
      </BeveledBox>
    </group>
  );
}

// ==================== FOOTPRINT HALO & CORNER TICKS ====================

function FootprintHalo({
  obj,
  isSelected,
  isDragging,
  hasWarning,
  isDragInvalid,
  showRotateHandle,
  groupRefCallback,
}: {
  obj: SceneObject;
  isSelected: boolean;
  isDragging: boolean;
  hasWarning: boolean;
  isDragInvalid: boolean;
  showRotateHandle: boolean;
  groupRefCallback?: (el: THREE.Group | null) => void;
}) {
  if (!isSelected && !isDragging && !hasWarning) return null;

  const [px, , pz] = obj.transform.position;
  const [sx, , sz] = obj.transform.scale;
  const w = Math.max(0.28, obj.dimsM.w * sx + 0.14);
  const d = Math.max(0.28, obj.dimsM.d * sz + 0.14);
  const isAmber = isDragInvalid || hasWarning;
  const color = isAmber ? AMBER_WARN_HEX : GOLD_ACCENT_HEX;
  const opacity = isDragging ? 0.92 : isSelected ? 0.78 : 0.38;
  const tickLen = Math.min(0.16, Math.min(w, d) * 0.25);
  const tickThick = 0.02;
  const rotateRingRadius = Math.max(w, d) * 0.56 + 0.14;

  const isRound =
    (obj.category === "chair" ||
      obj.category === "footrest" ||
      obj.category === "chandelier" ||
      obj.category === "pendant" ||
      obj.category === "fan" ||
      obj.category === "floor-lamp") &&
    Math.abs(w - d) < 0.18;

  return (
    <group
      ref={groupRefCallback}
      position={[px, 0.016, pz]}
      rotation={[0, obj.transform.rotationY, 0]}
    >
      {isRound ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[w / 2, d / 2, 1]} raycast={() => null}>
          <primitive object={RING_HALO_GEO} attach="geometry" />
          <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
        </mesh>
      ) : (
        <>
          {/* Subtle floor footprint rectangle (non-raycastable so floor/table clicks stay crisp) */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={() => null}>
            <planeGeometry args={[w, d]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={isAmber ? 0.22 : isDragging ? 0.14 : 0.08}
              depthWrite={false}
            />
          </mesh>
          {/* 4 crisp corner bracket ticks */}
          {(
            [
              [-w / 2, -d / 2, 1, 1],
              [w / 2, -d / 2, -1, 1],
              [-w / 2, d / 2, 1, -1],
              [w / 2, d / 2, -1, -1],
            ] as const
          ).map(([cx, cz, dx, dz], idx) => (
            <group key={idx} position={[cx, 0.002, cz]}>
              <mesh
                position={[(dx * tickLen) / 2, 0, 0]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={() => null}
              >
                <planeGeometry args={[tickLen, tickThick]} />
                <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
              </mesh>
              <mesh
                position={[0, 0, (dz * tickLen) / 2]}
                rotation={[-Math.PI / 2, 0, 0]}
                raycast={() => null}
              >
                <planeGeometry args={[tickThick, tickLen]} />
                <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
              </mesh>
            </group>
          ))}
        </>
      )}

      {/* Floor circular rotate grip ring + handle for selected floor/tabletop pieces */}
      {showRotateHandle && !isDragging ? (
        <group name={`rotate_handle__${obj.id}`} position={[0, 0.006, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[rotateRingRadius - 0.018, rotateRingRadius, 48]} />
            <meshBasicMaterial color={GOLD_ACCENT_HEX} transparent opacity={0.48} depthWrite={false} />
          </mesh>
          {/* Invisible wider hit ring + visible front champagne grab knob */}
          <mesh position={[0, 0.022, rotateRingRadius]}>
            <cylinderGeometry args={[0.075, 0.085, 0.036, 20]} />
            <meshStandardMaterial
              color="#4A0E1E"
              roughness={0.35}
              metalness={0.35}
              emissive={GOLD_ACCENT_HEX}
              emissiveIntensity={0.22}
            />
          </mesh>
          <mesh position={[0, 0.042, rotateRingRadius]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.038, 0.062, 24]} />
            <meshBasicMaterial color={GOLD_ACCENT_HEX} transparent opacity={0.95} depthWrite={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}

// ==================== MAIN LAYER COMPONENT ====================

/**
 * Click-to-Select 3D Scene Objects Layer.
 * Dragging anywhere in the canvas orbits the camera cleanly without accidental furniture drags;
 * tapping/clicking any piece stops propagation so floor/wall surfaces underneath never steal selection,
 * and positioning/rotation/resizing happens with exact precision in the Inspector (+ coupled tabletop items).
 */
export function SceneObjectsLayer({
  doc,
  fitWarnings = [],
  selectedObjectId = null,
  hoveredObjectId = null,
  onSelectObject,
  onToggleMovingPart,
  onHoverObject,
}: SceneObjectsLayerProps) {
  const invalidate = useThree((s) => s.invalidate);
  const layerGroupRef = useRef<THREE.Group | null>(null);

  const mood = useMemo(
    () => getLightingMood(doc.lighting.preset, doc.lighting.groups),
    [doc.lighting.preset, doc.lighting.groups],
  );
  const shadowDecalTex = useMemo(() => softShadowDecalTexture(), []);

  const warningObjectIds = useMemo(() => {
    const ids = new Set<string>();
    for (const w of fitWarnings) {
      for (const id of w.objectIds) {
        ids.add(id);
      }
    }
    return ids;
  }, [fitWarnings]);

  const visibleObjects = useMemo(
    () => Object.values(doc.objects).filter((obj) => obj.visible),
    [doc.objects],
  );

  // Automatic O(1) PBR material enricher: binds paired bumpMap + roughnessMap and calibrates
  // physical envMapIntensity across every furniture mesh, cabinet, lamp, textile, and metal.
  useLayoutEffect(() => {
    const root = layerGroupRef.current;
    if (!root) return;
    let mutated = false;

    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!(m instanceof THREE.MeshStandardMaterial)) continue;
        let dirty = false;

        if (m.map && !m.bumpMap) {
          const paired = resolvePairedPbrForTexture(m.map);
          if (paired) {
            m.bumpMap = paired.bumpMap;
            m.bumpScale = paired.bumpScale;
            if (!m.roughnessMap) {
              m.roughnessMap = paired.roughnessMap;
            }
            dirty = true;
          }
        }

        // Calibrate HDRI IBL reflection strength per physical material class (skip custom high-spec glass/mirrors)
        if (!m.userData.pbrEnvCalibrated) {
          if (m.envMapIntensity === 1) {
            if (m.metalness >= 0.65) {
              m.envMapIntensity = 1.38;
            } else if (m.roughness <= 0.34) {
              m.envMapIntensity = 1.12;
            } else if (m.roughness >= 0.76) {
              m.envMapIntensity = 0.48;
            } else {
              m.envMapIntensity = 0.85;
            }
          }
          m.userData.pbrEnvCalibrated = true;
        }

        if (dirty) {
          m.needsUpdate = true;
          mutated = true;
        }
      }
    });

    if (mutated) {
      invalidate();
    }
  }, [doc, visibleObjects, invalidate]);

  const polyOpeningPlacements = useMemo<Map<string, OpeningPolygonPlacement> | null>(() => {
    if (!doc.room.customPolygon || doc.room.customPolygon.length < 3) return null;
    return resolveOpeningPolygonPlacements(
      doc.room.openings,
      doc.room.customPolygon,
      doc.room.dimsM,
    );
  }, [doc.room.customPolygon, doc.room.openings, doc.room.dimsM]);

  return (
    <group ref={layerGroupRef} name="scene_objects_layer">
      {/* Architectural Door, Window & Archway Openings (aligned to real drawn polygon walls!) */}
      {doc.room.openings.map((opening) => (
        <RoomOpeningMesh
          key={opening.id}
          opening={opening}
          roomDims={doc.room.dimsM}
          polygonPlacement={polyOpeningPlacements?.get(opening.id)}
          mood={mood}
          lightingPreset={doc.lighting.preset}
        />
      ))}

      {/* All Visible Scene Objects */}
      {visibleObjects.map((obj): ReactNode => {
        const cat = CATALOG_BY_ID.get(obj.catalogId);
        const isSelected = selectedObjectId === obj.id;
        const isHovered = hoveredObjectId === obj.id;
        const hasWarning = warningObjectIds.has(obj.id);

        return (
          <group key={obj.id}>
            <group
              name={`obj__${obj.id}`}
              position={obj.transform.position}
              rotation={[0, obj.transform.rotationY, 0]}
              scale={obj.transform.scale}
              onClick={(e) => {
                e.stopPropagation();
                // Allow gentle finger travel on mobile touch taps while ignoring camera orbit drags
                if (e.delta > 11) return;
                onSelectObject?.(obj.id);
                invalidate();
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onToggleMovingPart?.(obj.id);
                invalidate();
              }}
              onPointerOver={(e) => {
                e.stopPropagation();
                onHoverObject?.(obj);
              }}
              onPointerMove={(e) => {
                e.stopPropagation();
                onHoverObject?.(obj);
              }}
              onPointerOut={(e) => {
                e.stopPropagation();
                onHoverObject?.(null, obj.id);
              }}
            >
              {/* Dual-stage grounded architectural contact-shadow decals (ambient skirt + tight core) */}
              {obj.anchor === "floor" &&
                obj.category !== "rug" &&
                shadowDecalTex && (
                  <>
                    <mesh
                      position={[0, 0.004, 0]}
                      rotation={[-Math.PI / 2, 0, 0]}
                      scale={[obj.dimsM.w * 1.18, obj.dimsM.d * 1.18, 1]}
                      raycast={() => null}
                    >
                      <primitive object={SHADOW_DECAL_GEO} attach="geometry" />
                      <meshBasicMaterial
                        map={shadowDecalTex}
                        transparent
                        opacity={0.56}
                        depthWrite={false}
                      />
                    </mesh>
                    {obj.dimsM.w * obj.dimsM.d >= 0.35 && (
                      <mesh
                        position={[0, 0.005, 0]}
                        rotation={[-Math.PI / 2, 0, 0]}
                        scale={[obj.dimsM.w * 0.9, obj.dimsM.d * 0.9, 1]}
                        raycast={() => null}
                      >
                        <primitive object={SHADOW_DECAL_GEO} attach="geometry" />
                        <meshBasicMaterial
                          map={shadowDecalTex}
                          transparent
                          opacity={0.34}
                          depthWrite={false}
                        />
                      </mesh>
                    )}
                  </>
                )}

              <CatalogObjectSilhouette
                obj={obj}
                cat={cat}
                doc={doc}
                isSelected={isSelected}
                isHovered={isHovered}
                hasWarning={hasWarning}
              />
            </group>

            {/* Selection / Warning Floor Footprint Halo (rotate drag knob removed — precision Move & Size in Inspector) */}
            <FootprintHalo
              obj={obj}
              isSelected={isSelected}
              isDragging={false}
              hasWarning={hasWarning}
              isDragInvalid={false}
              showRotateHandle={false}
            />
          </group>
        );
      })}
    </group>
  );
}
