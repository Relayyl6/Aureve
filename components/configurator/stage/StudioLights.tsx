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
  roomDims?: { widthM: number; depthM: number; heightM: number };
};

type LightSnapshot = {
  background: THREE.Color;
  exposure: number;
  environmentIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  keyPosition: THREE.Vector3;
  fillColor: THREE.Color;
  fillIntensity: number;
  ceilingColor: THREE.Color;
  ceilingIntensity: number;
  lampPrimaryColor: THREE.Color;
  lampPrimaryIntensity: number;
  lampSecondaryColor: THREE.Color;
  lampSecondaryIntensity: number;
};

const envCacheByRenderer = new WeakMap<
  THREE.WebGLRenderer,
  Map<LightingPreset, THREE.WebGLRenderTarget>
>();

/**
 * Generates a zero-download procedural architectural studio HDRI cubemap via PMREMGenerator.
 * Models a sunlit window softbox, overhead ceiling cove bounce, warm timber floor bounce,
 * and 2700K lamp specular catchlights so brass, glass, marble, oak, and leather reflect real light.
 */
function getOrCreateArchitecturalEnv(
  gl: THREE.WebGLRenderer,
  preset: LightingPreset,
): THREE.WebGLRenderTarget {
  let byPreset = envCacheByRenderer.get(gl);
  if (!byPreset) {
    byPreset = new Map<LightingPreset, THREE.WebGLRenderTarget>();
    envCacheByRenderer.set(gl, byPreset);
  }
  const existing = byPreset.get(preset);
  if (existing) return existing;

  const pmrem = new THREE.PMREMGenerator(gl);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const makeHdrMat = (r: number, g: number, b: number, side: THREE.Side = THREE.FrontSide) => {
    const mat = track(new THREE.MeshBasicMaterial({ side }));
    mat.color.setRGB(r, g, b);
    return mat;
  };

  // Preset-calibrated HDR studio radiance (values > 1.0 drive realistic ACES specular highlights)
  const cfg =
    preset === "golden"
      ? {
          shell: [0.46, 0.37, 0.28] as const,
          floor: [0.36, 0.26, 0.18] as const,
          window: [4.2, 2.75, 1.45] as const,
          skyBounce: [1.45, 1.12, 0.78] as const,
          cove: [2.1, 1.62, 1.05] as const,
          lamp: [3.2, 2.0, 0.95] as const,
        }
      : preset === "evening"
        ? {
            shell: [0.16, 0.14, 0.16] as const,
            floor: [0.16, 0.12, 0.09] as const,
            window: [0.75, 1.0, 1.65] as const,
            skyBounce: [0.42, 0.52, 0.85] as const,
            cove: [2.6, 1.92, 1.15] as const,
            lamp: [3.8, 2.25, 1.02] as const,
          }
        : preset === "night"
          ? {
              shell: [0.09, 0.09, 0.11] as const,
              floor: [0.1, 0.08, 0.06] as const,
              window: [0.3, 0.45, 0.85] as const,
              skyBounce: [0.22, 0.3, 0.52] as const,
              cove: [2.1, 1.55, 0.92] as const,
              lamp: [4.1, 2.35, 1.0] as const,
            }
          : {
              shell: [0.58, 0.55, 0.5] as const,
              floor: [0.42, 0.34, 0.25] as const,
              window: [3.8, 3.72, 3.55] as const,
              skyBounce: [1.55, 1.62, 1.75] as const,
              cove: [1.55, 1.44, 1.26] as const,
              lamp: [1.4, 1.08, 0.68] as const,
            };

  // Enclosing architectural studio box
  const boxGeo = track(new THREE.BoxGeometry(12, 8, 12));
  const shellMesh = new THREE.Mesh(
    boxGeo,
    makeHdrMat(cfg.shell[0], cfg.shell[1], cfg.shell[2], THREE.BackSide),
  );
  envScene.add(shellMesh);

  // Warm timber floor bounce plane
  const floorGeo = track(new THREE.PlaneGeometry(11.8, 11.8));
  const floorMesh = new THREE.Mesh(
    floorGeo,
    makeHdrMat(cfg.floor[0], cfg.floor[1], cfg.floor[2]),
  );
  floorMesh.position.set(0, -3.95, 0);
  floorMesh.rotation.x = -Math.PI / 2;
  envScene.add(floorMesh);

  // Large sunlit architectural window softbox on the -X wall
  const winGeo = track(new THREE.PlaneGeometry(5.6, 4.2));
  const winMesh = new THREE.Mesh(
    winGeo,
    makeHdrMat(cfg.window[0], cfg.window[1], cfg.window[2]),
  );
  winMesh.position.set(-5.9, 0.5, 0.4);
  winMesh.rotation.y = Math.PI / 2;
  envScene.add(winMesh);

  // Secondary soft sky bounce panel angled opposite window for crisp edge rim highlights
  const bounceGeo = track(new THREE.PlaneGeometry(4.4, 3.0));
  const bounceMesh = new THREE.Mesh(
    bounceGeo,
    makeHdrMat(cfg.skyBounce[0], cfg.skyBounce[1], cfg.skyBounce[2]),
  );
  bounceMesh.position.set(5.85, 1.1, 1.4);
  bounceMesh.rotation.y = -Math.PI / 2;
  envScene.add(bounceMesh);

  // Overhead architectural ceiling cove light panel
  const coveGeo = track(new THREE.PlaneGeometry(6.4, 5.2));
  const coveMesh = new THREE.Mesh(
    coveGeo,
    makeHdrMat(cfg.cove[0], cfg.cove[1], cfg.cove[2]),
  );
  coveMesh.position.set(0, 3.92, -0.2);
  coveMesh.rotation.x = Math.PI / 2;
  envScene.add(coveMesh);

  // Warm 2700K architectural lamp catchlight orbs (gives brass & glass realistic warm reflections)
  const orbGeo = track(new THREE.SphereGeometry(0.58, 16, 12));
  const lampMat = makeHdrMat(cfg.lamp[0], cfg.lamp[1], cfg.lamp[2]);
  const orbA = new THREE.Mesh(orbGeo, lampMat);
  orbA.position.set(3.2, 0.7, -2.4);
  const orbB = new THREE.Mesh(orbGeo, lampMat);
  orbB.position.set(-2.8, 0.5, -2.8);
  envScene.add(orbA, orbB);

  const rt = pmrem.fromScene(envScene, 0.032);
  pmrem.dispose();
  for (const res of disposables) res.dispose();

  byPreset.set(preset, rt);
  return rt;
}

function createSnapshotFromRig(rig: RoomLightRig): LightSnapshot {
  return {
    background: new THREE.Color(rig.background),
    exposure: rig.exposure,
    environmentIntensity: rig.environmentIntensity,
    hemiSky: new THREE.Color(rig.hemisphere.skyColor),
    hemiGround: new THREE.Color(rig.hemisphere.groundColor),
    hemiIntensity: rig.hemisphere.intensity,
    keyColor: new THREE.Color(rig.keyLight.color),
    keyIntensity: rig.keyLight.intensity,
    keyPosition: new THREE.Vector3(
      rig.keyLight.position[0],
      rig.keyLight.position[1],
      rig.keyLight.position[2],
    ),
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
  target.environmentIntensity = rig.environmentIntensity;
  target.hemiSky.set(rig.hemisphere.skyColor);
  target.hemiGround.set(rig.hemisphere.groundColor);
  target.hemiIntensity = rig.hemisphere.intensity;
  target.keyColor.set(rig.keyLight.color);
  target.keyIntensity = rig.keyLight.intensity;
  target.keyPosition.set(
    rig.keyLight.position[0],
    rig.keyLight.position[1],
    rig.keyLight.position[2],
  );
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
export function StudioLights({
  presetId,
  groups,
  tier,
  reducedMotion,
  roomDims,
}: StudioLightsProps) {
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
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
  const currentEnvIntensityRef = useRef<number>(
    tier === "T2" ? Math.min(0.55, initialRig.environmentIntensity) : initialRig.environmentIntensity,
  );

  const mountedRef = useRef<boolean>(false);
  const prevPresetRef = useRef<LightingPreset>(presetId);
  const prevGroupsRef = useRef<DesignState["lighting"]["groups"]>(groups);

  // Bind cached procedural architectural HDRI PMREM environment per preset (zero network assets)
  useEffect(() => {
    const rt = getOrCreateArchitecturalEnv(gl, presetId);
    scene.environment = rt.texture;
    scene.environmentIntensity = currentEnvIntensityRef.current;
    invalidate();
  }, [gl, scene, presetId, invalidate]);

  // Fit directional shadow frustum tightly to active room dimensions so 100% of shadow texels sharpen room interiors
  const shadowSpan = roomDims
    ? Math.max(2.6, Math.max(roomDims.widthM, roomDims.depthM) * 0.64)
    : 3.6;

  // Cleanly reallocate shadow render target when tier or room span changes
  useEffect(() => {
    const keyLight = keyRef.current;
    if (!keyLight) return;
    keyLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    if (keyLight.shadow.map) {
      keyLight.shadow.map.dispose();
      keyLight.shadow.map = null;
    }
    keyLight.shadow.camera.left = -shadowSpan;
    keyLight.shadow.camera.right = shadowSpan;
    keyLight.shadow.camera.top = shadowSpan;
    keyLight.shadow.camera.bottom = -shadowSpan;
    keyLight.shadow.camera.updateProjectionMatrix();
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
    shadowSpan,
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
    from.environmentIntensity = currentEnvIntensityRef.current;
    if (hemiRef.current) {
      from.hemiSky.copy(hemiRef.current.color);
      from.hemiGround.copy(hemiRef.current.groundColor);
      from.hemiIntensity = hemiRef.current.intensity;
    }
    if (keyRef.current) {
      from.keyColor.copy(keyRef.current.color);
      from.keyIntensity = keyRef.current.intensity;
      from.keyPosition.copy(keyRef.current.position);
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

    const rawEnvIntensity = interpolateWeight(
      from.environmentIntensity,
      to.environmentIntensity,
      t,
    );
    const nextEnvIntensity = tier === "T2" ? Math.min(0.55, rawEnvIntensity) : rawEnvIntensity;
    currentEnvIntensityRef.current = nextEnvIntensity;
    frameState.scene.environmentIntensity = nextEnvIntensity;

    if (hemiRef.current) {
      hemiRef.current.color.lerpColors(from.hemiSky, to.hemiSky, t);
      hemiRef.current.groundColor.lerpColors(from.hemiGround, to.hemiGround, t);
      hemiRef.current.intensity = interpolateWeight(from.hemiIntensity, to.hemiIntensity, t);
    }

    if (keyRef.current) {
      keyRef.current.color.lerpColors(from.keyColor, to.keyColor, t);
      keyRef.current.intensity = interpolateWeight(from.keyIntensity, to.keyIntensity, t);
      keyRef.current.position.lerpVectors(from.keyPosition, to.keyPosition, t);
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
