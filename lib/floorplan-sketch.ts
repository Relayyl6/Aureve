"use client";

import { useSyncExternalStore } from "react";

export type DrawnWallPoint = {
  xM: number;
  yM: number;
};

export type DrawnWallSegment = {
  id: string;
  label: string;
  lengthM: number;
};

export type CustomFloorPlanSketch = {
  roomLabel: string;
  widthM: number;
  depthM: number;
  heightM: number;
  areaSqm: number;
  points: DrawnWallPoint[];
  walls: DrawnWallSegment[];
  imageDataUrl: string;
  updatedAt: string;
};

const SKETCH_STORAGE_KEY = "aureve:floorplan-sketch-v1";
const SKETCH_EVENT = "aureve:floorplan-sketch-change";

let cachedRaw: string | null = null;
let cachedVal: CustomFloorPlanSketch | null = null;

function subscribe(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(SKETCH_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SKETCH_EVENT, cb);
  };
}

export function readCustomFloorPlanSketch(): CustomFloorPlanSketch | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SKETCH_STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedVal = null;
      return null;
    }
    if (raw === cachedRaw) return cachedVal;
    const parsed = JSON.parse(raw) as Partial<CustomFloorPlanSketch> | null;
    if (
      !parsed ||
      typeof parsed.widthM !== "number" ||
      typeof parsed.depthM !== "number" ||
      typeof parsed.imageDataUrl !== "string" ||
      !Array.isArray(parsed.points)
    ) {
      return null;
    }
    cachedRaw = raw;
    cachedVal = parsed as CustomFloorPlanSketch;
    return cachedVal;
  } catch {
    return null;
  }
}

export function saveCustomFloorPlanSketch(sketch: CustomFloorPlanSketch | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!sketch) {
      window.localStorage.removeItem(SKETCH_STORAGE_KEY);
      cachedRaw = null;
      cachedVal = null;
    } else {
      const serialized = JSON.stringify(sketch);
      window.localStorage.setItem(SKETCH_STORAGE_KEY, serialized);
      cachedRaw = serialized;
      cachedVal = sketch;
    }
    window.dispatchEvent(new Event(SKETCH_EVENT));
  } catch {
    // Storage unavailable or full
  }
}

export function useCustomFloorPlanSketch(): CustomFloorPlanSketch | null {
  return useSyncExternalStore(subscribe, readCustomFloorPlanSketch, () => null);
}
