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
  getFocusGlideDurationMs,
  getRoomCameraBounds,
  getViewpointGlideDurationMs,
  resolveDynamicRoomViewpoint,
  type OpeningCameraAnchor,
  type RoomCameraBounds,
} from "@/lib/configurator/camera";
import type { RoomTarget } from "@/components/configurator/rooms/ProceduralMaterials";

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
  /** Optional v2 selected SceneObject id for gentle focus framing */
  selectedObjectId?: string | null;
  /** Mobile 1-finger camera mode: 'look' rotates view, 'walk' glides smoothly across the floor */
  navMode?: "look" | "walk";
  /** Imperative camera zoom/reset step triggered from mobile HUD */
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

function clampPositionToBounds(position: THREE.Vector3, bounds: RoomCameraBounds): void {
  position.set(
    THREE.MathUtils.clamp(position.x, bounds.cameraX[0], bounds.cameraX[1]),
    THREE.MathUtils.clamp(position.y, bounds.cameraY[0], bounds.cameraY[1]),
    THREE.MathUtils.clamp(position.z, bounds.cameraZ[0], bounds.cameraZ[1]),
  );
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
  selectedObjectId = null,
  navMode = "look",
  cameraActionSignal = null,
}: CameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const invalidate = useThree((s) => s.invalidate);
  const scene = useThree((s) => s.scene);
  const viewportWidth = useThree((s) => s.size.width);
  const isCompactViewport = viewportWidth > 0 && viewportWidth < 768;

  const bounds = getAdaptiveCameraBounds(roomId, roomDims);
  const boundsRef = useRef<RoomCameraBounds>(bounds);
  const prevRoomRef = useRef<string | null>(null);
  const prevViewpointRef = useRef<string | null>(null);
  const prevSelectedKeyRef = useRef<string | null>(null);
  const isApplyingTweenRef = useRef<boolean>(false);
  const pendingSnapPoseRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);

  // Reusable scratch objects to keep useFrame & focus lookups allocation-free
  const scratchBoxRef = useRef<THREE.Box3>(new THREE.Box3());
  const scratchCenterRef = useRef<THREE.Vector3>(new THREE.Vector3());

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
    clampPositionToBounds(nextPos, roomBounds);
    clampTargetToBounds(nextTarget, roomBounds);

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
  }, [roomId, viewpointId, roomDims, openings, reducedMotion, invalidate]);

  // Focus-on-selection: gently ease orbit target ~45% toward a newly selected 3D slot or SceneObject
  useEffect(() => {
    if (dragActive) return;

    const nextKey = selectedObjectId
      ? `${roomId}:obj:${selectedObjectId}`
      : selectedTarget
        ? `${roomId}:${selectedTarget.kind}:${selectedTarget.id}`
        : null;
    if (prevSelectedKeyRef.current === nextKey) return;
    prevSelectedKeyRef.current = nextKey;

    const controls = controlsRef.current;
    if (!controls) return;

    let targetObject: THREE.Object3D | undefined;
    if (selectedObjectId) {
      targetObject = scene.getObjectByName(`obj__${selectedObjectId}`);
    } else if (selectedTarget?.kind === "slot") {
      targetObject = scene.getObjectByName(`slot__${selectedTarget.id}`);
    }
    if (!targetObject) return;

    const box = scratchBoxRef.current;
    box.setFromObject(targetObject);
    if (box.isEmpty()) return;

    const center = scratchCenterRef.current;
    box.getCenter(center);

    const currentTarget = controls.target.clone();
    const desiredTarget = currentTarget.clone().lerp(center, cameraConfig.focusBlendFactor);
    clampTargetToBounds(desiredTarget, boundsRef.current);

    // Skip imperceptible micro-adjustments
    if (currentTarget.distanceToSquared(desiredTarget) < 0.0004) return;

    const durationMs = getFocusGlideDurationMs(reducedMotion);
    if (durationMs === 0) {
      transitionRef.current.active = false;
      isApplyingTweenRef.current = true;
      controls.target.copy(desiredTarget);
      controls.update();
      isApplyingTweenRef.current = false;
      invalidate();
      return;
    }

    const currentPos = controls.object.position.clone();
    transitionRef.current = {
      active: true,
      startMs: performance.now(),
      durationMs,
      moveCamera: false,
      fromPos: currentPos,
      toPos: currentPos,
      fromTarget: currentTarget,
      toTarget: desiredTarget,
    };
    invalidate();
  }, [selectedTarget, selectedObjectId, dragActive, roomId, reducedMotion, scene, invalidate]);

  // One-tap mobile zoom closer / zoom wider / reset view imperative transitions
  useEffect(() => {
    if (!cameraActionSignal) return;
    const controls = controlsRef.current;
    if (!controls) return;
    const activeBounds = boundsRef.current;
    const fromPos = controls.object.position.clone();
    const fromTarget = controls.target.clone();
    const toPos = fromPos.clone();
    const toTarget = fromTarget.clone();

    if (cameraActionSignal.kind === "reset") {
      const pose = resolveDynamicRoomViewpoint(roomId, viewpointId, roomDims, openings);
      toPos.set(pose.position[0], pose.position[1], pose.position[2]);
      toTarget.set(pose.target[0], pose.target[1], pose.target[2]);
      clampPositionToBounds(toPos, activeBounds);
      clampTargetToBounds(toTarget, activeBounds);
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
      clampPositionToBounds(toPos, activeBounds);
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
  }, [cameraActionSignal, roomId, viewpointId, roomDims, openings, reducedMotion, invalidate]);

  const handleControlStart = useCallback(() => {
    // Immediately yield to pointer drag, pinch, or scroll wheel
    transitionRef.current.active = false;
    pendingSnapPoseRef.current = null;
  }, []);

  const handleControlChange = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const activeBounds = boundsRef.current;
    clampTargetToBounds(controls.target, activeBounds);
    clampPositionToBounds(controls.object.position, activeBounds);

    if (!isApplyingTweenRef.current) {
      invalidate();
    }
  }, [invalidate]);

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
    if (tr.moveCamera) {
      controls.object.position.lerpVectors(tr.fromPos, tr.toPos, easedT);
      clampPositionToBounds(controls.object.position, boundsRef.current);
    }
    controls.target.lerpVectors(tr.fromTarget, tr.toTarget, easedT);
    clampTargetToBounds(controls.target, boundsRef.current);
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
      enablePan
      screenSpacePanning={false}
      panSpeed={navMode === "walk" ? 0.96 : isCompactViewport ? 0.72 : 0.52}
      rotateSpeed={isCompactViewport ? 0.96 : 0.68}
      zoomSpeed={isCompactViewport ? 1.05 : 0.84}
      touches={
        navMode === "walk"
          ? { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }
          : { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }
      }
      mouseButtons={
        navMode === "walk"
          ? { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
          : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }
      }
      minDistance={bounds.minDistance}
      maxDistance={bounds.maxDistance}
      minPolarAngle={bounds.minPolarAngle}
      maxPolarAngle={bounds.maxPolarAngle}
      onStart={handleControlStart}
      onChange={handleControlChange}
    />
  );
}
