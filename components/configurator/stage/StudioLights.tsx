"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { DesignState, LightingPreset } from "@/lib/configurator/schema";
import { easeInOutSine } from "@/lib/configurator/camera";
import {
  getLightCrossfadeDurationMs,
  getRoomLightRig,
  interpolateWeight,
  type RoomLightRig,
} from "@/lib/configurator/lighting";
import { getTierRenderProfile, type DeviceTier } from "@/lib/configurator/tier";

export type StudioLightsProps = {
  presetId: LightingPreset;
  groups?: DesignState["lighting"]["groups"];
  tier: Exclude<DeviceTier, "T3">;
  reducedMotion: boolean;
};

type LightSnapshot = {
  background: THREE.Color;
  exposure: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  fillColor: THREE.Color;
  fillIntensity: number;
  ceilingColor: THREE.Color;
  ceilingIntensity: number;
  lampPrimaryColor: THREE.Color;
  lampPrimaryIntensity: number;
  lampSecondaryColor: THREE.Color;
  lampSecondaryIntensity: number;
};

function createSnapshotFromRig(rig: RoomLightRig): LightSnapshot {
  return {
    background: new THREE.Color(rig.background),
    exposure: rig.exposure,
    hemiSky: new THREE.Color(rig.hemisphere.skyColor),
    hemiGround: new THREE.Color(rig.hemisphere.groundColor),
    hemiIntensity: rig.hemisphere.intensity,
    keyColor: new THREE.Color(rig.keyLight.color),
    keyIntensity: rig.keyLight.intensity,
    fillColor: new THREE.Color(rig.fillLight.color),
    fillIntensity: rig.fillLight.intensity,
    ceilingColor: new THREE.Color(rig.ceilingLight.color),
    ceilingIntensity: rig.ceilingLight.intensity,
    lampPrimaryColor: new THREE.Color(rig.lampPrimary.color),
    lampPrimaryIntensity: rig.lampPrimary.intensity,
    lampSecondaryColor: new THREE.Color(rig.lampSecondary.color),
    lampSecondaryIntensity: rig.lampSecondary.intensity,
  };
}

function copyRigIntoSnapshot(target: LightSnapshot, rig: RoomLightRig): void {
  target.background.set(rig.background);
  target.exposure = rig.exposure;
  target.hemiSky.set(rig.hemisphere.skyColor);
  target.hemiGround.set(rig.hemisphere.groundColor);
  target.hemiIntensity = rig.hemisphere.intensity;
  target.keyColor.set(rig.keyLight.color);
  target.keyIntensity = rig.keyLight.intensity;
  target.fillColor.set(rig.fillLight.color);
  target.fillIntensity = rig.fillLight.intensity;
  target.ceilingColor.set(rig.ceilingLight.color);
  target.ceilingIntensity = rig.ceilingLight.intensity;
  target.lampPrimaryColor.set(rig.lampPrimary.color);
  target.lampPrimaryIntensity = rig.lampPrimary.intensity;
  target.lampSecondaryColor.set(rig.lampSecondary.color);
  target.lampSecondaryIntensity = rig.lampSecondary.intensity;
}

/**
 * Zero-remount architectural lighting rig with smooth ~320 ms crossfades across
 * lighting presets (`daylight`, `golden`, `evening`, `night`) and additive light
 * group overrides (`daylight`, `ceiling`, `lamps`).
 * - Idles at 0% GPU in `frameloop="demand"` once transitions complete.
 * - Uses tuned PCF directional soft shadows (no remounting ContactShadows).
 * - Reduced-motion behaviour: crossfade compresses to 100 ms (ACCESSIBILITY-PERFORMANCE §4.2).
 */
export function StudioLights({ presetId, groups, tier, reducedMotion }: StudioLightsProps) {
  const invalidate = useThree((s) => s.invalidate);
  const profile = getTierRenderProfile(tier);

  // Freeze initial rig on mount so R3F never recreates light instances or Color args
  const [initialRig] = useState<RoomLightRig>(() => getRoomLightRig(presetId, groups));

  const bgColorRef = useRef<THREE.Color>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const ceilingRef = useRef<THREE.PointLight>(null);
  const lampPrimaryRef = useRef<THREE.PointLight>(null);
  const lampSecondaryRef = useRef<THREE.PointLight>(null);

  const fromRef = useRef<LightSnapshot | null>(null);
  const toRef = useRef<LightSnapshot | null>(null);
  const animatingRef = useRef<boolean>(false);
  const startMsRef = useRef<number>(0);
  const durationMsRef = useRef<number>(getLightCrossfadeDurationMs(reducedMotion));
  const currentExposureRef = useRef<number>(initialRig.exposure);

  const mountedRef = useRef<boolean>(false);
  const prevPresetRef = useRef<LightingPreset>(presetId);
  const prevGroupsRef = useRef<DesignState["lighting"]["groups"]>(groups);

  // Cleanly reallocate shadow render target when tier changes (e.g. T1 -> T2 step-down)
  useEffect(() => {
    const keyLight = keyRef.current;
    if (!keyLight) return;
    keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    if (keyLight.shadow.map) {
      keyLight.shadow.map.dispose();
      keyLight.shadow.map = null;
    }
    keyLight.shadow.radius = profile.shadowRadius;
    keyLight.shadow.bias = profile.shadowBias;
    keyLight.shadow.normalBias = profile.shadowNormalBias;
    keyLight.shadow.needsUpdate = true;
    invalidate();
  }, [
    profile.shadowMapSize,
    profile.shadowRadius,
    profile.shadowBias,
    profile.shadowNormalBias,
    invalidate,
  ]);

  // Trigger smooth crossfade whenever preset or additive light groups change
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      fromRef.current = createSnapshotFromRig(initialRig);
      toRef.current = createSnapshotFromRig(initialRig);
      prevPresetRef.current = presetId;
      prevGroupsRef.current = groups;
      return;
    }

    const presetChanged = prevPresetRef.current !== presetId;
    const groupsSameRef = prevGroupsRef.current === groups;
    prevPresetRef.current = presetId;
    prevGroupsRef.current = groups;

    // If a preset changed while `groups` kept the exact previous reference, honor the
    // new preset's ROOM-SPEC weights instead of stale group values from the prior preset.
    const effectiveGroups = presetChanged && groupsSameRef ? undefined : groups;
    const nextRig = getRoomLightRig(presetId, effectiveGroups);

    const from = fromRef.current ?? createSnapshotFromRig(nextRig);
    const to = toRef.current ?? createSnapshotFromRig(nextRig);

    // Snapshot live values so rapid preset switching blends seamlessly without jumps
    if (bgColorRef.current) from.background.copy(bgColorRef.current);
    from.exposure = currentExposureRef.current;
    if (hemiRef.current) {
      from.hemiSky.copy(hemiRef.current.color);
      from.hemiGround.copy(hemiRef.current.groundColor);
      from.hemiIntensity = hemiRef.current.intensity;
    }
    if (keyRef.current) {
      from.keyColor.copy(keyRef.current.color);
      from.keyIntensity = keyRef.current.intensity;
    }
    if (fillRef.current) {
      from.fillColor.copy(fillRef.current.color);
      from.fillIntensity = fillRef.current.intensity;
    }
    if (ceilingRef.current) {
      from.ceilingColor.copy(ceilingRef.current.color);
      from.ceilingIntensity = ceilingRef.current.intensity;
    }
    if (lampPrimaryRef.current) {
      from.lampPrimaryColor.copy(lampPrimaryRef.current.color);
      from.lampPrimaryIntensity = lampPrimaryRef.current.intensity;
    }
    if (lampSecondaryRef.current) {
      from.lampSecondaryColor.copy(lampSecondaryRef.current.color);
      from.lampSecondaryIntensity = lampSecondaryRef.current.intensity;
    }

    copyRigIntoSnapshot(to, nextRig);
    fromRef.current = from;
    toRef.current = to;
    durationMsRef.current = getLightCrossfadeDurationMs(reducedMotion);
    startMsRef.current = performance.now();
    animatingRef.current = true;
    invalidate();
  }, [presetId, groups, reducedMotion, initialRig, invalidate]);

  useFrame((frameState) => {
    if (!animatingRef.current) return;

    const from = fromRef.current;
    const to = toRef.current;
    if (!from || !to) {
      animatingRef.current = false;
      return;
    }

    const elapsed = performance.now() - startMsRef.current;
    const duration = durationMsRef.current;
    const rawT = duration > 0 ? Math.min(1, elapsed / duration) : 1;
    const t = easeInOutSine(rawT);

    if (bgColorRef.current) {
      bgColorRef.current.lerpColors(from.background, to.background, t);
    }

    const nextExposure = interpolateWeight(from.exposure, to.exposure, t);
    currentExposureRef.current = nextExposure;
    frameState.gl.toneMappingExposure = nextExposure;

    if (hemiRef.current) {
      hemiRef.current.color.lerpColors(from.hemiSky, to.hemiSky, t);
      hemiRef.current.groundColor.lerpColors(from.hemiGround, to.hemiGround, t);
      hemiRef.current.intensity = interpolateWeight(from.hemiIntensity, to.hemiIntensity, t);
    }

    if (keyRef.current) {
      keyRef.current.color.lerpColors(from.keyColor, to.keyColor, t);
      keyRef.current.intensity = interpolateWeight(from.keyIntensity, to.keyIntensity, t);
    }

    if (fillRef.current) {
      fillRef.current.color.lerpColors(from.fillColor, to.fillColor, t);
      fillRef.current.intensity = interpolateWeight(from.fillIntensity, to.fillIntensity, t);
    }

    if (ceilingRef.current) {
      ceilingRef.current.color.lerpColors(from.ceilingColor, to.ceilingColor, t);
      ceilingRef.current.intensity = interpolateWeight(
        from.ceilingIntensity,
        to.ceilingIntensity,
        t,
      );
    }

    if (lampPrimaryRef.current) {
      lampPrimaryRef.current.color.lerpColors(from.lampPrimaryColor, to.lampPrimaryColor, t);
      lampPrimaryRef.current.intensity = interpolateWeight(
        from.lampPrimaryIntensity,
        to.lampPrimaryIntensity,
        t,
      );
    }

    if (lampSecondaryRef.current) {
      lampSecondaryRef.current.color.lerpColors(from.lampSecondaryColor, to.lampSecondaryColor, t);
      lampSecondaryRef.current.intensity = interpolateWeight(
        from.lampSecondaryIntensity,
        to.lampSecondaryIntensity,
        t,
      );
    }

    if (rawT >= 1) {
      animatingRef.current = false;
      return;
    }

    invalidate();
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={[initialRig.background]} />

      <hemisphereLight
        ref={hemiRef}
        args={[
          initialRig.hemisphere.skyColor,
          initialRig.hemisphere.groundColor,
          initialRig.hemisphere.intensity,
        ]}
      />

      {/* Primary architectural daylight / moonlight directional key light with soft PCF shadows */}
      <directionalLight
        ref={keyRef}
        position={[
          initialRig.keyLight.position[0],
          initialRig.keyLight.position[1],
          initialRig.keyLight.position[2],
        ]}
        intensity={initialRig.keyLight.intensity}
        color={initialRig.keyLight.color}
        castShadow
        shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
        shadow-bias={profile.shadowBias}
        shadow-normalBias={profile.shadowNormalBias}
        shadow-radius={profile.shadowRadius}
      />

      {/* Soft opposing architectural bounce fill */}
      <directionalLight
        ref={fillRef}
        position={[
          initialRig.fillLight.position[0],
          initialRig.fillLight.position[1],
          initialRig.fillLight.position[2],
        ]}
        intensity={initialRig.fillLight.intensity}
        color={initialRig.fillLight.color}
      />

      {/* Additive ceiling group: overhead pendant / cove wash */}
      <pointLight
        ref={ceilingRef}
        position={[
          initialRig.ceilingLight.position[0],
          initialRig.ceilingLight.position[1],
          initialRig.ceilingLight.position[2],
        ]}
        intensity={initialRig.ceilingLight.intensity}
        distance={8.5}
        decay={1.8}
        color={initialRig.ceilingLight.color}
      />

      {/* Additive lamps group: primary floor/table lamp warm glow */}
      <pointLight
        ref={lampPrimaryRef}
        position={[
          initialRig.lampPrimary.position[0],
          initialRig.lampPrimary.position[1],
          initialRig.lampPrimary.position[2],
        ]}
        intensity={initialRig.lampPrimary.intensity}
        distance={6.8}
        decay={2}
        color={initialRig.lampPrimary.color}
      />

      {/* Additive lamps group: secondary warm balancing accent */}
      <pointLight
        ref={lampSecondaryRef}
        position={[
          initialRig.lampSecondary.position[0],
          initialRig.lampSecondary.position[1],
          initialRig.lampSecondary.position[2],
        ]}
        intensity={initialRig.lampSecondary.intensity}
        distance={5.8}
        decay={2}
        color={initialRig.lampSecondary.color}
      />
    </>
  );
}
