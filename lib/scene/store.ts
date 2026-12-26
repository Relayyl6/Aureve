import { createStore, useStore, type StoreApi } from "zustand";
import {
  saveActiveDesignState,
  saveBespokeRoomBrief,
  saveFullRoomSnapshots,
} from "@/lib/design-session";
import { computeBespokePicks, saveActiveBespokePicks } from "@/lib/scene/diff";
import { LIVING_01_LIGHTING_PRESETS, type LightGroupId } from "@/lib/configurator/lighting";
import {
  applyFloorPlanTemplate,
  buildDefaultOpeningsForRoom,
  getFloorPlanTemplateById,
  getHouseTemplates,
  templateToFloorPlan,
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

export type SceneStoreState = {
  doc: SceneDocument;
  baselineDoc: SceneDocument;
  /** Per-room snapshots inside the current house so switching Bedroom <-> Parlour keeps edits */
  roomSnapshotsById: Record<string, SceneDocument>;
  compareMode: boolean;
  past: SceneDocument[];
  future: SceneDocument[];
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

function pushHistory(past: SceneDocument[], entry: SceneDocument): SceneDocument[] {
  const next = [...past, structuredClone(entry)];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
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
  );

  // Preserve custom dimensions, custom openings, floor plan geometry, mode, lifestyle, and custom artwork URLs
  const prevCustomArt = Object.values(current.objects).find((o) => o.customArtUrl)?.customArtUrl;
  rebuilt.room.id = current.room.id;
  rebuilt.room.name = current.room.name;
  rebuilt.room.dimsM = { ...current.room.dimsM };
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
    );
    if (prevCustomArt && (obj.category === "artwork" || obj.slotId === "artwork_wall")) {
      obj.customArtUrl = prevCustomArt;
    }
  }

  return { nextDoc: rebuilt, nextBaseline: structuredClone(rebuilt) };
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
        past: pushHistory(s.past, s.doc),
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
        if (res.applied.length > 0) {
          set((s) => ({
            doc: res.nextDoc,
            compareMode: false,
            roomSnapshotsById: {
              ...s.roomSnapshotsById,
              [res.nextDoc.room.id]: structuredClone(res.nextDoc),
            },
            past: pushHistory(s.past, s.doc),
            future: [],
            fitWarnings: res.warnings,
            lastNotice:
              res.rejected[0]?.reason ??
              (res.applied.length === 1
                ? res.applied[0]!
                : `Applied ${res.applied.length} updates`),
            lastNoticeKind: res.rejected.length > 0 ? "warning" : "info",
          }));
          if (shouldPersist) safePersistDoc(res.nextDoc);
        } else if (res.rejected[0]) {
          set({ lastNotice: res.rejected[0].reason, lastNoticeKind: "warning" });
        }
        return res;
      }

      const beforeDoc = state.doc;
      let workingDoc = structuredClone(beforeDoc);
      const applied: string[] = [];
      const rejected: CommandExecutionResult["rejected"] = [];

      for (const cmd of cmds) {
        if (cmd.type === "apply_theme") {
          workingDoc = applyDeepThemeToDoc(workingDoc, cmd.themeId).nextDoc;
          applied.push(`Applied ${cmd.themeId} collection`);
        } else {
          const stepRes = executeCommand(workingDoc, cmd);
          if (stepRes.ok) {
            workingDoc = stepRes.nextDoc;
            applied.push(...stepRes.applied);
          } else {
            rejected.push(...stepRes.rejected);
          }
        }
      }

      const warnings = runSpatialFitCheck(workingDoc);
      if (applied.length > 0) {
        set((s) => ({
          doc: workingDoc,
          compareMode: false,
          roomSnapshotsById: {
            ...s.roomSnapshotsById,
            [workingDoc.room.id]: structuredClone(workingDoc),
          },
          past: pushHistory(s.past, beforeDoc),
          future: [],
          fitWarnings: warnings,
          lastNotice:
            rejected[0]?.reason ??
            (applied.length === 1 ? applied[0]! : `Applied ${applied.length} updates`),
          lastNoticeKind: rejected.length > 0 ? "warning" : "info",
        }));
        if (shouldPersist) safePersistDoc(workingDoc);
      }
      return {
        ok: applied.length > 0 && rejected.length === 0,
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
      const warnings = runSpatialFitCheck(previous);
      set({
        doc: previous,
        compareMode: false,
        roomSnapshotsById: {
          ...s.roomSnapshotsById,
          [previous.room.id]: structuredClone(previous),
        },
        past: nextPast,
        future: [structuredClone(s.doc), ...s.future].slice(0, MAX_HISTORY),
        fitWarnings: warnings,
        lastNotice: "Undid last change",
        lastNoticeKind: "info",
      });
      if (shouldPersist) safePersistDoc(previous);
      return true;
    },

    redo: () => {
      const s = get();
      if (s.future.length === 0) return false;
      const nextDoc = s.future[0]!;
      const nextFuture = s.future.slice(1);
      const warnings = runSpatialFitCheck(nextDoc);
      set({
        doc: nextDoc,
        compareMode: false,
        roomSnapshotsById: {
          ...s.roomSnapshotsById,
          [nextDoc.room.id]: structuredClone(nextDoc),
        },
        past: pushHistory(s.past, s.doc),
        future: nextFuture,
        fitWarnings: warnings,
        lastNotice: "Redid change",
        lastNoticeKind: "info",
      });
      if (shouldPersist) safePersistDoc(nextDoc);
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
        past: pushHistory(cur.past, startSnap),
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
      const templates = getHouseTemplates(houseType);
      const tmpl =
        (templateId ? getFloorPlanTemplateById(templateId) : undefined) ?? templates[0]!;
      const activePlanRoom =
        tmpl.rooms.find((r) => r.roomId === tmpl.activeRoomId) ?? tmpl.rooms[0]!;
      const presetKind = (
        activePlanRoom.roomType === "office" ? "study" : activePlanRoom.roomType
      ) as PresetRoomType;
      const nextDoc = buildSceneDocument(houseType, presetKind, s.doc.themeId, tmpl.id);
      nextDoc.mode = s.doc.mode;
      nextDoc.lifestyle = s.doc.lifestyle ? structuredClone(s.doc.lifestyle) : undefined;
      const customArt = Object.values(s.doc.objects).find((o) => o.customArtUrl)?.customArtUrl;
      if (customArt) {
        const artObj = Object.values(nextDoc.objects).find((o) => o.category === "artwork");
        if (artObj) artObj.customArtUrl = customArt;
      }

      set((cur) => ({
        doc: nextDoc,
        baselineDoc: structuredClone(nextDoc),
        roomSnapshotsById: { [nextDoc.room.id]: structuredClone(nextDoc) },
        compareMode: false,
        past: pushHistory(cur.past, cur.doc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        fitWarnings: runSpatialFitCheck(nextDoc),
        lastNotice: `Loaded ${tmpl.label}`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(nextDoc, true);
        saveBespokeRoomBrief(null);
        void saveFullRoomSnapshots([]);
      }
    },

    selectRoomInPlan: (planRoomId) => {
      const s = get();
      const targetPlanRoom = s.doc.floorPlan.rooms.find((r) => r.id === planRoomId);
      if (!targetPlanRoom) return;
      if (targetPlanRoom.id === s.doc.room.id) return;

      // Save current room first
      const updatedSnapshots = {
        ...s.roomSnapshotsById,
        [s.doc.room.id]: structuredClone(s.doc),
      };

      let nextDoc: SceneDocument;
      const existingSnapshot = updatedSnapshots[planRoomId];
      if (existingSnapshot && existingSnapshot.themeId === s.doc.themeId) {
        nextDoc = structuredClone(existingSnapshot);
        nextDoc.floorPlan = {
          ...structuredClone(s.doc.floorPlan),
          activeRoomId: planRoomId,
        };
        // Keep room 3D dimensions synced with any coupled wall propagation from neighbouring rooms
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
          );
        }
      } else {
        const presetKind = (
          targetPlanRoom.kind === "office" ? "study" : targetPlanRoom.kind
        ) as PresetRoomType;
        nextDoc = buildSceneDocument(
          s.doc.houseType,
          presetKind,
          s.doc.themeId,
          s.doc.floorPlan.templateId,
        );
        const tpl = getFloorPlanTemplateById(s.doc.floorPlan.templateId);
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
          ...structuredClone(s.doc.floorPlan),
          activeRoomId: planRoomId,
        };
        nextDoc.mode = s.doc.mode;
        for (const obj of Object.values(nextDoc.objects)) {
          obj.transform.position = snapPositionToRoomBounds(
            obj,
            obj.transform.position,
            nextDoc.room.dimsM,
            false,
          );
        }
      }

      set((cur) => ({
        doc: nextDoc,
        baselineDoc: structuredClone(nextDoc),
        roomSnapshotsById: {
          ...updatedSnapshots,
          [nextDoc.room.id]: structuredClone(nextDoc),
        },
        compareMode: false,
        past: pushHistory(cur.past, cur.doc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        fitWarnings: runSpatialFitCheck(nextDoc),
        lastNotice: `Entered ${targetPlanRoom.label}`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) {
        safePersistDoc(nextDoc, true);
        saveBespokeRoomBrief(null);
        void saveFullRoomSnapshots([]);
      }
    },

    applyTemplate: (templateId) => {
      const s = get();
      const tpl = getFloorPlanTemplateById(templateId);
      if (!tpl) return;
      const updated = applyFloorPlanTemplate(s.doc, templateId);
      // If active room kind changed significantly, ensure furniture fits
      const warnings = runSpatialFitCheck(updated);
      set((cur) => ({
        doc: updated,
        compareMode: false,
        roomSnapshotsById: {
          ...cur.roomSnapshotsById,
          [updated.room.id]: structuredClone(updated),
        },
        past: pushHistory(cur.past, cur.doc),
        future: [],
        fitWarnings: warnings,
        lastNotice: `Applied ${tpl.label} floor plan`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) safePersistDoc(updated, true);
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
        compareMode: false,
        past: pushHistory(cur.past, cur.doc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        fitWarnings: runSpatialFitCheck(nextDoc),
        lastNotice:
          themeId === "bespoke"
            ? "Opened blank Bespoke architectural canvas"
            : `Curated room with ${themeId.replace(/-/g, " ")} collection`,
        lastNoticeKind: "info",
      }));
      if (shouldPersist) safePersistDoc(nextDoc, true);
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
          past: pushHistory(s.past, s.doc),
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
          past: pushHistory(s.past, s.doc),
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
      );
      fresh.mode = s.doc.mode;
      set((cur) => ({
        doc: fresh,
        baselineDoc: structuredClone(fresh),
        roomSnapshotsById: {
          ...cur.roomSnapshotsById,
          [fresh.room.id]: structuredClone(fresh),
        },
        compareMode: false,
        past: pushHistory(cur.past, cur.doc),
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
        fitWarnings: runSpatialFitCheck(fresh),
        lastNotice: "Room reset to collection template",
        lastNoticeKind: "info",
      }));
      if (shouldPersist) safePersistDoc(fresh, true);
    },

    loadDocument: (nextDoc, baseline) => {
      const base = baseline ? structuredClone(baseline) : structuredClone(nextDoc);
      set({
        doc: structuredClone(nextDoc),
        baselineDoc: base,
        roomSnapshotsById: { [nextDoc.room.id]: structuredClone(nextDoc) },
        compareMode: false,
        past: [],
        future: [],
        selectedObjectId: null,
        selectedSurfaceId: null,
        selectedPartId: null,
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
      );
      set({
        doc: stored,
        baselineDoc: freshBaseline,
        roomSnapshotsById: { [stored.room.id]: structuredClone(stored) },
        compareMode: false,
        past: [],
        future: [],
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
