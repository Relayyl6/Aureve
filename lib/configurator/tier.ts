export type DeviceTier = "T1" | "T2" | "T3";

export type TierSignals = {
  webgl2: boolean;
  gpuTier?: number; // 0..3 from detect-gpu
  deviceMemoryGb?: number;
  hardwareConcurrency?: number;
  saveData?: boolean;
  effectiveType?: "slow-2g" | "2g" | "3g" | "4g";
  prefersReducedMotion?: boolean;
  contextLossCount?: number;
  manualTier?: DeviceTier | null;
};

export type TierRenderProfile = {
  dpr: readonly [number, number];
  shadowMapSize: number;
  shadowRadius: number;
  shadowBias: number;
  shadowNormalBias: number;
};

export const PERF_GUARD_CONFIG = {
  /** Rolling median frame delta threshold (~29.4 fps) before stepping down from T1 to T2. */
  frameBudgetMs: 34,
  /** Sustained duration over budget (ms) required before invoking tier step-down. */
  sustainedWindowMs: 3000,
  /** Ignore frame deltas larger than this (ms) since demand-mode idle gaps are not slow frames. */
  maxActiveDeltaMs: 250,
  /** Idle pause (ms) after which any pending sustained-slow timer resets cleanly. */
  idleResetMs: 600,
  /** Maximum number of recent active frame deltas kept in the rolling window. */
  windowSize: 30,
  /** Minimum active samples before evaluating median frame time. */
  minSamples: 12,
} as const;

/**
 * Returns deterministic GPU quality parameters for an active 3D tier (T1 or T2).
 */
export function getTierRenderProfile(tier: Exclude<DeviceTier, "T3">): TierRenderProfile {
  if (tier === "T1") {
    return {
      dpr: [1, 2],
      shadowMapSize: 2048,
      shadowRadius: 3.5,
      shadowBias: -0.00022,
      shadowNormalBias: 0.018,
    };
  }
  return {
    dpr: [1, 1.5],
    shadowMapSize: 1024,
    shadowRadius: 2.8,
    shadowBias: -0.0003,
    shadowNormalBias: 0.022,
  };
}

/**
 * Computes the median of a non-empty numeric sample array without mutating the input.
 */
export function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

/**
 * Selects the initial rendering tier (T1 full, T2 reduced, T3 panorama mode)
 * from device/network signals (ACCESSIBILITY-PERFORMANCE.md §3).
 */
export function selectDeviceTier(signals: TierSignals): DeviceTier {
  if (signals.manualTier) return signals.manualTier;
  if (!signals.webgl2) return "T3";
  if ((signals.contextLossCount ?? 0) >= 2) return "T3";
  if (signals.gpuTier !== undefined && signals.gpuTier === 0) return "T3";
  if (signals.deviceMemoryGb !== undefined && signals.deviceMemoryGb <= 2) return "T3";

  if (signals.saveData) return "T2";
  if (signals.effectiveType === "slow-2g" || signals.effectiveType === "2g") return "T2";
  if (signals.deviceMemoryGb !== undefined && signals.deviceMemoryGb <= 4) return "T2";
  if (signals.hardwareConcurrency !== undefined && signals.hardwareConcurrency <= 4) return "T2";
  if (signals.gpuTier !== undefined && signals.gpuTier <= 2) return "T2";

  return "T1";
}

/**
 * Steps down a tier when the live frame-time monitor reports sustained frame budget violations.
 */
export function stepDownTier(current: DeviceTier, avgFps: number, minFps = 24): DeviceTier {
  if (avgFps >= minFps) return current;
  if (current === "T1") return "T2";
  if (current === "T2") return "T3";
  return "T3";
}
