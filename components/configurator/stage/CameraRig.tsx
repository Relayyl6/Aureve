"use client";

import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { DesignState } from "@/lib/configurator/schema";
import {
  cameraConfig,
  DEFAULT_VIEWPOINT_POSE,
  easeInOutSine,
  getRoomCameraBounds,
  getViewpointGlideDurationMs,
  resolveDynamicRoomViewpoint,
  type OpeningCameraAnchor,
  type RoomCameraBounds,
} from "@/lib/configurator/camera";
import { clampFootprintInsidePolygon, isPointInPolygon } from "@/lib/scene/spatial";
import type { RoomTarget } from "@/components/configurator/rooms/ProceduralMaterials";

export type CameraNavMode = "look" | "turn" | "walk";

export type CameraRigProps = {
  roomId: string;
  viewpointId: string;
  selectedTarget: RoomTarget | null;
  hoveredTarget: RoomTarget | null;
  state: DesignState;
  reducedMotion: boolean;
  /** Pauses OrbitControls while the user is directly dragging a 3D object */
  dragActive?: boolean;
  /** Synchronous drag/rotate lock ref checked before React state flushes */
  orbitLockRef?: { current: boolean };
  /** Optional adaptive room dimensions for custom/floorplan room sizes */
  roomDims?: { widthM: number; depthM: number; heightM: number };
  /** Architectural openings (doors, windows, archways) for dynamic Window viewpoint alignment */
  openings?: readonly OpeningCameraAnchor[];
  /** Custom drawn polygon walls for keeping camera orbit/pan strictly inside room walls */
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>;
  /** Optional v2 selected SceneObject id (kept purely for invalidation — never hijacks user camera) */
  selectedObjectId?: string | null;
  /** Camera gesture mode: 'look' orbits, 'turn' rotates 360° on the spot, 'walk' pans across the floor */
  navMode?: CameraNavMode;
  /** Imperative camera zoom/reset step triggered from HUD */
  cameraActionSignal?: { seq: number; kind: "zoom-in" | "zoom-out" | "reset" } | null;
};

type CameraTransition = {
  active: boolean;
  startMs: number;
  durationMs: number;
  moveCamera: boolean;
  fromPos: THREE.Vector3;
  toPos: THREE.Vector3;
  fromTarget: THREE.Vector3;
  toTarget: THREE.Vector3;
};

function getAdaptiveCameraBounds(
  roomId: string,
  roomDims?: { widthM: number; depthM: number; heightM: number },
): RoomCameraBounds {
  if (!roomDims) return getRoomCameraBounds(roomId);
  const halfW = roomDims.widthM / 2;
  const halfD = roomDims.depthM / 2;
  const padCam = 0.24;
  const padTarget = 0.32;
  return {
    targetX: [-Math.max(0.5, halfW - padTarget), Math.max(0.5, halfW - padTarget)],
    targetY: [0.25, Math.max(1.6, roomDims.heightM - 0.55)],
    targetZ: [-Math.max(0.5, halfD - padTarget), Math.max(0.5, halfD - padTarget)],
    cameraX: [-Math.max(0.6, halfW - padCam), Math.max(0.6, halfW - padCam)],
    cameraY: [0.5, Math.max(1.8, roomDims.heightM - 0.2)],
    cameraZ: [-Math.max(0.6, halfD - padCam), Math.max(0.6, halfD - padCam)],
    minDistance: 0.65,
    maxDistance: Math.max(5.6, Math.hypot(roomDims.widthM, roomDims.depthM) * 0.96),
    minPolarAngle: Math.PI * 0.14,
    maxPolarAngle: Math.PI * 0.52,
  };
}

function clampTargetToBounds(target: THREE.Vector3, bounds: RoomCameraBounds): void {
  target.set(
    THREE.MathUtils.clamp(target.x, bounds.targetX[0], bounds.targetX[1]),
    THREE.MathUtils.clamp(target.y, bounds.targetY[0], bounds.targetY[1]),
    THREE.MathUtils.clamp(target.z, bounds.targetZ[0], bounds.targetZ[1]),
  );
}

function clampPositionToBounds(
  position: THREE.Vector3,
  bounds: RoomCameraBounds,
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>,
): void {
  position.set(
    THREE.MathUtils.clamp(position.x, bounds.cameraX[0], bounds.cameraX[1]),
    THREE.MathUtils.clamp(position.y, bounds.cameraY[0], bounds.cameraY[1]),
    THREE.MathUtils.clamp(position.z, bounds.cameraZ[0], bounds.cameraZ[1]),
  );
  if (customPolygon && customPolygon.length >= 3) {
    const margin = isPointInPolygon(position.x, position.z, customPolygon) ? 0.22 : 0.24;
    const clamped = clampFootprintInsidePolygon(position.x, position.z, 0.06, 0.06, customPolygon, margin);
    position.x = clamped.x;
    position.z = clamped.z;
  }
}

function clampTargetToPolygon(
  target: THREE.Vector3,
  bounds: RoomCameraBounds,
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>,
): void {
  clampTargetToBounds(target, bounds);
  if (customPolygon && customPolygon.length >= 3) {
    const clamped = clampFootprintInsidePolygon(target.x, target.z, 0.04, 0.04, customPolygon, 0.12);
    target.x = clamped.x;
    target.z = clamped.z;
  }
}

/**
 * Demand-driven OrbitControls + viewpoint glide + focus-on-selection camera rig.
 * - Cancels any active camera glide immediately on user drag/wheel (`onStart`).
 * - Clamps camera position & orbit target within room-specific architectural bounds.
 * - Gently shifts orbit target ~45% toward a newly selected 3D slot without jarring jumps.
 * - Reduced-motion behaviour: viewpoint transitions and slot focus cut instantaneously (0 ms).
 */
export function CameraRig({
  roomId,
  viewpointId,
  selectedTarget,
  hoveredTarget,
  state,
  reducedMotion,
  dragActive = false,
  orbitLockRef,
  roomDims,
  openings,
  customPolygon,
  selectedObjectId = null,
  navMode = "look",
  cameraActionSignal = null,
}: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const viewportWidth = useThree((s) => s.size.width);
  const isCompactViewport = viewportWidth > 0 && viewportWidth < 768;

  const bounds = getAdaptiveCameraBounds(roomId, roomDims);
  const boundsRef = useRef<RoomCameraBounds>(bounds);
  const customPolygonRef = useRef(customPolygon);
  const prevRoomRef = useRef<string | null>(null);
  const prevViewpointRef = useRef<string | null>(null);
  const lastHandledSeqRef = useRef<number>(0);
  const latestViewContextRef = useRef({ roomId, viewpointId, roomDims, openings, customPolygon });
  const isApplyingTweenRef = useRef<boolean>(false);
  const pendingSnapPoseRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  latestViewContextRef.current = { roomId, viewpointId, roomDims, openings, customPolygon };

  useEffect(() => {
    customPolygonRef.current = customPolygon;
  }, [customPolygon]);

  const transitionRef = useRef<CameraTransition>({
    active: false,
    startMs: 0,
    durationMs: cameraConfig.viewpointGlideMs,
    moveCamera: true,
    fromPos: new THREE.Vector3(...DEFAULT_VIEWPOINT_POSE.position),
    toPos: new THREE.Vector3(...DEFAULT_VIEWPOINT_POSE.position),
    fromTarget: new THREE.Vector3(...DEFAULT_VIEWPOINT_POSE.target),
    toTarget: new THREE.Vector3(...DEFAULT_VIEWPOINT_POSE.target),
  });

  useEffect(() => {
    boundsRef.current = bounds;
  }, [bounds]);

  // Cancel any camera glide immediately when object drag begins
  useEffect(() => {
    const controls = controlsRef.current;
    if (dragActive) {
      transitionRef.current.active = false;
      pendingSnapPoseRef.current = null;
      if (controls) controls.enabled = false;
    } else if (controls && !orbitLockRef?.current) {
      controls.enabled = true;
    }
    invalidate();
  }, [dragActive, orbitLockRef, invalidate]);

  // Lightweight demand-frame trigger on any scene state, selection, or hover change
  useEffect(() => {
    invalidate();
  }, [state, selectedTarget, selectedObjectId, hoveredTarget, invalidate]);

  // Smooth viewpoint glide ONLY when (roomId, viewpointId) actually changes
  useEffect(() => {
    const isRoomSwitch = prevRoomRef.current !== roomId;
    const isSameViewpoint = !isRoomSwitch && prevViewpointRef.current === viewpointId;

    prevRoomRef.current = roomId;
    prevViewpointRef.current = viewpointId;

    if (isSameViewpoint) return;

    const pose = resolveDynamicRoomViewpoint(roomId, viewpointId, roomDims, openings);
    const roomBounds = getAdaptiveCameraBounds(roomId, roomDims);
    const nextPos = new THREE.Vector3(pose.position[0], pose.position[1], pose.position[2]);
    const nextTarget = new THREE.Vector3(pose.target[0], pose.target[1], pose.target[2]);
    clampPositionToBounds(nextPos, roomBounds, customPolygon);
    clampTargetToPolygon(nextTarget, roomBounds, customPolygon);

    const controls = controlsRef.current;
    const durationMs = isRoomSwitch ? 0 : getViewpointGlideDurationMs(reducedMotion);

    if (!controls) {
      transitionRef.current.active = false;
      pendingSnapPoseRef.current = { pos: nextPos, target: nextTarget };
      invalidate();
      return;
    }

    pendingSnapPoseRef.current = null;

    if (durationMs === 0) {
      transitionRef.current.active = false;
      isApplyingTweenRef.current = true;
      controls.object.position.copy(nextPos);
      controls.target.copy(nextTarget);
      controls.update();
      isApplyingTweenRef.current = false;
      invalidate();
      return;
    }

    transitionRef.current = {
      active: true,
      startMs: performance.now(),
      durationMs,
      moveCamera: true,
      fromPos: controls.object.position.clone(),
      toPos: nextPos,
      fromTarget: controls.target.clone(),
      toTarget: nextTarget,
    };
    invalidate();
  }, [roomId, viewpointId, roomDims, openings, customPolygon, reducedMotion, invalidate]);

  // Clicking an object or toggling moving parts NEVER snaps/moves the user's camera back to landing.
  // Camera moves ONLY on explicit Viewpoint selection, Room switch, or Reset View action.

  // Explicit HUD Zoom In / Zoom Out / Reset View imperative transitions (strictly once per seq)
  useEffect(() => {
    if (!cameraActionSignal || cameraActionSignal.seq === lastHandledSeqRef.current) return;
    lastHandledSeqRef.current = cameraActionSignal.seq;

    const controls = controlsRef.current;
    if (!controls) return;
    const {
      roomId: curRoomId,
      viewpointId: curViewpointId,
      roomDims: curDims,
      openings: curOpenings,
      customPolygon: curPoly,
    } = latestViewContextRef.current;
    const activeBounds = boundsRef.current;
    const fromPos = controls.object.position.clone();
    const fromTarget = controls.target.clone();
    const toPos = fromPos.clone();
    const toTarget = fromTarget.clone();

    if (cameraActionSignal.kind === "reset") {
      const pose = resolveDynamicRoomViewpoint(curRoomId, curViewpointId, curDims, curOpenings);
      toPos.set(pose.position[0], pose.position[1], pose.position[2]);
      toTarget.set(pose.target[0], pose.target[1], pose.target[2]);
      clampPositionToBounds(toPos, activeBounds, curPoly);
      clampTargetToPolygon(toTarget, activeBounds, curPoly);
    } else {
      const offset = fromPos.clone().sub(fromTarget);
      const dist = Math.max(0.4, offset.length());
      const scaleFactor = cameraActionSignal.kind === "zoom-in" ? 0.72 : 1.35;
      const nextDist = THREE.MathUtils.clamp(
        dist * scaleFactor,
        activeBounds.minDistance,
        activeBounds.maxDistance,
      );
      offset.normalize().multiplyScalar(nextDist);
      toPos.copy(fromTarget).add(offset);
      clampPositionToBounds(toPos, activeBounds, curPoly);
    }

    if (reducedMotion) {
      transitionRef.current.active = false;
      isApplyingTweenRef.current = true;
      controls.object.position.copy(toPos);
      controls.target.copy(toTarget);
      controls.update();
      isApplyingTweenRef.current = false;
      invalidate();
      return;
    }

    transitionRef.current = {
      active: true,
      startMs: performance.now(),
      durationMs: 320,
      moveCamera: true,
      fromPos,
      toPos,
      fromTarget,
      toTarget,
    };
    invalidate();
  }, [cameraActionSignal, reducedMotion, invalidate]);

  // 360° Free Turnaround mode: drag horizontally/vertically to look smoothly all around
  // while keeping the viewer's standing camera position fixed in place.
  useEffect(() => {
    if (navMode !== "turn") return;
    const domEl = gl.domElement;
    if (!domEl) return;

    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let baseTheta = 0;
    let basePhi = Math.PI / 2;
    let lookDist = 0.75;
    let baseCamPos = new THREE.Vector3();
    const activeTouchIds = new Set<number>();

    const onPointerDown = (e: PointerEvent) => {
      if (dragActive || orbitLockRef?.current) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.pointerType === "touch") {
        activeTouchIds.add(e.pointerId);
        if (activeTouchIds.size > 1) {
          activePointerId = null;
          return;
        }
      }
      const controls = controlsRef.current;
      if (!controls) return;

      transitionRef.current.active = false;
      pendingSnapPoseRef.current = null;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      baseCamPos = controls.object.position.clone();
      const lookVec = controls.target.clone().sub(baseCamPos);
      lookDist = THREE.MathUtils.clamp(lookVec.length(), 0.5, 1.4);
      const sph = new THREE.Spherical().setFromVector3(lookVec);
      baseTheta = sph.theta;
      basePhi = sph.phi;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activePointerId !== e.pointerId) return;
      if (dragActive || orbitLockRef?.current) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) < 3) return;
      const controls = controlsRef.current;
      if (!controls) return;

      const sensitivity = isCompactViewport ? 0.0054 : 0.0038;
      const nextTheta = baseTheta - dx * sensitivity;
      const nextPhi = THREE.MathUtils.clamp(basePhi - dy * sensitivity, 0.55, Math.PI - 0.55);
      const nextOffset = new THREE.Vector3().setFromSphericalCoords(lookDist, nextPhi, nextTheta);

      isApplyingTweenRef.current = true;
      controls.object.position.copy(baseCamPos);
      controls.target.copy(baseCamPos).add(nextOffset);
      controls.update();
      isApplyingTweenRef.current = false;
      invalidate();
    };

    const endGesture = (e: PointerEvent) => {
      if (e.pointerType === "touch") activeTouchIds.delete(e.pointerId);
      if (activePointerId === e.pointerId) activePointerId = null;
    };

    domEl.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", endGesture);
    window.addEventListener("pointercancel", endGesture);
    return () => {
      domEl.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", endGesture);
      window.removeEventListener("pointercancel", endGesture);
    };
  }, [dragActive, gl.domElement, invalidate, isCompactViewport, navMode, orbitLockRef]);

  const handleControlStart = useCallback(() => {
    // Immediately yield to pointer drag, pinch, or scroll wheel
    transitionRef.current.active = false;
    pendingSnapPoseRef.current = null;
  }, []);

  const handleControlChange = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const activeBounds = boundsRef.current;
    const activePoly = customPolygonRef.current;
    if (navMode !== "turn") {
      clampTargetToPolygon(controls.target, activeBounds, activePoly);
    }
    clampPositionToBounds(controls.object.position, activeBounds, activePoly);

    if (!isApplyingTweenRef.current) {
      invalidate();
    }
  }, [invalidate, navMode]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const pending = pendingSnapPoseRef.current;
    if (pending) {
      pendingSnapPoseRef.current = null;
      isApplyingTweenRef.current = true;
      controls.object.position.copy(pending.pos);
      controls.target.copy(pending.target);
      controls.update();
      isApplyingTweenRef.current = false;
      return;
    }

    const tr = transitionRef.current;
    if (!tr.active) return;

    const elapsed = performance.now() - tr.startMs;
    const rawT = tr.durationMs > 0 ? Math.min(1, elapsed / tr.durationMs) : 1;
    const easedT = easeInOutSine(rawT);

    isApplyingTweenRef.current = true;
    const activePoly = customPolygonRef.current;
    if (tr.moveCamera) {
      controls.object.position.lerpVectors(tr.fromPos, tr.toPos, easedT);
      clampPositionToBounds(controls.object.position, boundsRef.current, activePoly);
    }
    controls.target.lerpVectors(tr.fromTarget, tr.toTarget, easedT);
    const activeBounds = boundsRef.current;
    if (navMode !== "turn") {
      clampTargetToPolygon(controls.target, boundsRef.current, activePoly);
    } else {
      void activeBounds;
    }
    controls.update();
    isApplyingTweenRef.current = false;

    if (rawT >= 1) {
      tr.active = false;
      return;
    }

    invalidate();
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enabled={!dragActive && !orbitLockRef?.current}
      enableDamping
      dampingFactor={isCompactViewport ? 0.095 : 0.075}
      enableRotate={navMode !== "turn"}
      enablePan={navMode !== "turn"}
      screenSpacePanning={false}
      panSpeed={navMode === "walk" ? 0.96 : isCompactViewport ? 0.72 : 0.52}
      rotateSpeed={isCompactViewport ? 0.96 : 0.68}
      zoomSpeed={isCompactViewport ? 1.05 : 0.84}
      touches={
        navMode === "turn"
          ? { TWO: THREE.TOUCH.DOLLY_ROTATE }
          : navMode === "walk"
            ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }
            : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
      }
      mouseButtons={
        navMode === "turn"
          ? { MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
          : navMode === "walk"
            ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
            : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
      }
      minDistance={navMode === "turn" ? 0.35 : bounds.minDistance}
      maxDistance={bounds.maxDistance}
      minPolarAngle={bounds.minPolarAngle}
      maxPolarAngle={bounds.maxPolarAngle}
      onStart={handleControlStart}
      onChange={handleControlChange}
    />
  );
}
