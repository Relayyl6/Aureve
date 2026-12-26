"use client";

import { useSyncExternalStore } from "react";
import type { DesignState } from "@/lib/configurator/schema";

type SnapshotVaultModule = typeof import("@/lib/snapshot-vault");
let vaultModuleCache: SnapshotVaultModule | null = null;
let vaultModulePromise: Promise<SnapshotVaultModule> | null = null;

function loadVaultModule(): Promise<SnapshotVaultModule> {
  if (vaultModuleCache) return Promise.resolve(vaultModuleCache);
  if (!vaultModulePromise) {
    vaultModulePromise = import("@/lib/snapshot-vault").then((mod) => {
      vaultModuleCache = mod;
      return mod;
    });
  }
  return vaultModulePromise;
}

export type RoomSnapshot = {
  viewpointId: string;
  label: string;
  category?: "key" | "orbit" | "overview" | "detail" | "custom";
  roomId?: string;
  dataUrl: string;
  capturedAt: string;
};

export type CaptureProgress = {
  active: boolean;
  completed: number;
  total: number;
  label: string;
};

export const CUSTOMER_PREFERENCE_OPTIONS: readonly string[] = [
  "Warm Evening Mood",
  "Bright Natural Daylight",
  "Renter-Friendly (Reversible)",
  "Custom Artwork Wall",
  "Keep Existing Pieces",
  "Abuja Site Visit",
  "Diaspora Consultation",
  "Turnkey Full Room",
];

export type BespokeRoomBrief = {
  headline: string;
  narrative: string;
  teamHighlights: string[];
  source: "ai" | "studio-spec";
  captureKind: "full-sweep" | "single-angle";
  snapshotCount: number;
  dimsLabel: string;
  generatedAt: string;
};

export type SavedDesignSummary = {
  id: string;
  title: string;
  themeId: string;
  themeName: string;
  mode: "owner" | "renter";
  updatedAt: string;
  itemCount: number;
  accentHex: string;
  washHex: string;
  state: DesignState;
  snapshots?: RoomSnapshot[];
  snapshotCount?: number;
  notes?: string;
  preferences?: string[];
  customArtUrl?: string | null;
  roomBrief?: BespokeRoomBrief | null;
};

export type AppearanceMode = "ivory" | "burgundy";

export type StudioFocusDetail = {
  kind: "slot" | "surface";
  id: string;
};

const ACTIVE_KEY = "aureve:active-design";
const SAVED_KEY = "aureve:saved-designs";
const APPEARANCE_KEY = "aureve:appearance";
export const CUSTOM_ART_KEY = "aureve:custom-art-url";
const SNAPSHOTS_KEY = "aureve:room-snapshots";
const NOTES_KEY = "aureve:design-notes";
const PREFERENCES_KEY = "aureve:customer-preferences";
const ROOM_BRIEF_KEY = "aureve:room-brief";
const BESPOKE_COUNT_KEY = "aureve:bespoke-count";
const SESSION_EVENT = "aureve:design-session-change";
export const STUDIO_FOCUS_EVENT = "aureve:studio-focus";

const EMPTY_SAVED: SavedDesignSummary[] = [];
const EMPTY_SNAPSHOTS: RoomSnapshot[] = [];
const EMPTY_PREFERENCES: string[] = [];
const IDLE_CAPTURE_PROGRESS: CaptureProgress = {
  active: false,
  completed: 0,
  total: 0,
  label: "",
};

const VALID_SNAPSHOT_CATEGORIES = new Set(["key", "orbit", "overview", "detail", "custom"]);

type CaptureHandler = () => Promise<RoomSnapshot[]>;
type SingleCaptureHandler = () => Promise<RoomSnapshot | null>;

let activeSnapshotCapturer: CaptureHandler | null = null;
let activeFullSweepCapturer: CaptureHandler | null = null;
let activeSingleAngleCapturer: SingleCaptureHandler | null = null;
let currentCaptureProgress: CaptureProgress = IDLE_CAPTURE_PROGRESS;

function emitChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(SESSION_EVENT));
  }
}

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(SESSION_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SESSION_EVENT, cb);
  };
}

function subscribeFullSnapshots(cb: () => void) {
  const unsubSession = subscribe(cb);
  let unsubVault: (() => void) | null = null;
  let active = true;

  if (vaultModuleCache) {
    unsubVault = vaultModuleCache.subscribeVault(cb);
  } else if (typeof window !== "undefined") {
    void loadVaultModule().then((mod) => {
      if (!active) return;
      unsubVault = mod.subscribeVault(cb);
      cb();
    });
  }

  return () => {
    active = false;
    unsubSession();
    unsubVault?.();
  };
}

let cachedActiveRaw: string | null = null;
let cachedActiveVal: DesignState | null = null;

function getActiveSnapshot(): DesignState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ACTIVE_KEY);
    if (!raw) return null;
    if (raw === cachedActiveRaw) return cachedActiveVal;
    cachedActiveRaw = raw;
    cachedActiveVal = JSON.parse(raw) as DesignState;
    return cachedActiveVal;
  } catch {
    return null;
  }
}

let cachedSavedRaw: string | null = null;
let cachedSavedVal: SavedDesignSummary[] = EMPTY_SAVED;

function getSavedSnapshot(): SavedDesignSummary[] {
  if (typeof window === "undefined") return EMPTY_SAVED;
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    if (!raw) return EMPTY_SAVED;
    if (raw === cachedSavedRaw) return cachedSavedVal;
    cachedSavedRaw = raw;
    cachedSavedVal = JSON.parse(raw) as SavedDesignSummary[];
    return cachedSavedVal;
  } catch {
    return EMPTY_SAVED;
  }
}

function getAppearanceSnapshot(): AppearanceMode {
  if (typeof window === "undefined") return "ivory";
  try {
    const raw = window.localStorage.getItem(APPEARANCE_KEY);
    return raw === "burgundy" ? "burgundy" : "ivory";
  } catch {
    return "ivory";
  }
}

function getCustomArtSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_ART_KEY);
    return raw && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

let cachedSnapshotsRaw: string | null = null;
let cachedSnapshotsVal: RoomSnapshot[] = EMPTY_SNAPSHOTS;

function isRoomSnapshot(value: unknown): value is RoomSnapshot {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  if (
    typeof rec.viewpointId !== "string" ||
    typeof rec.label !== "string" ||
    typeof rec.dataUrl !== "string" ||
    typeof rec.capturedAt !== "string"
  ) {
    return false;
  }
  if (
    rec.category !== undefined &&
    (typeof rec.category !== "string" || !VALID_SNAPSHOT_CATEGORIES.has(rec.category))
  ) {
    return false;
  }
  return true;
}

function getRoomSnapshotsSnapshot(): RoomSnapshot[] {
  if (typeof window === "undefined") return EMPTY_SNAPSHOTS;
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_KEY);
    if (!raw) {
      cachedSnapshotsRaw = null;
      cachedSnapshotsVal = EMPTY_SNAPSHOTS;
      return EMPTY_SNAPSHOTS;
    }
    if (raw === cachedSnapshotsRaw) return cachedSnapshotsVal;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_SNAPSHOTS;
    const valid = parsed.filter(isRoomSnapshot);
    cachedSnapshotsRaw = raw;
    cachedSnapshotsVal = valid.length > 0 ? valid : EMPTY_SNAPSHOTS;
    return cachedSnapshotsVal;
  } catch {
    return EMPTY_SNAPSHOTS;
  }
}

function getFullRoomSnapshotsSnapshot(): RoomSnapshot[] {
  const fromVault = vaultModuleCache ? vaultModuleCache.getCachedVaultSnapshots() : EMPTY_SNAPSHOTS;
  if (fromVault.length > 0) return fromVault;
  return getRoomSnapshotsSnapshot();
}

let cachedNotesRaw: string | null = null;
let cachedNotesVal = "";

function getDesignBriefNotesSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(NOTES_KEY);
    if (!raw) {
      cachedNotesRaw = null;
      cachedNotesVal = "";
      return "";
    }
    if (raw === cachedNotesRaw) return cachedNotesVal;
    cachedNotesRaw = raw;
    cachedNotesVal = raw;
    return cachedNotesVal;
  } catch {
    return "";
  }
}

let cachedPreferencesRaw: string | null = null;
let cachedPreferencesVal: string[] = EMPTY_PREFERENCES;

function getCustomerPreferencesSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(PREFERENCES_KEY);
    if (!raw) {
      cachedPreferencesRaw = null;
      cachedPreferencesVal = EMPTY_PREFERENCES;
      return EMPTY_PREFERENCES;
    }
    if (raw === cachedPreferencesRaw) return cachedPreferencesVal;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_PREFERENCES;
    const valid = parsed.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
    cachedPreferencesRaw = raw;
    cachedPreferencesVal = valid.length > 0 ? valid : EMPTY_PREFERENCES;
    return cachedPreferencesVal;
  } catch {
    return EMPTY_PREFERENCES;
  }
}

function getCaptureProgressSnapshot(): CaptureProgress {
  return currentCaptureProgress;
}

function pickLocalPreviewSnapshots(snapshots: RoomSnapshot[]): RoomSnapshot[] {
  if (snapshots.length <= 4) return snapshots;
  const keyViews = snapshots.filter((s) => s.category === "key" || s.category === undefined);
  const picked: RoomSnapshot[] = [];
  const seen = new Set<string>();
  for (const snap of keyViews) {
    if (seen.has(snap.viewpointId)) continue;
    seen.add(snap.viewpointId);
    picked.push(snap);
    if (picked.length >= 4) return picked;
  }
  for (const snap of snapshots) {
    if (seen.has(snap.viewpointId)) continue;
    seen.add(snap.viewpointId);
    picked.push(snap);
    if (picked.length >= 4) return picked;
  }
  return picked;
}

export function saveActiveDesignState(state: DesignState) {
  try {
    window.localStorage.setItem(ACTIVE_KEY, JSON.stringify(state));
    emitChange();
  } catch {
    // Storage blocked; fail silently.
  }
}

export function addSavedDesign(summary: SavedDesignSummary) {
  if (typeof window === "undefined") return;
  const existing = getSavedSnapshot().filter((d) => d.id !== summary.id);
  const boundedSummary: SavedDesignSummary = summary.snapshots
    ? {
        ...summary,
        snapshotCount: summary.snapshotCount ?? summary.snapshots.length,
        snapshots: pickLocalPreviewSnapshots(summary.snapshots),
      }
    : summary;
  const fullList = [boundedSummary, ...existing].slice(0, 12);
  try {
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(fullList));
    emitChange();
  } catch {
    // If embedded snapshots exceed localStorage quota, keep preview snapshots on the newest entry only
    try {
      const compactList = fullList.map((entry, idx) =>
        idx === 0 ? entry : { ...entry, snapshots: undefined, customArtUrl: undefined },
      );
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(compactList));
      emitChange();
    } catch {
      try {
        const minimalList = fullList.map((entry) => ({
          ...entry,
          snapshots: undefined,
          customArtUrl: undefined,
        }));
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(minimalList));
        emitChange();
      } catch {
        // Storage blocked; fail silently.
      }
    }
  }
}

export function removeSavedDesign(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const next = getSavedSnapshot().filter((d) => d.id !== id);
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    emitChange();
  } catch {
    // Ignore storage failures.
  }
}

export function replaceSavedDesigns(list: SavedDesignSummary[]): void {
  if (typeof window === "undefined") return;
  try {
    const bounded = list.slice(0, 20).map((item, idx) =>
      idx < 6
        ? {
            ...item,
            snapshots: item.snapshots ? pickLocalPreviewSnapshots(item.snapshots) : undefined,
          }
        : { ...item, snapshots: item.snapshots ? item.snapshots.slice(0, 1) : undefined },
    );
    window.localStorage.setItem(SAVED_KEY, JSON.stringify(bounded));
    emitChange();
  } catch {
    // Ignore storage failures.
  }
}

export function setAppearanceMode(mode: AppearanceMode) {
  try {
    window.localStorage.setItem(APPEARANCE_KEY, mode);
    emitChange();
  } catch {
    // Ignore storage failures.
  }
}

export function setCustomArtUrl(dataUrl: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (dataUrl && dataUrl.trim().length > 0) {
      window.localStorage.setItem(CUSTOM_ART_KEY, dataUrl);
    } else {
      window.localStorage.removeItem(CUSTOM_ART_KEY);
    }
    emitChange();
  } catch {
    // Storage blocked or quota exceeded; fail silently.
  }
}

export function saveRoomSnapshots(snapshots: RoomSnapshot[]): void {
  if (typeof window === "undefined") return;
  const clean = snapshots.filter(isRoomSnapshot);
  if (clean.length === 0) {
    clearRoomSnapshots();
    return;
  }
  const preview = pickLocalPreviewSnapshots(clean);
  const attempts: RoomSnapshot[][] = [preview, preview.slice(0, 2), preview.slice(0, 1)];
  for (const batch of attempts) {
    try {
      const serialized = JSON.stringify(batch);
      window.localStorage.setItem(SNAPSHOTS_KEY, serialized);
      cachedSnapshotsRaw = serialized;
      cachedSnapshotsVal = batch;
      emitChange();
      return;
    } catch {
      // Retry with fewer angles if localStorage quota is tight
    }
  }
}

export function clearRoomSnapshots(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SNAPSHOTS_KEY);
  } catch {
    // Storage blocked; fail silently.
  }
  cachedSnapshotsRaw = null;
  cachedSnapshotsVal = EMPTY_SNAPSHOTS;
  emitChange();
}

/**
 * Persists all 40+ views into the IndexedDB vault, updates the reactive cache,
 * and mirrors the first 4 key views into localStorage for instant synchronous preview.
 */
export async function saveFullRoomSnapshots(snapshots: RoomSnapshot[]): Promise<void> {
  const clean = snapshots.filter(isRoomSnapshot);
  const mod = await loadVaultModule();
  await mod.persistVaultSnapshots(clean);
  if (clean.length === 0) {
    clearRoomSnapshots();
  } else {
    saveRoomSnapshots(pickLocalPreviewSnapshots(clean));
  }
}

/**
 * Appends a newly snapped custom 3D angle to the IndexedDB vault and returns the updated list.
 */
export async function appendRoomSnapshot(snap: RoomSnapshot): Promise<RoomSnapshot[]> {
  if (!isRoomSnapshot(snap)) {
    return getFullRoomSnapshotsSnapshot();
  }
  const mod = await loadVaultModule();
  const loaded = await mod.loadVaultSnapshots();
  const base = loaded.length > 0 ? loaded : getRoomSnapshotsSnapshot();
  const filtered = base.filter((existing) => existing.viewpointId !== snap.viewpointId);
  const next = [...filtered, snap];
  await saveFullRoomSnapshots(next);
  return next;
}

/**
 * Removes a specific captured angle by viewpointId from both IndexedDB and localStorage preview.
 */
export async function removeRoomSnapshot(viewpointId: string): Promise<void> {
  const mod = await loadVaultModule();
  const loaded = await mod.loadVaultSnapshots();
  const base = loaded.length > 0 ? loaded : getRoomSnapshotsSnapshot();
  const next = base.filter((existing) => existing.viewpointId !== viewpointId);
  await saveFullRoomSnapshots(next);
}

export function setDesignBriefNotes(notes: string): void {
  if (typeof window === "undefined") return;
  try {
    if (notes.length > 0) {
      window.localStorage.setItem(NOTES_KEY, notes);
      cachedNotesRaw = notes;
      cachedNotesVal = notes;
    } else {
      window.localStorage.removeItem(NOTES_KEY);
      cachedNotesRaw = null;
      cachedNotesVal = "";
    }
    emitChange();
  } catch {
    // Storage blocked; fail silently.
  }
}

export function setCustomerPreferences(prefs: string[]): void {
  if (typeof window === "undefined") return;
  const deduped: string[] = [];
  const seen = new Set<string>();
  for (const raw of prefs) {
    const trimmed = raw.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    deduped.push(trimmed);
  }

  try {
    if (deduped.length > 0) {
      const serialized = JSON.stringify(deduped);
      window.localStorage.setItem(PREFERENCES_KEY, serialized);
      cachedPreferencesRaw = serialized;
      cachedPreferencesVal = deduped;
    } else {
      window.localStorage.removeItem(PREFERENCES_KEY);
      cachedPreferencesRaw = null;
      cachedPreferencesVal = EMPTY_PREFERENCES;
    }
    emitChange();
  } catch {
    // Storage blocked; fail silently.
  }
}

export function toggleCustomerPreference(pref: string): void {
  const trimmed = pref.trim();
  if (!trimmed) return;
  const current = getCustomerPreferencesSnapshot();
  const exists = current.includes(trimmed);
  const next = exists ? current.filter((item) => item !== trimmed) : [...current, trimmed];
  setCustomerPreferences(next);
}

export function setCaptureProgress(next: CaptureProgress): void {
  if (!next.active && next.completed === 0 && next.total === 0 && next.label === "") {
    if (currentCaptureProgress === IDLE_CAPTURE_PROGRESS) return;
    currentCaptureProgress = IDLE_CAPTURE_PROGRESS;
  } else {
    currentCaptureProgress = {
      active: next.active,
      completed: next.completed,
      total: next.total,
      label: next.label,
    };
  }
  emitChange();
}

export function registerRoomSnapshotCapturer(handler: CaptureHandler | null): () => void {
  activeSnapshotCapturer = handler;
  emitChange();
  return () => {
    if (activeSnapshotCapturer === handler) {
      activeSnapshotCapturer = null;
      emitChange();
    }
  };
}

export function registerFullSweepCapturer(
  handler: (() => Promise<RoomSnapshot[]>) | null,
): () => void {
  activeFullSweepCapturer = handler;
  emitChange();
  return () => {
    if (activeFullSweepCapturer === handler) {
      activeFullSweepCapturer = null;
      emitChange();
    }
  };
}

export function registerSingleAngleCapturer(
  handler: (() => Promise<RoomSnapshot | null>) | null,
): () => void {
  activeSingleAngleCapturer = handler;
  emitChange();
  return () => {
    if (activeSingleAngleCapturer === handler) {
      activeSingleAngleCapturer = null;
      emitChange();
    }
  };
}

export function hasLiveSnapshotCapturer(): boolean {
  return (
    activeSnapshotCapturer !== null ||
    activeFullSweepCapturer !== null ||
    activeSingleAngleCapturer !== null
  );
}

export async function triggerRoomSnapshotCapture(): Promise<RoomSnapshot[]> {
  if (activeSnapshotCapturer) {
    try {
      const captured = await activeSnapshotCapturer();
      if (captured.length > 0) {
        saveRoomSnapshots(captured);
        return captured;
      }
    } catch {
      // Fall back to any previously stored snapshots if capture fails
    }
  }
  return getRoomSnapshotsSnapshot();
}

export async function triggerFullRoomSweepCapture(): Promise<RoomSnapshot[]> {
  if (activeFullSweepCapturer) {
    try {
      const captured = await activeFullSweepCapturer();
      if (captured.length > 0) {
        await saveFullRoomSnapshots(captured);
        return captured;
      }
    } catch {
      // Fall back to key-angle capturer or stored vault
    }
  }

  const fallback = await triggerRoomSnapshotCapture();
  const mod = await loadVaultModule();
  if (fallback.length > 0) {
    const existing = mod.getCachedVaultSnapshots();
    if (existing.length === 0) {
      await saveFullRoomSnapshots(fallback);
    }
    return fallback;
  }

  const loaded = await mod.loadVaultSnapshots();
  return loaded.length > 0 ? loaded : getRoomSnapshotsSnapshot();
}

export async function triggerSingleAngleCapture(): Promise<RoomSnapshot | null> {
  if (!activeSingleAngleCapturer) return null;
  try {
    const snap = await activeSingleAngleCapturer();
    if (snap) {
      await appendRoomSnapshot(snap);
      return snap;
    }
  } catch {
    // Ignore failed single-angle capture
  }
  return null;
}

export function dispatchStudioFocusTarget(kind: "slot" | "surface", id: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<StudioFocusDetail>(STUDIO_FOCUS_EVENT, {
      detail: { kind, id },
    }),
  );
}

export function countDesignItems(state: DesignState | null): number {
  if (!state) return 0;
  const slotCount = Object.values(state.slots).filter((s) => s.itemId !== null).length;
  const surfaceCount = Object.keys(state.surfaces).length;
  return slotCount + surfaceCount;
}

export function useActiveDesignState(): DesignState | null {
  return useSyncExternalStore(subscribe, getActiveSnapshot, () => null);
}

export function useSavedDesigns(): SavedDesignSummary[] {
  return useSyncExternalStore(subscribe, getSavedSnapshot, () => EMPTY_SAVED);
}

export function useAppearanceMode(): AppearanceMode {
  return useSyncExternalStore(subscribe, getAppearanceSnapshot, () => "ivory");
}

export function useCustomArtUrl(): string | null {
  return useSyncExternalStore(subscribe, getCustomArtSnapshot, () => null);
}

export function useRoomSnapshots(): RoomSnapshot[] {
  return useSyncExternalStore(subscribe, getRoomSnapshotsSnapshot, () => EMPTY_SNAPSHOTS);
}

export function useFullRoomSnapshots(): RoomSnapshot[] {
  return useSyncExternalStore(
    subscribeFullSnapshots,
    getFullRoomSnapshotsSnapshot,
    () => EMPTY_SNAPSHOTS,
  );
}

let cachedBriefRaw: string | null = null;
let cachedBriefVal: BespokeRoomBrief | null = null;

function getBespokeRoomBriefSnapshot(): BespokeRoomBrief | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(ROOM_BRIEF_KEY);
    if (!raw) {
      cachedBriefRaw = null;
      cachedBriefVal = null;
      return null;
    }
    if (raw === cachedBriefRaw) return cachedBriefVal;
    const parsed = JSON.parse(raw) as Partial<BespokeRoomBrief>;
    if (!parsed || typeof parsed.narrative !== "string") return null;
    cachedBriefRaw = raw;
    cachedBriefVal = parsed as BespokeRoomBrief;
    return cachedBriefVal;
  } catch {
    return null;
  }
}

export function saveBespokeRoomBrief(brief: BespokeRoomBrief | null): void {
  if (typeof window === "undefined") return;
  try {
    if (brief) {
      const serialized = JSON.stringify(brief);
      window.localStorage.setItem(ROOM_BRIEF_KEY, serialized);
      cachedBriefRaw = serialized;
      cachedBriefVal = brief;
    } else {
      window.localStorage.removeItem(ROOM_BRIEF_KEY);
      cachedBriefRaw = null;
      cachedBriefVal = null;
    }
    emitChange();
  } catch {
    // Storage blocked; fail silently.
  }
}

export function useDesignBriefNotes(): string {
  return useSyncExternalStore(subscribe, getDesignBriefNotesSnapshot, () => "");
}

export function useBespokeRoomBrief(): BespokeRoomBrief | null {
  return useSyncExternalStore(subscribe, getBespokeRoomBriefSnapshot, () => null);
}

export function useCustomerPreferences(): string[] {
  return useSyncExternalStore(subscribe, getCustomerPreferencesSnapshot, () => EMPTY_PREFERENCES);
}

export function useCaptureProgress(): CaptureProgress {
  return useSyncExternalStore(subscribe, getCaptureProgressSnapshot, () => IDLE_CAPTURE_PROGRESS);
}

export function useHasLiveSnapshotCapturer(): boolean {
  return useSyncExternalStore(subscribe, hasLiveSnapshotCapturer, () => false);
}

export function setBespokeEditCount(count: number): void {
  if (typeof window === "undefined") return;
  try {
    if (count <= 0) window.localStorage.removeItem(BESPOKE_COUNT_KEY);
    else window.localStorage.setItem(BESPOKE_COUNT_KEY, String(count));
    emitChange();
  } catch {
    // Storage blocked
  }
}

function getHeaderBadgeCountSnapshot(): number {
  if (typeof window === "undefined") return 0;
  let edits = 0;
  try {
    edits = Number(window.localStorage.getItem(BESPOKE_COUNT_KEY) || "0") || 0;
  } catch {
    edits = 0;
  }
  return (
    edits +
    (vaultModuleCache ? vaultModuleCache.getCachedVaultSnapshots().length : getRoomSnapshotsSnapshot().length) +
    (getCustomArtSnapshot() ? 1 : 0)
  );
}

export function useMyDesignCount(): number {
  return useSyncExternalStore(subscribeFullSnapshots, getHeaderBadgeCountSnapshot, () => 0);
}
