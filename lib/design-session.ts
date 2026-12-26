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

function lsGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function lsSet(key: string, val: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (val === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, val);
    emitChange();
  } catch {
    // Storage blocked or quota exceeded.
  }
}

let cachedActiveRaw: string | null = null;
let cachedActiveVal: DesignState | null = null;

function getActiveSnapshot(): DesignState | null {
  const raw = lsGet(ACTIVE_KEY);
  if (!raw) return ((cachedActiveRaw = null), (cachedActiveVal = null));
  if (raw === cachedActiveRaw) return cachedActiveVal;
  try {
    const p = JSON.parse(raw) as DesignState | null;
    if (!p || typeof p.roomId !== "string" || !p.slots || typeof p.slots !== "object") return null;
    return ((cachedActiveRaw = raw), (cachedActiveVal = p));
  } catch {
    return null;
  }
}

let cachedSavedRaw: string | null = null;
let cachedSavedVal: SavedDesignSummary[] = EMPTY_SAVED;

function getSavedSnapshot(): SavedDesignSummary[] {
  const raw = lsGet(SAVED_KEY);
  if (!raw) return ((cachedSavedRaw = null), (cachedSavedVal = EMPTY_SAVED));
  if (raw === cachedSavedRaw) return cachedSavedVal;
  try {
    const p: unknown = JSON.parse(raw);
    if (!Array.isArray(p)) return EMPTY_SAVED;
    return ((cachedSavedRaw = raw), (cachedSavedVal = p as SavedDesignSummary[]));
  } catch {
    return EMPTY_SAVED;
  }
}

function getAppearanceSnapshot(): AppearanceMode {
  return lsGet(APPEARANCE_KEY) === "burgundy" ? "burgundy" : "ivory";
}

function getCustomArtSnapshot(): string | null {
  const raw = lsGet(CUSTOM_ART_KEY);
  return raw && raw.length > 0 ? raw : null;
}

let cachedSnapshotsRaw: string | null = null;
let cachedSnapshotsVal: RoomSnapshot[] = EMPTY_SNAPSHOTS;

function isRoomSnapshot(value: unknown): value is RoomSnapshot {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.viewpointId === "string" &&
    typeof r.label === "string" &&
    typeof r.dataUrl === "string" &&
    typeof r.capturedAt === "string" &&
    (r.category === undefined || (typeof r.category === "string" && VALID_SNAPSHOT_CATEGORIES.has(r.category)))
  );
}

function getRoomSnapshotsSnapshot(): RoomSnapshot[] {
  const raw = lsGet(SNAPSHOTS_KEY);
  if (!raw) return ((cachedSnapshotsRaw = null), (cachedSnapshotsVal = EMPTY_SNAPSHOTS));
  if (raw === cachedSnapshotsRaw) return cachedSnapshotsVal;
  try {
    const p: unknown = JSON.parse(raw);
    if (!Array.isArray(p)) return EMPTY_SNAPSHOTS;
    const valid = p.filter(isRoomSnapshot);
    return ((cachedSnapshotsRaw = raw), (cachedSnapshotsVal = valid.length > 0 ? valid : EMPTY_SNAPSHOTS));
  } catch {
    return EMPTY_SNAPSHOTS;
  }
}

function getFullRoomSnapshotsSnapshot(): RoomSnapshot[] {
  if (vaultModuleCache) {
    const v = vaultModuleCache.getCachedVaultSnapshots();
    if (v.length > 0 || vaultModuleCache.isVaultHydrated()) return v;
  }
  return getRoomSnapshotsSnapshot();
}

let cachedNotesRaw: string | null = null;
let cachedNotesVal = "";

function getDesignBriefNotesSnapshot(): string {
  const raw = lsGet(NOTES_KEY);
  if (!raw) return ((cachedNotesRaw = null), (cachedNotesVal = ""));
  if (raw === cachedNotesRaw) return cachedNotesVal;
  return ((cachedNotesRaw = raw), (cachedNotesVal = raw));
}

let cachedPreferencesRaw: string | null = null;
let cachedPreferencesVal: string[] = EMPTY_PREFERENCES;

function getCustomerPreferencesSnapshot(): string[] {
  const raw = lsGet(PREFERENCES_KEY);
  if (!raw) return ((cachedPreferencesRaw = null), (cachedPreferencesVal = EMPTY_PREFERENCES));
  if (raw === cachedPreferencesRaw) return cachedPreferencesVal;
  try {
    const p: unknown = JSON.parse(raw);
    if (!Array.isArray(p)) return EMPTY_PREFERENCES;
    const valid = p.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
    return ((cachedPreferencesRaw = raw), (cachedPreferencesVal = valid.length > 0 ? valid : EMPTY_PREFERENCES));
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
  lsSet(SAVED_KEY, JSON.stringify(getSavedSnapshot().filter((d) => d.id !== id)));
}

export function replaceSavedDesigns(list: SavedDesignSummary[]): void {
  const bounded = list.slice(0, 20).map((item, idx) =>
    idx < 6
      ? {
          ...item,
          snapshots: item.snapshots ? pickLocalPreviewSnapshots(item.snapshots) : undefined,
        }
      : { ...item, snapshots: item.snapshots ? item.snapshots.slice(0, 1) : undefined },
  );
  lsSet(SAVED_KEY, JSON.stringify(bounded));
}

export function setAppearanceMode(mode: AppearanceMode) {
  lsSet(APPEARANCE_KEY, mode);
}

export function setCustomArtUrl(dataUrl: string | null): void {
  lsSet(CUSTOM_ART_KEY, dataUrl && dataUrl.trim().length > 0 ? dataUrl : null);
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
  cachedSnapshotsRaw = null;
  cachedSnapshotsVal = EMPTY_SNAPSHOTS;
  lsSet(SNAPSHOTS_KEY, null);
}

/**
 * Persists all 40+ views into the IndexedDB vault, updates the reactive cache,
 * and mirrors the first 4 key views into localStorage for instant synchronous preview.
 */
function syncLocalPreviews(list: RoomSnapshot[]): void {
  if (list.length === 0) clearRoomSnapshots();
  else saveRoomSnapshots(pickLocalPreviewSnapshots(list));
}

export async function saveFullRoomSnapshots(snapshots: RoomSnapshot[]): Promise<void> {
  const clean = snapshots.filter(isRoomSnapshot);
  const mod = await loadVaultModule();
  if (await mod.persistVaultSnapshots(clean)) syncLocalPreviews(clean);
}

/**
 * Appends a newly snapped custom 3D angle to the IndexedDB vault and returns the updated list.
 */
export async function appendRoomSnapshot(snap: RoomSnapshot): Promise<RoomSnapshot[]> {
  if (!isRoomSnapshot(snap)) return getFullRoomSnapshotsSnapshot();
  const mod = await loadVaultModule();
  const r = await mod.appendVaultSnapshot(snap, getRoomSnapshotsSnapshot());
  if (r.ok) syncLocalPreviews(r.snapshots);
  return r.snapshots;
}

/**
 * Removes a specific captured angle by viewpointId from both IndexedDB and localStorage preview.
 */
export async function removeRoomSnapshot(viewpointId: string): Promise<void> {
  const mod = await loadVaultModule();
  const r = await mod.removeVaultSnapshot(viewpointId, getRoomSnapshotsSnapshot());
  if (r.ok) syncLocalPreviews(r.snapshots);
}

export function setDesignBriefNotes(notes: string): void {
  cachedNotesRaw = notes.length > 0 ? notes : null;
  cachedNotesVal = notes;
  lsSet(NOTES_KEY, cachedNotesRaw);
}

export function setCustomerPreferences(prefs: string[]): void {
  const deduped = [...new Set(prefs.map((r) => r.trim()).filter(Boolean))];
  if (deduped.length > 0) {
    const s = JSON.stringify(deduped);
    cachedPreferencesRaw = s;
    cachedPreferencesVal = deduped;
    lsSet(PREFERENCES_KEY, s);
  } else {
    cachedPreferencesRaw = null;
    cachedPreferencesVal = EMPTY_PREFERENCES;
    lsSet(PREFERENCES_KEY, null);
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
  const raw = lsGet(ROOM_BRIEF_KEY);
  if (!raw) return ((cachedBriefRaw = null), (cachedBriefVal = null));
  if (raw === cachedBriefRaw) return cachedBriefVal;
  try {
    const p = JSON.parse(raw) as Partial<BespokeRoomBrief>;
    if (!p || typeof p.narrative !== "string") return null;
    return ((cachedBriefRaw = raw), (cachedBriefVal = p as BespokeRoomBrief));
  } catch {
    return null;
  }
}

export function saveBespokeRoomBrief(brief: BespokeRoomBrief | null): void {
  if (brief) {
    const s = JSON.stringify(brief);
    cachedBriefRaw = s;
    cachedBriefVal = brief;
    lsSet(ROOM_BRIEF_KEY, s);
  } else {
    cachedBriefRaw = null;
    cachedBriefVal = null;
    lsSet(ROOM_BRIEF_KEY, null);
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
  lsSet(BESPOKE_COUNT_KEY, count <= 0 ? null : String(count));
}

function getHeaderBadgeCountSnapshot(): number {
  const edits = Number(lsGet(BESPOKE_COUNT_KEY) || "0") || 0;
  return edits + getFullRoomSnapshotsSnapshot().length + (getCustomArtSnapshot() ? 1 : 0);
}

export function useMyDesignCount(): number {
  return useSyncExternalStore(subscribeFullSnapshots, getHeaderBadgeCountSnapshot, () => 0);
}
