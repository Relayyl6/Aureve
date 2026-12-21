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

/**
 * Runs a non-blocking gentle architectural fit check across the entire SceneDocument.
 */
export function runSpatialFitCheck(doc: SceneDocument): SpatialWarning[] {
  const warnings: SpatialWarning[] = [];
  const { widthM, depthM, heightM } = doc.room.dimsM;
  const halfW = widthM / 2;
  const halfD = depthM / 2;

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
    if (
      box.minX < -halfW - 0.08 ||
      box.maxX > halfW + 0.08 ||
      box.minZ < -halfD - 0.08 ||
      box.maxZ > halfD + 0.08
    ) {
      warnings.push({
        code: "OUT_OF_BOUNDS",
        severity: "warning",
        objectIds: [obj.id],
        message: `${obj.label} extends outside the room walls — try nudging it inward or reducing its width.`,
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

  // 2. Door & window obstruction checks
  for (const opening of doc.room.openings) {
    const clearBox = getOpeningClearanceBox(opening, doc.room.dimsM);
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
