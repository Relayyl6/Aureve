import type { SceneObject } from "./schema";
import { getObjectWorldBox } from "./spatial";

export const WALL_SNAP_THRESHOLD_M = 0.12;
export const GRID_SNAP_M = 0.05;
export const EDGE_ALIGN_THRESHOLD_M = 0.09;
export const DRAG_LIFT_M = 0.02;
export const ROTATE_SNAP_DEG = 15;

export type RoomDims = {
  widthM: number;
  depthM: number;
  heightM: number;
};

export type WallSide = "north" | "south" | "east" | "west";

export type DragPlacementResult = {
  position: [number, number, number];
  rotationY: number;
  isValid: boolean;
  snappedWall: WallSide | null;
  nearestWallDistanceM: number;
  wallDistanceLabel: string;
};

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function normalizeAngleRad(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function snapRotationRad(rawRad: number, freeRotate = false): number {
  const normalized = normalizeAngleRad(rawRad);
  if (freeRotate) return round3(normalized);
  const stepRad = (ROTATE_SNAP_DEG * Math.PI) / 180;
  return round3(normalizeAngleRad(Math.round(normalized / stepRad) * stepRad));
}

export function getWallFaceOutRotation(wall: WallSide): number {
  switch (wall) {
    case "north":
      return 0;
    case "south":
      return Math.PI;
    case "west":
      return Math.PI / 2;
    case "east":
      return -Math.PI / 2;
  }
}

export function formatWallDistanceLabel(distanceM: number, snappedWall: WallSide | null): string {
  if (snappedWall !== null || distanceM < 0.05) {
    return "Flush with wall";
  }
  if (distanceM < 1) {
    return `${Math.round(distanceM * 100)} cm from wall`;
  }
  return `${distanceM.toFixed(1)} m from wall`;
}

function getEffectiveHalfExtents(
  obj: SceneObject,
  rotationY: number,
): { halfX: number; halfZ: number } {
  const [sx, , sz] = obj.transform.scale;
  const w = obj.dimsM.w * sx;
  const d = obj.dimsM.d * sz;
  const cos = Math.abs(Math.cos(rotationY));
  const sin = Math.abs(Math.sin(rotationY));
  return {
    halfX: (w * cos + d * sin) / 2,
    halfZ: (w * sin + d * cos) / 2,
  };
}

function isFloorSolid(obj: SceneObject): boolean {
  return (
    obj.visible &&
    obj.anchor === "floor" &&
    obj.category !== "rug" &&
    obj.category !== "floor" &&
    obj.category !== "decor"
  );
}

function boxesOverlap2D(
  a: { minX: number; maxX: number; minZ: number; maxZ: number },
  b: { minX: number; maxX: number; minZ: number; maxZ: number },
  margin = -0.04,
): boolean {
  return (
    a.minX < b.maxX + margin &&
    a.maxX > b.minX - margin &&
    a.minZ < b.maxZ + margin &&
    a.maxZ > b.minZ - margin
  );
}

/**
 * Pure placement solver for direct 3D dragging:
 * - Supports floor, wall/window, and ceiling anchors.
 * - Snaps to 5 cm grid (unless `freeMove`), flush to walls within 12 cm,
 *   and aligns edges with nearby pieces within 9 cm.
 * - Automatically rotates wall/window items to face into the room when snapped to a wall.
 * - Validates room bounds & solid-furniture collisions (never silently allows invalid overlaps).
 */
export function computeDragPlacement(params: {
  obj: SceneObject;
  rawPos: [number, number, number];
  roomDims: RoomDims;
  otherObjects: SceneObject[];
  freeMove?: boolean;
  rotationY?: number;
}): DragPlacementResult {
  const { obj, rawPos, roomDims, otherObjects, freeMove = false } = params;
  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;
  let rotY = params.rotationY ?? obj.transform.rotationY;

  let x = rawPos[0];
  let y = rawPos[1];
  let z = rawPos[2];
  let snappedWall: WallSide | null = null;

  if (obj.anchor === "wall" || obj.anchor === "window") {
    const distNorth = Math.abs(z - -halfD);
    const distSouth = Math.abs(z - halfD);
    const distWest = Math.abs(x - -halfW);
    const distEast = Math.abs(x - halfW);

    const minDist = Math.min(distNorth, distSouth, distWest, distEast);
    if (minDist === distNorth) snappedWall = "north";
    else if (minDist === distSouth) snappedWall = "south";
    else if (minDist === distWest) snappedWall = "west";
    else snappedWall = "east";

    rotY = getWallFaceOutRotation(snappedWall);
    const wallInset = Math.min(0.32, Math.max(0.02, (obj.dimsM.d * obj.transform.scale[2]) / 2 + 0.015));
    const halfSpan = (obj.dimsM.w * obj.transform.scale[0]) / 2 + 0.06;

    if (!freeMove) {
      x = Math.round(x / GRID_SNAP_M) * GRID_SNAP_M;
      y = Math.round(y / GRID_SNAP_M) * GRID_SNAP_M;
      z = Math.round(z / GRID_SNAP_M) * GRID_SNAP_M;
    }

    if (snappedWall === "north") {
      z = -halfD + wallInset;
      x = Math.max(-halfW + halfSpan, Math.min(halfW - halfSpan, x));
    } else if (snappedWall === "south") {
      z = halfD - wallInset;
      x = Math.max(-halfW + halfSpan, Math.min(halfW - halfSpan, x));
    } else if (snappedWall === "west") {
      x = -halfW + wallInset;
      z = Math.max(-halfD + halfSpan, Math.min(halfD - halfSpan, z));
    } else {
      x = halfW - wallInset;
      z = Math.max(-halfD + halfSpan, Math.min(halfD - halfSpan, z));
    }

    y = Math.max(0.2, Math.min(roomDims.heightM - 0.25, y));

    const outOfRoom =
      Math.abs(rawPos[0]) > halfW + 0.35 ||
      Math.abs(rawPos[2]) > halfD + 0.35 ||
      rawPos[1] < 0.05 ||
      rawPos[1] > roomDims.heightM;

    return {
      position: [round3(x), round3(y), round3(z)],
      rotationY: round3(rotY),
      isValid: !outOfRoom,
      snappedWall,
      nearestWallDistanceM: 0,
      wallDistanceLabel: "Flush with wall",
    };
  }

  // Floor / tabletop / ceiling objects
  const { halfX, halfZ } = getEffectiveHalfExtents(obj, rotY);
  const minX = -halfW + halfX + 0.03;
  const maxX = halfW - halfX - 0.03;
  const minZ = -halfD + halfZ + 0.03;
  const maxZ = halfD - halfZ - 0.03;

  const rawOutOfBounds =
    rawPos[0] < minX - 0.22 ||
    rawPos[0] > maxX + 0.22 ||
    rawPos[2] < minZ - 0.22 ||
    rawPos[2] > maxZ + 0.22;

  if (!freeMove) {
    x = Math.round(x / GRID_SNAP_M) * GRID_SNAP_M;
    z = Math.round(z / GRID_SNAP_M) * GRID_SNAP_M;
  }

  // Clamp inside room walls
  x = minX <= maxX ? Math.max(minX, Math.min(maxX, x)) : 0;
  z = minZ <= maxZ ? Math.max(minZ, Math.min(maxZ, z)) : 0;

  // Gentle snap flush to walls within 12 cm (when not holding Alt)
  if (!freeMove) {
    if (Math.abs(x - minX) <= WALL_SNAP_THRESHOLD_M) {
      x = minX;
      snappedWall = "west";
    } else if (Math.abs(x - maxX) <= WALL_SNAP_THRESHOLD_M) {
      x = maxX;
      snappedWall = "east";
    }
    if (Math.abs(z - minZ) <= WALL_SNAP_THRESHOLD_M) {
      z = minZ;
      snappedWall = "north";
    } else if (Math.abs(z - maxZ) <= WALL_SNAP_THRESHOLD_M) {
      z = maxZ;
      snappedWall = "south";
    }

    // Gentle edge alignment with other floor objects (only along axes not snapped to a wall)
    if (obj.anchor === "floor") {
      const solidNeighbors = otherObjects.filter(
        (other) => other.id !== obj.id && isFloorSolid(other),
      );
      let bestDx = EDGE_ALIGN_THRESHOLD_M + 0.001;
      let snapX: number | null = null;
      let bestDz = EDGE_ALIGN_THRESHOLD_M + 0.001;
      let snapZ: number | null = null;

      for (const other of solidNeighbors) {
        const ob = getObjectWorldBox(other);
        const candidatesX = [ob.minX + halfX, ob.maxX - halfX, other.transform.position[0]];
        for (const cx of candidatesX) {
          const d = Math.abs(x - cx);
          if (d < bestDx && cx >= minX && cx <= maxX) {
            bestDx = d;
            snapX = cx;
          }
        }
        const candidatesZ = [ob.minZ + halfZ, ob.maxZ - halfZ, other.transform.position[2]];
        for (const cz of candidatesZ) {
          const d = Math.abs(z - cz);
          if (d < bestDz && cz >= minZ && cz <= maxZ) {
            bestDz = d;
            snapZ = cz;
          }
        }
      }

      if (snapX !== null && snappedWall !== "west" && snappedWall !== "east") x = snapX;
      if (snapZ !== null && snappedWall !== "north" && snappedWall !== "south") z = snapZ;
    }
  }

  if (obj.anchor === "ceiling") {
    y = roomDims.heightM;
  } else if (obj.anchor === "floor") {
    y = obj.category === "rug" ? 0.01 : 0;
  } else {
    y = Math.max(0.15, Math.min(roomDims.heightM - 0.15, y));
  }

  // Collision check for solid floor furniture
  let collides = false;
  if (isFloorSolid(obj)) {
    const candidateBox = {
      minX: x - halfX,
      maxX: x + halfX,
      minZ: z - halfZ,
      maxZ: z + halfZ,
    };
    for (const other of otherObjects) {
      if (other.id === obj.id || !isFloorSolid(other)) continue;
      if (boxesOverlap2D(candidateBox, getObjectWorldBox(other), -0.05)) {
        collides = true;
        break;
      }
    }
  }

  const distWest = Math.max(0, x - minX);
  const distEast = Math.max(0, maxX - x);
  const distNorth = Math.max(0, z - minZ);
  const distSouth = Math.max(0, maxZ - z);
  const nearestWallDistanceM = round3(Math.min(distWest, distEast, distNorth, distSouth));

  return {
    position: [round3(x), round3(y), round3(z)],
    rotationY: round3(rotY),
    isValid: !rawOutOfBounds && !collides,
    snappedWall,
    nearestWallDistanceM,
    wallDistanceLabel: formatWallDistanceLabel(nearestWallDistanceM, snappedWall),
  };
}

export function resolveDragReleaseTransform(params: {
  currentPos: [number, number, number];
  currentRotY: number;
  lastValidPos: [number, number, number];
  lastValidRotY: number;
  isValid: boolean;
}): { position: [number, number, number]; rotationY: number; snappedBack: boolean } {
  if (params.isValid) {
    return {
      position: params.currentPos,
      rotationY: params.currentRotY,
      snappedBack: false,
    };
  }
  return {
    position: params.lastValidPos,
    rotationY: params.lastValidRotY,
    snappedBack: true,
  };
}
