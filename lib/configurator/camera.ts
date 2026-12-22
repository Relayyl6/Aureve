import { dur, ease } from "@/lib/motion/tokens";

export type Vec3Tuple = readonly [number, number, number];
export type AxisRange = readonly [min: number, max: number];

export type ViewpointPose = {
  position: Vec3Tuple;
  target: Vec3Tuple;
};

export type RoomCameraBounds = {
  targetX: AxisRange;
  targetY: AxisRange;
  targetZ: AxisRange;
  cameraX: AxisRange;
  cameraY: AxisRange;
  cameraZ: AxisRange;
  minDistance: number;
  maxDistance: number;
  minPolarAngle: number;
  maxPolarAngle: number;
};

export const cameraConfig = {
  moveMs: 800,
  viewpointGlideMs: 650,
  focusGlideMs: 480,
  focusBlendFactor: 0.45,
  ease: ease.inOutSine,
  pitchMinDeg: -40,
  pitchMaxDeg: 40,
  fovMinDeg: 40,
  fovMaxDeg: 75,
  fovPortraitDefault: 65,
  fovLandscapeDefault: 55,
  eyeHeightM: 1.5,
} as const;

export const DEFAULT_VIEWPOINT_POSE: ViewpointPose = {
  position: [0.22, 1.62, 2.35],
  target: [-0.08, 0.85, -0.55],
};

export const DEFAULT_ROOM_CAMERA_BOUNDS: RoomCameraBounds = {
  targetX: [-2.25, 2.25],
  targetY: [0.3, 2.05],
  targetZ: [-1.85, 1.45],
  cameraX: [-2.35, 2.35],
  cameraY: [0.55, 2.65],
  cameraZ: [-1.8, 2.62],
  minDistance: 1.5,
  maxDistance: 5.4,
  minPolarAngle: Math.PI * 0.14,
  maxPolarAngle: Math.PI * 0.49,
};

/**
 * Safe interior camera envelopes per room pack (in metres, aligned to each 5.6 × 4.4 × 3.0 m shell).
 * Every viewpoint pose and target lies strictly inside its room's bounds so clamping never fights glides.
 */
export const ROOM_CAMERA_BOUNDS: Record<string, RoomCameraBounds> = {
  "living-01": {
    targetX: [-2.25, 2.25],
    targetY: [0.3, 2.05],
    targetZ: [-1.85, 1.45],
    cameraX: [-2.35, 2.35],
    cameraY: [0.55, 2.65],
    cameraZ: [-1.8, 2.62],
    minDistance: 1.5,
    maxDistance: 5.4,
    minPolarAngle: Math.PI * 0.14,
    maxPolarAngle: Math.PI * 0.49,
  },
  "kitchen-01": {
    targetX: [-2.2, 2.2],
    targetY: [0.35, 2.1],
    targetZ: [-1.85, 1.35],
    cameraX: [-2.35, 2.35],
    cameraY: [0.6, 2.65],
    cameraZ: [-1.55, 2.62],
    minDistance: 1.5,
    maxDistance: 5.4,
    minPolarAngle: Math.PI * 0.14,
    maxPolarAngle: Math.PI * 0.49,
  },
  "bedroom-01": {
    targetX: [-2.2, 2.2],
    targetY: [0.3, 2.05],
    targetZ: [-1.85, 1.35],
    cameraX: [-2.35, 2.35],
    cameraY: [0.55, 2.65],
    cameraZ: [-1.75, 2.62],
    minDistance: 1.5,
    maxDistance: 5.4,
    minPolarAngle: Math.PI * 0.14,
    maxPolarAngle: Math.PI * 0.49,
  },
  "dining-01": {
    targetX: [-2.2, 2.2],
    targetY: [0.3, 2.05],
    targetZ: [-1.85, 1.4],
    cameraX: [-2.35, 2.35],
    cameraY: [0.55, 2.65],
    cameraZ: [-1.75, 2.62],
    minDistance: 1.5,
    maxDistance: 5.4,
    minPolarAngle: Math.PI * 0.14,
    maxPolarAngle: Math.PI * 0.49,
  },
};

/**
 * Architectural viewpoints for all 4 rooms, including additive viewpoints
 * (`vp_window`, `vp_corner`, `vp_wardrobe`) with safe fallback to `vp_hero`.
 */
export const ROOM_VIEWPOINTS: Record<string, Record<string, ViewpointPose>> = {
  "living-01": {
    vp_hero: { position: [0.22, 1.62, 2.35], target: [-0.08, 0.85, -0.55] },
    entry: { position: [0.22, 1.62, 2.35], target: [-0.08, 0.85, -0.55] },
    seating: { position: [1.5, 1.42, 1.65], target: [-0.25, 0.72, -0.65] },
    window: { position: [-1.15, 1.44, 0.85], target: [2.15, 1.32, 0.05] },
    vp_window: { position: [-1.15, 1.44, 0.85], target: [2.15, 1.32, 0.05] },
    media: { position: [-1.35, 1.45, 1.35], target: [2.1, 1.0, -0.2] },
    corner: { position: [0.95, 1.72, 1.15], target: [-0.85, 0.92, -0.75] },
    vp_corner: { position: [0.95, 1.72, 1.15], target: [-0.85, 0.92, -0.75] },
  },
  "kitchen-01": {
    vp_hero: { position: [0.35, 1.68, 2.42], target: [0, 0.95, -0.55] },
    vp_island: { position: [1.65, 1.42, 1.72], target: [-0.05, 0.86, 0.05] },
    vp_cabinetry: { position: [-1.15, 1.55, 1.55], target: [0.05, 1.18, -1.55] },
    vp_window: { position: [-1.1, 1.46, 0.82], target: [2.05, 1.38, 0.12] },
    vp_corner: { position: [0.92, 1.72, 1.12], target: [-0.65, 1.0, -0.75] },
  },
  "bedroom-01": {
    vp_hero: { position: [0.3, 1.62, 2.38], target: [-0.12, 0.9, -0.58] },
    vp_bed: { position: [1.38, 1.38, 1.58], target: [-0.2, 0.78, -0.92] },
    vp_corner: { position: [0.78, 1.58, 1.18], target: [-1.15, 0.85, -0.25] },
    vp_wardrobe: { position: [-1.25, 1.5, 1.35], target: [2.1, 1.25, -0.05] },
    vp_window: { position: [-1.08, 1.46, 0.85], target: [2.1, 1.32, 0.05] },
  },
  "dining-01": {
    vp_hero: { position: [0.32, 1.68, 2.42], target: [0, 0.88, -0.35] },
    vp_table: { position: [1.6, 1.38, 1.62], target: [0, 0.76, 0.08] },
    vp_credenza: { position: [-1.2, 1.48, 1.55], target: [0.1, 1.05, -1.65] },
    vp_window: { position: [-1.1, 1.46, 0.82], target: [2.1, 1.32, 0.05] },
    vp_corner: { position: [0.92, 1.72, 1.12], target: [-0.65, 0.95, -0.65] },
  },
};

export type OpeningCameraAnchor = {
  kind: "door" | "window" | "archway";
  wall: "north" | "south" | "east" | "west";
  offsetM: number;
  widthM: number;
  heightM: number;
  sillHeightM: number;
};

/**
 * Resolves a viewpoint pose dynamically against the active room's actual envelope
 * and architectural openings so `Window` always frames the real exterior window & drapes.
 */
export function resolveDynamicRoomViewpoint(
  roomId: string,
  viewpointId: string,
  roomDims?: { widthM: number; depthM: number; heightM: number },
  openings?: readonly OpeningCameraAnchor[],
): ViewpointPose {
  const staticPose = getViewpointPose(roomId, viewpointId);
  if (!roomDims) return staticPose;

  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;

  if (viewpointId === "corner" || viewpointId === "vp_corner") {
    // Frame an unobstructed diagonal overview well clear of any floor lamps or corner plants
    return {
      position: [
        Math.max(0.55, halfW * 0.36),
        Math.min(roomDims.heightM - 0.32, 1.74),
        Math.max(0.55, halfD * 0.42),
      ],
      target: [
        -Math.max(0.45, halfW * 0.38),
        Math.min(roomDims.heightM - 0.45, 0.95),
        -Math.max(0.45, halfD * 0.38),
      ],
    };
  }

  if (viewpointId === "window" || viewpointId === "vp_window") {
    const win = openings?.find((o) => o.kind === "window");
    if (win) {
      const midY = Math.max(1.15, Math.min(roomDims.heightM - 0.55, win.sillHeightM + win.heightM * 0.52));
      const camY = Math.min(roomDims.heightM - 0.35, Math.max(1.32, midY + 0.08));
      const standbyW = Math.max(1.1, Math.min(2.75, roomDims.widthM * 0.56));
      const standbyD = Math.max(1.1, Math.min(2.75, roomDims.depthM * 0.56));

      if (win.wall === "east") {
        return {
          position: [
            Math.max(-(halfW - 0.45), halfW - standbyW),
            camY,
            Math.max(-(halfD - 0.45), Math.min(halfD - 0.45, win.offsetM + 0.55)),
          ],
          target: [halfW - 0.12, midY, win.offsetM],
        };
      }
      if (win.wall === "west") {
        return {
          position: [
            Math.min(halfW - 0.45, -(halfW - standbyW)),
            camY,
            Math.max(-(halfD - 0.45), Math.min(halfD - 0.45, win.offsetM + 0.55)),
          ],
          target: [-(halfW - 0.12), midY, win.offsetM],
        };
      }
      if (win.wall === "north") {
        return {
          position: [
            Math.max(-(halfW - 0.45), Math.min(halfW - 0.45, win.offsetM - 0.55)),
            camY,
            Math.min(halfD - 0.45, -(halfD - standbyD)),
          ],
          target: [win.offsetM, midY, -(halfD - 0.12)],
        };
      }
      return {
        position: [
          Math.max(-(halfW - 0.45), Math.min(halfW - 0.45, win.offsetM + 0.55)),
          camY,
          Math.max(-(halfD - 0.45), halfD - standbyD),
        ],
        target: [win.offsetM, midY, halfD - 0.12],
      };
    }
  }

  // Scale generic fallback pose proportionally if custom room dims differ sharply from 5.6 × 4.4 m
  const scaleX = Math.max(0.6, Math.min(1.5, roomDims.widthM / 5.4));
  const scaleZ = Math.max(0.6, Math.min(1.5, roomDims.depthM / 4.2));
  return {
    position: [
      Math.max(-(halfW - 0.35), Math.min(halfW - 0.35, staticPose.position[0] * scaleX)),
      Math.min(roomDims.heightM - 0.25, staticPose.position[1]),
      Math.max(-(halfD - 0.35), Math.min(halfD - 0.35, staticPose.position[2] * scaleZ)),
    ],
    target: [
      Math.max(-(halfW - 0.25), Math.min(halfW - 0.25, staticPose.target[0] * scaleX)),
      Math.min(roomDims.heightM - 0.35, staticPose.target[1]),
      Math.max(-(halfD - 0.25), Math.min(halfD - 0.25, staticPose.target[2] * scaleZ)),
    ],
  };
}

/**
 * Resolves a viewpoint pose for any room, safely falling back to `vp_hero` if unknown.
 */
export function getViewpointPose(roomId: string, viewpointId: string): ViewpointPose {
  const byRoom = ROOM_VIEWPOINTS[roomId] ?? ROOM_VIEWPOINTS["living-01"];
  if (byRoom) {
    const exact = byRoom[viewpointId];
    if (exact) return exact;
    if (byRoom.vp_hero) return byRoom.vp_hero;
    const first = Object.values(byRoom)[0];
    if (first) return first;
  }
  return DEFAULT_VIEWPOINT_POSE;
}

/**
 * Resolves safe room camera and target clamp bounds for the given roomId.
 */
export function getRoomCameraBounds(roomId: string): RoomCameraBounds {
  return ROOM_CAMERA_BOUNDS[roomId] ?? DEFAULT_ROOM_CAMERA_BOUNDS;
}

/** InOutSine easing function for in-loop R3F camera interpolation. */
export function easeInOutSine(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return -(Math.cos(Math.PI * clamped) - 1) / 2;
}

export function clampPitch(deg: number): number {
  return Math.max(cameraConfig.pitchMinDeg, Math.min(cameraConfig.pitchMaxDeg, deg));
}

export function clampFov(deg: number): number {
  return Math.max(cameraConfig.fovMinDeg, Math.min(cameraConfig.fovMaxDeg, deg));
}

export function getViewpointFov(
  aspectRatio: number,
  fovPortrait: number = cameraConfig.fovPortraitDefault,
  fovLandscape: number = cameraConfig.fovLandscapeDefault,
): number {
  return aspectRatio < 1 ? clampFov(fovPortrait) : clampFov(fovLandscape);
}

/** Returns camera transition duration in ms (0 ms = instant cut under reduced motion). */
export function getCameraMoveDurationMs(reducedMotion: boolean): number {
  return reducedMotion ? 0 : cameraConfig.moveMs;
}

/** Returns smooth viewpoint glide duration (~650 ms, instant under reduced motion). */
export function getViewpointGlideDurationMs(reducedMotion: boolean): number {
  return reducedMotion ? 0 : cameraConfig.viewpointGlideMs;
}

/** Returns gentle focus-on-selection target glide duration (~480 ms, instant under reduced motion). */
export function getFocusGlideDurationMs(reducedMotion: boolean): number {
  return reducedMotion ? 0 : cameraConfig.focusGlideMs;
}

export function getLightingFadeDurationMs(reducedMotion: boolean): number {
  return reducedMotion ? Math.round(dur.xs * 1000) : 700;
}
