import type { RoomOpening, SceneDocument, SceneObject } from "./schema";

export type SpatialWarningCode =
  | "OUT_OF_BOUNDS"
  | "OBJECT_OVERLAP"
  | "DOOR_BLOCKED"
  | "WINDOW_BLOCKED"
  | "NARROW_WALKWAY"
  | "BEDSIDE_TIGHT"
  | "SOFA_TABLE_GAP"
  | "LOW_HEAD_CLEARANCE"
  | "DRAWER_CLEARANCE";

export type SpatialWarning = {
  code: SpatialWarningCode;
  severity: "info" | "warning";
  objectIds: string[];
  message: string;
};

/**
 * Adjustable architectural ergonomics & spatial-intelligence defaults (Upgrade Brief §12).
 */
export const SPATIAL_DEFAULTS = {
  minWalkwayM: 0.75,
  idealWalkwayM: 0.9,
  minBedsideM: 0.6,
  sofaTableMinM: 0.35,
  sofaTableMaxM: 0.55,
  minHeadClearanceM: 2.1,
  wallSnapThresholdM: 0.14,
  gridSnapM: 0.05,
} as const;

type Box2D = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY: number;
  maxY: number;
};

/**
 * Computes world-space axis-aligned bounding box for a placed object, accounting for rotationY & scale.
 */
export function getObjectWorldBox(obj: SceneObject): Box2D {
  const [px, py, pz] = obj.transform.position;
  const [sx, sy, sz] = obj.transform.scale;
  const w = obj.dimsM.w * sx;
  const d = obj.dimsM.d * sz;
  const h = obj.dimsM.h * sy;

  const cos = Math.abs(Math.cos(obj.transform.rotationY));
  const sin = Math.abs(Math.sin(obj.transform.rotationY));
  const halfX = (w * cos + d * sin) / 2;
  const halfZ = (w * sin + d * cos) / 2;

  return {
    minX: px - halfX,
    maxX: px + halfX,
    minZ: pz - halfZ,
    maxZ: pz + halfZ,
    minY: py,
    maxY: py + h,
  };
}

function boxesOverlap2D(a: Box2D, b: Box2D, margin = -0.02): boolean {
  return (
    a.minX < b.maxX + margin &&
    a.maxX > b.minX - margin &&
    a.minZ < b.maxZ + margin &&
    a.maxZ > b.minZ - margin
  );
}

function edgeDistance2D(a: Box2D, b: Box2D): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
}

function getOpeningClearanceBox(
  opening: RoomOpening,
  dims: { widthM: number; depthM: number },
): Box2D {
  const halfW = dims.widthM / 2;
  const halfD = dims.depthM / 2;
  const depth = opening.kind === "door" ? Math.max(0.8, opening.swingDepthM) : 0.45;
  const halfSpan = opening.widthM / 2;

  if (opening.wall === "north") {
    return {
      minX: opening.offsetM - halfSpan,
      maxX: opening.offsetM + halfSpan,
      minZ: -halfD,
      maxZ: -halfD + depth,
      minY: opening.sillHeightM,
      maxY: opening.sillHeightM + opening.heightM,
    };
  }
  if (opening.wall === "south") {
    return {
      minX: opening.offsetM - halfSpan,
      maxX: opening.offsetM + halfSpan,
      minZ: halfD - depth,
      maxZ: halfD,
      minY: opening.sillHeightM,
      maxY: opening.sillHeightM + opening.heightM,
    };
  }
  if (opening.wall === "east") {
    return {
      minX: halfW - depth,
      maxX: halfW,
      minZ: opening.offsetM - halfSpan,
      maxZ: opening.offsetM + halfSpan,
      minY: opening.sillHeightM,
      maxY: opening.sillHeightM + opening.heightM,
    };
  }
  return {
    minX: -halfW,
    maxX: -halfW + depth,
    minZ: opening.offsetM - halfSpan,
    maxZ: opening.offsetM + halfSpan,
    minY: opening.sillHeightM,
    maxY: opening.sillHeightM + opening.heightM,
  };
}

type PolyPoint = { xM: number; zM: number };

/**
 * Standard ray-casting point-in-polygon check for any simple room footprint (convex or concave L/notched shapes).
 */
export function isPointInPolygon(x: number, z: number, poly: readonly PolyPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i]!.xM;
    const zi = poly[i]!.zM;
    const xj = poly[j]!.xM;
    const zj = poly[j]!.zM;
    const intersects = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

function closestPointOnEdge(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): { x: number; z: number; dist: number; nx: number; nz: number } {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  const t = lenSq > 1e-10 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq)) : 0;
  const cx = ax + dx * t;
  const cz = az + dz * t;
  const len = Math.sqrt(Math.max(1e-10, lenSq));
  return {
    x: cx,
    z: cz,
    dist: Math.hypot(px - cx, pz - cz),
    nx: -dz / len,
    nz: dx / len,
  };
}

function polygonSignedArea(poly: readonly PolyPoint[]): number {
  let sum = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    sum += a.xM * b.zM - b.xM * a.zM;
  }
  return sum;
}

function minDistanceToPolygonEdge(x: number, z: number, poly: readonly PolyPoint[]): number {
  let minD = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const d = closestPointOnEdge(x, z, a.xM, a.zM, b.xM, b.zM).dist;
    if (d < minD) minD = d;
  }
  return minD;
}

/**
 * Exact 2D segment-vs-AABB intersection check (Liang-Barsky slab method).
 * Prevents ANY concave polygon wall edge or sharp corner from poking through an object's middle!
 */
function segmentIntersectsRect2D(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = bx - ax;
  const dz = bz - az;

  const clip = (p: number, q: number): boolean => {
    if (Math.abs(p) < 1e-12) return q >= 0;
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };

  return (
    clip(-dx, ax - minX) &&
    clip(dx, maxX - ax) &&
    clip(-dz, az - minZ) &&
    clip(dz, maxZ - az)
  );
}

/**
 * Computes extra visual overhang padding (e.g. curtain rods, drapery pleats, window trim)
 * so rendered meshes never clip adjacent walls even at their widest trim edge.
 */
function getVisualEdgePadding(obj: SceneObject): { padW: number; padD: number } {
  if (obj.category === "curtain" || obj.category === "window") {
    return { padW: 0.18, padD: 0.08 };
  }
  if (obj.category === "tv" || obj.category === "media-console" || obj.category === "art" || obj.category === "mirror") {
    return { padW: 0.08, padD: 0.04 };
  }
  if (obj.category === "plant") {
    return { padW: 0.12, padD: 0.12 };
  }
  return { padW: 0.04, padD: 0.04 };
}

function isFootprintInsidePolygon(
  cx: number,
  cz: number,
  halfX: number,
  halfZ: number,
  poly: readonly PolyPoint[],
  margin = 0.03,
  tol = 0,
): boolean {
  const samplePts: ReadonlyArray<[number, number]> = [
    [cx, cz],
    [cx - halfX, cz - halfZ],
    [cx + halfX, cz - halfZ],
    [cx + halfX, cz + halfZ],
    [cx - halfX, cz + halfZ],
    [cx, cz - halfZ],
    [cx, cz + halfZ],
    [cx - halfX, cz],
    [cx + halfX, cz],
  ];
  for (const [sx, sz] of samplePts) {
    if (!isPointInPolygon(sx, sz, poly)) {
      if (tol <= 0 || minDistanceToPolygonEdge(sx, sz, poly) > tol) {
        return false;
      }
    } else if (margin > 0 && minDistanceToPolygonEdge(sx, sz, poly) < margin) {
      return false;
    }
  }

  // Exact edge-vs-box check: ensures NO concave notch wall or sharp corner enters the object!
  if (tol <= 0) {
    const minX = cx - halfX - margin * 0.5;
    const maxX = cx + halfX + margin * 0.5;
    const minZ = cz - halfZ - margin * 0.5;
    const maxZ = cz + halfZ + margin * 0.5;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      if (segmentIntersectsRect2D(a.xM, a.zM, b.xM, b.zM, minX, maxX, minZ, maxZ)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Checks whether an oriented wall-mounted rectangle (mounted along edge `edgeIdx` with inward normal `(nx, nz)`)
 * stays strictly inside `poly` and clear of EVERY other wall edge `j !== edgeIdx`.
 */
function isOrientedWallBoxClear(
  cx: number,
  cz: number,
  tx: number,
  tz: number,
  nx: number,
  nz: number,
  halfSpan: number,
  depth: number,
  poly: readonly PolyPoint[],
  edgeIdx: number,
  cornerClearance = 0.08,
): boolean {
  const hs = halfSpan + cornerClearance;
  const frontDepth = depth + 0.04;
  // 4 corners in world space (back slightly inside front face of edge, front protruding into room)
  const c1x = cx - tx * hs + nx * 0.02;
  const c1z = cz - tz * hs + nz * 0.02;
  const c2x = cx + tx * hs + nx * 0.02;
  const c2z = cz + tz * hs + nz * 0.02;
  const c3x = cx + tx * hs + nx * frontDepth;
  const c3z = cz + tz * hs + nz * frontDepth;
  const c4x = cx - tx * hs + nx * frontDepth;
  const c4z = cz - tz * hs + nz * frontDepth;

  // All front/center points must sit inside the room polygon
  const mustBeInside: ReadonlyArray<[number, number]> = [
    [(c3x + c4x) / 2, (c3z + c4z) / 2],
    [c3x, c3z],
    [c4x, c4z],
    [cx + nx * 0.04, cz + nz * 0.04],
  ];
  for (const [px, pz] of mustBeInside) {
    if (!isPointInPolygon(px, pz, poly)) return false;
  }

  // Test oriented box AABB envelope against every other wall segment (plus exact edge-distance check)
  const minX = Math.min(c1x, c2x, c3x, c4x);
  const maxX = Math.max(c1x, c2x, c3x, c4x);
  const minZ = Math.min(c1z, c2z, c3z, c4z);
  const maxZ = Math.max(c1z, c2z, c3z, c4z);

  for (let j = 0; j < poly.length; j++) {
    if (j === edgeIdx) continue;
    const a = poly[j]!;
    const b = poly[(j + 1) % poly.length]!;
    // Check if the other wall segment comes closer than 4cm to either side edge or front corners
    const checks: ReadonlyArray<[number, number]> = [
      [c3x, c3z],
      [c4x, c4z],
      [c1x, c1z],
      [c2x, c2z],
    ];
    for (const [px, pz] of checks) {
      if (closestPointOnEdge(px, pz, a.xM, a.zM, b.xM, b.zM).dist < 0.035) {
        return false;
      }
    }
    if (segmentIntersectsRect2D(a.xM, a.zM, b.xM, b.zM, minX, maxX, minZ, maxZ)) {
      return false;
    }
  }
  return true;
}

function getPolygonBounds(poly: readonly PolyPoint[]) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const p of poly) {
    if (p.xM < minX) minX = p.xM;
    if (p.xM > maxX) maxX = p.xM;
    if (p.zM < minZ) minZ = p.zM;
    if (p.zM > maxZ) maxZ = p.zM;
  }
  return { minX, maxX, minZ, maxZ };
}

/**
 * Finds the closest valid (x, z) strictly inside a custom polygon room footprint such that the
 * object's entire rotated footprint stays inside all walls (including concave L-shape / notched cutouts).
 */
export function clampFootprintInsidePolygon(
  rawX: number,
  rawZ: number,
  halfX: number,
  halfZ: number,
  poly: readonly PolyPoint[],
  margin = 0.03,
): { x: number; z: number } {
  if (poly.length < 3) return { x: rawX, z: rawZ };
  if (isFootprintInsidePolygon(rawX, rawZ, halfX, halfZ, poly, margin)) {
    return { x: rawX, z: rawZ };
  }

  const pb = getPolygonBounds(poly);
  const signed = polygonSignedArea(poly);

  let bestX = rawX;
  let bestZ = rawZ;
  let bestDistSq = Infinity;

  // 1. Fast candidate check along inward normals of every wall edge
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const edge = closestPointOnEdge(rawX, rawZ, a.xM, a.zM, b.xM, b.zM);
    const inX = signed >= 0 ? edge.nx : -edge.nx;
    const inZ = signed >= 0 ? edge.nz : -edge.nz;
    const push = Math.abs(inX) * halfX + Math.abs(inZ) * halfZ + margin + 0.01;
    const cx = edge.x + inX * push;
    const cz = edge.z + inZ * push;
    if (isFootprintInsidePolygon(cx, cz, halfX, halfZ, poly, margin)) {
      const dSq = (cx - rawX) ** 2 + (cz - rawZ) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestX = cx;
        bestZ = cz;
      }
    }
  }
  if (Number.isFinite(bestDistSq)) {
    return { x: bestX, z: bestZ };
  }

  // 2. Deterministic interior grid search (handles tight concave corners reliably)
  const step = Math.max(0.18, Math.min(0.28, Math.min(pb.maxX - pb.minX, pb.maxZ - pb.minZ) / 18));
  let deepestX = (pb.minX + pb.maxX) / 2;
  let deepestZ = (pb.minZ + pb.maxZ) / 2;
  let deepestClearance = -Infinity;

  for (let gx = pb.minX + margin; gx <= pb.maxX - margin; gx += step) {
    for (let gz = pb.minZ + margin; gz <= pb.maxZ - margin; gz += step) {
      if (!isPointInPolygon(gx, gz, poly)) continue;
      const clearance = minDistanceToPolygonEdge(gx, gz, poly);
      if (clearance > deepestClearance) {
        deepestClearance = clearance;
        deepestX = gx;
        deepestZ = gz;
      }
      if (isFootprintInsidePolygon(gx, gz, halfX, halfZ, poly, margin)) {
        const dSq = (gx - rawX) ** 2 + (gz - rawZ) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestX = gx;
          bestZ = gz;
        }
      }
    }
  }

  if (Number.isFinite(bestDistSq)) {
    return { x: bestX, z: bestZ };
  }

  // 3. Fallback for oversized objects: pole of inaccessibility (deepest interior point)
  return { x: deepestX, z: deepestZ };
}

/**
 * Snaps a wall-anchored or window-anchored object cleanly onto a clear interior span of a real
 * drawn wall edge (strictly clearing concave return walls, corner joints & rod/trim overhangs).
 * Auto-scales gently only when NO wall in an arbitrarily tiny random room can hold its full width.
 */
export function snapWallObjectToPolygon(
  obj: SceneObject,
  rawPos: [number, number, number],
  poly: readonly PolyPoint[],
  roomHeightM: number,
  preferredEdgeIdx?: number,
): { position: [number, number, number]; rotationY: number; edgeIdx: number; widthScale: number } {
  const signed = polygonSignedArea(poly);
  const { padW, padD } = getVisualEdgePadding(obj);
  const baseW = obj.dimsM.w * obj.transform.scale[0];
  const baseD = obj.dimsM.d * obj.transform.scale[2];

  const tryFitAtScale = (widthScale: number) => {
    const effHalfSpan = (baseW * widthScale) / 2 + padW;
    const effDepth = baseD + padD;
    const wallInset = Math.min(0.32, Math.max(0.025, baseD / 2 + 0.02));

    let bestDist = Infinity;
    let bestResult: {
      position: [number, number, number];
      rotationY: number;
      edgeIdx: number;
      widthScale: number;
    } | null = null;

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      const dx = b.xM - a.xM;
      const dz = b.zM - a.zM;
      const len = Math.hypot(dx, dz);
      if (len < effHalfSpan * 2 + 0.14) continue;

      const tx = dx / len;
      const tz = dz / len;
      const nx = signed >= 0 ? -tz : tz;
      const nz = signed >= 0 ? tx : -tx;

      const projT = ((rawPos[0] - a.xM) * dx + (rawPos[2] - a.zM) * dz) / (len * len);
      const minT = (effHalfSpan + 0.08) / len;
      const maxT = 1 - minT;
      if (minT > maxT) continue;

      // Sample preferred clamped point + shifted interior candidates along this wall edge
      const clampedT = Math.max(minT, Math.min(maxT, projT));
      const candidates: number[] = [clampedT, 0.5];
      for (let step = 0; step <= 10; step++) {
        candidates.push(minT + ((maxT - minT) * step) / 10);
      }

      for (const t of candidates) {
        const ex = a.xM + dx * t;
        const ez = a.zM + dz * t;
        if (
          !isOrientedWallBoxClear(
            ex,
            ez,
            tx,
            tz,
            nx,
            nz,
            effHalfSpan,
            effDepth,
            poly,
            i,
            0.05,
          )
        ) {
          continue;
        }
        const dist =
          Math.hypot(rawPos[0] - ex, rawPos[2] - ez) -
          (preferredEdgeIdx === i ? 1.8 : 0);
        if (dist < bestDist) {
          bestDist = dist;
          const y = Math.max(0.2, Math.min(roomHeightM - 0.25, rawPos[1]));
          bestResult = {
            position: [
              Math.round((ex + nx * wallInset) * 1000) / 1000,
              Math.round(y * 1000) / 1000,
              Math.round((ez + nz * wallInset) * 1000) / 1000,
            ],
            rotationY: Math.atan2(nx, nz),
            edgeIdx: i,
            widthScale,
          };
        }
      }
    }
    return bestResult;
  };

  for (const scaleTry of [1.0, 0.88, 0.76, 0.64, 0.52, 0.42]) {
    const found = tryFitAtScale(scaleTry);
    if (found) return found;
  }

  // Last-resort fallback for ultra-short random walls: center on the longest edge cleanly
  let longestIdx = 0;
  let longestLen = -1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const l = Math.hypot(b.xM - a.xM, b.zM - a.zM);
    if (l > longestLen) {
      longestLen = l;
      longestIdx = i;
    }
  }
  const a = poly[longestIdx]!;
  const b = poly[(longestIdx + 1) % poly.length]!;
  const dx = b.xM - a.xM;
  const dz = b.zM - a.zM;
  const len = Math.max(0.1, Math.hypot(dx, dz));
  const nx = signed >= 0 ? -dz / len : dz / len;
  const nz = signed >= 0 ? dx / len : -dx / len;
  const fitScale = Math.max(0.35, Math.min(1, (len - 0.2) / Math.max(0.4, baseW)));
  const wallInset = Math.min(0.32, Math.max(0.025, baseD / 2 + 0.02));
  return {
    position: [
      Math.round(((a.xM + b.xM) / 2 + nx * wallInset) * 1000) / 1000,
      Math.round(Math.max(0.2, Math.min(roomHeightM - 0.25, rawPos[1])) * 1000) / 1000,
      Math.round(((a.zM + b.zM) / 2 + nz * wallInset) * 1000) / 1000,
    ],
    rotationY: Math.atan2(nx, nz),
    edgeIdx: longestIdx,
    widthScale: fitScale,
  };
}

function isWindowTreatmentObject(obj: SceneObject): boolean {
  const cat = obj.category.toLowerCase();
  const id = obj.catalogId.toLowerCase();
  const lbl = obj.label.toLowerCase();
  return (
    cat === "curtain" ||
    cat === "blinds" ||
    id.includes("curtain") ||
    id.includes("blind") ||
    id.includes("drap") ||
    id.includes("shade") ||
    lbl.includes("curtain") ||
    lbl.includes("blind") ||
    lbl.includes("drap") ||
    lbl.includes("shade")
  );
}

export type OpeningPolygonPlacement = {
  openingId: string;
  edgeIdx: number;
  xM: number;
  zM: number;
  nx: number;
  nz: number;
  rotY: number;
  sCenter: number;
  fitWidthM: number;
};

/**
 * Deterministically maps every architectural opening (door / window / archway) onto a clear,
 * non-overlapping real wall edge of `customPolygon`, shared identically by the 3D `RoomOpeningMesh`,
 * the wall-interval bin-packer, and window-treatment pairing so blinds/curtains NEVER sit behind
 * or detached from windows on ANY randomly drawn room!
 */
export function resolveOpeningPolygonPlacements(
  openings: readonly RoomOpening[],
  poly: readonly PolyPoint[],
  roomDims: { widthM: number; depthM: number },
): Map<string, OpeningPolygonPlacement> {
  const result = new Map<string, OpeningPolygonPlacement>();
  if (poly.length < 3 || openings.length === 0) return result;

  const signed = polygonSignedArea(poly);
  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;
  const edges = poly.map((a, i) => {
    const b = poly[(i + 1) % poly.length]!;
    const dx = b.xM - a.xM;
    const dz = b.zM - a.zM;
    const len = Math.hypot(dx, dz);
    const tx = len > 1e-6 ? dx / len : 1;
    const tz = len > 1e-6 ? dz / len : 0;
    const nx = signed >= 0 ? -tz : tz;
    const nz = signed >= 0 ? tx : -tx;
    return { i, a, b, dx, dz, len, tx, tz, nx, nz };
  });

  const reservedByEdge = new Map<number, Array<{ sStart: number; sEnd: number }>>();

  // Place windows first (preferring longer unobstructed daylight walls), then doors/archways
  const ordered = [...openings].sort((a, b) => {
    const rank = (o: RoomOpening) => (o.kind === "window" ? 0 : o.kind === "door" ? 1 : 2);
    return rank(a) - rank(b) || b.widthM - a.widthM;
  });

  for (const op of ordered) {
    // Original rectangular anchor center + inward normal direction
    let origX = 0;
    let origZ = 0;
    let origNx = 0;
    let origNz = 1;
    if (op.wall === "north") {
      origX = op.offsetM;
      origZ = -halfD;
      origNx = 0;
      origNz = 1;
    } else if (op.wall === "south") {
      origX = op.offsetM;
      origZ = halfD;
      origNx = 0;
      origNz = -1;
    } else if (op.wall === "east") {
      origX = halfW;
      origZ = op.offsetM;
      origNx = -1;
      origNz = 0;
    } else {
      origX = -halfW;
      origZ = op.offsetM;
      origNx = 1;
      origNz = 0;
    }

    let bestCost = Infinity;
    let best: OpeningPolygonPlacement | null = null;

    for (const widthScale of [1.0, 0.85, 0.72, 0.58]) {
      const w = Math.max(0.55, op.widthM * widthScale);
      const halfSpan = w / 2;
      const cornerMargin = 0.14;

      for (const em of edges) {
        if (em.len < w + cornerMargin * 2) continue;
        const minS = halfSpan + cornerMargin;
        const maxS = em.len - halfSpan - cornerMargin;
        const projS = ((origX - em.a.xM) * em.dx + (origZ - em.a.zM) * em.dz) / em.len;
        const candidates = [em.len / 2, Math.max(minS, Math.min(maxS, projS))];
        const used = reservedByEdge.get(em.i) ?? [];

        for (const sCenter of candidates) {
          const sStart = sCenter - halfSpan;
          const sEnd = sCenter + halfSpan;
          if (used.some((u) => sStart < u.sEnd + 0.18 && sEnd > u.sStart - 0.18)) continue;

          const ex = em.a.xM + em.tx * sCenter;
          const ez = em.a.zM + em.tz * sCenter;
          if (
            !isOrientedWallBoxClear(
              ex,
              ez,
              em.tx,
              em.tz,
              em.nx,
              em.nz,
              halfSpan,
              0.14,
              poly,
              em.i,
              0.04,
            )
          ) {
            continue;
          }

          const normalAlign = em.nx * origNx + em.nz * origNz;
          const distCost = Math.hypot(ex - origX, ez - origZ) * 0.45;
          const dirPenalty = (1 - normalAlign) * 1.4;
          const crowdPenalty = used.length * 2.2;
          const totalCost = distCost + dirPenalty + crowdPenalty;

          if (totalCost < bestCost) {
            bestCost = totalCost;
            best = {
              openingId: op.id,
              edgeIdx: em.i,
              xM: Math.round((ex + em.nx * 0.016) * 1000) / 1000,
              zM: Math.round((ez + em.nz * 0.016) * 1000) / 1000,
              nx: em.nx,
              nz: em.nz,
              rotY: Math.atan2(em.nx, em.nz),
              sCenter,
              fitWidthM: Math.round(w * 1000) / 1000,
            };
          }
        }
      }
      if (best) break;
    }

    if (!best) {
      // Fallback on longest edge cleanly centered
      const longest = [...edges].sort((a, b) => b.len - a.len)[0]!;
      const fitW = Math.max(0.5, Math.min(op.widthM, longest.len - 0.24));
      best = {
        openingId: op.id,
        edgeIdx: longest.i,
        xM: Math.round(((longest.a.xM + longest.b.xM) / 2 + longest.nx * 0.016) * 1000) / 1000,
        zM: Math.round(((longest.a.zM + longest.b.zM) / 2 + longest.nz * 0.016) * 1000) / 1000,
        nx: longest.nx,
        nz: longest.nz,
        rotY: Math.atan2(longest.nx, longest.nz),
        sCenter: longest.len / 2,
        fitWidthM: Math.round(fitW * 1000) / 1000,
      };
    }

    result.set(op.id, best);
    const list = reservedByEdge.get(best.edgeIdx) ?? [];
    list.push({
      sStart: best.sCenter - best.fitWidthM / 2,
      sEnd: best.sCenter + best.fitWidthM / 2,
    });
    reservedByEdge.set(best.edgeIdx, list);
  }

  return result;
}

/**
 * Full polygon-aware room layout reconciler invoked whenever a client applies ANY arbitrary/random
 * drawn room shape. Keeps TV + media console paired cleanly on the feature wall, keeps curtains &
 * windows clear of return walls, prevents plants/chairs from getting swallowed behind walls or
 * overlapping each other, and gracefully auto-scales oversized pieces if a drawn pocket is narrow.
 */
export function reconcileRoomObjectsToPolygon(
  doc: SceneDocument,
  poly: readonly PolyPoint[],
  ratioX: number,
  ratioZ: number,
): void {
  if (poly.length < 3) return;
  const { heightM } = doc.room.dimsM;
  const pb = getPolygonBounds(poly);

  // Identify feature wall edge (same north-most long edge score as Stage.tsx AdaptiveRoomShell)
  let featureEdgeIdx = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!;
    const b = poly[(i + 1) % poly.length]!;
    const len = Math.hypot(b.xM - a.xM, b.zM - a.zM);
    if (len < 0.2) continue;
    const midZ = (a.zM + b.zM) / 2;
    const score = -midZ * 2 + len * 0.4;
    if (score > bestScore) {
      bestScore = score;
      featureEdgeIdx = i;
    }
  }

  const allObjs = Object.values(doc.objects).filter(
    (o) =>
      o.visible &&
      o.category !== "floor" &&
      o.category !== "wall" &&
      o.category !== "ceiling",
  );

  // 1. Smart Wall Interval Bin-Packer: zero overlap between ANY wall/window pieces,
  // strongly prefers bare/empty walls so art naturally distributes across wide open walls!
  type WallSlot = { sStart: number; sEnd: number; yMin: number; yMax: number; objId: string };
  const wallSlots = new Map<number, WallSlot[]>();
  const signed = polygonSignedArea(poly);

  const wallEdgeCount = poly.length;
  const edgeMeta = Array.from({ length: wallEdgeCount }, (_, i) => {
    const a = poly[i]!;
    const b = poly[(i + 1) % wallEdgeCount]!;
    const dx = b.xM - a.xM;
    const dz = b.zM - a.zM;
    const len = Math.hypot(dx, dz);
    const tx = len > 1e-6 ? dx / len : 1;
    const tz = len > 1e-6 ? dz / len : 0;
    const nx = signed >= 0 ? -tz : tz;
    const nz = signed >= 0 ? tx : -tx;
    return { i, a, b, dx, dz, len, tx, tz, nx, nz };
  });

  const wallObjs = allObjs
    .filter((o) => o.anchor === "wall" || o.anchor === "window")
    .sort((a, b) => {
      const rank = (o: SceneObject) =>
        o.category === "window"
          ? 0
          : o.category === "curtain"
            ? 1
            : o.category === "tv"
              ? 2
              : o.category === "art" || o.category === "mirror"
                ? 3
                : 4;
      const diff = rank(a) - rank(b);
      if (diff !== 0) return diff;
      // Place wider pieces first within the same priority class (classic First-Fit Decreasing!)
      return b.dimsM.w * b.transform.scale[0] - a.dimsM.w * a.transform.scale[0];
    });

  const WALL_GAP_M = 0.2;
  const hasIntervalConflict = (
    edgeIdx: number,
    sStart: number,
    sEnd: number,
    yMin: number,
    yMax: number,
    gap = WALL_GAP_M,
  ): boolean => {
    const existing = wallSlots.get(edgeIdx);
    if (!existing || existing.length === 0) return false;
    for (const slot of existing) {
      const overlapS = sStart < slot.sEnd + gap && sEnd > slot.sStart - gap;
      const overlapY = yMin < slot.yMax + 0.08 && yMax > slot.yMin - 0.08;
      if (overlapS && overlapY) return true;
    }
    return false;
  };

  const reserveSlot = (
    edgeIdx: number,
    sStart: number,
    sEnd: number,
    yMin: number,
    yMax: number,
    objId: string,
  ) => {
    const list = wallSlots.get(edgeIdx) ?? [];
    list.push({ sStart, sEnd, yMin, yMax, objId });
    wallSlots.set(edgeIdx, list);
  };

  let tvEdgePos: { position: [number, number, number]; rotationY: number; edgeIdx: number } | null =
    null;

  // 1a. Reserve all architectural doors & windows FIRST using the exact shared placement solver
  // so 3D RoomOpeningMesh, blinds/curtains, and wall art agree to the exact millimetre!
  const openingPlacements = resolveOpeningPolygonPlacements(
    doc.room.openings,
    poly,
    doc.room.dimsM,
  );
  const windowPlacements: Array<{ opening: RoomOpening; placement: OpeningPolygonPlacement }> = [];
  for (const op of doc.room.openings) {
    const pl = openingPlacements.get(op.id);
    if (!pl) continue;
    reserveSlot(
      pl.edgeIdx,
      pl.sCenter - pl.fitWidthM / 2 - 0.08,
      pl.sCenter + pl.fitWidthM / 2 + 0.08,
      0,
      heightM,
      op.id,
    );
    if (op.kind === "window") {
      windowPlacements.push({ opening: op, placement: pl });
    }
  }
  const isSameDims = Math.abs(ratioX - 1) < 0.005 && Math.abs(ratioZ - 1) < 0.005;

  for (const obj of wallObjs) {
    const [ox, oy, oz] = obj.transform.position;
    const rawTargetX = ox * ratioX;
    const rawTargetZ = oz * ratioZ;
    const { padW, padD } = getVisualEdgePadding(obj);
    const baseW = obj.dimsM.w * obj.transform.scale[0];
    const baseD = obj.dimsM.d * obj.transform.scale[2];
    const objH = obj.dimsM.h * obj.transform.scale[1];
    const isWindowTreat = isWindowTreatmentObject(obj);
    const isBlind =
      obj.category === "blinds" ||
      obj.catalogId.toLowerCase().includes("blind") ||
      obj.label.toLowerCase().includes("blind") ||
      obj.label.toLowerCase().includes("shade");
    const yMin = isWindowTreat || obj.category === "window" ? 0 : Math.max(0.1, oy - objH / 2);
    const yMax = isWindowTreat || obj.category === "window" ? heightM : Math.min(heightM, oy + objH / 2);

    // Pair ALL curtains, drapery, sheers & roller blinds strictly IN FRONT of their nearest real window opening!
    // Window glass sits at +0.028m, bronze frame at +0.074m, protruding sill reaches +0.1445m,
    // and curtain voile sits at local -0.046m -> placing curtains at >= 0.195m clears both cleanly.
    if (isWindowTreat && windowPlacements.length > 0) {
      let nearestWindow = windowPlacements[0]!;
      let bestWinDist = Infinity;
      for (const candidate of windowPlacements) {
        const d = Math.hypot(
          rawTargetX - candidate.placement.xM,
          rawTargetZ - candidate.placement.zM,
        );
        if (d < bestWinDist) {
          bestWinDist = d;
          nearestWindow = candidate;
        }
      }
      const { opening: winOp, placement: wp } = nearestWindow;
      const em = edgeMeta[wp.edgeIdx]!;
      const ex = em.a.xM + em.tx * wp.sCenter;
      const ez = em.a.zM + em.tz * wp.sCenter;
      const forwardInset = isBlind
        ? Math.max(0.155, 0.14 + baseD / 2)
        : Math.max(0.195, 0.155 + baseD / 2);
      const nextY = isBlind
        ? Math.round(winOp.sillHeightM * 1000) / 1000
        : 0;
      obj.transform.position = [
        Math.round((ex + em.nx * forwardInset) * 1000) / 1000,
        nextY,
        Math.round((ez + em.nz * forwardInset) * 1000) / 1000,
      ];
      obj.transform.rotationY = wp.rotY;

      // Match window width & blind height gracefully when a narrow drawn wall scaled the window down
      const targetW = isBlind ? wp.fitWidthM + 0.04 : wp.fitWidthM + 0.2;
      const sx = Math.round(Math.max(0.4, Math.min(1.6, targetW / Math.max(0.3, obj.dimsM.w))) * 1000) / 1000;
      const sy = isBlind
        ? Math.round(Math.max(0.45, Math.min(1.4, (winOp.heightM + 0.06) / Math.max(0.3, obj.dimsM.h))) * 1000) / 1000
        : obj.transform.scale[1];
      obj.transform.scale = [sx, sy, obj.transform.scale[2]];
      continue;
    }

    // On repeated identical resize_room calls, keep already-valid wall objects untouched to prevent shrink drift
    if (isSameDims) {
      let keptExisting = false;
      const curHalf = baseW / 2 + padW;
      const curDepth = baseD + padD;
      for (const em of edgeMeta) {
        const projS = ((ox - em.a.xM) * em.dx + (oz - em.a.zM) * em.dz) / Math.max(1e-6, em.len);
        if (projS < curHalf + 0.05 || projS > em.len - curHalf - 0.05) continue;
        const ex = em.a.xM + em.tx * projS;
        const ez = em.a.zM + em.tz * projS;
        const wallDist = Math.abs((ox - ex) * em.nx + (oz - ez) * em.nz);
        if (wallDist > 0.36) continue;
        if (hasIntervalConflict(em.i, projS - curHalf, projS + curHalf, yMin, yMax, 0.08)) continue;
        if (!isOrientedWallBoxClear(ex, ez, em.tx, em.tz, em.nx, em.nz, curHalf, curDepth, poly, em.i, 0.03)) {
          continue;
        }
        reserveSlot(em.i, projS - curHalf, projS + curHalf, yMin, yMax, obj.id);
        if (obj.category === "tv") {
          tvEdgePos = {
            position: obj.transform.position,
            rotationY: obj.transform.rotationY,
            edgeIdx: em.i,
          };
        }
        keptExisting = true;
        break;
      }
      if (keptExisting) continue;
    }

    let placed = false;

    for (const scaleTry of [1.0, 0.94, 0.88, 0.82, 0.76, 0.68, 0.6, 0.52, 0.45]) {
      const effHalf = (baseW * scaleTry) / 2 + padW;
      const effDepth = baseD + padD;
      const wallInset = Math.min(0.32, Math.max(0.025, baseD / 2 + 0.02));

      let bestCost = Infinity;
      let bestPick: {
        edgeIdx: number;
        sCenter: number;
        ex: number;
        ez: number;
        nx: number;
        nz: number;
      } | null = null;

      for (const em of edgeMeta) {
        if (em.len < effHalf * 2 + 0.16) continue;
        const minS = effHalf + 0.08;
        const maxS = em.len - effHalf - 0.08;
        if (minS > maxS) continue;

        const occupiedCount = (wallSlots.get(em.i) ?? []).length;
        const projS = ((rawTargetX - em.a.xM) * em.dx + (rawTargetZ - em.a.zM) * em.dz) / em.len;
        const clampedS = Math.max(minS, Math.min(maxS, projS));

        const candidates: number[] = [em.len / 2, clampedS];
        for (let k = 0; k <= 12; k++) {
          candidates.push(minS + ((maxS - minS) * k) / 12);
        }

        for (const sCenter of candidates) {
          const sStart = sCenter - effHalf;
          const sEnd = sCenter + effHalf;
          if (hasIntervalConflict(em.i, sStart, sEnd, yMin, yMax)) continue;

          const ex = em.a.xM + em.tx * sCenter;
          const ez = em.a.zM + em.tz * sCenter;
          if (
            !isOrientedWallBoxClear(
              ex,
              ez,
              em.tx,
              em.tz,
              em.nx,
              em.nz,
              effHalf,
              effDepth,
              poly,
              em.i,
              0.05,
            )
          ) {
            continue;
          }

          // Aesthetic scoring: strongly favor empty bare walls for art/mirror, feature wall for TV,
          // nicely centered positions, and gentle closeness to original location.
          const proxCost = Math.hypot(rawTargetX - ex, rawTargetZ - ez) * 0.45;
          const centerCost = Math.abs(sCenter - em.len / 2) * 0.35;
          const crowdPenalty =
            obj.category === "art" || obj.category === "mirror"
              ? occupiedCount * 3.4
              : occupiedCount * 1.4;
          const featureBonus = obj.category === "tv" && em.i === featureEdgeIdx ? -3.0 : 0;
          const totalCost = proxCost + centerCost + crowdPenalty + featureBonus;

          if (totalCost < bestCost) {
            bestCost = totalCost;
            bestPick = { edgeIdx: em.i, sCenter, ex, ez, nx: em.nx, nz: em.nz };
          }
        }
      }

      if (bestPick) {
        obj.transform.position = [
          Math.round((bestPick.ex + bestPick.nx * wallInset) * 1000) / 1000,
          Math.round(Math.max(0.2, Math.min(heightM - 0.25, oy)) * 1000) / 1000,
          Math.round((bestPick.ez + bestPick.nz * wallInset) * 1000) / 1000,
        ];
        obj.transform.rotationY = Math.atan2(bestPick.nx, bestPick.nz);
        if (scaleTry < 0.999) {
          obj.transform.scale = [
            Math.round(obj.transform.scale[0] * scaleTry * 1000) / 1000,
            obj.transform.scale[1],
            obj.transform.scale[2],
          ];
        }
        reserveSlot(
          bestPick.edgeIdx,
          bestPick.sCenter - effHalf,
          bestPick.sCenter + effHalf,
          yMin,
          yMax,
          obj.id,
        );
        if (obj.category === "tv") {
          tvEdgePos = {
            position: obj.transform.position,
            rotationY: obj.transform.rotationY,
            edgeIdx: bestPick.edgeIdx,
          };
        }
        placed = true;
        break;
      }
    }

    if (!placed) {
      // Absolute last resort (extremely tiny room with fewer wall metres than total art width)
      const snapped = snapWallObjectToPolygon(
        obj,
        [rawTargetX, oy, rawTargetZ],
        poly,
        heightM,
        obj.category === "tv" ? featureEdgeIdx : undefined,
      );
      obj.transform.position = snapped.position;
      obj.transform.rotationY = snapped.rotationY;
      if (snapped.widthScale < 0.999) {
        obj.transform.scale = [
          Math.round(obj.transform.scale[0] * snapped.widthScale * 1000) / 1000,
          obj.transform.scale[1],
          obj.transform.scale[2],
        ];
      }
      if (obj.category === "tv") {
        tvEdgePos = snapped;
      }
    }
  }

  // 2. Place rugs strictly inside the polygon (allowed beneath floor furniture)
  for (const obj of allObjs) {
    if (obj.category !== "rug") continue;
    const [ox, , oz] = obj.transform.position;
    const cos = Math.abs(Math.cos(obj.transform.rotationY));
    const sin = Math.abs(Math.sin(obj.transform.rotationY));
    const halfX = (obj.dimsM.w * obj.transform.scale[0] * cos + obj.dimsM.d * obj.transform.scale[2] * sin) / 2;
    const halfZ = (obj.dimsM.w * obj.transform.scale[0] * sin + obj.dimsM.d * obj.transform.scale[2] * cos) / 2;
    const clamped = clampFootprintInsidePolygon(ox * ratioX, oz * ratioZ, halfX, halfZ, poly, 0.08);
    obj.transform.position = [
      Math.round(clamped.x * 1000) / 1000,
      0.01,
      Math.round(clamped.z * 1000) / 1000,
    ];
  }

  // 3. Place floor solid objects largest-first with strict polygon clearance + anti-overlap separation
  // Defer tabletop/supported decor (oy > 0.05) until parents move so lamps/vases ride on their table!
  const parentDeltas = new Map<string, { dx: number; dz: number }>();
  const floorSolids = allObjs
    .filter((o) => o.anchor === "floor" && o.category !== "rug" && !(o.category === "decor" && o.transform.position[1] > 0.05))
    .sort((a, b) => {
      const areaA = a.dimsM.w * a.transform.scale[0] * a.dimsM.d * a.transform.scale[2];
      const areaB = b.dimsM.w * b.transform.scale[0] * b.dimsM.d * b.transform.scale[2];
      return areaB - areaA;
    });

  const placedBoxes: Box2D[] = [];
  const step = Math.max(0.2, Math.min(0.3, Math.min(pb.maxX - pb.minX, pb.maxZ - pb.minZ) / 16));

  for (const obj of floorSolids) {
    const [ox, oy, oz] = obj.transform.position;
    let desiredX = ox * ratioX;
    let desiredZ = oz * ratioZ;

    // Pair media console directly underneath TV along the same feature wall edge!
    if (obj.category === "media-console" && tvEdgePos) {
      const nx = Math.sin(tvEdgePos.rotationY);
      const nz = Math.cos(tvEdgePos.rotationY);
      const inset = (obj.dimsM.d * obj.transform.scale[2]) / 2 + 0.025;
      desiredX = tvEdgePos.position[0] + nx * inset;
      desiredZ = tvEdgePos.position[2] + nz * inset;
      obj.transform.rotationY = tvEdgePos.rotationY;
    }

    const { padW, padD } = getVisualEdgePadding(obj);
    let fitted = false;

    // On repeated identical resize_room calls, keep already-valid floor solids in place (zero shrink drift)
    if (isSameDims) {
      const effW = obj.dimsM.w * obj.transform.scale[0];
      const effD = obj.dimsM.d * obj.transform.scale[2];
      const cos = Math.abs(Math.cos(obj.transform.rotationY));
      const sin = Math.abs(Math.sin(obj.transform.rotationY));
      const halfX = (effW * cos + effD * sin) / 2 + padW * 0.4;
      const halfZ = (effW * sin + effD * cos) / 2 + padD * 0.4;
      if (isFootprintInsidePolygon(ox, oz, halfX, halfZ, poly, 0.03)) {
        const curBox: Box2D = {
          minX: ox - halfX,
          maxX: ox + halfX,
          minZ: oz - halfZ,
          maxZ: oz + halfZ,
          minY: 0,
          maxY: obj.dimsM.h * obj.transform.scale[1],
        };
        if (
          obj.category === "decor" ||
          !placedBoxes.some((b) => boxesOverlap2D(curBox, b, -0.04))
        ) {
          parentDeltas.set(obj.id, { dx: 0, dz: 0 });
          if (obj.category !== "decor") placedBoxes.push(curBox);
          continue;
        }
      }
    }

    for (const sTry of [1.0, 0.94, 0.88, 0.82, 0.76, 0.68, 0.6, 0.52]) {
      const effW = obj.dimsM.w * obj.transform.scale[0] * sTry;
      const effD = obj.dimsM.d * obj.transform.scale[2] * sTry;
      const cos = Math.abs(Math.cos(obj.transform.rotationY));
      const sin = Math.abs(Math.sin(obj.transform.rotationY));
      const halfX = (effW * cos + effD * sin) / 2 + padW * 0.6;
      const halfZ = (effW * sin + effD * cos) / 2 + padD * 0.6;

      // First try exact desired point or nearest non-overlapping point
      const tryPoint = (cx: number, cz: number): boolean => {
        if (!isFootprintInsidePolygon(cx, cz, halfX, halfZ, poly, 0.05)) return false;
        const candidateBox: Box2D = {
          minX: cx - halfX,
          maxX: cx + halfX,
          minZ: cz - halfZ,
          maxZ: cz + halfZ,
          minY: 0,
          maxY: obj.dimsM.h * obj.transform.scale[1],
        };
        if (
          obj.category !== "decor" &&
          placedBoxes.some((b) => boxesOverlap2D(candidateBox, b, -0.02))
        ) {
          return false;
        }
        const nextX = Math.round(cx * 1000) / 1000;
        const nextZ = Math.round(cz * 1000) / 1000;
        parentDeltas.set(obj.id, { dx: nextX - ox, dz: nextZ - oz });
        obj.transform.position = [nextX, oy > 0.05 ? oy : 0, nextZ];
        if (sTry < 0.999) {
          obj.transform.scale = [
            Math.round(obj.transform.scale[0] * sTry * 1000) / 1000,
            obj.transform.scale[1],
            Math.round(obj.transform.scale[2] * sTry * 1000) / 1000,
          ];
        }
        if (obj.category !== "decor") placedBoxes.push(candidateBox);
        return true;
      };

      const direct = clampFootprintInsidePolygon(desiredX, desiredZ, halfX, halfZ, poly, 0.05);
      if (tryPoint(direct.x, direct.z)) {
        fitted = true;
        break;
      }

      // Scan entire polygon interior to find closest clear non-overlapping slot (never swallowed!)
      let bestX = 0;
      let bestZ = 0;
      let bestDistSq = Infinity;
      for (let gx = pb.minX + 0.08; gx <= pb.maxX - 0.08; gx += step) {
        for (let gz = pb.minZ + 0.08; gz <= pb.maxZ - 0.08; gz += step) {
          if (!isFootprintInsidePolygon(gx, gz, halfX, halfZ, poly, 0.05)) continue;
          const candidateBox: Box2D = {
            minX: gx - halfX,
            maxX: gx + halfX,
            minZ: gz - halfZ,
            maxZ: gz + halfZ,
            minY: 0,
            maxY: obj.dimsM.h * obj.transform.scale[1],
          };
          if (
            obj.category !== "decor" &&
            placedBoxes.some((b) => boxesOverlap2D(candidateBox, b, -0.02))
          ) {
            continue;
          }
          const dSq = (gx - desiredX) ** 2 + (gz - desiredZ) ** 2;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestX = gx;
            bestZ = gz;
          }
        }
      }

      if (Number.isFinite(bestDistSq) && tryPoint(bestX, bestZ)) {
        fitted = true;
        break;
      }
    }

    if (!fitted) {
      // Absolute last resort: deepest interior point inside polygon (still inside walls!)
      const fallback = clampFootprintInsidePolygon(
        desiredX,
        desiredZ,
        Math.min(0.25, (obj.dimsM.w * obj.transform.scale[0]) / 2),
        Math.min(0.25, (obj.dimsM.d * obj.transform.scale[2]) / 2),
        poly,
        0.04,
      );
      const nextX = Math.round(fallback.x * 1000) / 1000;
      const nextZ = Math.round(fallback.z * 1000) / 1000;
      parentDeltas.set(obj.id, { dx: nextX - ox, dz: nextZ - oz });
      obj.transform.position = [nextX, oy > 0.05 ? oy : 0, nextZ];
    }
  }

  // 3b. Move tabletop decor with its nearest moved console/table, clamped inside polygon
  for (const obj of allObjs) {
    if (!(obj.anchor === "floor" && obj.category === "decor" && obj.transform.position[1] > 0.05)) {
      continue;
    }
    const [ox, oy, oz] = obj.transform.position;
    let delta = { dx: ox * ratioX - ox, dz: oz * ratioZ - oz };
    let closestParentDist = 0.85;
    for (const parent of floorSolids) {
      const pd = parentDeltas.get(parent.id);
      if (!pd) continue;
      const pOldX = parent.transform.position[0] - pd.dx;
      const pOldZ = parent.transform.position[2] - pd.dz;
      const d = Math.hypot(ox - pOldX, oz - pOldZ);
      if (d < closestParentDist) {
        closestParentDist = d;
        delta = pd;
      }
    }
    const clamped = clampFootprintInsidePolygon(
      ox + delta.dx,
      oz + delta.dz,
      Math.max(0.08, (obj.dimsM.w * obj.transform.scale[0]) / 2),
      Math.max(0.08, (obj.dimsM.d * obj.transform.scale[2]) / 2),
      poly,
      0.06,
    );
    obj.transform.position = [
      Math.round(clamped.x * 1000) / 1000,
      oy,
      Math.round(clamped.z * 1000) / 1000,
    ];
  }

  // 4. Ceiling objects stay strictly inside polygon interior
  for (const obj of allObjs) {
    if (obj.anchor !== "ceiling") continue;
    const [ox, , oz] = obj.transform.position;
    const clamped = clampFootprintInsidePolygon(ox * ratioX, oz * ratioZ, 0.25, 0.25, poly, 0.12);
    obj.transform.position = [
      Math.round(clamped.x * 1000) / 1000,
      heightM,
      Math.round(clamped.z * 1000) / 1000,
    ];
  }
}

/**
 * Runs a non-blocking gentle architectural fit check across the entire SceneDocument.
 */
export function runSpatialFitCheck(doc: SceneDocument): SpatialWarning[] {
  const warnings: SpatialWarning[] = [];
  const { widthM, depthM, heightM } = doc.room.dimsM;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const poly = doc.room.customPolygon && doc.room.customPolygon.length >= 3
    ? doc.room.customPolygon
    : undefined;

  const visibleObjects = Object.values(doc.objects).filter((o) => o.visible);
  const floorSolids = visibleObjects.filter(
    (o) =>
      o.anchor === "floor" &&
      o.category !== "rug" &&
      o.category !== "floor" &&
      o.category !== "decor",
  );

  // 1. Room bounds & head clearance checks
  for (const obj of visibleObjects) {
    if (obj.category === "floor" || obj.category === "wall" || obj.category === "ceiling") {
      continue;
    }
    const box = getObjectWorldBox(obj);
    const outOfPoly = poly
      ? !isFootprintInsidePolygon(
          obj.transform.position[0],
          obj.transform.position[2],
          (box.maxX - box.minX) / 2,
          (box.maxZ - box.minZ) / 2,
          poly,
          0,
          0.08,
        )
      : false;
    if (
      outOfPoly ||
      box.minX < -halfW - 0.08 ||
      box.maxX > halfW + 0.08 ||
      box.minZ < -halfD - 0.08 ||
      box.maxZ > halfD + 0.08
    ) {
      warnings.push({
        code: "OUT_OF_BOUNDS",
        severity: "warning",
        objectIds: [obj.id],
        message: outOfPoly
          ? `${obj.label} extends outside your drawn room walls — try nudging it inward or reducing its width.`
          : `${obj.label} extends outside the room walls — try nudging it inward or reducing its width.`,
      });
    }

    if (
      (obj.category === "ac" || obj.category === "fan" || obj.category === "chandelier" || obj.category === "pendant") &&
      obj.anchor !== "floor"
    ) {
      const bottomY = obj.anchor === "ceiling" ? heightM - obj.dimsM.h * obj.transform.scale[1] : box.minY;
      if (bottomY < SPATIAL_DEFAULTS.minHeadClearanceM && obj.category !== "chandelier" && obj.category !== "pendant") {
        warnings.push({
          code: "LOW_HEAD_CLEARANCE",
          severity: "warning",
          objectIds: [obj.id],
          message: `${obj.label} sits below ${Math.round(SPATIAL_DEFAULTS.minHeadClearanceM * 100)} cm head clearance.`,
        });
      }
    }
  }

  // 2. Door & window obstruction checks (aligned to polygon wall placements when customPolygon active)
  const polyOpeningPlacements = poly
    ? resolveOpeningPolygonPlacements(doc.room.openings, poly, doc.room.dimsM)
    : null;
  for (const opening of doc.room.openings) {
    let clearBox: Box2D;
    const pl = polyOpeningPlacements?.get(opening.id);
    if (pl) {
      const depth = opening.kind === "door" ? Math.max(0.8, opening.swingDepthM) : 0.45;
      const halfSpan = pl.fitWidthM / 2;
      const tx = -pl.nz;
      const tz = pl.nx;
      const c1x = pl.xM - tx * halfSpan;
      const c1z = pl.zM - tz * halfSpan;
      const c2x = pl.xM + tx * halfSpan;
      const c2z = pl.zM + tz * halfSpan;
      const c3x = c2x + pl.nx * depth;
      const c3z = c2z + pl.nz * depth;
      const c4x = c1x + pl.nx * depth;
      const c4z = c1z + pl.nz * depth;
      clearBox = {
        minX: Math.min(c1x, c2x, c3x, c4x),
        maxX: Math.max(c1x, c2x, c3x, c4x),
        minZ: Math.min(c1z, c2z, c3z, c4z),
        maxZ: Math.max(c1z, c2z, c3z, c4z),
        minY: opening.sillHeightM,
        maxY: opening.sillHeightM + opening.heightM,
      };
    } else {
      clearBox = getOpeningClearanceBox(opening, doc.room.dimsM);
    }
    for (const obj of floorSolids) {
      const box = getObjectWorldBox(obj);
      if (!boxesOverlap2D(box, clearBox, -0.04)) continue;
      if (opening.kind === "door") {
        warnings.push({
          code: "DOOR_BLOCKED",
          severity: "warning",
          objectIds: [obj.id],
          message: `${obj.label} is in the door swing zone — leave ~${Math.round(opening.swingDepthM * 100)} cm clear.`,
        });
      } else if (opening.kind === "window" && box.maxY > opening.sillHeightM + 0.35) {
        warnings.push({
          code: "WINDOW_BLOCKED",
          severity: "info",
          objectIds: [obj.id],
          message: `${obj.label} partially blocks the window light.`,
        });
      }
    }
  }

  // 3. Pairwise floor-furniture overlap checks
  for (let i = 0; i < floorSolids.length; i++) {
    const a = floorSolids[i]!;
    const boxA = getObjectWorldBox(a);
    for (let j = i + 1; j < floorSolids.length; j++) {
      const b = floorSolids[j]!;
      const boxB = getObjectWorldBox(b);
      if (boxesOverlap2D(boxA, boxB, -0.05)) {
        warnings.push({
          code: "OBJECT_OVERLAP",
          severity: "warning",
          objectIds: [a.id, b.id],
          message: `${a.label} overlaps with ${b.label}.`,
        });
      }
    }
  }

  // 4. Sofa-to-coffee-table ergonomic gap (35–55 cm)
  const sofa = floorSolids.find((o) => o.category === "sofa");
  const coffee = floorSolids.find((o) => o.category === "coffee-table");
  if (sofa && coffee) {
    const gap = edgeDistance2D(getObjectWorldBox(sofa), getObjectWorldBox(coffee));
    if (gap > 0.01 && gap < SPATIAL_DEFAULTS.sofaTableMinM) {
      warnings.push({
        code: "SOFA_TABLE_GAP",
        severity: "info",
        objectIds: [sofa.id, coffee.id],
        message: `Tight legroom (${Math.round(gap * 100)} cm) between ${sofa.label} and ${coffee.label} — 40–45 cm feels best.`,
      });
    }
  }

  // 5. Bedside walkway check (>= 60 cm beside bed on at least one side)
  const bed = floorSolids.find((o) => o.category === "bed");
  if (bed) {
    const bedBox = getObjectWorldBox(bed);
    const leftGap = bedBox.minX - -halfW;
    const rightGap = halfW - bedBox.maxX;
    if (Math.max(leftGap, rightGap) < SPATIAL_DEFAULTS.minBedsideM) {
      warnings.push({
        code: "BEDSIDE_TIGHT",
        severity: "info",
        objectIds: [bed.id],
        message: `Less than 60 cm clearance beside ${bed.label} to walk in comfortably.`,
      });
    }
  }

  return warnings;
}

/**
 * Clamps and optionally snaps an object position inside room bounds and flush to nearby walls.
 */
export function snapPositionToRoomBounds(
  obj: SceneObject,
  rawPos: [number, number, number],
  roomDims: { widthM: number; depthM: number; heightM: number },
  snap = true,
  customPolygon?: readonly PolyPoint[],
): [number, number, number] {
  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;
  const cos = Math.abs(Math.cos(obj.transform.rotationY));
  const sin = Math.abs(Math.sin(obj.transform.rotationY));
  const halfX = ((obj.dimsM.w * obj.transform.scale[0]) * cos + (obj.dimsM.d * obj.transform.scale[2]) * sin) / 2;
  const halfZ = ((obj.dimsM.w * obj.transform.scale[0]) * sin + (obj.dimsM.d * obj.transform.scale[2]) * cos) / 2;

  let x = rawPos[0];
  let y = rawPos[1];
  let z = rawPos[2];

  if (snap) {
    const g = SPATIAL_DEFAULTS.gridSnapM;
    x = Math.round(x / g) * g;
    z = Math.round(z / g) * g;
  }

  const minX = -halfW + halfX + 0.03;
  const maxX = halfW - halfX - 0.03;
  const minZ = -halfD + halfZ + 0.03;
  const maxZ = halfD - halfZ - 0.03;

  x = minX <= maxX ? Math.max(minX, Math.min(maxX, x)) : 0;
  z = minZ <= maxZ ? Math.max(minZ, Math.min(maxZ, z)) : 0;

  if (snap) {
    if (Math.abs(x - minX) < SPATIAL_DEFAULTS.wallSnapThresholdM) x = minX;
    else if (Math.abs(x - maxX) < SPATIAL_DEFAULTS.wallSnapThresholdM) x = maxX;
    if (Math.abs(z - minZ) < SPATIAL_DEFAULTS.wallSnapThresholdM) z = minZ;
    else if (Math.abs(z - maxZ) < SPATIAL_DEFAULTS.wallSnapThresholdM) z = maxZ;
  }

  // Enforce exact drawn polygon wall boundaries (concave L-shape / notched rooms)
  if (customPolygon && customPolygon.length >= 3) {
    const clamped = clampFootprintInsidePolygon(x, z, halfX, halfZ, customPolygon, 0.03);
    x = clamped.x;
    z = clamped.z;
  }

  if (obj.anchor === "floor") {
    y = obj.category === "rug" ? 0.01 : 0;
  } else if (obj.anchor === "ceiling") {
    y = roomDims.heightM;
  } else {
    y = Math.max(0.15, Math.min(roomDims.heightM - 0.15, y));
  }

  return [
    Math.round(x * 1000) / 1000,
    Math.round(y * 1000) / 1000,
    Math.round(z * 1000) / 1000,
  ];
}
