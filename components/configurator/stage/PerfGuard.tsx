"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { computeMedian, PERF_GUARD_CONFIG, type DeviceTier } from "@/lib/configurator/tier";

export type PerfGuardProps = {
  tier: Exclude<DeviceTier, "T3">;
  onTierDrop?: (tier: "T2") => void;
};

/**
 * Passive demand-mode frame-time sentinel (ACCESSIBILITY-PERFORMANCE.md §3).
 * Samples frame deltas only during active interaction bursts (filtering out idle gaps),
 * and steps down from T1 to T2 once if the rolling median exceeds 34 ms for > 3 s.
 * Never calls `invalidate()`, so GPU overhead at rest is strictly zero.
 */
export function PerfGuard({ tier, onTierDrop }: PerfGuardProps) {
  const onTierDropRef = useRef<((tier: "T2") => void) | undefined>(onTierDrop);
  const droppedRef = useRef<boolean>(false);
  const lastFrameMsRef = useRef<number | null>(null);
  const slowSinceMsRef = useRef<number | null>(null);
  const samplesRef = useRef<number[]>([]);

  useEffect(() => {
    onTierDropRef.current = onTierDrop;
  }, [onTierDrop]);

  useFrame(() => {
    if (tier !== "T1" || droppedRef.current) return;

    const now = performance.now();
    const prev = lastFrameMsRef.current;
    lastFrameMsRef.current = now;

    if (prev === null) return;

    const deltaMs = now - prev;

    // Ignore idle gaps in frameloop="demand" so pauses never masquerade as slow frames
    if (deltaMs <= 0 || deltaMs > PERF_GUARD_CONFIG.maxActiveDeltaMs) {
      if (deltaMs > PERF_GUARD_CONFIG.idleResetMs) {
        slowSinceMsRef.current = null;
        samplesRef.current = [];
      }
      return;
    }

    const samples = samplesRef.current;
    samples.push(deltaMs);
    if (samples.length > PERF_GUARD_CONFIG.windowSize) {
      samples.shift();
    }

    if (samples.length < PERF_GUARD_CONFIG.minSamples) return;

    const medianMs = computeMedian(samples);
    if (medianMs > PERF_GUARD_CONFIG.frameBudgetMs) {
      if (slowSinceMsRef.current === null) {
        slowSinceMsRef.current = now;
      } else if (now - slowSinceMsRef.current > PERF_GUARD_CONFIG.sustainedWindowMs) {
        droppedRef.current = true;
        onTierDropRef.current?.("T2");
      }
    } else {
      slowSinceMsRef.current = null;
    }
  });

  return null;
}
