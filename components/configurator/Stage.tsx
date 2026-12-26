"use client";

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import { Compass, Footprints, GripVertical, RotateCcw, RotateCw, ZoomIn, ZoomOut } from "lucide-react";
import * as THREE from "three";
import type { DesignState, RoomPack } from "@/lib/configurator/schema";
import { getTierRenderProfile, type DeviceTier } from "@/lib/configurator/tier";
import { getRoomCameraBounds, getViewpointPose, type RoomCameraBounds } from "@/lib/configurator/camera";
import { MATERIALS_BY_ID, type SurfaceId } from "@/lib/scene/catalog";
import type { MaterialChoice, SceneDocument, SceneObject } from "@/lib/scene/schema";
import {
  clampFootprintInsidePolygon,
  isPointInPolygon,
  type SpatialWarning,
} from "@/lib/scene/spatial";
import {
  registerFullSweepCapturer,
  registerRoomSnapshotCapturer,
  registerSingleAngleCapturer,
  setCaptureProgress,
  type RoomSnapshot,
} from "@/lib/design-session";
import { getCachedVaultSnapshots } from "@/lib/snapshot-vault";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";
import {
  BRASS_HEX,
  GOLD_ACCENT_HEX,
  ceilingAoTexture,
  createAoPlaneGeometry,
  floorAoTexture,
  getHighlightState,
  getLightingMood,
  getProceduralPbrMaps,
  wallAoTexture,
  windowSunPoolTexture,
  type ProceduralTextureKind,
  type RoomTarget,
} from "@/components/configurator/rooms/ProceduralMaterials";
import { LivingRoomScene } from "@/components/configurator/rooms/LivingRoomScene";
import { KitchenScene } from "@/components/configurator/rooms/KitchenScene";
import { BedroomScene } from "@/components/configurator/rooms/BedroomScene";
import { DiningRoomScene } from "@/components/configurator/rooms/DiningRoomScene";
import { CameraRig, type CameraNavMode } from "@/components/configurator/stage/CameraRig";
import { SceneObjectsLayer } from "@/components/configurator/stage/SceneObjectsLayer";
import { StudioLights } from "@/components/configurator/stage/StudioLights";
import { PerfGuard } from "@/components/configurator/stage/PerfGuard";

export type StageProps = {
  room: RoomPack;
  state: DesignState;
  tier: Exclude<DeviceTier, "T3">;
  selectedTarget: RoomTarget | null;
  onContextLost: () => void;
  onSelectTarget: (target: RoomTarget) => void;
  onHoverTargetChange?: (target: RoomTarget | null) => void;
  onClearSelection?: () => void;
  onTierDrop?: (tier: "T2") => void;
  /** Unified v2 SceneDocument (renders adaptive shell + interactive draggable objects) */
  sceneDoc?: SceneDocument;
  /** Baseline architectural/template document used for Before/After edge slider comparison */
  baselineSceneDoc?: SceneDocument;
  fitWarnings?: SpatialWarning[];
  selectedObjectId?: string | null;
  readOnly?: boolean;
  onSelectObject?: (id: string) => void;
  onToggleMovingPart?: (id: string) => void;
  onBeginDrag?: (id: string) => void;
  onDragMove?: (id: string, pos: [number, number, number]) => void;
  onCommitDrag?: (
    finalPosition?: [number, number, number],
    finalRotationY?: number,
  ) => void;
  onCancelDrag?: () => void;
  onCommitRotate?: (id: string, rotationY: number) => void;
  /** Hides mobile touch camera capsule when a bottom sheet/drawer is open */
  hideNavigationHud?: boolean;
  /** Surface appearance tone matching global Ivory/Burgundy theme */
  isDark?: boolean;
};

const CANVAS_GL_CONFIG = {
  antialias: true,
  preserveDrawingBuffer: true,
  powerPreference: "high-performance" as const,
  toneMapping: THREE.ACESFilmicToneMapping,
  toneMappingExposure: 1.09,
  outputColorSpace: THREE.SRGBColorSpace,
};

const SNAPSHOT_WIDTH = 1280;
const SNAPSHOT_HEIGHT = 800;
const SNAPSHOT_QUALITY = 0.92;
const SWEEP_CHUNK_SIZE = 2;

type SweepCategory = NonNullable<RoomSnapshot["category"]>;

type SweepCameraPose = {
  viewpointId: string;
  label: string;
  category: SweepCategory;
  position: readonly [number, number, number];
  target: readonly [number, number, number];
  fov: number;
};

function clampVal(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function clampSweepPose(
  pose: SweepCameraPose,
  bounds: RoomCameraBounds,
  allowHighTarget = false,
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>,
): SweepCameraPose {
  let px = clampVal(pose.position[0], bounds.cameraX[0] + 0.08, bounds.cameraX[1] - 0.08);
  const py = clampVal(pose.position[1], bounds.cameraY[0] + 0.05, bounds.cameraY[1] - 0.05);
  let pz = clampVal(pose.position[2], bounds.cameraZ[0] + 0.08, bounds.cameraZ[1] - 0.08);

  let tx = clampVal(pose.target[0], bounds.targetX[0], bounds.targetX[1]);
  const ty = clampVal(pose.target[1], bounds.targetY[0], allowHighTarget ? 2.45 : bounds.targetY[1]);
  let tz = clampVal(pose.target[2], bounds.targetZ[0], bounds.targetZ[1]);

  if (customPolygon && customPolygon.length >= 3) {
    const clampedPos = clampFootprintInsidePolygon(px, pz, 0.06, 0.06, customPolygon, 0.24);
    px = clampedPos.x;
    pz = clampedPos.z;
    const clampedTarget = clampFootprintInsidePolygon(tx, tz, 0.04, 0.04, customPolygon, 0.12);
    tx = clampedTarget.x;
    tz = clampedTarget.z;
  }

  return {
    ...pose,
    position: [px, py, pz],
    target: [tx, ty, tz],
  };
}

function getSweepBounds(
  roomPackId: string,
  roomDims?: { widthM: number; depthM: number; heightM: number },
): RoomCameraBounds {
  if (!roomDims) return getRoomCameraBounds(roomPackId);
  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;
  return {
    targetX: [-Math.max(0.4, halfW - 0.35), Math.max(0.4, halfW - 0.35)],
    targetY: [0.25, Math.max(1.6, roomDims.heightM - 0.55)],
    targetZ: [-Math.max(0.4, halfD - 0.35), Math.max(0.4, halfD - 0.35)],
    cameraX: [-Math.max(0.5, halfW - 0.24), Math.max(0.5, halfW - 0.24)],
    cameraY: [0.5, Math.max(1.8, roomDims.heightM - 0.22)],
    cameraZ: [-Math.max(0.5, halfD - 0.24), Math.max(0.5, halfD - 0.24)],
    minDistance: 1.2,
    maxDistance: Math.max(5.4, Math.hypot(roomDims.widthM, roomDims.depthM) * 0.92),
    minPolarAngle: Math.PI * 0.14,
    maxPolarAngle: Math.PI * 0.49,
  };
}

/**
 * Deterministic 42-Camera Architectural Sweep Generator clamped strictly inside
 * the active room bounds (adapted to `sceneDoc.room.dimsM` when present) so every
 * angle sits cleanly inside the room walls:
 * - 6 Key Named Viewpoints (`category: "key"`)
 * - 16 Eye-Level 360° Orbit Views (`category: "orbit"`)
 * - 8 High Architectural Overviews (`category: "overview"`)
 * - 8 Material & Zone Detail Close-Ups (`category: "detail"`)
 * - 4 Low Dramatic Diagonal Angles (`category: "detail"`)
 */
function buildFullRoomSweepPoses(
  roomPack: RoomPack,
  roomDims?: { widthM: number; depthM: number; heightM: number },
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>,
): SweepCameraPose[] {
  const bounds = getSweepBounds(roomPack.id, roomDims);
  const poses: SweepCameraPose[] = [];
  const seenIds = new Set<string>();

  const minX = bounds.cameraX[0] + 0.16;
  const maxX = bounds.cameraX[1] - 0.16;
  const minZ = bounds.cameraZ[0] + 0.16;
  const maxZ = bounds.cameraZ[1] - 0.16;
  const cx = (bounds.cameraX[0] + bounds.cameraX[1]) / 2;
  const cz = (bounds.cameraZ[0] + bounds.cameraZ[1]) / 2;
  const highY = Math.min(2.38, bounds.cameraY[1] - 0.08);

  // 1. 6 Key Named Viewpoints (roomPack viewpoints up to 5 + elevated Overview Plan)
  const keyFallbackSpecs: Array<{
    id: string;
    label: string;
    position: readonly [number, number, number];
    target: readonly [number, number, number];
  }> = [
    { id: "key-entry", label: "Entry", position: [0.22, 1.62, 2.35], target: [-0.08, 0.85, -0.55] },
    { id: "key-seating", label: "Seating", position: [1.5, 1.42, 1.65], target: [-0.25, 0.72, -0.65] },
    { id: "key-window", label: "Window", position: [1.25, 1.48, 1.15], target: [-2.15, 1.25, -0.25] },
    { id: "key-media", label: "Media wall", position: [-1.35, 1.45, 1.35], target: [2.1, 1.0, -0.2] },
    { id: "key-corner", label: "Corner", position: [1.95, 1.62, 1.9], target: [-0.55, 0.95, -0.8] },
  ];

  for (const vp of roomPack.viewpoints) {
    if (seenIds.has(vp.id)) continue;
    seenIds.add(vp.id);
    const resolved = getViewpointPose(roomPack.id, vp.id);
    poses.push(
      clampSweepPose(
        {
          viewpointId: vp.id,
          label: vp.label,
          category: "key",
          position: resolved.position,
          target: resolved.target,
          fov: 54,
        },
        bounds,
        false,
        customPolygon,
      ),
    );
    if (poses.length >= 5) break;
  }

  for (const fallback of keyFallbackSpecs) {
    if (poses.length >= 5) break;
    if (seenIds.has(fallback.id)) continue;
    seenIds.add(fallback.id);
    poses.push(
      clampSweepPose(
        {
          viewpointId: fallback.id,
          label: fallback.label,
          category: "key",
          position: fallback.position,
          target: fallback.target,
          fov: 54,
        },
        bounds,
        false,
        customPolygon,
      ),
    );
  }

  poses.push(
    clampSweepPose(
      {
        viewpointId: "overview-plan",
        label: "Overview Plan",
        category: "key",
        position: [0.12, 2.52, maxZ - 0.08],
        target: [0, 0.68, -0.42],
        fov: 58,
      },
      bounds,
      false,
      customPolygon,
    ),
  );

  // 2. 16 Eye-Level 360° Orbit Views (every 22.5° around an interior ellipse at y = 1.48m)
  const orbitRx = (bounds.cameraX[1] - bounds.cameraX[0]) * 0.41;
  const orbitRz = (bounds.cameraZ[1] - bounds.cameraZ[0]) * 0.39;
  for (let i = 0; i < 16; i += 1) {
    const angle = (i * 22.5 * Math.PI) / 180;
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const num = String(i + 1).padStart(2, "0");
    poses.push(
      clampSweepPose(
        {
          viewpointId: `orbit-${num}`,
          label: `Orbit ${num}`,
          category: "orbit",
          position: [cx + sinA * orbitRx, 1.48, cz + cosA * orbitRz],
          target: [cx - sinA * 0.65, 1.0, cz - 0.35 - cosA * 0.55],
          fov: 56,
        },
        bounds,
        false,
        customPolygon,
      ),
    );
  }

  // 3. 8 High Architectural Overviews (4 high corners + 4 mid-wall high angles at y = 2.38m)
  const highOverviews: Array<{
    id: string;
    label: string;
    position: readonly [number, number, number];
    target: readonly [number, number, number];
  }> = [
    { id: "high-corner-ne", label: "High Corner NE", position: [maxX, highY, minZ], target: [-0.28, 0.72, 0.28] },
    { id: "high-corner-nw", label: "High Corner NW", position: [minX, highY, minZ], target: [0.28, 0.72, 0.28] },
    { id: "high-corner-se", label: "High Corner SE", position: [maxX, highY, maxZ], target: [-0.28, 0.72, -0.45] },
    { id: "high-corner-sw", label: "High Corner SW", position: [minX, highY, maxZ], target: [0.28, 0.72, -0.45] },
    { id: "high-wall-north", label: "North Wall High", position: [0, highY, minZ], target: [0, 0.78, 0.68] },
    { id: "high-wall-south", label: "South Wall High", position: [0, highY, maxZ], target: [0, 0.78, -0.68] },
    { id: "high-wall-east", label: "East Wall High", position: [maxX, highY, 0.2], target: [-0.95, 0.8, -0.18] },
    { id: "high-wall-west", label: "West Wall High", position: [minX, highY, 0.2], target: [0.95, 0.8, -0.18] },
  ];

  for (const high of highOverviews) {
    poses.push(
      clampSweepPose(
        {
          viewpointId: high.id,
          label: high.label,
          category: "overview",
          position: high.position,
          target: high.target,
          fov: 58,
        },
        bounds,
        false,
        customPolygon,
      ),
    );
  }

  // 4. 8 Material & Zone Detail Close-Ups
  const detailShots: Array<{
    id: string;
    label: string;
    position: readonly [number, number, number];
    target: readonly [number, number, number];
    fov: number;
    allowHighTarget?: boolean;
  }> = [
    {
      id: "detail-seating-zone",
      label: "Seating Zone Detail",
      position: [0.88, 1.18, 0.92],
      target: [-0.15, 0.74, -0.82],
      fov: 46,
    },
    {
      id: "detail-feature-wall",
      label: "Feature Wall Detail",
      position: [0.05, 1.5, 0.72],
      target: [0, 1.38, -1.78],
      fov: 46,
    },
    {
      id: "detail-table-rug",
      label: "Table & Rug Detail",
      position: [0.98, 1.1, 1.15],
      target: [-0.08, 0.36, -0.08],
      fov: 44,
    },
    {
      id: "detail-window-drapery",
      label: "Window & Drapery Detail",
      position: [-0.22, 1.48, 0.52],
      target: [-2.16, 1.32, -0.18],
      fov: 46,
    },
    {
      id: "detail-ceiling-lighting",
      label: "Ceiling & Lighting Detail",
      position: [0.22, 1.22, 1.65],
      target: [0, 2.35, -0.32],
      fov: 54,
      allowHighTarget: true,
    },
    {
      id: "detail-left-wall-art",
      label: "Left Wall & Art Detail",
      position: [0.32, 1.42, 0.22],
      target: [-2.12, 1.2, -0.88],
      fov: 46,
    },
    {
      id: "detail-right-corner-plant",
      label: "Right Corner & Accent Detail",
      position: [-0.15, 1.32, 0.85],
      target: [2.05, 0.92, -0.65],
      fov: 46,
    },
    {
      id: "detail-floor-skirting",
      label: "Floor & Skirting Detail",
      position: [1.35, 0.72, 1.45],
      target: [-0.82, 0.32, -0.95],
      fov: 45,
    },
  ];

  for (const shot of detailShots) {
    poses.push(
      clampSweepPose(
        {
          viewpointId: shot.id,
          label: shot.label,
          category: "detail",
          position: shot.position,
          target: shot.target,
          fov: shot.fov,
        },
        bounds,
        shot.allowHighTarget,
        customPolygon,
      ),
    );
  }

  // 5. 4 Low Dramatic Diagonal Angles (y = 0.85m across room diagonals)
  const lowDiagonals: Array<{
    id: string;
    label: string;
    position: readonly [number, number, number];
    target: readonly [number, number, number];
  }> = [
    {
      id: "low-diagonal-se",
      label: "Low Diagonal SE",
      position: [maxX - 0.08, 0.85, maxZ - 0.08],
      target: [-0.75, 1.15, -0.95],
    },
    {
      id: "low-diagonal-sw",
      label: "Low Diagonal SW",
      position: [minX + 0.08, 0.85, maxZ - 0.08],
      target: [0.75, 1.15, -0.95],
    },
    {
      id: "low-diagonal-ne",
      label: "Low Diagonal NE",
      position: [maxX - 0.08, 0.85, minZ + 0.08],
      target: [-0.75, 1.12, 0.65],
    },
    {
      id: "low-diagonal-nw",
      label: "Low Diagonal NW",
      position: [minX + 0.08, 0.85, minZ + 0.08],
      target: [0.75, 1.12, 0.65],
    },
  ];

  for (const diag of lowDiagonals) {
    poses.push(
      clampSweepPose(
        {
          viewpointId: diag.id,
          label: diag.label,
          category: "detail",
          position: diag.position,
          target: diag.target,
          fov: 54,
        },
        bounds,
        false,
        customPolygon,
      ),
    );
  }

  return poses;
}

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 16);
    }
  });
}

function drawCoverSnapshot(
  sourceCanvas: HTMLCanvasElement,
  offscreen: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
): string {
  const srcW = sourceCanvas.width;
  const srcH = sourceCanvas.height;
  const srcAspect = srcW / srcH;
  const dstAspect = SNAPSHOT_WIDTH / SNAPSHOT_HEIGHT;
  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  if (srcAspect > dstAspect) {
    sw = srcH * dstAspect;
    sx = (srcW - sw) / 2;
  } else if (srcAspect < dstAspect) {
    sh = srcW / dstAspect;
    sy = (srcH - sh) / 2;
  }

  ctx.fillStyle = "#FAF7F2";
  ctx.fillRect(0, 0, SNAPSHOT_WIDTH, SNAPSHOT_HEIGHT);
  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, SNAPSHOT_WIDTH, SNAPSHOT_HEIGHT);
  return offscreen.toDataURL("image/jpeg", SNAPSHOT_QUALITY);
}

/**
 * Mounted inside <Canvas> to expose imperative 42-view 3D architectural sweep capture,
 * fast 4-view key capture, and exact current-angle snapping without disturbing the user's live camera.
 */
function MultiAngleSnapshotBridge({
  roomPack,
  roomDims,
  customPolygon,
}: {
  roomPack: RoomPack;
  roomDims?: { widthM: number; depthM: number; heightM: number };
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>;
}) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);

  const roomPackRef = useRef<RoomPack>(roomPack);
  const roomDimsRef = useRef(roomDims);
  const customPolygonRef = useRef(customPolygon);
  const sweepInFlightRef = useRef<Promise<RoomSnapshot[]> | null>(null);

  useEffect(() => {
    roomPackRef.current = roomPack;
  }, [roomPack]);

  useEffect(() => {
    roomDimsRef.current = roomDims;
  }, [roomDims]);

  useEffect(() => {
    customPolygonRef.current = customPolygon;
  }, [customPolygon]);

  useEffect(() => {
    const createOffscreenBuffer = () => {
      if (typeof document === "undefined") return null;
      const sourceCanvas = gl.domElement;
      if (!sourceCanvas || sourceCanvas.width === 0 || sourceCanvas.height === 0) {
        return null;
      }
      const offscreen = document.createElement("canvas");
      offscreen.width = SNAPSHOT_WIDTH;
      offscreen.height = SNAPSHOT_HEIGHT;
      const ctx = offscreen.getContext("2d");
      if (!ctx) return null;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      return { sourceCanvas, offscreen, ctx };
    };

    const withHighResCapture = <T,>(fn: () => T): T => {
      const prevDpr = gl.getPixelRatio();
      const targetDpr = Math.min(2, Math.max(prevDpr, 2));
      const changedDpr = Math.abs(targetDpr - prevDpr) > 0.01;
      if (changedDpr) gl.setPixelRatio(targetDpr);
      try {
        return fn();
      } finally {
        if (changedDpr) gl.setPixelRatio(prevDpr);
      }
    };

    const renderPoseToSnapshot = (
      pose: SweepCameraPose,
      sourceCanvas: HTMLCanvasElement,
      offscreen: HTMLCanvasElement,
      ctx: CanvasRenderingContext2D,
      capturedAt: string,
    ): RoomSnapshot => {
      camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
      camera.up.set(0, 1, 0);
      camera.lookAt(pose.target[0], pose.target[1], pose.target[2]);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = pose.fov;
        camera.updateProjectionMatrix();
      }
      camera.updateMatrixWorld(true);
      // Render with exact live room lighting, shadows & tone-mapping (no harsh flash fill)
      gl.render(scene, camera);

      return {
        viewpointId: pose.viewpointId,
        label: pose.label,
        category: pose.category,
        roomId: roomPackRef.current.id,
        dataUrl: drawCoverSnapshot(sourceCanvas, offscreen, ctx),
        capturedAt,
      };
    };

    const captureKeyAngles = async (): Promise<RoomSnapshot[]> => {
      const buffer = createOffscreenBuffer();
      if (!buffer) return [];

      const activePack = roomPackRef.current;
      const keyPoses = buildFullRoomSweepPoses(
        activePack,
        roomDimsRef.current,
        customPolygonRef.current,
      ).slice(0, 4);

      const prevPosition = camera.position.clone();
      const prevQuaternion = camera.quaternion.clone();
      const prevUp = camera.up.clone();
      const isPerspective = camera instanceof THREE.PerspectiveCamera;
      const prevFov = isPerspective ? camera.fov : null;

      const capturedAt = new Date().toISOString();
      const snapshots: RoomSnapshot[] = [];

      try {
        withHighResCapture(() => {
          for (const pose of keyPoses) {
            snapshots.push(
              renderPoseToSnapshot(
                pose,
                buffer.sourceCanvas,
                buffer.offscreen,
                buffer.ctx,
                capturedAt,
              ),
            );
          }
        });
      } finally {
        camera.position.copy(prevPosition);
        camera.quaternion.copy(prevQuaternion);
        camera.up.copy(prevUp);
        if (isPerspective && prevFov !== null) {
          camera.fov = prevFov;
          camera.updateProjectionMatrix();
        }
        camera.updateMatrixWorld(true);
        gl.render(scene, camera);
        invalidate();
      }

      return snapshots;
    };

    const captureFullRoomSweep = async (): Promise<RoomSnapshot[]> => {
      if (sweepInFlightRef.current) {
        return sweepInFlightRef.current;
      }

      const task = (async (): Promise<RoomSnapshot[]> => {
        const buffer = createOffscreenBuffer();
        if (!buffer) return [];

        const activePack = roomPackRef.current;
        const poses = buildFullRoomSweepPoses(
          activePack,
          roomDimsRef.current,
          customPolygonRef.current,
        );
        const total = poses.length;

        const prevPosition = camera.position.clone();
        const prevQuaternion = camera.quaternion.clone();
        const prevUp = camera.up.clone();
        const isPerspective = camera instanceof THREE.PerspectiveCamera;
        const prevFov = isPerspective ? camera.fov : null;

        const capturedAt = new Date().toISOString();
        const snapshots: RoomSnapshot[] = [];

        setCaptureProgress({
          active: true,
          completed: 0,
          total,
          label: poses[0]?.label ?? "Preparing camera sweep",
        });

        const prevDpr = gl.getPixelRatio();
        const targetDpr = Math.min(2, Math.max(prevDpr, 2));
        const changedDpr = Math.abs(targetDpr - prevDpr) > 0.01;
        if (changedDpr) gl.setPixelRatio(targetDpr);

        try {
          for (let i = 0; i < total; i += SWEEP_CHUNK_SIZE) {
            await nextAnimationFrame();
            const chunkEnd = Math.min(total, i + SWEEP_CHUNK_SIZE);
            let lastLabel = "";

            for (let j = i; j < chunkEnd; j += 1) {
              const pose = poses[j];
              if (!pose) continue;
              snapshots.push(
                renderPoseToSnapshot(
                  pose,
                  buffer.sourceCanvas,
                  buffer.offscreen,
                  buffer.ctx,
                  capturedAt,
                ),
              );
              lastLabel = pose.label;
            }

            setCaptureProgress({
              active: true,
              completed: snapshots.length,
              total,
              label: lastLabel,
            });
          }
        } finally {
          if (changedDpr) gl.setPixelRatio(prevDpr);
          camera.position.copy(prevPosition);
          camera.quaternion.copy(prevQuaternion);
          camera.up.copy(prevUp);
          if (isPerspective && prevFov !== null) {
            camera.fov = prevFov;
            camera.updateProjectionMatrix();
          }
          camera.updateMatrixWorld(true);
          gl.render(scene, camera);
          invalidate();
          setCaptureProgress({ active: false, completed: 0, total: 0, label: "" });
        }

        return snapshots;
      })();

      sweepInFlightRef.current = task;
      try {
        return await task;
      } finally {
        if (sweepInFlightRef.current === task) {
          sweepInFlightRef.current = null;
        }
      }
    };

    const captureCurrentAngle = async (): Promise<RoomSnapshot | null> => {
      const buffer = createOffscreenBuffer();
      if (!buffer) return null;

      const dataUrl = withHighResCapture(() => {
        gl.render(scene, camera);
        return drawCoverSnapshot(buffer.sourceCanvas, buffer.offscreen, buffer.ctx);
      });
      const existingCustomCount = getCachedVaultSnapshots().filter(
        (s) => s.category === "custom",
      ).length;
      const nextNum = existingCustomCount + 1;

      return {
        viewpointId: `custom-${Date.now().toString(36)}-${nextNum}`,
        label: `Custom Angle #${nextNum}`,
        category: "custom",
        roomId: roomPackRef.current.id,
        dataUrl,
        capturedAt: new Date().toISOString(),
      };
    };

    const unsubKey = registerRoomSnapshotCapturer(captureKeyAngles);
    const unsubSweep = registerFullSweepCapturer(captureFullRoomSweep);
    const unsubSingle = registerSingleAngleCapturer(captureCurrentAngle);

    return () => {
      unsubKey();
      unsubSweep();
      unsubSingle();
    };
  }, [camera, gl, invalidate, scene]);

  return null;
}

type AdaptiveSurfaceStyle = {
  color: string;
  roughness: number;
  metalness: number;
  textureKind: ProceduralTextureKind;
  isFluted: boolean;
};

function resolveAdaptiveSurface(
  choice: MaterialChoice | undefined,
  fallback: Omit<AdaptiveSurfaceStyle, "isFluted">,
): AdaptiveSurfaceStyle {
  if (!choice) return { ...fallback, isFluted: false };
  const matDef = MATERIALS_BY_ID.get(choice.materialId);
  const matId = choice.materialId.toLowerCase();
  const family = choice.customMaterial?.family ?? matDef?.family;

  let textureKind = fallback.textureKind;
  if (matId.includes("flut") || matId.includes("slat")) textureKind = "fluted";
  else if (family === "travertine" || matId.includes("travertine")) textureKind = "travertine";
  else if (family === "marble" || family === "stone" || matId.includes("marble") || matId.includes("terrazzo")) {
    textureKind = "marble";
  } else if (family === "wood") textureKind = "oak";
  else if (family === "linen" || family === "boucle" || family === "wool-weave") {
    textureKind = family === "boucle" ? "boucle" : "rug";
  } else if (family === "plaster") textureKind = "plaster";

  const color =
    choice.customColor ??
    choice.tint ??
    matDef?.defaultHex ??
    fallback.color;
  const roughness = choice.customMaterial?.roughness ?? matDef?.roughness ?? fallback.roughness;
  const metalness = choice.customMaterial?.metalness ?? matDef?.metalness ?? fallback.metalness;
  const isFluted = matId.includes("flut") || matId.includes("slat") || choice.pattern === "vertical-fluted" || choice.pattern === "acoustic-slats";

  return { color, roughness, metalness, textureKind, isFluted };
}

/**
 * Adaptive architectural room envelope matching `sceneDoc.room.dimsM` and `sceneDoc.room.surfaces`.
 */
function AdaptiveRoomShell({
  doc,
  selectedTarget,
  hoveredTarget,
  onSelectTarget,
  onHoverTarget,
}: {
  doc: SceneDocument;
  selectedTarget: RoomTarget | null;
  hoveredTarget: RoomTarget | null;
  onSelectTarget: (target: RoomTarget) => void;
  onHoverTarget: (target: RoomTarget | null) => void;
}) {
  const { widthM, depthM, heightM } = doc.room.dimsM;
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const skirtH = 0.1;

  const mood = useMemo(
    () => getLightingMood(doc.lighting.preset, doc.lighting.groups),
    [doc.lighting.preset, doc.lighting.groups],
  );

  const floorStyle = resolveAdaptiveSurface(doc.room.surfaces.floor, {
    color: "#C4A47A",
    roughness: 0.52,
    metalness: 0.02,
    textureKind: "oak",
  });
  const wallStyle = resolveAdaptiveSurface(
    doc.room.surfaces.wall ?? doc.room.surfaces.wall_main,
    {
      color: "#FAF9F6",
      roughness: 0.88,
      metalness: 0,
      textureKind: "plaster",
    },
  );
  const featureStyle = resolveAdaptiveSurface(
    doc.room.surfaces.feature_wall ?? doc.room.surfaces.wall_feature ?? doc.room.surfaces.wall,
    {
      color: "#F7F5F0",
      roughness: 0.86,
      metalness: 0,
      textureKind: "plaster",
    },
  );
  const ceilingStyle = resolveAdaptiveSurface(doc.room.surfaces.ceiling, {
    color: "#FAF7F2",
    roughness: 0.88,
    metalness: 0,
    textureKind: "plaster",
  });

  const floorPbr = useMemo(
    () =>
      getProceduralPbrMaps(
        floorStyle.textureKind,
        Math.max(1.5, widthM * 0.72),
        Math.max(1.5, depthM * 0.72),
      ),
    [floorStyle.textureKind, widthM, depthM],
  );
  const wallPbr = useMemo(
    () =>
      doc.themeId === "bespoke" && wallStyle.textureKind === "plaster"
        ? { map: null, bumpMap: null, roughnessMap: null, bumpScale: 0 }
        : getProceduralPbrMaps(wallStyle.textureKind, Math.max(2, widthM * 0.55), 2),
    [doc.themeId, wallStyle.textureKind, widthM],
  );
  const featurePbr = useMemo(
    () =>
      doc.themeId === "bespoke" && featureStyle.textureKind === "plaster"
        ? { map: null, bumpMap: null, roughnessMap: null, bumpScale: 0 }
        : getProceduralPbrMaps(
            featureStyle.textureKind,
            featureStyle.textureKind === "fluted" ? Math.max(4, widthM * 1.1) : Math.max(2, widthM * 0.55),
            featureStyle.textureKind === "fluted" ? 1 : 2,
          ),
    [doc.themeId, featureStyle.textureKind, widthM],
  );
  const ceilingPbr = useMemo(
    () =>
      doc.themeId === "bespoke" && ceilingStyle.textureKind === "plaster"
        ? { map: null, bumpMap: null, roughnessMap: null, bumpScale: 0 }
        : getProceduralPbrMaps(ceilingStyle.textureKind, 3, 3),
    [doc.themeId, ceilingStyle.textureKind],
  );

  // Baked architectural ambient-occlusion maps (channel = 1 / uv1) + AO-ready cached plane geometries
  const floorAo = useMemo(() => floorAoTexture(), []);
  const wallAo = useMemo(() => wallAoTexture(), []);
  const ceilingAo = useMemo(() => ceilingAoTexture(), []);
  const sunPoolTex = useMemo(() => windowSunPoolTexture(), []);

  const floorPlaneGeo = useMemo(() => createAoPlaneGeometry(widthM, depthM), [widthM, depthM]);
  const northSouthWallGeo = useMemo(() => createAoPlaneGeometry(widthM, heightM), [widthM, heightM]);
  const eastWestWallGeo = useMemo(() => createAoPlaneGeometry(depthM, heightM), [depthM, heightM]);

  // Real custom-drawn room envelope (L-shape / 6-wall / notched polygon from Draw Layout)
  const customShell = useMemo(() => {
    const poly = doc.room.customPolygon;
    if (!poly || poly.length < 3) return null;

    // Signed area determines clockwise vs counter-clockwise winding in XZ plane
    let signedArea = 0;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      signedArea += a.xM * b.zM - b.xM * a.zM;
    }

    const shape = new THREE.Shape();
    poly.forEach((p, idx) => {
      // Shape X -> world X, Shape Y -> -world Z (so rotateX(-PI/2) maps (x, y, 0) -> (x, 0, -y) = (xM, 0, zM))
      if (idx === 0) shape.moveTo(p.xM, -p.zM);
      else shape.lineTo(p.xM, -p.zM);
    });
    shape.closePath();

    const floorGeo = new THREE.ShapeGeometry(shape);
    const ceilShape = new THREE.Shape();
    poly.forEach((p, idx) => {
      // rotateX(+PI/2) maps (x, y, 0) -> (x, 0, +y)
      if (idx === 0) ceilShape.moveTo(p.xM, p.zM);
      else ceilShape.lineTo(p.xM, p.zM);
    });
    ceilShape.closePath();
    const ceilingGeo = new THREE.ShapeGeometry(ceilShape);

    // Normalize UVs cleanly across world bounding box so wood/stone textures map crisply
    for (const geo of [floorGeo, ceilingGeo]) {
      const pos = geo.getAttribute("position");
      const uv = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        uv[i * 2] = (pos.getX(i) + halfW) / Math.max(0.5, widthM);
        uv[i * 2 + 1] = (pos.getY(i) + halfD) / Math.max(0.5, depthM);
      }
      geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      geo.setAttribute("uv1", new THREE.BufferAttribute(uv.slice(), 2));
      geo.computeVertexNormals();
    }

    // Build edge wall transforms; pick north-most long edge as feature wall
    type EdgeSeg = {
      key: string;
      midX: number;
      midZ: number;
      len: number;
      rotY: number;
      inX: number;
      inZ: number;
      score: number;
    };
    const rawEdges: EdgeSeg[] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!;
      const b = poly[(i + 1) % poly.length]!;
      const dx = b.xM - a.xM;
      const dz = b.zM - a.zM;
      const len = Math.hypot(dx, dz);
      if (len < 0.05) continue;
      // Right-hand perpendicular normalized inward vector based on winding
      let nx = signedArea >= 0 ? -dz / len : dz / len;
      let nz = signedArea >= 0 ? dx / len : -dx / len;
      // Ensure normal points toward room interior center (0, 0) as tie-breaker for convex-ish notches
      const midX = (a.xM + b.xM) / 2;
      const midZ = (a.zM + b.zM) / 2;
      if (signedArea === 0 && nx * -midX + nz * -midZ < 0) {
        nx = -nx;
        nz = -nz;
      }
      const rotY = Math.atan2(nx, nz);
      rawEdges.push({
        key: `poly-wall-${i}`,
        midX,
        midZ,
        len,
        rotY,
        inX: nx,
        inZ: nz,
        score: -midZ * 2 + len * 0.4,
      });
    }

    let featureIdx = 0;
    let bestScore = -Infinity;
    rawEdges.forEach((e, idx) => {
      if (e.score > bestScore) {
        bestScore = e.score;
        featureIdx = idx;
      }
    });

    return {
      floorGeo,
      ceilingGeo,
      edges: rawEdges.map((e, idx) => ({ ...e, isFeature: idx === featureIdx })),
    };
  }, [depthM, doc.room.customPolygon, halfD, halfW, widthM]);

  useEffect(() => {
    if (!customShell) return;
    return () => {
      customShell.floorGeo.dispose();
      customShell.ceilingGeo.dispose();
    };
  }, [customShell]);

  const windowOpenings = useMemo(
    () => doc.room.openings.filter((op) => op.kind === "window"),
    [doc.room.openings],
  );

  // Architectural recessed downlight grid positions scaled cleanly to room dimensions
  const downlightPositions = useMemo<Array<readonly [number, number]>>(() => {
    const xOff = Math.max(0.75, widthM * 0.28);
    const zOff = Math.max(0.65, depthM * 0.26);
    if (widthM >= 4.8) {
      return [
        [-xOff, -zOff],
        [0, -zOff],
        [xOff, -zOff],
        [-xOff, zOff],
        [0, zOff],
        [xOff, zOff],
      ];
    }
    return [
      [-xOff, -zOff],
      [xOff, -zOff],
      [-xOff, zOff],
      [xOff, zOff],
    ];
  }, [widthM, depthM]);

  const ceilingMatId = (doc.room.surfaces.ceiling?.materialId ?? "").toLowerCase();
  const isTrayCeiling =
    ceilingMatId.includes("tray") ||
    ceilingMatId.includes("cove") ||
    ceilingMatId.includes("pop");
  const isCofferCeiling =
    ceilingMatId.includes("coffer") ||
    doc.room.surfaces.ceiling?.pattern === "timber-coffer";

  const hFloor = getHighlightState(selectedTarget, hoveredTarget, "surface", "floor");
  const hWall = getHighlightState(selectedTarget, hoveredTarget, "surface", "wall");
  const hFeature = getHighlightState(selectedTarget, hoveredTarget, "surface", "feature_wall");
  const hCeiling = getHighlightState(selectedTarget, hoveredTarget, "surface", "ceiling");

  const bindSurface = (id: SurfaceId) => ({
    onClick: (e: { stopPropagation: () => void; delta?: number }) => {
      e.stopPropagation();
      if (typeof e.delta === "number" && e.delta > 6) return;
      onSelectTarget({ kind: "surface", id });
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onHoverTarget({ kind: "surface", id });
    },
    onPointerOut: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onHoverTarget(null);
    },
  });

  const sunPoolTint =
    doc.lighting.preset === "golden"
      ? "#FFD094"
      : doc.lighting.preset === "evening"
        ? "#9AB6DF"
        : doc.lighting.preset === "night"
          ? "#6E8BB8"
          : "#FFF7E6";
  const sunPoolOpacity =
    doc.lighting.preset === "golden"
      ? 0.24 * mood.daylightFactor
      : doc.lighting.preset === "daylight"
        ? 0.17 * mood.daylightFactor
        : 0.08 * mood.daylightFactor;
  const downlightGlow = Math.max(0.08, mood.ceilingEmissive * 1.15);

  if (customShell) {
    return (
      <group name={`room__${doc.room.id}__custom`}>
        {/* Custom Polygon Floor */}
        <group name="surf__floor" {...bindSurface("floor")}>
          <mesh
            position={[0, 0, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            geometry={customShell.floorGeo}
            receiveShadow
          >
            <meshStandardMaterial
              key={`${doc.themeId}:cfloor:${floorStyle.textureKind}`}
              color={floorStyle.color}
              map={floorPbr.map}
              bumpMap={floorPbr.bumpMap}
              bumpScale={floorPbr.bumpScale}
              roughnessMap={floorPbr.roughnessMap}
              roughness={floorStyle.roughness}
              metalness={floorStyle.metalness}
              envMapIntensity={0.95}
              side={THREE.DoubleSide}
              emissive={hFloor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hFloor.isSelected ? 0.12 : hFloor.isHovered ? 0.06 : 0}
            />
          </mesh>
        </group>

        {/* Custom Drawn Perimeter Walls + Satin Skirting + Shadow-Gap Reveals */}
        {customShell.edges.map((edge) => {
          const isFeat = edge.isFeature;
          const style = isFeat ? featureStyle : wallStyle;
          const pbr = isFeat ? featurePbr : wallPbr;
          const hi = isFeat ? hFeature : hWall;
          return (
            <group
              key={edge.key}
              name={isFeat ? "surf__feature_wall" : "surf__wall"}
              {...bindSurface(isFeat ? "feature_wall" : "wall")}
              position={[edge.midX, 0, edge.midZ]}
              rotation={[0, edge.rotY, 0]}
            >
              <mesh position={[0, heightM / 2, 0]} receiveShadow castShadow>
                <planeGeometry args={[edge.len + 0.02, heightM]} />
                <meshStandardMaterial
                  key={`${doc.themeId}:cwall:${edge.key}:${style.textureKind}:${pbr.map ? "t" : "p"}`}
                  color={style.color}
                  map={pbr.map}
                  bumpMap={pbr.bumpMap}
                  bumpScale={pbr.bumpScale}
                  roughnessMap={pbr.roughnessMap}
                  roughness={style.roughness}
                  metalness={style.metalness}
                  envMapIntensity={0.74}
                  side={THREE.DoubleSide}
                  emissive={hi.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
                  emissiveIntensity={hi.isSelected ? 0.12 : hi.isHovered ? 0.06 : 0}
                />
              </mesh>
              {/* 10 cm Satin Skirting */}
              <mesh position={[0, skirtH / 2, 0.011]} receiveShadow>
                <boxGeometry args={[edge.len, skirtH, 0.018]} />
                <meshStandardMaterial color={style.color} roughness={0.44} envMapIntensity={0.8} />
              </mesh>
              {/* Shadow-gap reveal at floor skirting & ceiling */}
              <mesh position={[0, skirtH + 0.004, 0.005]}>
                <boxGeometry args={[edge.len, 0.007, 0.008]} />
                <meshStandardMaterial color="#1F1B18" roughness={0.95} />
              </mesh>
              <mesh position={[0, heightM - 0.008, 0.009]}>
                <boxGeometry args={[edge.len, 0.015, 0.014]} />
                <meshStandardMaterial color="#1E1A18" roughness={0.95} />
              </mesh>
            </group>
          );
        })}

        {/* Custom Polygon Ceiling + Trimless Recessed Downlights */}
        <group name="surf__ceiling" {...bindSurface("ceiling")}>
          <mesh
            position={[0, heightM, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            geometry={customShell.ceilingGeo}
            receiveShadow
          >
            <meshStandardMaterial
              key={`${doc.themeId}:cceil:${ceilingStyle.textureKind}:${ceilingPbr.map ? "t" : "p"}`}
              color={ceilingStyle.color}
              map={ceilingPbr.map}
              bumpMap={ceilingPbr.bumpMap}
              bumpScale={ceilingPbr.bumpScale * 0.7}
              roughnessMap={ceilingPbr.roughnessMap}
              roughness={ceilingStyle.roughness}
              envMapIntensity={0.6}
              side={THREE.DoubleSide}
              emissive={hCeiling.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
              emissiveIntensity={hCeiling.isSelected ? 0.12 : hCeiling.isHovered ? 0.06 : 0}
            />
          </mesh>
          <group>
            {downlightPositions
              .filter(([dx, dz]) =>
                doc.room.customPolygon && doc.room.customPolygon.length >= 3
                  ? isPointInPolygon(dx, dz, doc.room.customPolygon)
                  : true,
              )
              .map(([dx, dz], idx) => (
              <group key={`cdl-${idx}`} position={[dx, heightM - 0.004, dz]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[0.028, 0.044, 24]} />
                  <meshStandardMaterial color="#1D1B1A" roughness={0.82} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, -0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <circleGeometry args={[0.028, 20]} />
                  <meshStandardMaterial
                    color="#FFF6E5"
                    emissive="#FFE1AE"
                    emissiveIntensity={downlightGlow}
                    roughness={0.22}
                  />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      </group>
    );
  }

  return (
    <group name={`room__${doc.room.id}`}>
      {/* Floor — full paired PBR maps + baked wall-junction AO + realistic IBL wood/stone sheen */}
      <group name="surf__floor" {...bindSurface("floor")}>
        <mesh
          position={[0, 0, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          geometry={floorPlaneGeo}
          receiveShadow
        >
          <meshStandardMaterial
            key={`${doc.themeId}:floor:${floorStyle.textureKind}`}
            color={floorStyle.color}
            map={floorPbr.map}
            bumpMap={floorPbr.bumpMap}
            bumpScale={floorPbr.bumpScale}
            roughnessMap={floorPbr.roughnessMap}
            aoMap={floorAo}
            aoMapIntensity={0.62}
            roughness={floorStyle.roughness}
            metalness={floorStyle.metalness}
            envMapIntensity={0.95}
            emissive={hFloor.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hFloor.isSelected ? 0.12 : hFloor.isHovered ? 0.06 : 0}
          />
        </mesh>
      </group>

      {/* Natural sunlit window floor bounce pools & delicate volumetric sunbeams */}
      {sunPoolTex && sunPoolOpacity > 0.015
        ? windowOpenings.map((op) => {
            const beamLen = Math.min(2.6, Math.max(1.4, (op.wall === "west" || op.wall === "east" ? widthM : depthM) * 0.44));
            const beamW = Math.max(1.1, op.widthM * 1.06);
            let px = 0;
            let pz = 0;
            let rotZ = 0;
            if (op.wall === "west") {
              px = -halfW + beamLen * 0.5 + 0.08;
              pz = op.offsetM;
              rotZ = Math.PI / 2;
            } else if (op.wall === "east") {
              px = halfW - beamLen * 0.5 - 0.08;
              pz = op.offsetM;
              rotZ = -Math.PI / 2;
            } else if (op.wall === "north") {
              px = op.offsetM;
              pz = -halfD + beamLen * 0.5 + 0.08;
              rotZ = 0;
            } else {
              px = op.offsetM;
              pz = halfD - beamLen * 0.5 - 0.08;
              rotZ = Math.PI;
            }

            return (
              <mesh
                key={`sunpool-${op.id}`}
                position={[px, 0.003, pz]}
                rotation={[-Math.PI / 2, 0, rotZ]}
                raycast={() => null}
              >
                <planeGeometry args={[beamW, beamLen]} />
                <meshBasicMaterial
                  map={sunPoolTex}
                  color={sunPoolTint}
                  transparent
                  opacity={sunPoolOpacity}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            );
          })
        : null}

      {/* North Feature Wall — paired PBR + corner/cove/floor AO */}
      <group name="surf__feature_wall" {...bindSurface("feature_wall")}>
        <mesh position={[0, heightM / 2, -halfD]} geometry={northSouthWallGeo} receiveShadow>
          <meshStandardMaterial
            key={`${doc.themeId}:feature:${featureStyle.textureKind}:${featurePbr.map ? "tex" : "plain"}`}
            color={featureStyle.color}
            map={featurePbr.map}
            bumpMap={featurePbr.bumpMap}
            bumpScale={featurePbr.bumpScale}
            roughnessMap={featurePbr.roughnessMap}
            aoMap={wallAo}
            aoMapIntensity={0.56}
            roughness={featureStyle.roughness}
            metalness={featureStyle.metalness}
            envMapIntensity={0.75}
            emissive={hFeature.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hFeature.isSelected ? 0.12 : hFeature.isHovered ? 0.06 : 0}
          />
        </mesh>
        {featureStyle.isFluted && doc.themeId !== "bespoke" && (
          <group>
            {Array.from({ length: Math.max(8, Math.round(widthM * 4)) }).map((_, idx, arr) => {
              const bx = ((idx + 0.5) / arr.length - 0.5) * (widthM - 0.16);
              return (
                <mesh
                  key={idx}
                  position={[bx, heightM / 2, -halfD + 0.008]}
                  castShadow
                  receiveShadow
                >
                  <boxGeometry args={[0.026, heightM - 0.16, 0.014]} />
                  <meshStandardMaterial
                    color={featureStyle.color}
                    bumpMap={featurePbr.bumpMap}
                    bumpScale={featurePbr.bumpScale * 0.5}
                    roughness={featureStyle.roughness}
                    metalness={featureStyle.metalness}
                  />
                </mesh>
              );
            })}
          </group>
        )}
      </group>

      {/* West, East & Cutaway South Perimeter Walls — paired PBR + baked architectural corner AO */}
      <group name="surf__wall" {...bindSurface("wall")}>
        <mesh
          position={[-halfW, heightM / 2, 0]}
          rotation={[0, Math.PI / 2, 0]}
          geometry={eastWestWallGeo}
          receiveShadow
        >
          <meshStandardMaterial
            key={`${doc.themeId}:west:${wallStyle.textureKind}:${wallPbr.map ? "tex" : "plain"}`}
            color={wallStyle.color}
            map={wallPbr.map}
            bumpMap={wallPbr.bumpMap}
            bumpScale={wallPbr.bumpScale}
            roughnessMap={wallPbr.roughnessMap}
            aoMap={wallAo}
            aoMapIntensity={0.54}
            roughness={wallStyle.roughness}
            metalness={wallStyle.metalness}
            envMapIntensity={0.72}
            emissive={hWall.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWall.isSelected ? 0.12 : hWall.isHovered ? 0.06 : 0}
          />
        </mesh>
        <mesh
          position={[halfW, heightM / 2, 0]}
          rotation={[0, -Math.PI / 2, 0]}
          geometry={eastWestWallGeo}
          receiveShadow
        >
          <meshStandardMaterial
            key={`${doc.themeId}:east:${wallStyle.textureKind}:${wallPbr.map ? "tex" : "plain"}`}
            color={wallStyle.color}
            map={wallPbr.map}
            bumpMap={wallPbr.bumpMap}
            bumpScale={wallPbr.bumpScale}
            roughnessMap={wallPbr.roughnessMap}
            aoMap={wallAo}
            aoMapIntensity={0.54}
            roughness={wallStyle.roughness}
            metalness={wallStyle.metalness}
            envMapIntensity={0.72}
            emissive={hWall.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hWall.isSelected ? 0.12 : hWall.isHovered ? 0.06 : 0}
          />
        </mesh>
        <mesh
          position={[0, heightM / 2, halfD]}
          rotation={[0, Math.PI, 0]}
          geometry={northSouthWallGeo}
          receiveShadow
        >
          <meshStandardMaterial
            key={`${doc.themeId}:south:${wallStyle.textureKind}:${wallPbr.map ? "tex" : "plain"}`}
            color={wallStyle.color}
            map={wallPbr.map}
            bumpMap={wallPbr.bumpMap}
            bumpScale={wallPbr.bumpScale}
            roughnessMap={wallPbr.roughnessMap}
            aoMap={wallAo}
            aoMapIntensity={0.54}
            roughness={wallStyle.roughness}
            metalness={wallStyle.metalness}
            envMapIntensity={0.72}
            side={THREE.FrontSide}
          />
        </mesh>
      </group>

      {/* Architectural 10 cm Satin Skirting with Recessed 6 mm Shadow-Gap Reveal */}
      <group name="surf__skirting">
        <mesh position={[0, skirtH / 2, -halfD + 0.011]} receiveShadow>
          <boxGeometry args={[widthM - 0.01, skirtH, 0.018]} />
          <meshStandardMaterial color={wallStyle.color} roughness={0.44} envMapIntensity={0.8} />
        </mesh>
        <mesh position={[0, skirtH + 0.004, -halfD + 0.005]}>
          <boxGeometry args={[widthM - 0.01, 0.007, 0.008]} />
          <meshStandardMaterial color="#1F1B18" roughness={0.95} />
        </mesh>

        <mesh position={[-halfW + 0.011, skirtH / 2, 0]} receiveShadow>
          <boxGeometry args={[0.018, skirtH, depthM - 0.01]} />
          <meshStandardMaterial color={wallStyle.color} roughness={0.44} envMapIntensity={0.8} />
        </mesh>
        <mesh position={[-halfW + 0.005, skirtH + 0.004, 0]}>
          <boxGeometry args={[0.008, 0.007, depthM - 0.01]} />
          <meshStandardMaterial color="#1F1B18" roughness={0.95} />
        </mesh>

        <mesh position={[halfW - 0.011, skirtH / 2, 0]} receiveShadow>
          <boxGeometry args={[0.018, skirtH, depthM - 0.01]} />
          <meshStandardMaterial color={wallStyle.color} roughness={0.44} envMapIntensity={0.8} />
        </mesh>
        <mesh position={[halfW - 0.005, skirtH + 0.004, 0]}>
          <boxGeometry args={[0.008, 0.007, depthM - 0.01]} />
          <meshStandardMaterial color="#1F1B18" roughness={0.95} />
        </mesh>

        {/* Subtle Brushed Brass Architectural Dimmer Switch & Low-Profile Duplex Outlet */}
        <group position={[halfW - 0.006, 1.15, halfD - 0.62]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[0.086, 0.086, 0.008]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.28} metalness={0.86} envMapIntensity={1.2} />
          </mesh>
          {[-0.018, 0.018].map((tx, idx) => (
            <mesh key={idx} position={[tx, 0, 0.008]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.005, 0.005, 0.012, 10]} />
              <meshStandardMaterial color={BRASS_HEX} roughness={0.22} metalness={0.92} envMapIntensity={1.2} />
            </mesh>
          ))}
        </group>
        <group position={[halfW * 0.56, 0.28, -halfD + 0.006]}>
          <mesh>
            <boxGeometry args={[0.135, 0.082, 0.007]} />
            <meshStandardMaterial color={BRASS_HEX} roughness={0.3} metalness={0.84} envMapIntensity={1.1} />
          </mesh>
          {[-0.032, 0.032].map((ox, idx) => (
            <mesh key={idx} position={[ox, 0, 0.005]}>
              <boxGeometry args={[0.026, 0.032, 0.003]} />
              <meshStandardMaterial color="#231D1A" roughness={0.7} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Ceiling, Architectural Shadow-Gap Reveal, Trimless Recessed Downlights & Optional POP Cove / Timber Coffer */}
      <group name="surf__ceiling" {...bindSurface("ceiling")}>
        <mesh
          position={[0, heightM, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          geometry={floorPlaneGeo}
          receiveShadow
        >
          <meshStandardMaterial
            key={`${doc.themeId}:ceiling:${ceilingStyle.textureKind}:${ceilingPbr.map ? "tex" : "plain"}`}
            color={ceilingStyle.color}
            map={ceilingPbr.map}
            bumpMap={ceilingPbr.bumpMap}
            bumpScale={ceilingPbr.bumpScale * 0.7}
            roughnessMap={ceilingPbr.roughnessMap}
            aoMap={ceilingAo}
            aoMapIntensity={0.48}
            roughness={ceilingStyle.roughness}
            envMapIntensity={0.6}
            emissive={hCeiling.isHighlighted ? GOLD_ACCENT_HEX : "#000000"}
            emissiveIntensity={hCeiling.isSelected ? 0.12 : hCeiling.isHovered ? 0.06 : 0}
          />
        </mesh>

        {/* Crisp 12 mm perimeter architectural shadow-gap reveal at wall-ceiling junction */}
        <group>
          <mesh position={[0, heightM - 0.008, -halfD + 0.009]}>
            <boxGeometry args={[widthM, 0.015, 0.014]} />
            <meshStandardMaterial color="#1E1A18" roughness={0.95} />
          </mesh>
          <mesh position={[-halfW + 0.009, heightM - 0.008, 0]}>
            <boxGeometry args={[0.014, 0.015, depthM]} />
            <meshStandardMaterial color="#1E1A18" roughness={0.95} />
          </mesh>
          <mesh position={[halfW - 0.009, heightM - 0.008, 0]}>
            <boxGeometry args={[0.014, 0.015, depthM]} />
            <meshStandardMaterial color="#1E1A18" roughness={0.95} />
          </mesh>
        </group>

        {/* Trimless Recessed Architectural Ceiling Downlights (matte-black baffle + warm optical LED lens) */}
        <group>
          {downlightPositions.map(([dx, dz], idx) => (
            <group key={`dl-${idx}`} position={[dx, heightM - 0.004, dz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.028, 0.044, 24]} />
                <meshStandardMaterial color="#1D1B1A" roughness={0.82} side={THREE.DoubleSide} />
              </mesh>
              <mesh position={[0, -0.001, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.028, 20]} />
                <meshStandardMaterial
                  color="#FFF6E5"
                  emissive="#FFE1AE"
                  emissiveIntensity={downlightGlow}
                  roughness={0.22}
                />
              </mesh>
            </group>
          ))}
        </group>

        {isTrayCeiling && widthM > 2.4 && depthM > 2.4 && (
          <group>
            <mesh position={[0, heightM - 0.065, -halfD + 0.28]}>
              <boxGeometry args={[widthM - 0.02, 0.12, 0.54]} />
              <meshStandardMaterial color={ceilingStyle.color} roughness={0.86} />
            </mesh>
            <mesh position={[0, heightM - 0.065, halfD - 0.28]}>
              <boxGeometry args={[widthM - 0.02, 0.12, 0.54]} />
              <meshStandardMaterial color={ceilingStyle.color} roughness={0.86} />
            </mesh>
            <mesh position={[-halfW + 0.28, heightM - 0.065, 0]}>
              <boxGeometry args={[0.54, 0.12, depthM - 1.1]} />
              <meshStandardMaterial color={ceilingStyle.color} roughness={0.86} />
            </mesh>
            <mesh position={[halfW - 0.28, heightM - 0.065, 0]}>
              <boxGeometry args={[0.54, 0.12, depthM - 1.1]} />
              <meshStandardMaterial color={ceilingStyle.color} roughness={0.86} />
            </mesh>
            {/* Warm indirect cove LED */}
            {(
              [
                [0, heightM - 0.036, -halfD + 0.56, widthM - 1.14, 0.02, 0.018],
                [0, heightM - 0.036, halfD - 0.56, widthM - 1.14, 0.02, 0.018],
                [-halfW + 0.56, heightM - 0.036, 0, 0.018, 0.02, depthM - 1.14],
                [halfW - 0.56, heightM - 0.036, 0, 0.018, 0.02, depthM - 1.14],
              ] as const
            ).map(([cx, cy, cz, cw, ch, cd], idx) => (
              <mesh key={idx} position={[cx, cy, cz]}>
                <boxGeometry args={[cw, ch, cd]} />
                <meshStandardMaterial
                  color="#FFF4DF"
                  emissive="#FFDFAA"
                  emissiveIntensity={Math.max(0.2, mood.coveEmissive)}
                />
              </mesh>
            ))}
          </group>
        )}

        {isCofferCeiling && (
          <group>
            {[-widthM * 0.25, 0, widthM * 0.25].map((bx, idx) => (
              <mesh key={idx} position={[bx, heightM - 0.045, 0]}>
                <boxGeometry args={[0.09, 0.08, depthM - 0.1]} />
                <meshStandardMaterial color="#B89364" roughness={0.56} />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
}

const SURFACE_DISPLAY_LABELS: Record<string, string> = {
  floor: "Flooring",
  wall: "Main Walls",
  wall_main: "Main Walls",
  feature_wall: "Feature Wall",
  wall_feature: "Feature Wall",
  ceiling: "Ceiling",
};

/**
 * Interactive 3D Studio Stage with `frameloop="demand"` (AGENTS rule 14).
 * Supports unified v2 `SceneDocument` (adaptive room envelope + draggable/swappable objects + openings)
 * with graceful fallback to legacy v1 Room scenes when `sceneDoc` is omitted.
 */
/**
 * Inner WebGL guard around R3F <Canvas>: if the browser hits its WebGL context cap
 * or GPU context creation throws, degrade cleanly to Panorama mode (T3) rather than
 * crashing the entire /visualise studio route (AGENTS.md rule 15).
 */
class CanvasErrorGuard extends Component<
  { onFallback: () => void; children: ReactNode },
  { crashed: boolean }
> {
  override state = { crashed: false };

  static getDerivedStateFromError(): { crashed: boolean } {
    return { crashed: true };
  }

  override componentDidCatch(error: Error): void {
    console.warn("[Auréve Studio] WebGL canvas degraded to Lighter mode:", error.message);
    this.props.onFallback();
  }

  override render(): ReactNode {
    return this.state.crashed ? null : this.props.children;
  }
}

export function Stage({
  room,
  state,
  tier,
  selectedTarget,
  onContextLost,
  onSelectTarget,
  onHoverTargetChange,
  onClearSelection,
  onTierDrop,
  sceneDoc,
  baselineSceneDoc,
  fitWarnings = [],
  selectedObjectId = null,
  readOnly = false,
  onSelectObject,
  onToggleMovingPart,
  onBeginDrag,
  onDragMove,
  onCommitDrag,
  onCancelDrag,
  onCommitRotate,
  hideNavigationHud = false,
  isDark: isDarkProp,
}: StageProps) {
  const { isReduced } = useMotionLevel();
  const activePreset = sceneDoc?.lighting.preset ?? state.lighting.preset;
  const isDark = isDarkProp ?? (activePreset === "evening" || activePreset === "night");
  const [navMode, setNavMode] = useState<CameraNavMode>("look");
  const [cameraActionSignal, setCameraActionSignal] = useState<{
    seq: number;
    kind: "zoom-in" | "zoom-out" | "reset";
  } | null>(null);
  const triggerCameraAction = useCallback((kind: "zoom-in" | "zoom-out" | "reset") => {
    setCameraActionSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1, kind }));
  }, []);
  const [dragActive, setDragActive] = useState(false);
  const orbitLockRef = useRef<boolean>(false);
  const [hoveredObject, setHoveredObject] = useState<SceneObject | null>(null);
  const [hoveredEntry, setHoveredEntry] = useState<{ roomId: string; target: RoomTarget } | null>(
    null,
  );
  const activeRoomId = sceneDoc?.room.id ?? state.roomId;
  const hoveredTarget = hoveredEntry?.roomId === activeRoomId ? hoveredEntry.target : null;

  // Freeze initial camera config on mount so <Canvas> never resets camera on state updates
  const [initialCamera] = useState(() => {
    const pose = getViewpointPose(state.roomId, state.camera.viewpointId);
    return {
      position: [pose.position[0], pose.position[1], pose.position[2]] as [number, number, number],
      fov: 54,
      near: 0.1,
      far: 32,
    };
  });

  const dpr = useMemo<[number, number]>(() => {
    const profile = getTierRenderProfile(tier);
    return [profile.dpr[0], profile.dpr[1]];
  }, [tier]);

  // Ref-driven DOM hover pill (zero React re-renders on mousemove)
  const containerRef = useRef<HTMLDivElement>(null);
  const beforeGroupRef = useRef<THREE.Group>(null);
  const afterGroupRef = useRef<THREE.Group>(null);
  const [compareSplit, setCompareSplit] = useState(0);
  const [isSplitting, setIsSplitting] = useState(false);
  const compareDownXRef = useRef<number | null>(null);
  const compareStartSplitRef = useRef<number>(0);
  const hoverPillRef = useRef<HTMLDivElement>(null);
  const pointerPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  // WebGL context-loss listener cleanup
  const onContextLostRef = useRef(onContextLost);
  const contextLossCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onContextLostRef.current = onContextLost;
  }, [onContextLost]);

  useEffect(() => {
    return () => {
      contextLossCleanupRef.current?.();
      contextLossCleanupRef.current = null;
    };
  }, []);

  const handleCanvasCreated = useCallback(({ gl, invalidate }: RootState) => {
    contextLossCleanupRef.current?.();
    const canvasEl = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onContextLostRef.current();
    };
    canvasEl.addEventListener("webglcontextlost", handleContextLost);
    contextLossCleanupRef.current = () => {
      canvasEl.removeEventListener("webglcontextlost", handleContextLost);
      try {
        gl.dispose();
        gl.forceContextLoss();
      } catch {
        // Context already released
      }
    };
    invalidate();
  }, []);

  const handleHoverTarget = useCallback(
    (target: RoomTarget | null) => {
      setHoveredEntry(target ? { roomId: activeRoomId, target } : null);
      if (target) setHoveredObject(null);
      onHoverTargetChange?.(target);
    },
    [activeRoomId, onHoverTargetChange],
  );

  const handleHoverSceneObject = useCallback(
    (obj: SceneObject | null, exitedId?: string) => {
      if (obj) {
        setHoveredObject(obj);
        setHoveredEntry(null);
        onHoverTargetChange?.(obj.slotId ? { kind: "slot", id: obj.slotId } : null);
        return;
      }
      setHoveredObject((prev) => {
        if (exitedId && prev && prev.id !== exitedId) {
          return prev;
        }
        return null;
      });
      onHoverTargetChange?.(null);
    },
    [onHoverTargetChange],
  );

  const hoveredLabel = useMemo(() => {
    if (hoveredObject) return hoveredObject.label;
    if (!hoveredTarget) return null;
    if (hoveredTarget.kind === "surface") {
      return (
        room.surfaces.find((s) => s.id === hoveredTarget.id)?.label ??
        SURFACE_DISPLAY_LABELS[hoveredTarget.id] ??
        hoveredTarget.id
      );
    }
    return room.slots.find((s) => s.id === hoveredTarget.id)?.label ?? hoveredTarget.id;
  }, [hoveredObject, hoveredTarget, room]);

  // Keep DOM hover pill synced when hoveredLabel toggles without waiting for next pointermove
  useEffect(() => {
    const pill = hoverPillRef.current;
    if (!pill) return;
    const { x, y, active } = pointerPosRef.current;
    if (hoveredLabel && active && !dragActive) {
      pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      pill.style.opacity = "1";
    } else {
      pill.style.opacity = "0";
    }
  }, [hoveredLabel, dragActive]);

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType !== "mouse") return;
      const container = containerRef.current;
      const pill = hoverPillRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const rawX = event.clientX - rect.left + 16;
      const rawY = event.clientY - rect.top + 18;
      const pillW = pill ? pill.offsetWidth || 220 : 220;
      const pillH = pill ? pill.offsetHeight || 32 : 32;
      const clampedX = Math.max(12, Math.min(rawX, Math.max(12, rect.width - pillW - 12)));
      const clampedY = Math.max(12, Math.min(rawY, Math.max(12, rect.height - pillH - 12)));

      pointerPosRef.current.x = clampedX;
      pointerPosRef.current.y = clampedY;
      pointerPosRef.current.active = true;

      if (pill) {
        pill.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0)`;
        pill.style.opacity = hoveredLabel && !dragActive ? "1" : "0";
      }
    },
    [hoveredLabel, dragActive],
  );

  const handlePointerLeave = useCallback(() => {
    pointerPosRef.current.active = false;
    if (hoverPillRef.current) {
      hoverPillRef.current.style.opacity = "0";
    }
  }, []);

  const handlePointerMissed = useCallback(() => {
    if (!dragActive) {
      onClearSelection?.();
    }
  }, [dragActive, onClearSelection]);

  const renderLegacyRoomScene = () => {
    const sceneProps = {
      state,
      selectedTarget,
      hoveredTarget,
      onSelectTarget,
      onHoverTarget: handleHoverTarget,
    };

    switch (state.roomId) {
      case "kitchen-01":
        return <KitchenScene {...sceneProps} />;
      case "bedroom-01":
        return <BedroomScene {...sceneProps} />;
      case "dining-01":
        return <DiningRoomScene {...sceneProps} />;
      case "living-01":
      default:
        return <LivingRoomScene {...sceneProps} />;
    }
  };

  const activeLighting = sceneDoc ? sceneDoc.lighting : state.lighting;
  const activeCameraRoomId = sceneDoc ? sceneDoc.room.packId : state.roomId;
  const activeViewpointId = sceneDoc ? sceneDoc.camera.viewpointId : state.camera.viewpointId;
  const isSplitActive = Boolean(sceneDoc && compareSplit > 0.005);

  // Build crisp Before document (either user's baseline if customized, or unfurnished bare architectural room)
  const beforeDoc = useMemo<SceneDocument | undefined>(() => {
    if (!sceneDoc) return undefined;
    const base = baselineSceneDoc;
    const hasCustomDiff =
      base &&
      (Object.keys(base.objects).length !== Object.keys(sceneDoc.objects).length ||
        JSON.stringify(base.room.surfaces) !== JSON.stringify(sceneDoc.room.surfaces) ||
        base.themeId !== sceneDoc.themeId);
    if (hasCustomDiff && base) return base;
    return {
      ...sceneDoc,
      themeId: "bespoke",
      room: {
        ...sceneDoc.room,
        surfaces: {
          floor: { materialId: "oak-natural", pattern: "straight-plank" },
          wall: { materialId: "plaster-ivory", pattern: "solid" },
          feature_wall: { materialId: "plaster-ivory", pattern: "solid" },
          ceiling: { materialId: "plaster-ivory", pattern: "solid" },
        },
      },
      objects: {},
    };
  }, [baselineSceneDoc, sceneDoc]);

  const updateCompareFromClientX = useCallback((clientX: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const raw = (clientX - rect.left) / Math.max(1, rect.width);
    setCompareSplit(Math.max(0, Math.min(0.97, raw)));
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative h-full w-full select-none"
      style={{
        cursor: hoveredObject || hoveredTarget ? "pointer" : "grab",
        touchAction: "none",
      }}
    >
      <CanvasErrorGuard onFallback={onContextLost}>
      <Canvas
        frameloop="demand"
        shadows="percentage"
        dpr={dpr}
        camera={initialCamera}
        gl={CANVAS_GL_CONFIG}
        role="img"
        aria-label={`Interactive ${sceneDoc?.room.name ?? room.name}. Click any piece to move or style, drag anywhere to look around, or use the Room items list to customise.`}
        onCreated={handleCanvasCreated}
        onPointerMissed={handlePointerMissed}
      >
        <StudioLights
          presetId={activeLighting.preset}
          groups={activeLighting.groups}
          tier={tier}
          reducedMotion={isReduced}
          roomDims={sceneDoc?.room.dimsM}
        />

        {sceneDoc ? (
          <>
            {isSplitActive && beforeDoc ? (
              <group ref={beforeGroupRef} name="before_compare_root" visible={false}>
                <AdaptiveRoomShell
                  doc={beforeDoc}
                  selectedTarget={null}
                  hoveredTarget={null}
                  onSelectTarget={() => {}}
                  onHoverTarget={() => {}}
                />
                <SceneObjectsLayer
                  doc={beforeDoc}
                  fitWarnings={[]}
                  readOnly
                />
              </group>
            ) : null}

            <group ref={afterGroupRef} name="after_active_root">
              <AdaptiveRoomShell
                doc={sceneDoc}
                selectedTarget={selectedTarget}
                hoveredTarget={hoveredTarget}
                onSelectTarget={onSelectTarget}
                onHoverTarget={handleHoverTarget}
              />
              <SceneObjectsLayer
                doc={sceneDoc}
                fitWarnings={fitWarnings}
                selectedObjectId={selectedObjectId}
                hoveredObjectId={hoveredObject?.id ?? null}
                readOnly={readOnly}
                orbitLockRef={orbitLockRef}
                onSelectObject={onSelectObject}
                onToggleMovingPart={onToggleMovingPart}
                onHoverObject={handleHoverSceneObject}
                onBeginDrag={onBeginDrag}
                onDragMove={onDragMove}
                onCommitDrag={onCommitDrag}
                onCancelDrag={onCancelDrag}
                onCommitRotate={onCommitRotate}
                onDragActiveChange={setDragActive}
              />
            </group>

            {isSplitActive ? (
              <SplitComparePass
                split={compareSplit}
                beforeGroupRef={beforeGroupRef}
                afterGroupRef={afterGroupRef}
              />
            ) : null}
          </>
        ) : (
          renderLegacyRoomScene()
        )}

        <CameraRig
          roomId={activeCameraRoomId}
          viewpointId={activeViewpointId}
          selectedTarget={selectedTarget}
          hoveredTarget={hoveredTarget}
          state={state}
          reducedMotion={isReduced}
          dragActive={dragActive || isSplitting}
          orbitLockRef={orbitLockRef}
          roomDims={sceneDoc?.room.dimsM}
          openings={sceneDoc?.room.openings}
          customPolygon={sceneDoc?.room.customPolygon}
          selectedObjectId={selectedObjectId}
          navMode={navMode}
          cameraActionSignal={cameraActionSignal}
        />

        <MultiAngleSnapshotBridge
          roomPack={room}
          roomDims={sceneDoc?.room.dimsM}
          customPolygon={sceneDoc?.room.customPolygon}
        />

        <PerfGuard tier={tier} onTierDrop={onTierDrop} />
      </Canvas>
      </CanvasErrorGuard>

      {/* Left-Edge Seamless Before / After Vertical Comparison Hairline & Handle */}
      {sceneDoc ? (
        <div
          aria-hidden={false}
          className="pointer-events-none fixed inset-y-0 left-0 right-0 z-[19]"
        >
          {/* Floating BEFORE / AFTER badges when dragged rightward */}
          {compareSplit > 0.04 ? (
            <>
              <span
                style={{ left: `max(12px, calc(${(compareSplit * 100).toFixed(2)}% - 84px))` }}
                className="glass-surface-stage fixed top-[calc(var(--studio-top,72px)+64px)] rounded-full px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] uppercase shadow-sm"
              >
                Before
              </span>
              <span
                style={{ left: `min(calc(100% - 88px), calc(${(compareSplit * 100).toFixed(2)}% + 14px))` }}
                className="glass-surface-stage fixed top-[calc(var(--studio-top,72px)+64px)] rounded-full px-3 py-1 font-mono text-[10px] font-medium tracking-[0.16em] uppercase shadow-sm"
              >
                After
              </span>
            </>
          ) : null}

          <div
            style={{
              left: compareSplit <= 0.005 ? "14px" : `${(compareSplit * 100).toFixed(2)}%`,
              transform: compareSplit <= 0.005 ? "none" : "translateX(-50%)",
            }}
            className="pointer-events-none fixed top-[calc(var(--studio-top,72px)+14px)] bottom-[82px] md:bottom-6"
          >
            {/* Full-height subtle vertical dividing hairline */}
            <div
              className={`h-full w-[1.5px] ${
                compareSplit <= 0.005 ? "ml-[14px]" : "mx-auto"
              } ${
                compareSplit > 0.005
                  ? "bg-[var(--gold-400)] shadow-[0_0_12px_rgba(200,155,84,0.65)]"
                  : isDark
                    ? "bg-[var(--gold-400)]/45"
                    : "bg-[#6E4F22]/38"
              }`}
            />

            {/* Touch-safe cursor/finger drag & tap handle */}
            <div
              role="slider"
              tabIndex={0}
              aria-label="Before and After comparison slider — drag right or tap to compare"
              aria-valuemin={0}
              aria-valuemax={96}
              aria-valuenow={Math.round(compareSplit * 100)}
              style={{ touchAction: "none" }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setCompareSplit((prev) => Math.min(0.95, prev <= 0.02 ? 0.5 : prev + 0.06));
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setCompareSplit((prev) => (prev <= 0.08 ? 0 : prev - 0.06));
                } else if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setCompareSplit((prev) => (prev > 0.05 ? 0 : 0.5));
                } else if (e.key === "Escape") {
                  setCompareSplit(0);
                }
              }}
              onPointerDown={(e) => {
                e.stopPropagation();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Synthetic/touch browsers may reject capture
                }
                compareDownXRef.current = e.clientX;
                compareStartSplitRef.current = compareSplit;
                setIsSplitting(true);
              }}
              onPointerMove={(e) => {
                if (!isSplitting) return;
                e.stopPropagation();
                const moved =
                  compareDownXRef.current !== null
                    ? Math.abs(e.clientX - compareDownXRef.current)
                    : 99;
                if (moved >= 6) {
                  updateCompareFromClientX(e.clientX);
                }
              }}
              onPointerUp={(e) => {
                if (!isSplitting) return;
                e.stopPropagation();
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // Ignore if capture released
                }
                const moved =
                  compareDownXRef.current !== null
                    ? Math.abs(e.clientX - compareDownXRef.current)
                    : 99;
                compareDownXRef.current = null;
                setIsSplitting(false);
                if (moved < 6) {
                  // Clean 1-tap toggle on mobile & desktop
                  setCompareSplit(compareStartSplitRef.current > 0.05 ? 0 : 0.5);
                } else if (compareSplit < 0.04) {
                  setCompareSplit(0);
                }
              }}
              onPointerCancel={(e) => {
                try {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                } catch {
                  // Ignore
                }
                compareDownXRef.current = null;
                setIsSplitting(false);
              }}
              onLostPointerCapture={() => {
                compareDownXRef.current = null;
                setIsSplitting(false);
              }}
              className={`glass-surface-stage glass-surface-interactive pointer-events-auto absolute top-1/2 flex min-h-[38px] -translate-y-1/2 cursor-ew-resize touch-none select-none items-center gap-1 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] font-medium shadow-md transition-colors ${
                compareSplit <= 0.005 ? "left-0" : "left-1/2 -translate-x-1/2"
              } ${isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"}`}
              title="Tap or drag right to compare Before / After"
            >
              {compareSplit > 0.005 ? <span aria-hidden="true">‹</span> : null}
              <GripVertical size={13} aria-hidden="true" className="opacity-80" />
              <span aria-hidden="true">›</span>
            </div>
          </div>
        </div>
      ) : null}

      {/* Ref-driven floating desktop hover pill (zero React re-renders on mousemove) */}
      <div
        ref={hoverPillRef}
        aria-hidden="true"
        style={{ opacity: 0, transform: "translate3d(0px, 0px, 0px)" }}
        className={`pointer-events-none absolute top-0 left-0 z-20 hidden items-center gap-2 rounded-full border border-[var(--gold-400)] bg-[var(--ivory-50)]/95 px-3.5 py-1.5 text-xs font-medium text-[var(--burgundy-800)] shadow-[var(--shadow-sheet)] backdrop-blur-sm will-change-transform md:inline-flex ${
          isReduced ? "" : "transition-opacity duration-150"
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--gold-700)]" aria-hidden="true" />
        <span className="text-[11px] font-normal text-[var(--ink-muted)]">
          {hoveredObject ? "Click to move & style ·" : "Click to restyle ·"}
        </span>
        <span>{hoveredLabel ?? ""}</span>
      </div>

      {/* Camera Mode Capsule (Desktop & Mobile): Orbit · 360° Turnaround · Walk + Zoom & Reset */}
      <div
        role="toolbar"
        aria-label="3D camera navigation mode"
        data-glass-tone={isDark ? "dark" : "light"}
        className={`glass-surface-stage fixed right-2.5 bottom-[126px] z-20 flex flex-col items-center gap-1 rounded-full p-1 transition-opacity duration-150 md:right-4 md:bottom-14 md:flex-row md:px-1.5 ${
          isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
        } ${hideNavigationHud ? "pointer-events-none opacity-0" : "pointer-events-auto"}`}
      >
        <button
          type="button"
          aria-pressed={navMode === "look"}
          onClick={() => setNavMode("look")}
          aria-label="Orbit view mode"
          title="Orbit view"
          className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors md:w-auto md:gap-1.5 md:px-3 ${
            navMode === "look"
              ? "bg-[#4A0E1E] text-[#FAF9F6] [[data-surface=dark]_&]:bg-[#E8C98F] [[data-surface=dark]_&]:text-[#16050B]"
              : "hover:bg-current/10"
          }`}
        >
          <Compass size={15} aria-hidden="true" />
          <span className="hidden text-[11px] font-medium md:inline">Orbit</span>
        </button>
        <button
          type="button"
          aria-pressed={navMode === "turn"}
          onClick={() => setNavMode("turn")}
          aria-label="360° turnaround mode (look around from where you stand)"
          title="360° Turnaround"
          className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors md:w-auto md:gap-1.5 md:px-3 ${
            navMode === "turn"
              ? "bg-[#4A0E1E] text-[#FAF9F6] [[data-surface=dark]_&]:bg-[#E8C98F] [[data-surface=dark]_&]:text-[#16050B]"
              : "hover:bg-current/10"
          }`}
        >
          <RotateCw size={15} aria-hidden="true" />
          <span className="hidden text-[11px] font-medium md:inline">Turn 360°</span>
        </button>
        <button
          type="button"
          aria-pressed={navMode === "walk"}
          onClick={() => setNavMode("walk")}
          aria-label="Walk across floor mode"
          title="Walk across floor"
          className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors md:w-auto md:gap-1.5 md:px-3 ${
            navMode === "walk"
              ? "bg-[#4A0E1E] text-[#FAF9F6] [[data-surface=dark]_&]:bg-[#E8C98F] [[data-surface=dark]_&]:text-[#16050B]"
              : "hover:bg-current/10"
          }`}
        >
          <Footprints size={15} aria-hidden="true" />
          <span className="hidden text-[11px] font-medium md:inline">Walk</span>
        </button>
        <span aria-hidden="true" className="my-0.5 h-px w-5 bg-current/15 md:my-0 md:mx-0.5 md:h-5 md:w-px" />
        <button
          type="button"
          onClick={() => triggerCameraAction("zoom-in")}
          aria-label="Step closer"
          title="Step closer"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-current/10"
        >
          <ZoomIn size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => triggerCameraAction("zoom-out")}
          aria-label="Step back"
          title="Step back"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-current/10"
        >
          <ZoomOut size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => triggerCameraAction("reset")}
          aria-label="Recentre room view"
          title="Recentre room view"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-current/10"
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>

      {/* Subtle studio orbit hint (xl+ only) */}
      <div className="pointer-events-none absolute right-4 bottom-4 z-10 hidden rounded-full border border-[rgb(43_26_31_/_0.14)] bg-[var(--ivory-50)]/85 px-3 py-1 text-[11px] text-[var(--ink-muted)] backdrop-blur-sm xl:block">
        {navMode === "turn"
          ? "360° Turnaround active · Drag anywhere to look around from where you stand"
          : navMode === "walk"
            ? "Walk mode active · Drag to glide smoothly across the room"
            : "Click any piece to stay in place & style · Toggle Turn 360° to look behind you"}
      </div>
    </div>
  );
}

function SplitComparePass({
  split,
  beforeGroupRef,
  afterGroupRef,
}: {
  split: number;
  beforeGroupRef: { current: THREE.Group | null };
  afterGroupRef: { current: THREE.Group | null };
}) {
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    invalidate();
  }, [split, invalidate]);

  useFrame(({ gl, scene, camera, size }) => {
    const clamped = Math.max(0, Math.min(1, split));
    const splitPx = Math.round(clamped * size.width);
    const rightW = Math.max(0, size.width - splitPx);
    const prevAutoClear = gl.autoClear;
    gl.autoClear = false;
    gl.clear();

    gl.setScissorTest(true);
    if (splitPx > 0) {
      gl.setScissor(0, 0, splitPx, size.height);
      if (beforeGroupRef.current) beforeGroupRef.current.visible = true;
      if (afterGroupRef.current) afterGroupRef.current.visible = false;
      gl.render(scene, camera);
    }
    if (rightW > 0) {
      gl.setScissor(splitPx, 0, rightW, size.height);
      if (beforeGroupRef.current) beforeGroupRef.current.visible = false;
      if (afterGroupRef.current) afterGroupRef.current.visible = true;
      gl.render(scene, camera);
    }
    gl.setScissorTest(false);
    if (beforeGroupRef.current) beforeGroupRef.current.visible = false;
    if (afterGroupRef.current) afterGroupRef.current.visible = true;
    gl.autoClear = prevAutoClear;
  }, 1);

  return null;
}
