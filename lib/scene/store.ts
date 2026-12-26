import { createStore, useStore, type StoreApi } from "zustand";
import {
  saveActiveDesignState,
  saveBespokeRoomBrief,
  saveFullRoomSnapshots,
  setCustomArtUrl,
} from "@/lib/design-session";
import { saveCustomFloorPlanSketch } from "@/lib/floorplan-sketch";
import { computeBespokePicks, saveActiveBespokePicks } from "@/lib/scene/diff";
import { LIVING_01_LIGHTING_PRESETS, type LightGroupId } from "@/lib/configurator/lighting";
import {
  applyFloorPlanTemplate,
  buildDefaultOpeningsForRoom,
  getFloorPlanTemplateById,
  getHouseTemplates,
} from "./floorplan";
import {
  executeCommand,
  executeCommandBatch,
  type CommandExecutionResult,
  type SceneCommand,
} from "./commands";
import { buildSceneDocument, type PresetRoomType } from "./presets";
import {
  projectSceneDocumentToDesignState,
  SceneDocumentSchema,
  type HouseTypeId,
  type SceneDocument,
} from "./schema";
import type { SurfaceId } from "./catalog";
import { runSpatialFitCheck, snapPositionToRoomBounds, type SpatialWarning } from "./spatial";

export type SceneStoreApi = StoreApi<SceneStoreState>;

export const SCENE_DOC_STORAGE_KEY = "aureve:scene-doc-v2";
const MAX_HISTORY = 50;

export type SceneHistoryEntry = {
  doc: SceneDocument;
  baselineDoc: SceneDocument;
};

export type SceneStoreState = {
  doc: SceneDocument;
  baselineDoc: SceneDocument;
  /** Per-room snapshots inside the current house so switching Bedroom <-> Parlour keeps edits */
  roomSnapshotsById: Record<string, SceneDocument>;
  /** Parallel map preserving each room's original baseline for accurate bespoke diffs */
  baselineSnapshotsById: Record<string, SceneDocument>;
  compareMode: boolean;
  past: SceneHistoryEntry[];
  future: SceneHistoryEntry[];
  selectedObjectId: string | null;
  selectedSurfaceId: SurfaceId | null;
  selectedPartId: string | null;
  draggingObjectId: string | null;
  dragStartSnapshot: SceneDocument | null;
  fitWarnings: SpatialWarning[];
  lastNotice: string | null;
  lastNoticeKind: "info" | "warning";

  dispatch: (cmd: SceneCommand) => CommandExecutionResult;
  dispatchBatch: (cmds: readonly SceneCommand[]) => CommandExecutionResult;
  undo: () => boolean;
  redo: () => boolean;
  selectObject: (id: string | null, partId?: string | null) => void;
  selectSurface: (id: SurfaceId | null) => void;
  clearSelection: () => void;

  /** High-frequency 3D drag gestures commit ONE undo step on pointer up */
  beginDrag: (objectId: string) => void;
  updateDragPosition: (
    objectId: string,
    position: [number, number, number],
    snap?: boolean,
    rotationY?: number,
  ) => void;
  commitDrag: (
    finalPosition?: [number, number, number],
    finalRotationY?: number,
  ) => void;
  cancelDrag: () => void;

  setHouseType: (houseType: HouseTypeId, templateId?: string) => void;
  selectRoomInPlan: (planRoomId: string) => void;
  applyTemplate: (templateId: string) => void;
  applyTheme: (themeId: string) => void;
  setViewpoint: (viewpointId: string) => void;
  setMode: (mode: "owner" | "renter") => void;
  toggleLightGroup: (groupId: LightGroupId) => void;
  toggleCompareMode: (force?: boolean) => void;
  resetRoom: () => void;
  loadDocument: (nextDoc: SceneDocument, baseline?: SceneDocument) => void;
  hydrateFromStorage: () => SceneDocument | null;
  persistToStorage: () => void;
  setNotice: (msg: string | null, kind?: "info" | "warning") => void;
  clearNotice: () => void;
};

let persistTimer: ReturnType<typeof setTimeout> | null = null;

function safePersistDoc(doc: SceneDocument, immediate = false): void {
  if (typeof window === "undefined") return;
  const write = () => {
    try {
      const payload = JSON.stringify({
        ...doc,
        meta: {
          createdWith: doc.meta?.createdWith ?? "aureve-studio-v2",
          ...doc.meta,
          updatedAtIso: new Date().toISOString(),
        },
      });
      window.localStorage.setItem(SCENE_DOC_STORAGE_KEY, payload);
      saveActiveDesignState(projectSceneDocumentToDesignState(doc));
    } catch {
      // Ignore quota / private browsing storage restrictions gracefully
    }
  };

  if (immediate) {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    write();
    return;
  }

  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    persistTimer = null;
    write();
  }, 160);
}

export function readStoredSceneDocument(): SceneDocument | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SCENE_DOC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = SceneDocumentSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function pushHistory(
  past: SceneHistoryEntry[],
  doc: SceneDocument,
  baselineDoc: SceneDocument,
): SceneHistoryEntry[] {
  const next = [
    ...past,
    { doc: structuredClone(doc), baselineDoc: structuredClone(baselineDoc) },
  ];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function hasCustomArtInDoc(doc: SceneDocument): boolean {
  return Object.values(doc.objects).some((o) => Boolean(o.customArtUrl));
}

function clearRoomScopedArtifacts(options: { clearSketch: boolean; clearArt: boolean }): void {
  saveBespokeRoomBrief(null);
  void saveFullRoomSnapshots([]);
  if (options.clearSketch) saveCustomFloorPlanSketch(null);
  if (options.clearArt) setCustomArtUrl(null);
}

function applyDeepThemeToDoc(current: SceneDocument, themeId: string): {
  nextDoc: SceneDocument;
  nextBaseline: SceneDocument;
} {
  const roomType = (current.room.kind === "office" ? "study" : current.room.kind) as PresetRoomType;
  const rebuilt = buildSceneDocument(
    current.houseType,
    roomType,
    themeId,
    current.floorPlan.templateId,
    current.room.id,
  );

  // Preserve custom dimensions, polygon, openings, floor plan geometry, mode, lifestyle, and custom artwork URLs
  const prevCustomArt = Object.values(current.objects).find((o) => o.customArtUrl)?.customArtUrl;
  rebuilt.room.id = current.room.id;
  rebuilt.room.name = current.room.name;
  rebuilt.room.dimsM = { ...current.room.dimsM };
  rebuilt.room.customPolygon = current.room.customPolygon
    ? current.room.customPolygon.map((p) => ({ ...p }))
    : undefined;
  rebuilt.room.openings = current.room.openings.map((o) => ({ ...o }));
  rebuilt.floorPlan = structuredClone(current.floorPlan);
  rebuilt.mode = current.mode;
  rebuilt.lifestyle = current.lifestyle ? structuredClone(current.lifestyle) : undefined;
  rebuilt.meta = {
    createdWith: current.meta?.createdWith ?? "aureve-studio-v2",
    notes: current.meta?.notes,
    baselineThemeId: themeId,
    updatedAtIso: new Date().toISOString(),
  };

  for (const obj of Object.values(rebuilt.objects)) {
    obj.transform.position = snapPositionToRoomBounds(
      obj,
      obj.transform.position,
      rebuilt.room.dimsM,
      false,
      rebuilt.room.customPolygon,
    );
    if (prevCustomArt && (obj.category === "artwork" || obj.slotId === "artwork_wall")) {
      obj.customArtUrl = prevCustomArt;
    }
  }

  return { nextDoc: rebuilt, nextBaseline: structuredClone(rebuilt) };
}

function buildHouseTypeDoc(
  current: SceneDocument,
  houseType: HouseTypeId,
  templateId?: string,
): {
  nextDoc: SceneDocument;
  nextBaseline: SceneDocument;
  templateLabel: string;
} {
  const templates = getHouseTemplates(houseType);
  const tmpl = (templateId ? getFloorPlanTemplateById(templateId) : undefined) ?? templates[0]!;
  const activePlanRoom = tmpl.rooms.find((r) => r.roomId === tmpl.activeRoomId) ?? tmpl.rooms[0]!;
  const presetKind = (
    activePlanRoom.roomType === "office" ? "study" : activePlanRoom.roomType
  ) as PresetRoomType;
  const nextDoc = buildSceneDocument(
    houseType,
    presetKind,
    current.themeId,
    tmpl.id,
    activePlanRoom.roomId,
  );
  nextDoc.mode = current.mode;
  nextDoc.lifestyle = current.lifestyle ? structuredClone(current.lifestyle) : undefined;
  const customArt = Object.values(current.objects).find((o) => o.customArtUrl)?.customArtUrl;
  if (customArt) {
    const artObj = Object.values(nextDoc.objects).find((o) => o.category === "artwork");
    if (artObj) artObj.customArtUrl = customArt;
  }
  return {
    nextDoc,
    nextBaseline: structuredClone(nextDoc),
    templateLabel: tmpl.label,
  };
}

function buildRoomInPlanDoc(
  current: SceneDocument,
  currentBaseline: SceneDocument,
  roomSnapshotsById: Record<string, SceneDocument>,
  baselineSnapshotsById: Record<string, SceneDocument>,
  planRoomId: string,
): {
  nextDoc: SceneDocument;
  nextBaseline: SceneDocument;
  updatedSnapshots: Record<string, SceneDocument>;
  updatedBaselines: Record<string, SceneDocument>;
  roomLabel: string;
} | null {
  const targetPlanRoom = current.floorPlan.rooms.find((r) => r.id === planRoomId);
  if (!targetPlanRoom) return null;
  if (targetPlanRoom.id === current.room.id) return null;

  const updatedSnapshots: Record<string, SceneDocument> = {
    ...roomSnapshotsById,
    [current.room.id]: structuredClone(current),
  };
  const updatedBaselines: Record<string, SceneDocument> = {
    ...baselineSnapshotsById,
    [current.room.id]: structuredClone(currentBaseline),
  };

  let nextDoc: SceneDocument;
  let nextBaseline: SceneDocument;
  const existingSnapshot = updatedSnapshots[planRoomId];

  if (existingSnapshot && existingSnapshot.themeId === current.themeId) {
    nextDoc = structuredClone(existingSnapshot);
    nextDoc.floorPlan = {
      ...structuredClone(current.floorPlan),
      activeRoomId: planRoomId,
    };
    nextDoc.room.dimsM = {
      widthM: targetPlanRoom.widthM,
      depthM: targetPlanRoom.depthM,
      heightM: targetPlanRoom.heightM,
    };
    for (const obj of Object.values(nextDoc.objects)) {
      obj.transform.position = snapPositionToRoomBounds(
        obj,
        obj.transform.position,
        nextDoc.room.dimsM,
        false,
        nextDoc.room.customPolygon,
      );
    }
    const existingBaseline = updatedBaselines[planRoomId];
    nextBaseline = existingBaseline
      ? structuredClone(existingBaseline)
      : structuredClone(nextDoc);
  } else {
    const presetKind = (
      targetPlanRoom.kind === "office" ? "study" : targetPlanRoom.kind
    ) as PresetRoomType;
    nextDoc = buildSceneDocument(
      current.houseType,
      presetKind,
      current.themeId,
      current.floorPlan.templateId,
      targetPlanRoom.id,
    );
    const tpl = getFloorPlanTemplateById(current.floorPlan.templateId);
    const tplRoom = tpl?.rooms.find((r) => r.roomId === planRoomId);
    nextDoc.room.id = targetPlanRoom.id;
    nextDoc.room.name = targetPlanRoom.label;
    nextDoc.room.kind = targetPlanRoom.kind;
    nextDoc.room.packId = targetPlanRoom.roomPackId;
    nextDoc.room.dimsM = {
      widthM: targetPlanRoom.widthM,
      depthM: targetPlanRoom.depthM,
      heightM: targetPlanRoom.heightM,
    };
    nextDoc.room.openings = tplRoom
      ? tplRoom.openings.map((o) => ({ ...o }))
      : buildDefaultOpeningsForRoom(
          targetPlanRoom.id,
          targetPlanRoom.kind,
          targetPlanRoom.widthM,
          targetPlanRoom.depthM,
        );
    nextDoc.floorPlan = {
      ...structuredClone(current.floorPlan),
      activeRoomId: planRoomId,
    };
    nextDoc.mode = current.mode;
    for (const obj of Object.values(nextDoc.objects)) {
      obj.transform.position = snapPositionToRoomBounds(
        obj,
        obj.transform.position,
        nextDoc.room.dimsM,
        false,
        nextDoc.room.customPolygon,
      );
    }
    nextBaseline = structuredClone(nextDoc);
  }

  return {
    nextDoc,
    nextBaseline,
    updatedSnapshots: {
      ...updatedSnapshots,
      [nextDoc.room.id]: structuredClone(nextDoc),
    },
    updatedBaselines: {
      ...updatedBaselines,
      [nextDoc.room.id]: structuredClone(nextBaseline),
    },
    roomLabel: targetPlanRoom.label,
  };
}

export function createSceneStore(options?: {
  initialDoc?: SceneDocument;
  persist?: boolean;
}): StoreApi<SceneStoreState> {
  const bootDoc =
    options?.initialDoc ??
    buildSceneDocument("single-bedroom-parlour", "parlour", "oak-heritage");
  const shouldPersist = options?.persist ?? true;

  const store = createStore<SceneStoreState>((set, get) => ({
    doc: bootDoc,
    baselineDoc: structuredClone(bootDoc),
    roomSnapshotsById: { [bootDoc.room.id]: structuredClone(bootDoc) },
    baselineSnapshotsById: { [bootDoc.room.id]: structuredClone(bootDoc) },
    compareMode: false,
    past: [],
    future: [],
    selectedObjectId: null,
    selectedSurfaceId: null,
    selectedPartId: null,
    draggingObjectId: null,
    dragStartSnapshot: null,
    fitWarnings: runSpatialFitCheck(bootDoc),
    lastNotice: null,
    lastNoticeKind: "info",

    dispatch: (cmd) => {
      const state = get();
      if (cmd.type === "apply_theme") {
        state.applyTheme(cmd.themeId);
        const updated = get();
        return {
          ok: true,
          nextDoc: updated.doc,
          applied: [`Applied ${cmd.themeId} collection`],
          rejected: [],
          warnings: updated.fitWarnings,
        };
      }
      if (cmd.type === "set_house_type") {
        state.setHouseType(cmd.houseType, cmd.floorPlanTemplateId);
        const updated = get();
        return {
          ok: true,
          nextDoc: updated.doc,
          applied: [`Switched house type to ${cmd.houseType}`],
          rejected: [],
          warnings: updated.fitWarnings,
        };
      }
      if (cmd.type === "set_room_in_plan") {
        state.selectRoomInPlan(cmd.roomId);
        const updated = get();
        return {
          ok: true,
          nextDoc: updated.doc,
          applied: [`Switched room to ${updated.doc.room.name}`],
          rejected: [],
          warnings: updated.fitWarnings,
        };
      }

      const res = executeCommand(state.doc, cmd);
      if (!res.ok) {
        const firstErr = res.rejected[0];
        const msg = firstErr
          ? firstErr.suggestion
            ? `${firstErr.reason} Suggested: ${firstErr.suggestion}.`
            : firstErr.reason
          : null;
        set({
          lastNotice: msg,
          lastNoticeKind: "warning",
        });
        return res;
      }

      const nextDoc = res.nextDoc;
      set((s) => ({
        doc: nextDoc,
        compareMode: false,
        roomSnapshotsById: {
          ...s.roomSnapshotsById,
          [nextDoc.room.id]: structuredClone(nextDoc),
        },
        past: pushHistory(s.past, s.doc, s.baselineDoc),
        future: [],
        fitWarnings: res.warnings,
        lastNotice: res.applied[0] ?? null,
        lastNoticeKind: "info",
      }));

      if (shouldPersist) safePersistDoc(nextDoc);
      return res;
    },

    dispatchBatch: (cmds) => {
      const state = get();
      if (cmds.length === 0) {
        return {
          ok: false,
          nextDoc: state.doc,
          applied: [],
          rejected: [],
          warnings: state.fitWarnings,
        };
      }

      // If batch includes high-level structural commands, execute step by step under one undo point
      const hasStructural = cmds.some(
        (c) =>
          c.type === "apply_theme" ||
          c.type === "set_house_type" ||
          c.type === "set_room_in_plan",
      );

      if (!hasStructural) {
        const res = executeCommandBatch(state.doc, cmds);
        // Transactional: if any command failed, do not commit partial mutations
        if (res.rejected.length > 0) {
          set({
            lastNotice: res.rejected[0]?.reason ?? "Batch rejected",
            lastNoticeKind: "warning",
          });
          return {
            ok: false,
            nextDoc: state.doc,
            applied: [],
            rejected: res.rejected,
            warnings: state.fitWarnings,
          };
        }
        if (res.applied.length > 0) {
          set((s) => ({
            doc: res.nextDoc,
            compareMode: false,
            roomSnapshotsById: {
              ...s.roomSnapshotsById,
              [res.nextDoc.room.id]: structuredClone(res.nextDoc),
            },
            past: pushHistory(s.past, s.doc, s.baselineDoc),
            future: [],
            fitWarnings: res.warnings,
            lastNotice:
              res.applied.length === 1
                ? res.applied[0]!
                : `Applied ${res.applied.length} updates`,
            lastNoticeKind: "info",
          }));
          if (shouldPersist) safePersistDoc(res.nextDoc);
        }
        return res;
      }

      const beforeDoc = state.doc;
      const beforeBaseline = state.baselineDoc;
      let workingDoc = structuredClone(beforeDoc);
      let workingBaseline = structuredClone(beforeBaseline);
      let workingSnapshots = { ...state.roomSnapshotsById };
      let workingBaselines = { ...state.baselineSnapshotsById };
      let clearSketch = false;
      const applied: string[] = [];
      const rejected: CommandExecutionResult["rejected"] = [];

      for (const cmd of cmds) {
        if (cmd.type === "apply_theme") {
          const themed = applyDeepThemeToDoc(workingDoc, cmd.themeId);
          workingDoc = themed.nextDoc;
          workingBaseline = themed.nextBaseline;
          workingSnapshots[workingDoc.room.id] = structuredClone(workingDoc);
          workingBaselines[workingDoc.room.id] = structuredClone(workingBaseline);
          applied.push(`Applied ${cmd.themeId} collection`);
        } else if (cmd.type === "set_house_type") {
          const built = buildHouseTypeDoc(workingDoc, cmd.houseType, cmd.floorPlanTemplateId);
          workingDoc = built.nextDoc;
          workingBaseline = built.nextBaseline;
          workingSnapshots = { [workingDoc.room.id]: structuredClone(workingDoc) };
          workingBaselines = { [workingDoc.room.id]: structuredClone(workingBaseline) };
          clearSketch = true;
          applied.push(`Loaded ${built.templateLabel}`);
        } else if (cmd.type === "set_room_in_plan") {
          const switched = buildRoomInPlanDoc(
            workingDoc,
            workingBaseline,
            workingSnapshots,
            workingBaselines,
            cmd.roomId,
          );
          if (!switched) {
            if (cmd.roomId !== workingDoc.room.id) {
              rejected.push({
                command: cmd,
                reason: `Room "${cmd.roomId}" was not found in the active floor plan.`,
              });
            }
            continue;
          }
          workingDoc = switched.nextDoc;
          workingBaseline = switched.nextBaseline;
          workingSnapshots = switched.updatedSnapshots;
          workingBaselines = switched.updatedBaselines;
          clearSketch = true;
          applied.push(`Entered ${switched.roomLabel}`);
        } else {
          const stepRes = executeCommand(workingDoc, cmd);
          if (stepRes.ok) {
            workingDoc = stepRes.nextDoc;
            workingSnapshots[workingDoc.room.id] = structuredClone(workingDoc);
            applied.push(...stepRes.applied);
          } else {
            rejected.push(...stepRes.rejected);
          }
        }
      }

      // Transactional: do not commit partial mutations if any command in the batch was rejected
      if (rejected.length > 0) {
        set({
          lastNotice: rejected[0]?.reason ?? "Batch rejected",
          lastNoticeKind: "warning",
        });
        return {
          ok: false,
          nextDoc: beforeDoc,
          applied: [],
          rejected,
          warnings: state.fitWarnings,
        };
      }

      const warnings = runSpatialFitCheck(workingDoc);
      if (applied.length > 0) {
        set((s) => ({
          doc: workingDoc,
          baselineDoc: workingBaseline,
          compareMode: false,
          roomSnapshotsById: workingSnapshots,
          baselineSnapshotsById: workingBaselines,
          past: pushHistory(s.past, beforeDoc, beforeBaseline),
          future: [],
          selectedObjectId: null,
          selectedSurfaceId: null,
          selectedPartId: null,
          draggingObjectId: null,
          dragStartSnapshot: null,
          fitWarnings: warnings,
          lastNotice:
            applied.length === 1 ? applied[0]! : `Applied ${applied.length} updates`,
          lastNoticeKind: "info",
        }));
        if (shouldPersist) {
          safePersistDoc(workingDoc, true);
          clearRoomScopedArtifacts({
            clearSketch,
            clearArt: !hasCustomArtInDoc(workingDoc),
          });
        }
      }
      return {
        ok: applied.length > 0,
        nextDoc: workingDoc,
        applied,
        rejected,
        warnings,
      };
    },

    undo: () => {
      const s = get();
      if (s.past.length === 0) return false;
      const previous = s.past[s.past.length - 1]!;
      const nextPast = s.past.slice(0, -1);
      const warnings = runSpatialFitCheck(previous.doc);
      set({
        doc: previous.doc,
        baselineDoc: previous.baselineDoc,
        compareMode: false,
        roomSnapshotsById: {
          ...s.roomSnapshotsById,
          [previous.doc.room.id]: structuredClone(previous.doc),
        },
        baselineSnapshotsById: {
          ...s.baselineSnapshotsById,
          [previous.doc.room.id]: structuredClone(previous.baselineDoc),
        },
        past: nextPast,
        future: [
          { doc: structuredClone(s.doc), baselineDoc: structuredClone(s.baselineDoc) },
          ...s.future,
        ].slice(0, MAX_HISTORY),
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: warnings,
        lastNotice: "Undid last change",
        lastNoticeKind: "info",
      });
      if (shouldPersist) safePersistDoc(previous.doc);
      return true;
    },

    redo: () => {
      const s = get();
      if (s.future.length === 0) return false;
      const nextEntry = s.future[0]!;
      const nextFuture = s.future.slice(1);
      const warnings = runSpatialFitCheck(nextEntry.doc);
      set({
        doc: nextEntry.doc,
        baselineDoc: nextEntry.baselineDoc,
        compareMode: false,
        roomSnapshotsById: {
          ...s.roomSnapshotsById,
          [nextEntry.doc.room.id]: structuredClone(nextEntry.doc),
        },
        baselineSnapshotsById: {
          ...s.baselineSnapshotsById,
          [nextEntry.doc.room.id]: structuredClone(nextEntry.baselineDoc),
        },
        past: pushHistory(s.past, s.doc, s.baselineDoc),
        future: nextFuture,
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: warnings,
        lastNotice: "Redid change",
        lastNoticeKind: "info",
      });
      if (shouldPersist) safePersistDoc(nextEntry.doc);
      return true;
    },

    selectObject: (id, partId = null) =>
      set({
        selectedObjectId: id,
        selectedSurfaceId: null,
        selectedPartId: partId,
      }),

    selectSurface: (id) =>
      set({
        selectedObjectId: null,
        selectedSurfaceId: id,
        selectedPartId: null,
      }),

    clearSelection: () =>
      set({
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
      }),

    beginDrag: (objectId) => {
      const s = get();
      if (!s.doc.objects[objectId]) return;
      set({
        draggingObjectId: objectId,
        dragStartSnapshot: structuredClone(s.doc),
        selectedObjectId: objectId,
        selectedSurfaceId: null,
        compareMode: false,
      });
    },

    updateDragPosition: (objectId, position, snap = true, rotationY) => {
      const s = get();
      const target = s.doc.objects[objectId];
      if (!target) return;
      const snapped = snap
        ? snapPositionToRoomBounds(
            target,
            position,
            s.doc.room.dimsM,
            true,
            s.doc.room.customPolygon,
          )
        : position;
      const nextDoc: SceneDocument = {
        ...s.doc,
        objects: {
          ...s.doc.objects,
          [objectId]: {
            ...target,
            transform: {
              ...target.transform,
              position: snapped,
              rotationY: rotationY ?? target.transform.rotationY,
            },
          },
        },
      };
      set({
        doc: nextDoc,
        fitWarnings: runSpatialFitCheck(nextDoc),
      });
    },

    commitDrag: (finalPosition, finalRotationY) => {
      const s = get();
      if (!s.draggingObjectId || !s.dragStartSnapshot) {
        set({ draggingObjectId: null, dragStartSnapshot: null });
        return;
      }

      const objId = s.draggingObjectId;
      let workingDoc = s.doc;
      const existingObj = workingDoc.objects[objId];

      if (existingObj && (finalPosition !== undefined || finalRotationY !== undefined)) {
        workingDoc = {
          ...workingDoc,
          objects: {
            ...workingDoc.objects,
            [objId]: {
              ...existingObj,
              transform: {
                ...existingObj.transform,
                position: finalPosition ?? existingObj.transform.position,
                rotationY: finalRotationY ?? existingObj.transform.rotationY,
              },
            },
          },
        };
      }

      const beforeObj = s.dragStartSnapshot.objects[objId];
      const afterObj = workingDoc.objects[objId];
      const moved =
        beforeObj &&
        afterObj &&
        (Math.abs(beforeObj.transform.position[0] - afterObj.transform.position[0]) > 0.002 ||
          Math.abs(beforeObj.transform.position[2] - afterObj.transform.position[2]) > 0.002 ||
          Math.abs(beforeObj.transform.position[1] - afterObj.transform.position[1]) > 0.002 ||
          Math.abs(beforeObj.transform.rotationY - afterObj.transform.rotationY) > 0.005);

      if (!moved) {
        set({ draggingObjectId: null, dragStartSnapshot: null });
        return;
      }

      const startSnap = s.dragStartSnapshot;
      set((cur) => ({
        doc: workingDoc,
        fitWarnings: runSpatialFitCheck(workingDoc),
        draggingObjectId: null,
        dragStartSnapshot: null,
        past: pushHistory(cur.past, startSnap, cur.baselineDoc),
        future: [],
        roomSnapshotsById: {
          ...cur.roomSnapshotsById,
          [workingDoc.room.id]: structuredClone(workingDoc),
        },
        lastNotice: afterObj ? `Placed ${afterObj.label}` : null,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) safePersistDoc(get().doc, true);
    },

    cancelDrag: () => {
      const s = get();
      if (!s.dragStartSnapshot) {
        set({ draggingObjectId: null, dragStartSnapshot: null });
        return;
      }
      const restored = s.dragStartSnapshot;
      set({
        doc: restored,
        fitWarnings: runSpatialFitCheck(restored),
        draggingObjectId: null,
        dragStartSnapshot: null,
        lastNotice: "Move cancelled",
        lastNoticeKind: "info",
      });
    },

    setHouseType: (houseType, templateId) => {
      const s = get();
      const { nextDoc, nextBaseline, templateLabel } = buildHouseTypeDoc(
        s.doc,
        houseType,
        templateId,
      );

      set((cur) => ({
        doc: nextDoc,
        baselineDoc: nextBaseline,
        roomSnapshotsById: { [nextDoc.room.id]: structuredClone(nextDoc) },
        baselineSnapshotsById: { [nextDoc.room.id]: structuredClone(nextBaseline) },
        compareMode: false,
        past: pushHistory(cur.past, cur.doc, cur.baselineDoc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: runSpatialFitCheck(nextDoc),
        lastNotice: `Loaded ${templateLabel}`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(nextDoc, true);
        clearRoomScopedArtifacts({
          clearSketch: true,
          clearArt: !hasCustomArtInDoc(nextDoc),
        });
      }
    },

    selectRoomInPlan: (planRoomId) => {
      const s = get();
      const switched = buildRoomInPlanDoc(
        s.doc,
        s.baselineDoc,
        s.roomSnapshotsById,
        s.baselineSnapshotsById,
        planRoomId,
      );
      if (!switched) return;

      set((cur) => ({
        doc: switched.nextDoc,
        baselineDoc: switched.nextBaseline,
        roomSnapshotsById: switched.updatedSnapshots,
        baselineSnapshotsById: switched.updatedBaselines,
        compareMode: false,
        past: pushHistory(cur.past, cur.doc, cur.baselineDoc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: runSpatialFitCheck(switched.nextDoc),
        lastNotice: `Entered ${switched.roomLabel}`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(switched.nextDoc, true);
        clearRoomScopedArtifacts({
          clearSketch: true,
          clearArt: !hasCustomArtInDoc(switched.nextDoc),
        });
      }
    },

    applyTemplate: (templateId) => {
      const s = get();
      const tpl = getFloorPlanTemplateById(templateId);
      if (!tpl) return;
      const updated = applyFloorPlanTemplate(s.doc, templateId);
      const nextBaseline = structuredClone(updated);
      const warnings = runSpatialFitCheck(updated);
      set((cur) => ({
        doc: updated,
        baselineDoc: nextBaseline,
        compareMode: false,
        roomSnapshotsById: {
          ...cur.roomSnapshotsById,
          [updated.room.id]: structuredClone(updated),
        },
        baselineSnapshotsById: {
          ...cur.baselineSnapshotsById,
          [updated.room.id]: structuredClone(nextBaseline),
        },
        past: pushHistory(cur.past, cur.doc, cur.baselineDoc),
        future: [],
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: warnings,
        lastNotice: `Applied ${tpl.label} floor plan`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(updated, true);
        clearRoomScopedArtifacts({
          clearSketch: true,
          clearArt: !hasCustomArtInDoc(updated),
        });
      }
    },

    applyTheme: (themeId) => {
      const s = get();
      const { nextDoc, nextBaseline } = applyDeepThemeToDoc(s.doc, themeId);
      set((cur) => ({
        doc: nextDoc,
        baselineDoc: nextBaseline,
        roomSnapshotsById: {
          ...cur.roomSnapshotsById,
          [nextDoc.room.id]: structuredClone(nextDoc),
        },
        baselineSnapshotsById: {
          ...cur.baselineSnapshotsById,
          [nextDoc.room.id]: structuredClone(nextBaseline),
        },
        compareMode: false,
        past: pushHistory(cur.past, cur.doc, cur.baselineDoc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: runSpatialFitCheck(nextDoc),
        lastNotice:
          themeId === "bespoke"
            ? "Opened blank Bespoke architectural canvas"
            : `Curated room with ${themeId.replace(/-/g, " ")} collection`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(nextDoc, true);
        // Do NOT wipe drawn floorplan sketch on pure theme swap
        clearRoomScopedArtifacts({
          clearSketch: false,
          clearArt: !hasCustomArtInDoc(nextDoc),
        });
      }
    },

    toggleCompareMode: (force) =>
      set((s) => ({
        compareMode: force !== undefined ? force : !s.compareMode,
        lastNotice: (force !== undefined ? force : !s.compareMode)
          ? "Viewing starting template (Before)"
          : "Viewing your current design (After)",
        lastNoticeKind: "info",
      })),

    setViewpoint: (viewpointId) =>
      set((s) => {
        const nextDoc: SceneDocument = {
          ...s.doc,
          camera: { ...s.doc.camera, viewpointId },
        };
        if (shouldPersist) safePersistDoc(nextDoc);
        return { doc: nextDoc };
      }),

    setMode: (mode) =>
      set((s) => {
        if (s.doc.mode === mode) return {};
        const nextDoc: SceneDocument = { ...s.doc, mode };
        if (shouldPersist) safePersistDoc(nextDoc);
        return {
          doc: nextDoc,
          past: pushHistory(s.past, s.doc, s.baselineDoc),
          future: [],
          lastNotice: `Switched to ${mode} mode`,
          lastNoticeKind: "info",
        };
      }),

    toggleLightGroup: (groupId) =>
      set((s) => {
        const presetWeights = LIVING_01_LIGHTING_PRESETS[s.doc.lighting.preset];
        const existingGroups = s.doc.lighting.groups;
        const resolveBase = (id: LightGroupId) => {
          const cur = existingGroups?.[id];
          if (cur) return cur;
          const intensity = presetWeights[id].intensity;
          return { on: intensity > 0, level: intensity };
        };
        const daylight = resolveBase("daylight");
        const ceiling = resolveBase("ceiling");
        const lamps = resolveBase("lamps");
        const cur = resolveBase(groupId);
        const nextOn = !(cur.on && cur.level > 0.01);
        const fallbackLevel =
          presetWeights[groupId].intensity > 0.15 ? presetWeights[groupId].intensity : 0.75;
        const nextLevel = nextOn ? (cur.level > 0.05 ? cur.level : fallbackLevel) : cur.level;

        const nextDoc: SceneDocument = {
          ...s.doc,
          lighting: {
            ...s.doc.lighting,
            groups: {
              daylight,
              ceiling,
              lamps,
              [groupId]: { on: nextOn, level: nextLevel },
            },
          },
        };
        if (shouldPersist) safePersistDoc(nextDoc);
        return {
          doc: nextDoc,
          past: pushHistory(s.past, s.doc, s.baselineDoc),
          future: [],
          lastNotice: `${groupId.charAt(0).toUpperCase() + groupId.slice(1)} lights turned ${nextOn ? "on" : "off"}`,
          lastNoticeKind: "info",
        };
      }),

    resetRoom: () => {
      const s = get();
      const roomType = (s.doc.room.kind === "office" ? "study" : s.doc.room.kind) as PresetRoomType;
      const fresh = buildSceneDocument(
        s.doc.houseType,
        roomType,
        s.doc.themeId,
        s.doc.floorPlan.templateId,
        s.doc.room.id,
      );
      fresh.mode = s.doc.mode;
      const nextBaseline = structuredClone(fresh);
      set((cur) => ({
        doc: fresh,
        baselineDoc: nextBaseline,
        roomSnapshotsById: {
          ...cur.roomSnapshotsById,
          [fresh.room.id]: structuredClone(fresh),
        },
        baselineSnapshotsById: {
          ...cur.baselineSnapshotsById,
          [fresh.room.id]: structuredClone(nextBaseline),
        },
        compareMode: false,
        past: pushHistory(cur.past, cur.doc, cur.baselineDoc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: runSpatialFitCheck(fresh),
        lastNotice: "Room reset to collection template",
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(fresh, true);
        clearRoomScopedArtifacts({
          clearSketch: true,
          clearArt: !hasCustomArtInDoc(fresh),
        });
      }
    },

    loadDocument: (nextDoc, baseline) => {
      const base = baseline ? structuredClone(baseline) : structuredClone(nextDoc);
      set({
        doc: structuredClone(nextDoc),
        baselineDoc: base,
        roomSnapshotsById: { [nextDoc.room.id]: structuredClone(nextDoc) },
        baselineSnapshotsById: { [nextDoc.room.id]: structuredClone(base) },
        compareMode: false,
        past: [],
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: runSpatialFitCheck(nextDoc),
        lastNotice: null,
      });
      if (shouldPersist) safePersistDoc(nextDoc, true);
    },

    hydrateFromStorage: () => {
      const stored = readStoredSceneDocument();
      if (!stored) return null;
      const roomType = (stored.room.kind === "office" ? "study" : stored.room.kind) as PresetRoomType;
      const freshBaseline = buildSceneDocument(
        stored.houseType,
        roomType,
        stored.meta?.baselineThemeId ?? stored.themeId,
        stored.floorPlan.templateId,
        stored.room.id,
      );
      set({
        doc: stored,
        baselineDoc: freshBaseline,
        roomSnapshotsById: { [stored.room.id]: structuredClone(stored) },
        baselineSnapshotsById: { [stored.room.id]: structuredClone(freshBaseline) },
        compareMode: false,
        past: [],
        future: [],
        draggingObjectId: null,
        dragStartSnapshot: null,
        fitWarnings: runSpatialFitCheck(stored),
      });
      return stored;
    },

    persistToStorage: () => {
      safePersistDoc(get().doc, true);
    },

    setNotice: (msg, kind = "info") => set({ lastNotice: msg, lastNoticeKind: kind }),
    clearNotice: () => set({ lastNotice: null }),
  }));

  if (shouldPersist && typeof window !== "undefined") {
    store.subscribe((state, prevState) => {
      if (state.doc !== prevState.doc || state.baselineDoc !== prevState.baselineDoc) {
        saveActiveBespokePicks(computeBespokePicks(state.doc, state.baselineDoc));
      }
    });
  }

  return store;
}

let singletonStore: StoreApi<SceneStoreState> | null = null;

export function getGlobalSceneStore(): StoreApi<SceneStoreState> {
  if (!singletonStore) {
    singletonStore = createSceneStore({ persist: true });
  }
  return singletonStore;
}

export function useSceneStore<T>(selector: (state: SceneStoreState) => T): T {
  return useStore(getGlobalSceneStore(), selector);
}
