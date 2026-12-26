"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useStore } from "zustand";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { StarGlyph } from "@/components/brand/StarGlyph";
import { fetchVaultItemClient } from "@/lib/scene/vault-client";
import { LiveAnnouncer } from "@/components/configurator/a11y/LiveAnnouncer";
import type { RoomTarget } from "@/components/configurator/rooms/ProceduralMaterials";
import { AddObjectSheet } from "@/components/configurator/studio/AddObjectSheet";
import {
  CoachMarks,
  persistCoachDismissed,
  readCoachDismissed,
} from "@/components/configurator/studio/CoachMarks";
import { ContextInspector } from "@/components/configurator/studio/ContextInspector";
import { CaptureBriefSheet } from "@/components/configurator/studio/CaptureBriefSheet";
import { RoomSheet } from "@/components/configurator/studio/RoomSheet";
import { StyleSheet } from "@/components/configurator/studio/StyleSheet";
import {
  StudioToolbar,
  type ActiveStudioPanel,
} from "@/components/configurator/studio/StudioToolbar";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import type { LightGroupId } from "@/lib/configurator/lighting";
import type { LightingPreset, RoomPack, ThemePack } from "@/lib/configurator/schema";
import { selectDeviceTier, type DeviceTier } from "@/lib/configurator/tier";
import { copy } from "@/lib/copy";
import {
  buildDeterministicRoomBrief,
  extractRoomBriefInputFromDoc,
} from "@/lib/ai/room-brief";
import {
  STUDIO_FOCUS_EVENT,
  addSavedDesign,
  countDesignItems,
  saveActiveDesignState,
  saveBespokeRoomBrief,
  triggerFullRoomSweepCapture,
  triggerRoomSnapshotCapture,
  triggerSingleAngleCapture,
  useAppearanceMode,
  useCustomArtUrl,
  useCustomerPreferences,
  useDesignBriefNotes,
  useFullRoomSnapshots,
  type BespokeRoomBrief,
  type SavedDesignSummary,
  type StudioFocusDetail,
} from "@/lib/design-session";
import { syncSavedDesignToDb } from "@/lib/user-designs-client";
import { themeAccents } from "@/lib/design-tokens";
import {
  GALLERY_PREFERENCE_THEMES,
  getPreferenceTheme,
} from "@/lib/gallery/theme-collections";
import { PHASE_1_THEMES } from "@/lib/rooms/living-01";
import { getRoomPack, ROOM_TABS, type RoomId } from "@/lib/rooms/room-registry";
import { CATALOG_BY_ID, type SurfaceId } from "@/lib/scene/catalog";
import type { SceneCommand } from "@/lib/scene/commands";
import { buildSceneDocument, type PresetRoomType } from "@/lib/scene/presets";
import {
  projectSceneDocumentToDesignState,
  type HouseTypeId,
  type SceneDocument,
} from "@/lib/scene/schema";
import { getGlobalSceneStore, readStoredSceneDocument } from "@/lib/scene/store";

export type { ActiveStudioPanel };

const Stage = dynamic(
  () => import("@/components/configurator/Stage").then((m) => m.Stage),
  { ssr: false },
);

const DesignDrawer = dynamic(
  () => import("@/components/configurator/DesignDrawer").then((m) => m.DesignDrawer),
  { ssr: false },
);

const FloorPlanModal = dynamic(
  () =>
    import("@/components/configurator/floorplan/FloorPlanModal").then((m) => m.FloorPlanModal),
  { ssr: false },
);

const QrHandoff = dynamic(
  () => import("@/components/configurator/QrHandoff").then((m) => m.QrHandoff),
  { ssr: false },
);

const AiAssistantPanel = dynamic(
  () =>
    import("@/components/configurator/ai/AiAssistantPanel").then(
      (m) => m.AiAssistantPanel,
    ),
  { ssr: false },
);

const CollectionLineStage = dynamic(
  () =>
    import("@/components/gallery/CollectionLineStage").then((m) => m.CollectionLineStage),
  { ssr: false },
);

type ConfiguratorShellProps = {
  readOnly?: boolean;
  initialThemeId?: string;
  initialRoomId?: RoomId;
};

const VALID_ROOM_IDS = new Set<RoomId>(["living-01", "kitchen-01", "bedroom-01", "dining-01"]);
const SIX_HEX_RE = /^[0-9a-fA-F]{6}$/;

const STUDIO_THEME_LIGHTING: Record<string, LightingPreset> = {
  sports: "daylight",
  anime: "daylight",
  "oak-heritage": "daylight",
  "lifestyle-music": "daylight",
  "lifestyle-film": "daylight",
  "lifestyle-travel": "daylight",
  "lifestyle-art": "daylight",
  japandi: "daylight",
  "contemporary-luxury": "daylight",
  bespoke: "daylight",
  neutral: "daylight",
};

const ALL_STUDIO_THEMES: ThemePack[] = GALLERY_PREFERENCE_THEMES.map((pref) => ({
  id: pref.id,
  name: pref.name,
  tagline: pref.tagline,
  accentHex: pref.accentHex,
  washHex: pref.washHex,
  lightingPreset: STUDIO_THEME_LIGHTING[pref.id] ?? "daylight",
  status: "published" as const,
}));

function isRoomId(value: string | undefined): value is RoomId {
  return Boolean(value && VALID_ROOM_IDS.has(value as RoomId));
}

function mapRoomIdToPresetKind(roomId: RoomId): PresetRoomType {
  switch (roomId) {
    case "bedroom-01":
      return "bedroom";
    case "kitchen-01":
      return "kitchen";
    case "dining-01":
      return "dining";
    case "living-01":
    default:
      return "living";
  }
}

function isValidThemeId(value: string | undefined): value is string {
  if (!value) return false;
  return (
    value === "neutral" ||
    ALL_STUDIO_THEMES.some((t) => t.id === value) ||
    PHASE_1_THEMES.some((t) => t.id === value)
  );
}

function normalizeAccentHex(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  let decoded = raw.trim();
  try {
    decoded = decodeURIComponent(decoded).trim();
  } catch {
    // Keep raw string if malformed URI component
  }
  const stripped = decoded.startsWith("#") ? decoded.slice(1) : decoded;
  if (!SIX_HEX_RE.test(stripped)) return undefined;
  return `#${stripped.toUpperCase()}`;
}

type ParsedStudioHash = {
  themeId?: string;
  roomId?: RoomId;
  accentHex?: string;
  focusId?: string;
  openItems?: boolean;
};

function parseStudioHash(hash: string): ParsedStudioHash {
  if (!hash) return {};
  if (hash === "#room-items-list") {
    return { openItems: true };
  }

  const body = hash.startsWith("#") ? hash.slice(1) : hash;
  const params = new URLSearchParams(body);

  const parsedTheme = params.get("theme") ?? hash.match(/theme=([a-z0-9-]+)/i)?.[1];
  const parsedRoom = params.get("room") ?? hash.match(/room=([a-z0-9-]+)/i)?.[1];
  const parsedAccent =
    params.get("accent") ?? hash.match(/accent=((?:%23|#)?[0-9a-f]{6})/i)?.[1];
  const parsedFocus = params.get("focus") ?? hash.match(/focus=([a-z0-9_-]+)/i)?.[1];

  return {
    themeId: isValidThemeId(parsedTheme) ? parsedTheme : undefined,
    roomId: isRoomId(parsedRoom) ? parsedRoom : undefined,
    accentHex: normalizeAccentHex(parsedAccent),
    focusId: parsedFocus || undefined,
  };
}

function resolveStudioThemePack(themeId: string): ThemePack {
  const fromStudio = ALL_STUDIO_THEMES.find((t) => t.id === themeId);
  if (fromStudio) return fromStudio;
  const fromPhase1 = PHASE_1_THEMES.find((t) => t.id === themeId);
  if (fromPhase1) return fromPhase1;
  const pref = getPreferenceTheme(themeId);
  return {
    id: pref.id,
    name: pref.name,
    tagline: pref.tagline,
    accentHex: pref.accentHex,
    washHex: pref.washHex,
    lightingPreset: STUDIO_THEME_LIGHTING[pref.id] ?? "daylight",
    status: "published",
  };
}

function resolveFocusInScene(
  doc: SceneDocument,
  roomPack: RoomPack,
  focusId: string | undefined,
): { objectId?: string; surfaceId?: SurfaceId } | null {
  if (!focusId) return null;
  if (doc.objects[focusId]) return { objectId: focusId };
  const bySlot = Object.values(doc.objects).find((o) => o.slotId === focusId);
  if (bySlot) return { objectId: bySlot.id };
  const surfaceKeys = new Set<string>(["floor", "wall", "feature_wall", "ceiling"]);
  if (surfaceKeys.has(focusId)) return { surfaceId: focusId as SurfaceId };
  if (focusId === "wall_main") return { surfaceId: "wall" };
  if (focusId === "wall_feature") return { surfaceId: "feature_wall" };
  if (roomPack.surfaces.some((s) => s.id === focusId)) {
    return { surfaceId: (focusId === "wall_feature" ? "feature_wall" : "wall") as SurfaceId };
  }
  return null;
}

function updateStudioHash(themeId: string, roomId: string, accentHex?: string) {
  if (typeof window === "undefined") return;
  const accentPart = accentHex ? `&accent=${encodeURIComponent(accentHex)}` : "";
  const nextHash = `#theme=${encodeURIComponent(themeId)}&room=${encodeURIComponent(roomId)}${accentPart}`;
  if (window.location.hash !== nextHash) {
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}${nextHash}`,
    );
  }
}

function detectInitialTier(): DeviceTier {
  if (typeof document === "undefined") return "T2";
  const canvas = document.createElement("canvas");
  const webgl2 = Boolean(canvas.getContext("webgl2"));
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: "slow-2g" | "2g" | "3g" | "4g" };
  };
  return selectDeviceTier({
    webgl2,
    deviceMemoryGb: nav.deviceMemory,
    hardwareConcurrency: nav.hardwareConcurrency,
    saveData: nav.connection?.saveData,
    effectiveType: nav.connection?.effectiveType,
  });
}

/**
 * Full-Bleed Interactive Click-to-Decorate & Drag-to-Arrange 3D Room Studio.
 * Powered by the single SceneDocument store, swap-everything catalog, synced 2D/3D floor plans,
 * grouped My design drawer, Before/After compare, and 4 clean labeled actions (Add, Style, Room, Ask AI).
 */
export function ConfiguratorShell({
  readOnly = false,
  initialThemeId = "oak-heritage",
  initialRoomId = "living-01",
}: ConfiguratorShellProps) {
  const sceneStore = useMemo(() => getGlobalSceneStore(), []);

  const doc = useStore(sceneStore, (s) => s.doc);
  const baselineDoc = useStore(sceneStore, (s) => s.baselineDoc);
  const compareMode = useStore(sceneStore, (s) => s.compareMode);
  const pastCount = useStore(sceneStore, (s) => s.past.length);
  const futureCount = useStore(sceneStore, (s) => s.future.length);
  const selectedObjectId = useStore(sceneStore, (s) => s.selectedObjectId);
  const selectedSurfaceId = useStore(sceneStore, (s) => s.selectedSurfaceId);
  const fitWarnings = useStore(sceneStore, (s) => s.fitWarnings);
  const lastNotice = useStore(sceneStore, (s) => s.lastNotice);
  const lastNoticeKind = useStore(sceneStore, (s) => s.lastNoticeKind);

  const activeSceneDoc = compareMode ? baselineDoc : doc;

  const [accentOverride, setAccentOverride] = useState<string | undefined>(undefined);
  const [activePanel, setActivePanel] = useState<ActiveStudioPanel>(null);
  const [drawerEverOpened, setDrawerEverOpened] = useState(false);
  const [tier, setTier] = useState<DeviceTier>(() => detectInitialTier());
  const [coachDismissed, setCoachDismissed] = useState<boolean>(() => readCoachDismissed());
  const [announcement, setAnnouncement] = useState("");
  const [hydrated, setHydrated] = useState(false);

  const router = useRouter();
  const appearance = useAppearanceMode();
  const isStageDark = appearance === "burgundy";
  const glass = getStudioGlass(isStageDark);
  const customArtUrl = useCustomArtUrl();
  const briefNotes = useDesignBriefNotes();
  const preferences = useCustomerPreferences();
  const fullSnapshots = useFullRoomSnapshots();

  // Derive legacy DesignState & RoomPack cleanly from active SceneDocument (100% single source of truth)
  const state = useMemo(
    () => projectSceneDocumentToDesignState(activeSceneDoc),
    [activeSceneDoc],
  );
  const activeRoomId: RoomId = isRoomId(activeSceneDoc.room.packId)
    ? activeSceneDoc.room.packId
    : "living-01";
  const activeRoomPack = useMemo(() => getRoomPack(activeRoomId), [activeRoomId]);
  const activeTheme = useMemo<ThemePack>(() => {
    const resolved = resolveStudioThemePack(activeSceneDoc.themeId);
    return accentOverride ? { ...resolved, accentHex: accentOverride } : resolved;
  }, [accentOverride, activeSceneDoc.themeId]);
  const activeAccent = useMemo(() => {
    const base = themeAccents[activeSceneDoc.themeId as keyof typeof themeAccents] ?? {
      accent: activeTheme.accentHex,
      wash: activeTheme.washHex,
    };
    return accentOverride ? { accent: accentOverride, wash: base.wash } : base;
  }, [accentOverride, activeTheme.accentHex, activeTheme.washHex, activeSceneDoc.themeId]);
  const itemCount = useMemo(() => countDesignItems(state), [state]);

  const selectedObject = selectedObjectId ? activeSceneDoc.objects[selectedObjectId] ?? null : null;
  const selectedTarget = useMemo<RoomTarget | null>(() => {
    if (selectedObject) {
      return { kind: "slot", id: selectedObject.slotId ?? selectedObject.id };
    }
    if (selectedSurfaceId) {
      return { kind: "surface", id: selectedSurfaceId };
    }
    return null;
  }, [selectedObject, selectedSurfaceId]);

  const dismissCoach = useCallback(() => {
    setCoachDismissed((prev) => {
      if (prev) return prev;
      persistCoachDismissed();
      return true;
    });
  }, []);

  /**
   * Single-open-panel coordinator: strictly ONE panel, sheet, floorplan, or drawer open at a time.
   */
  const setStudioPanel = useCallback(
    (next: ActiveStudioPanel) => {
      if (next === "drawer") {
        setDrawerEverOpened(true);
      }
      if (next !== null) {
        dismissCoach();
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("aureve:studio-panel-opened", { detail: { panel: next } }),
          );
        }
      }
      setActivePanel(next);
    },
    [dismissCoach],
  );

  // Hydrate once on client mount: honour explicit hash deep-links first, otherwise restore autosaved design
  useEffect(() => {
    if (hydrated) return;
    setHydrated(true);

    const parsed = parseStudioHash(window.location.hash);
    if (parsed.accentHex) setAccentOverride(parsed.accentHex);

    if (parsed.themeId || parsed.roomId) {
      const bootRoomId: RoomId = parsed.roomId ?? initialRoomId;
      const bootTheme = parsed.themeId ?? initialThemeId;
      const presetDoc = buildSceneDocument(
        "single-bedroom-parlour",
        mapRoomIdToPresetKind(bootRoomId),
        bootTheme,
      );
      sceneStore.getState().loadDocument(presetDoc, presetDoc);
      if (parsed.focusId) {
        const hit = resolveFocusInScene(presetDoc, getRoomPack(bootRoomId), parsed.focusId);
        if (hit?.objectId) {
          sceneStore.getState().selectObject(hit.objectId);
          setActivePanel("inspector");
        } else if (hit?.surfaceId) {
          sceneStore.getState().selectSurface(hit.surfaceId);
          setActivePanel("inspector");
        }
      }
      if (parsed.openItems) setActivePanel("room");
      return;
    }

    const restored = readStoredSceneDocument();
    if (restored) {
      sceneStore.getState().hydrateFromStorage();
      setAnnouncement(`Restored your ${restored.room.name} design`);
    } else {
      const presetDoc = buildSceneDocument(
        "single-bedroom-parlour",
        mapRoomIdToPresetKind(initialRoomId),
        initialThemeId,
      );
      sceneStore.getState().loadDocument(presetDoc, presetDoc);
    }

    if (parsed.openItems) setActivePanel("room");
  }, [hydrated, initialRoomId, initialThemeId, sceneStore]);

  // Spawn any SQLite archive vault item requested via `?vaultItem=<id>` from Global Search
  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    const vaultItemId = url.searchParams.get("vaultItem");
    if (!vaultItemId) return;

    const controller = new AbortController();
    void fetchVaultItemClient(vaultItemId, controller.signal).then((item) => {
      if (!item || controller.signal.aborted) return;
      const newObjId = `vault_${Date.now().toString(36)}`;
      sceneStore.getState().dispatch({
        type: "add_object",
        catalogId: item.id,
        objectId: newObjId,
        label: item.name,
        parametricSpec: item.parametricSpec,
      });
      sceneStore.getState().selectObject(newObjId);
      setActivePanel("inspector");
      setAnnouncement(`Added ${item.name} from archive vault`);

      url.searchParams.delete("vaultItem");
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    });

    return () => controller.abort();
  }, [hydrated, sceneStore]);

  // Sync projected DesignState for Header badge & DesignDrawer
  useEffect(() => {
    saveActiveDesignState(state);
  }, [state]);

  // Auto-fade transient notices cleanly
  useEffect(() => {
    if (!lastNotice) return;
    const timer = setTimeout(() => {
      sceneStore.getState().clearNotice();
    }, 5200);
    return () => clearTimeout(timer);
  }, [lastNotice, sceneStore]);

  // Close any open studio panel if global Header opens its DesignDrawer; open studio drawer when Header's My design is tapped in Studio
  useEffect(() => {
    const onDrawerOpened = (event: Event) => {
      const detail = (event as CustomEvent<{ source?: string }>).detail;
      if (detail?.source !== "studio") {
        setActivePanel(null);
      }
    };
    const onOpenStudioDrawer = () => {
      setStudioPanel("drawer");
    };
    window.addEventListener("aureve:drawer-opened", onDrawerOpened);
    window.addEventListener("aureve:open-studio-drawer", onOpenStudioDrawer);
    return () => {
      window.removeEventListener("aureve:drawer-opened", onDrawerOpened);
      window.removeEventListener("aureve:open-studio-drawer", onOpenStudioDrawer);
    };
  }, [setStudioPanel]);

  // Listen for DesignDrawer focus-target events so clicking any row selects it in 3D
  useEffect(() => {
    const onStudioFocus = (event: Event) => {
      const custom = event as CustomEvent<StudioFocusDetail>;
      const detail = custom.detail;
      if (!detail || !detail.id) return;

      const curDoc = sceneStore.getState().doc;
      if (detail.kind === "surface") {
        const mapped =
          detail.id === "wall_feature"
            ? "feature_wall"
            : detail.id === "wall_main"
              ? "wall"
              : detail.id;
        sceneStore.getState().selectSurface(mapped as SurfaceId);
        setStudioPanel("inspector");
        return;
      }

      const obj =
        curDoc.objects[detail.id] ??
        Object.values(curDoc.objects).find((o) => o.slotId === detail.id);
      if (obj) {
        sceneStore.getState().selectObject(obj.id);
        setStudioPanel("inspector");
        setAnnouncement(`Selected ${obj.label}`);
      }
    };

    window.addEventListener(STUDIO_FOCUS_EVENT, onStudioFocus);
    return () => window.removeEventListener(STUDIO_FOCUS_EVENT, onStudioFocus);
  }, [sceneStore, setStudioPanel]);

  // Listen to `hashchange` for deep links
  useEffect(() => {
    const applyHash = () => {
      const parsed = parseStudioHash(window.location.hash);
      if (parsed.openItems) {
        setStudioPanel("room");
        return;
      }
      if (!parsed.themeId && !parsed.roomId && !parsed.accentHex && !parsed.focusId) return;

      const curDoc = sceneStore.getState().doc;
      const targetPackId = parsed.roomId ?? (curDoc.room.packId as RoomId);
      const nextThemeId = parsed.themeId ?? curDoc.themeId;

      if (parsed.roomId && parsed.roomId !== curDoc.room.packId) {
        const nextDoc = buildSceneDocument(
          curDoc.houseType,
          mapRoomIdToPresetKind(targetPackId),
          nextThemeId,
          curDoc.floorPlan.templateId,
        );
        sceneStore.getState().loadDocument(nextDoc, nextDoc);
      } else if (parsed.themeId && parsed.themeId !== curDoc.themeId) {
        sceneStore.getState().applyTheme(parsed.themeId);
      }
      if (parsed.accentHex !== accentOverride) setAccentOverride(parsed.accentHex);

      if (parsed.focusId) {
        const updatedDoc = sceneStore.getState().doc;
        const hit = resolveFocusInScene(updatedDoc, getRoomPack(targetPackId), parsed.focusId);
        if (hit?.objectId) {
          sceneStore.getState().selectObject(hit.objectId);
          setStudioPanel("inspector");
        } else if (hit?.surfaceId) {
          sceneStore.getState().selectSurface(hit.surfaceId);
          setStudioPanel("inspector");
        }
      }
    };

    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [accentOverride, sceneStore, setStudioPanel]);

  // Keyboard shortcuts: Escape closes active panel then clears selection; Ctrl/Cmd+Z undo
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        const tag = (event.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") return;
        event.preventDefault();
        if (event.shiftKey) sceneStore.getState().redo();
        else sceneStore.getState().undo();
        return;
      }

      if (event.key !== "Escape") return;
      if (activePanel === "drawer") return;
      if (activePanel !== null) {
        if (activePanel === "inspector") {
          sceneStore.getState().clearSelection();
        }
        setActivePanel(null);
      } else if (
        sceneStore.getState().selectedObjectId !== null ||
        sceneStore.getState().selectedSurfaceId !== null
      ) {
        sceneStore.getState().clearSelection();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePanel, sceneStore]);

  // --- Stage & Interaction Callbacks ---
  const handleContextLost = useCallback(() => {
    setTier("T3");
    setAnnouncement(copy.viz.tierLite);
  }, []);

  const handleSelectObject = useCallback(
    (objectId: string) => {
      sceneStore.getState().selectObject(objectId);
      setStudioPanel("inspector");
      const label = sceneStore.getState().doc.objects[objectId]?.label ?? "Piece";
      setAnnouncement(`Selected ${label}`);
    },
    [sceneStore, setStudioPanel],
  );

  const handleSelectTarget = useCallback(
    (target: RoomTarget) => {
      if (target.kind === "surface") {
        const mapped = (
          target.id === "wall_feature"
            ? "feature_wall"
            : target.id === "wall_main"
              ? "wall"
              : target.id
        ) as SurfaceId;
        sceneStore.getState().selectSurface(mapped);
        setStudioPanel("inspector");
        setAnnouncement(`Selected ${mapped.replace(/_/g, " ")}`);
        return;
      }

      const curDoc = sceneStore.getState().doc;
      const obj =
        curDoc.objects[target.id] ??
        Object.values(curDoc.objects).find((o) => o.slotId === target.id);
      if (obj) {
        sceneStore.getState().selectObject(obj.id);
        setStudioPanel("inspector");
        setAnnouncement(`Selected ${obj.label}`);
      }
    },
    [sceneStore, setStudioPanel],
  );

  const handleCloseInspector = useCallback(() => {
    setActivePanel((prev) => (prev === "inspector" ? null : prev));
    sceneStore.getState().clearSelection();
  }, [sceneStore]);

  const handleClearSelection = useCallback(() => {
    sceneStore.getState().clearSelection();
    setActivePanel((prev) =>
      prev === "inspector" || prev === "lighting" || prev === "capture" ? null : prev,
    );
  }, [sceneStore]);

  const handleTierDrop = useCallback((nextTier: "T2") => {
    setTier((prev) => (prev === "T1" ? nextTier : prev));
  }, []);

  const handleBeginDrag = useCallback(
    (objectId: string) => {
      dismissCoach();
      sceneStore.getState().beginDrag(objectId);
    },
    [dismissCoach, sceneStore],
  );

  const handleDragMove = useCallback(
    (objectId: string, pos: [number, number, number]) => {
      sceneStore.getState().updateDragPosition(objectId, pos, true);
    },
    [sceneStore],
  );

  const handleCommitDrag = useCallback(
    (finalPos?: [number, number, number], finalRotY?: number) => {
      sceneStore.getState().commitDrag(finalPos, finalRotY);
    },
    [sceneStore],
  );

  const handleCancelDrag = useCallback(() => {
    sceneStore.getState().cancelDrag();
  }, [sceneStore]);

  const handleCommitRotate = useCallback(
    (objectId: string, rotationY: number) => {
      sceneStore.getState().dispatch({ type: "rotate_object", objectId, rotationY });
    },
    [sceneStore],
  );

  // Keyboard editing for selected 3D piece (Arrow nudge 10cm / Shift 1cm, R rotate 15°, Del remove, Esc deselect)
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      // Pause room keyboard shortcuts while modal sheets/drawer/AI chat are open
      if (activePanel && activePanel !== "inspector") return;

      const curSelectedId = sceneStore.getState().selectedObjectId;
      if (!curSelectedId) return;

      const step = e.shiftKey ? 0.01 : 0.1;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        sceneStore.getState().dispatch({
          type: "move_object",
          objectId: curSelectedId,
          delta: [-step, 0, 0],
          snap: false,
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        sceneStore.getState().dispatch({
          type: "move_object",
          objectId: curSelectedId,
          delta: [step, 0, 0],
          snap: false,
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        sceneStore.getState().dispatch({
          type: "move_object",
          objectId: curSelectedId,
          delta: [0, 0, -step],
          snap: false,
        });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        sceneStore.getState().dispatch({
          type: "move_object",
          objectId: curSelectedId,
          delta: [0, 0, step],
          snap: false,
        });
      } else if (e.key.toLowerCase() === "r" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        const deltaRad = ((e.shiftKey ? -15 : 15) * Math.PI) / 180;
        sceneStore.getState().dispatch({
          type: "rotate_object",
          objectId: curSelectedId,
          deltaRad,
        });
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        sceneStore.getState().dispatch({
          type: "remove_object",
          objectId: curSelectedId,
        });
        setActivePanel((prev) => (prev === "inspector" ? null : prev));
      } else if (e.key === "Escape") {
        // Only deselect if no drag session is active (SceneObjectsLayer handles drag Escape first)
        if (!sceneStore.getState().draggingObjectId) {
          sceneStore.getState().clearSelection();
          setActivePanel((prev) => (prev === "inspector" ? null : prev));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activePanel, readOnly, sceneStore]);

  // --- Store Action Handlers ---
  const handleDispatch = useCallback(
    (cmd: SceneCommand) => {
      const res = sceneStore.getState().dispatch(cmd);
      if (res.applied[0]) setAnnouncement(res.applied[0]);
      else if (res.rejected[0]) setAnnouncement(res.rejected[0].reason);
    },
    [sceneStore],
  );

  const handleRoomSwitch = useCallback(
    (nextRoomId: RoomId) => {
      const curDoc = sceneStore.getState().doc;
      // If floor plan already has a matching room, switch to it cleanly; otherwise load room pack
      const planMatch = curDoc.floorPlan.rooms.find(
        (r) => r.roomPackId === nextRoomId || r.kind === mapRoomIdToPresetKind(nextRoomId),
      );
      if (planMatch) {
        sceneStore.getState().selectRoomInPlan(planMatch.id);
      } else {
        const nextDoc = buildSceneDocument(
          curDoc.houseType,
          mapRoomIdToPresetKind(nextRoomId),
          curDoc.themeId,
          curDoc.floorPlan.templateId,
        );
        sceneStore.getState().loadDocument(nextDoc, nextDoc);
      }
      updateStudioHash(curDoc.themeId, nextRoomId, accentOverride);
      setActivePanel(null);
      dismissCoach();
      const tab = ROOM_TABS.find((t) => t.id === nextRoomId);
      setAnnouncement(`Switched studio to ${tab?.label ?? nextRoomId}`);
    },
    [accentOverride, dismissCoach, sceneStore],
  );

  const handleThemeSwitch = useCallback(
    (themeId: string) => {
      setAccentOverride(undefined);
      sceneStore.getState().applyTheme(themeId);
      updateStudioHash(themeId, activeRoomId);
      const found = resolveStudioThemePack(themeId);
      setAnnouncement(`Theme changed to ${found.name}`);
    },
    [activeRoomId, sceneStore],
  );

  const handleSelectHouseType = useCallback(
    (houseType: HouseTypeId) => {
      sceneStore.getState().setHouseType(houseType);
      setAnnouncement(`House layout switched`);
    },
    [sceneStore],
  );

  const handleSelectRoomInPlan = useCallback(
    (planRoomId: string) => {
      sceneStore.getState().selectRoomInPlan(planRoomId);
      const nextName = sceneStore.getState().doc.room.name;
      setAnnouncement(`Entered ${nextName}`);
    },
    [sceneStore],
  );

  const handleUndo = useCallback(() => {
    sceneStore.getState().undo();
  }, [sceneStore]);

  const handleRedo = useCallback(() => {
    sceneStore.getState().redo();
  }, [sceneStore]);

  const handleSelectLightingPreset = useCallback(
    (preset: LightingPreset) => {
      sceneStore.getState().dispatch({ type: "set_lighting", preset });
      setAnnouncement(`Lighting changed to ${copy.viz.lights[preset]}`);
    },
    [sceneStore],
  );

  const handleToggleLightGroup = useCallback(
    (groupId: LightGroupId) => {
      sceneStore.getState().toggleLightGroup(groupId);
    },
    [sceneStore],
  );

  const handleChangeMode = useCallback(
    (mode: "owner" | "renter") => {
      sceneStore.getState().setMode(mode);
      setAnnouncement(`Switched to ${mode} mode`);
    },
    [sceneStore],
  );

  const handleResetRoom = useCallback(() => {
    sceneStore.getState().resetRoom();
    setAnnouncement("Room reset to collection template");
  }, [sceneStore]);

  const handleToggleMovingPart = useCallback(
    (objectId: string) => {
      const target = sceneStore.getState().doc.objects[objectId];
      if (!target) return;
      const cat = CATALOG_BY_ID.get(target.catalogId);
      const moving = cat?.movingPart;
      let partKind: "drawer" | "door" | "curtain" | "light" | "fan" | null = null;
      if (moving === "drawer" || target.category === "bedside-table") partKind = "drawer";
      else if (
        moving === "door" ||
        target.category === "door" ||
        target.category === "wardrobe" ||
        target.category === "storage" ||
        target.category === "cabinetry" ||
        target.category === "media-unit"
      ) {
        partKind = "door";
      } else if (moving === "open_close" || target.category === "curtain" || target.category === "blinds") {
        partKind = "curtain";
      } else if (moving === "spin" || target.category === "fan") {
        partKind = "fan";
      } else if (
        moving === "switch" ||
        target.category === "chandelier" ||
        target.category === "pendant" ||
        target.category === "flush-light" ||
        target.category === "floor-lamp" ||
        target.category === "table-lamp" ||
        target.category === "wall-sconce"
      ) {
        partKind = "light";
      }
      if (!partKind) return;
      sceneStore.getState().dispatch({
        type: "toggle_moving_part",
        objectId,
        partKind,
      });
    },
    [sceneStore],
  );

  const handleToggleCompare = useCallback(() => {
    sceneStore.getState().toggleCompareMode();
  }, [sceneStore]);

  const handleToggleLighterMode = useCallback(() => {
    setTier((prev) => (prev === "T3" ? "T2" : "T3"));
  }, []);

  const generateAndSaveRoomBrief = useCallback(
    async (
      captureKind: "full-sweep" | "single-angle",
      snapshotCount: number,
    ): Promise<BespokeRoomBrief> => {
      const curDoc = sceneStore.getState().doc;
      const input = extractRoomBriefInputFromDoc(curDoc, {
        preferences,
        notes: briefNotes,
        snapshotCount,
        captureKind,
        hasCustomArt: Boolean(customArtUrl),
      });
      const fallbackBrief: BespokeRoomBrief = {
        ...buildDeterministicRoomBrief(input),
        generatedAt: new Date().toISOString(),
      };
      try {
        const res = await fetch("/api/ai/room-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as { ok?: boolean; brief?: BespokeRoomBrief };
          if (data.brief?.narrative) {
            saveBespokeRoomBrief(data.brief);
            return data.brief;
          }
        }
      } catch {
        // Fall through to deterministic studio-spec brief
      }
      saveBespokeRoomBrief(fallbackBrief);
      return fallbackBrief;
    },
    [briefNotes, customArtUrl, preferences, sceneStore],
  );

  const persistStudioDesign = useCallback(
    (snapshotsToAttach: typeof fullSnapshots, roomBrief?: BespokeRoomBrief | null) => {
      const curDoc = sceneStore.getState().doc;
      const curState = projectSceneDocumentToDesignState(curDoc);
      const packId = isRoomId(curDoc.room.packId) ? curDoc.room.packId : "living-01";
      const roomPack = getRoomPack(packId);
      const theme = resolveStudioThemePack(curDoc.themeId);
      const baseAccent = themeAccents[curDoc.themeId as keyof typeof themeAccents] ?? {
        accent: theme.accentHex,
        wash: theme.washHex,
      };
      const savedEntry: SavedDesignSummary = {
        id: `des_${Date.now().toString(36)}`,
        title: `${curDoc.room.name || roomPack.name} · ${theme.name}`,
        themeId: curDoc.themeId,
        themeName: theme.name,
        mode: curDoc.mode,
        updatedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        itemCount: countDesignItems(curState),
        accentHex: accentOverride ?? baseAccent.accent,
        washHex: baseAccent.wash,
        state: curState,
        snapshots: snapshotsToAttach.length > 0 ? snapshotsToAttach : undefined,
        snapshotCount: snapshotsToAttach.length > 0 ? snapshotsToAttach.length : undefined,
        notes: briefNotes.trim() ? briefNotes.trim() : undefined,
        preferences: preferences.length > 0 ? preferences : undefined,
        customArtUrl: customArtUrl ?? undefined,
        roomBrief: roomBrief ?? undefined,
      };
      addSavedDesign(savedEntry);
      void syncSavedDesignToDb(savedEntry);
    },
    [accentOverride, briefNotes, customArtUrl, preferences, sceneStore],
  );

  const handleCaptureFullSweep = useCallback(async () => {
    const captured = await triggerFullRoomSweepCapture();
    if (captured.length > 0) {
      setAnnouncement(`Captured ${captured.length} 3D room views for your brief`);
    }
  }, []);

  const handleCaptureSingleAngle = useCallback(async () => {
    const snap = await triggerSingleAngleCapture();
    if (snap) {
      setAnnouncement(`Added ${snap.label} to your room brief`);
    }
  }, []);

  const handleCaptureFullAndGoToContact = useCallback(async () => {
    let snapshotsToUse = fullSnapshots;
    if (tier !== "T3") {
      const framed = await triggerSingleAngleCapture();
      const swept = await triggerFullRoomSweepCapture();
      snapshotsToUse = swept.length > 0 ? swept : framed ? [framed, ...fullSnapshots] : fullSnapshots;
    }
    const brief = await generateAndSaveRoomBrief("full-sweep", snapshotsToUse.length);
    persistStudioDesign(snapshotsToUse, brief);
    setActivePanel(null);
    router.push("/contact?from=studio#consultation-form");
  }, [fullSnapshots, generateAndSaveRoomBrief, persistStudioDesign, router, tier]);

  const handleCaptureCurrentAndGoToContact = useCallback(async () => {
    let snapshotsToUse = fullSnapshots;
    if (tier !== "T3") {
      const snapped = await triggerSingleAngleCapture();
      if (snapped) {
        snapshotsToUse = [snapped, ...fullSnapshots.filter((s) => s.viewpointId !== snapped.viewpointId)];
      }
    }
    const brief = await generateAndSaveRoomBrief("single-angle", snapshotsToUse.length);
    persistStudioDesign(snapshotsToUse, brief);
    setActivePanel(null);
    router.push("/contact?from=studio#consultation-form");
  }, [fullSnapshots, generateAndSaveRoomBrief, persistStudioDesign, router, tier]);

  const handleSendToConsultant = useCallback(async () => {
    let snapshotsToUse = fullSnapshots;
    if (snapshotsToUse.length < 4 && tier !== "T3") {
      snapshotsToUse = await triggerFullRoomSweepCapture();
    }
    const brief = await generateAndSaveRoomBrief("full-sweep", snapshotsToUse.length);
    persistStudioDesign(snapshotsToUse, brief);
    setActivePanel(null);
    router.push("/contact?from=studio#consultation-form");
  }, [fullSnapshots, generateAndSaveRoomBrief, persistStudioDesign, router, tier]);

  const handleSaveDesign = useCallback(() => {
    void (async () => {
      const snapshots =
        fullSnapshots.length > 0 ? fullSnapshots : await triggerRoomSnapshotCapture();
      persistStudioDesign(snapshots);
      setAnnouncement(copy.viz.saved);
      setStudioPanel("drawer");
    })();
  }, [fullSnapshots, persistStudioDesign, setStudioPanel]);

  const handleSelectViewpoint = useCallback(
    (viewpointId: string, label: string) => {
      sceneStore.getState().setViewpoint(viewpointId);
      setActivePanel(null);
      setAnnouncement(`Camera moved to ${label}`);
    },
    [sceneStore],
  );

  // Legacy slot/surface callbacks forwarded cleanly into the v2 Command Layer
  const handleSelectSlotItem = useCallback(
    (slotId: string, itemId: string | null, defaultTint?: string, optionLabel?: string) => {
      const curDoc = sceneStore.getState().doc;
      const obj =
        curDoc.objects[slotId] ?? Object.values(curDoc.objects).find((o) => o.slotId === slotId);
      if (!obj) return;
      if (itemId === null) {
        sceneStore.getState().dispatch({ type: "toggle_visibility", objectId: obj.id, visible: false });
        setAnnouncement(`Hidden ${obj.label}`);
      } else {
        sceneStore.getState().dispatch({ type: "toggle_visibility", objectId: obj.id, visible: true });
        sceneStore.getState().dispatch({
          type: "replace_object",
          objectId: obj.id,
          newCatalogId: itemId,
          preserveMaterials: true,
        });
        if (defaultTint) {
          const targetPart = Object.keys(obj.parts)[0] ?? "primary";
          sceneStore.getState().dispatch({
            type: "set_part_color",
            objectId: obj.id,
            partId: targetPart,
            color: defaultTint,
          });
        }
        setAnnouncement(optionLabel ? `Updated to ${optionLabel}` : `Restored ${obj.label}`);
      }
    },
    [sceneStore],
  );

  const handleSetSlotTint = useCallback(
    (slotId: string, hex: string, swatchName: string) => {
      const curDoc = sceneStore.getState().doc;
      const obj =
        curDoc.objects[slotId] ?? Object.values(curDoc.objects).find((o) => o.slotId === slotId);
      if (!obj) return;
      const partId = Object.keys(obj.parts)[0] ?? "primary";
      sceneStore.getState().dispatch({
        type: "set_part_color",
        objectId: obj.id,
        partId,
        color: hex,
      });
      setAnnouncement(`${obj.label} colour set to ${swatchName}`);
    },
    [sceneStore],
  );

  const handleSetSurfaceMaterial = useCallback(
    (surfaceId: string, materialId: string, hex: string | undefined, message: string) => {
      const mapped = (
        surfaceId === "wall_feature"
          ? "feature_wall"
          : surfaceId === "wall_main"
            ? "wall"
            : surfaceId
      ) as SurfaceId;
      sceneStore.getState().dispatch({
        type: "set_surface_material",
        surfaceId: mapped,
        materialId,
        tint: hex,
      });
      setAnnouncement(message);
    },
    [sceneStore],
  );

  const shareHash = `#theme=${encodeURIComponent(activeSceneDoc.themeId)}&room=${encodeURIComponent(activeRoomId)}${
    accentOverride ? `&accent=${encodeURIComponent(accentOverride)}` : ""
  }`;
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/visualise${shareHash}`
      : `/visualise${shareHash}`;

  const showCoachMarks =
    !coachDismissed && activePanel === null && selectedTarget === null && tier !== "T3";

  return (
    <div
      data-theme={activeSceneDoc.themeId}
      data-surface={isStageDark ? "dark" : "light"}
      style={
        {
          "--theme-accent": activeAccent.accent,
          "--theme-wash": activeAccent.wash,
          backgroundColor: isStageDark ? "var(--stage-dark)" : "var(--stage)",
        } as CSSProperties
      }
      className="relative h-dvh w-full overflow-hidden text-[var(--ink)]"
    >
      <LiveAnnouncer message={announcement} />

      {/* Accessible skip-link target when Room & Items panel is closed */}
      {activePanel !== "room" ? (
        <div
          id="room-items-list"
          tabIndex={-1}
          onFocus={() => setStudioPanel("room")}
          className="sr-only"
        >
          Open room explorer
        </div>
      ) : null}

      {/* Full-Bleed 100% Viewport 3D Stage with Direct Drag & Drop */}
      <div onPointerDown={dismissCoach} className="relative h-full w-full">
        {tier === "T3" ? (
          <div className="flex h-full flex-col items-center justify-center px-6 pt-[calc(var(--studio-top,72px)+56px)] pb-32 text-center">
            <StarGlyph size={24} className="text-[var(--gold-700)]" />
            <p
              className={`font-display mt-4 text-2xl sm:text-3xl ${
                isStageDark ? "text-[var(--ivory-50)]" : "text-[#5A0F24]"
              }`}
            >
              {activeSceneDoc.room.name} — Panorama view (Lighter mode)
            </p>
            <p
              className={`mt-2 max-w-md text-sm ${
                isStageDark ? "text-[var(--ivory-50)]/72" : "text-[var(--ink-muted)]"
              }`}
            >
              {copy.viz.tierLite} Use Room or Style to configure layouts, finishes, and request a
              consultation.
            </p>
            <button
              type="button"
              onClick={() => setStudioPanel("room")}
              className="mt-5 min-h-[44px] rounded-full bg-[#4A0E1E] px-5 text-xs font-medium text-[var(--ivory-50)] transition-colors hover:bg-[#5A0F24]"
            >
              Open Room &amp; Floor Plan
            </button>
          </div>
        ) : (
          <Stage
            room={activeRoomPack}
            state={state}
            sceneDoc={activeSceneDoc}
            baselineSceneDoc={baselineDoc}
            fitWarnings={fitWarnings}
            selectedObjectId={selectedObjectId}
            readOnly={readOnly}
            tier={tier}
            selectedTarget={selectedTarget}
            onContextLost={handleContextLost}
            onSelectObject={handleSelectObject}
            onToggleMovingPart={handleToggleMovingPart}
            onSelectTarget={handleSelectTarget}
            onClearSelection={handleClearSelection}
            onTierDrop={handleTierDrop}
            onBeginDrag={handleBeginDrag}
            onDragMove={handleDragMove}
            onCommitDrag={handleCommitDrag}
            onCancelDrag={handleCancelDrag}
            onCommitRotate={handleCommitRotate}
            hideNavigationHud={activePanel !== null}
            isDark={isStageDark}
          />
        )}
      </div>

      {/* Transient Plausibility / Action Toast Banner */}
      {lastNotice ? (
        <div
          role="status"
          aria-live="polite"
          data-glass-tone={isStageDark ? "dark" : "light"}
          className={`pointer-events-auto fixed top-[128px] left-1/2 z-30 flex max-w-[min(92vw,440px)] -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-xs font-medium shadow-lg md:top-[82px] glass-surface-stage ${glass.surface}`}
        >
          {lastNoticeKind === "warning" ? (
            <AlertTriangle size={14} className="shrink-0 text-[#D9822B]" aria-hidden="true" />
          ) : (
            <CheckCircle2
              size={14}
              className={`shrink-0 ${isStageDark ? "text-[var(--gold-300)]" : "text-[#4A0E1E]"}`}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{lastNotice}</span>
          <button
            type="button"
            onClick={() => sceneStore.getState().clearNotice()}
            aria-label="Dismiss notice"
            className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-black/10"
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Minimal 4-Action Floating Reflective-Glass Studio Chrome */}
      <StudioToolbar
        activeRoomId={activeRoomId}
        activeRoomPack={activeRoomPack}
        activeTheme={activeTheme}
        state={state}
        pastCount={pastCount}
        futureCount={futureCount}
        itemCount={itemCount}
        tier={tier}
        readOnly={readOnly}
        isDark={isStageDark}
        activePanel={activePanel}
        sceneDoc={activeSceneDoc}
        fitWarnings={fitWarnings}
        managedSheetsExternally
        onSetActivePanel={setStudioPanel}
        onSwitchRoom={handleRoomSwitch}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSelectLightingPreset={handleSelectLightingPreset}
        onToggleLightGroup={handleToggleLightGroup}
        onChangeMode={handleChangeMode}
        onResetRoom={handleResetRoom}
        onToggleLighterMode={handleToggleLighterMode}
        onSaveDesign={handleSaveDesign}
        onCaptureFullSweep={handleCaptureFullSweep}
        onCaptureSingleAngle={handleCaptureSingleAngle}
        onSendToConsultant={handleSendToConsultant}
        onSelectViewpoint={handleSelectViewpoint}
        onDispatch={handleDispatch}
        onSelectHouseType={handleSelectHouseType}
        onSelectRoomInPlan={handleSelectRoomInPlan}
        onOpenFloorPlan={() => setStudioPanel("floorplan")}
        onSelectObject={handleSelectObject}
        onSelectTheme={handleThemeSwitch}
        onOpenAi={() => setStudioPanel("ai")}
        onOpenSpaceSwitcher={() => setStudioPanel("switcher")}
      />

      {/* First-visit dismissible concise studio hint */}
      <CoachMarks visible={showCoachMarks} isDark={isStageDark} onDismiss={dismissCoach} />

      {/* On-Demand Swappable & Per-Part Material Inspector */}
      <ContextInspector
        open={activePanel === "inspector"}
        room={activeRoomPack}
        state={state}
        sceneDoc={activeSceneDoc}
        selectedObject={selectedObject}
        selectedTarget={selectedTarget}
        fitWarnings={fitWarnings}
        readOnly={readOnly}
        isDark={isStageDark}
        onClose={handleCloseInspector}
        onDispatch={handleDispatch}
        onSelectSlotItem={handleSelectSlotItem}
        onSetSlotTint={handleSetSlotTint}
        onSetSurfaceMaterial={handleSetSurfaceMaterial}
        onSwitchToOwner={() => handleChangeMode("owner")}
      />

      {/* Action 1: Add Objects Sheet */}
      <AddObjectSheet
        open={activePanel === "add"}
        isDark={isStageDark}
        readOnly={readOnly}
        mode={activeSceneDoc.mode}
        onDispatch={handleDispatch}
        onClose={() => setActivePanel((prev) => (prev === "add" ? null : prev))}
      />

      {/* Action 2: Style Sheet (Themes + Blank Bespoke + Lighting + Reset/Compare) */}
      <StyleSheet
        open={activePanel === "style" || activePanel === "themes" || activePanel === "lighting"}
        isDark={isStageDark}
        readOnly={readOnly}
        roomName={activeSceneDoc.room.name}
        selectedThemeId={activeSceneDoc.themeId}
        mode={activeSceneDoc.mode}
        lighting={state.lighting}
        compareMode={false}
        sceneDoc={activeSceneDoc}
        onSelectTheme={handleThemeSwitch}
        onSelectLightingPreset={handleSelectLightingPreset}
        onToggleLightGroup={handleToggleLightGroup}
        onChangeMode={handleChangeMode}
        onResetRoom={handleResetRoom}
        onDispatch={handleDispatch}
        onClose={() => setActivePanel(null)}
      />

      {/* Action 3: Room Sheet (House Type, Rooms, 2D Plan, Fit Warnings & Area-Grouped Shots) */}
      <RoomSheet
        open={activePanel === "room" || activePanel === "items"}
        isDark={isStageDark}
        readOnly={readOnly}
        activeRoomId={activeRoomId}
        activeRoomPack={activeRoomPack}
        activeViewpointId={activeSceneDoc.camera.viewpointId}
        tier={tier}
        itemCount={itemCount}
        sceneDoc={activeSceneDoc}
        fitWarnings={fitWarnings}
        onSwitchRoom={handleRoomSwitch}
        onSelectHouseType={handleSelectHouseType}
        onSelectRoomInPlan={handleSelectRoomInPlan}
        onOpenFloorPlan={() => setStudioPanel("floorplan")}
        onSelectObject={handleSelectObject}
        onSelectViewpoint={handleSelectViewpoint}
        onCaptureFullSweep={handleCaptureFullSweep}
        onCaptureSingleAngle={handleCaptureSingleAngle}
        onOpenDrawer={() => setStudioPanel("drawer")}
        onOpenQr={() => setStudioPanel("qr")}
        onToggleLighterMode={handleToggleLighterMode}
        onDispatch={handleDispatch}
        onClose={() => setActivePanel(null)}
      />

      {/* Synced 2D / 3D Interactive Floor Plan & House Type Modal */}
      {activePanel === "floorplan" ? (
        <FloorPlanModal
          open
          doc={activeSceneDoc}
          isDark={isStageDark}
          readOnly={readOnly}
          onSelectHouseType={handleSelectHouseType}
          onSelectRoom={handleSelectRoomInPlan}
          onApplyTemplate={(tplId) => sceneStore.getState().applyTemplate(tplId)}
          onDispatch={handleDispatch}
          onClose={() => setActivePanel(null)}
        />
      ) : null}

      {/* Action 3b: Bespoke Capture & AI Room Brief Sheet */}
      <CaptureBriefSheet
        open={activePanel === "capture"}
        isDark={isStageDark}
        sceneDoc={activeSceneDoc}
        onCaptureFullAndGoToContact={handleCaptureFullAndGoToContact}
        onCaptureCurrentAndGoToContact={handleCaptureCurrentAndGoToContact}
        onSnapAngleOnly={handleCaptureSingleAngle}
        onClose={() => setActivePanel((prev) => (prev === "capture" ? null : prev))}
      />

      {/* Action 4: Live Conversational & Voice AI Design Assistant (Vercel AI SDK) */}
      {activePanel === "ai" ? (
        <AiAssistantPanel
          open
          doc={activeSceneDoc}
          store={sceneStore}
          isDark={isStageDark}
          readOnly={readOnly}
          onClose={() => setActivePanel(null)}
        />
      ) : null}

      {drawerEverOpened ? (
        <DesignDrawer
          open={activePanel === "drawer"}
          source="studio"
          sceneDoc={activeSceneDoc}
          baselineSceneDoc={baselineDoc}
          onSelectObject={handleSelectObject}
          onClose={() => setActivePanel((prev) => (prev === "drawer" ? null : prev))}
        />
      ) : null}

      {activePanel === "qr" ? (
        <QrHandoff
          open={activePanel === "qr"}
          url={shareUrl}
          onClose={() => setActivePanel((prev) => (prev === "qr" ? null : prev))}
        />
      ) : null}

      {/* Repurposed Hanging-Clip Screen as In-Between "Switch Space" Full-Screen Overlay */}
      {activePanel === "switcher" ? (
        <CollectionLineStage
          mode="studio-switcher"
          theme={{
            id: activeTheme.id,
            name: activeTheme.name,
            tagline: activeTheme.tagline,
            accentHex: activeTheme.accentHex,
            washHex: activeTheme.washHex,
          }}
          allThemes={GALLERY_PREFERENCE_THEMES.map(
            ({ id, name, tagline, accentHex, washHex }) => ({
              id,
              name,
              tagline,
              accentHex,
              washHex,
            }),
          )}
          onBack={() => setActivePanel(null)}
          onSelectSpace={({ themeId, accentHex }) => {
            handleThemeSwitch(themeId);
            if (accentHex) setAccentOverride(accentHex);
            setActivePanel(null);
          }}
        />
      ) : null}
    </div>
  );
}
