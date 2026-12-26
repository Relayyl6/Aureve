"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useCallback,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Plus,
  Trash2,
  X,
} from "lucide-react";
const QrHandoff = lazy(() =>
  import("@/components/configurator/QrHandoff").then((m) => ({ default: m.QrHandoff })),
);
import { WhatsAppButton } from "@/components/marketing/WhatsAppButton";
import { buildBom, type BomLine } from "@/lib/configurator/bom";
import { copy } from "@/lib/copy";
import { getValidationContext } from "@/lib/db/catalogue-data";
import {
  CUSTOMER_PREFERENCE_OPTIONS,
  addSavedDesign,
  countDesignItems,
  dispatchStudioFocusTarget,
  removeRoomSnapshot,
  saveBespokeRoomBrief,
  setCustomArtUrl,
  setDesignBriefNotes,
  toggleCustomerPreference,
  triggerFullRoomSweepCapture,
  triggerRoomSnapshotCapture,
  triggerSingleAngleCapture,
  useActiveDesignState,
  useAppearanceMode,
  useBespokeRoomBrief,
  useCaptureProgress,
  useCustomArtUrl,
  useCustomerPreferences,
  useDesignBriefNotes,
  useFullRoomSnapshots,
  useHasLiveSnapshotCapturer,
  type BespokeRoomBrief,
  type RoomSnapshot,
  type SavedDesignSummary,
} from "@/lib/design-session";
import { syncSavedDesignToDb } from "@/lib/user-designs-client";
import { themeAccents } from "@/lib/design-tokens";
import {
  GALLERY_PREFERENCE_THEMES,
  getPreferenceTheme,
} from "@/lib/gallery/theme-collections";
import { useMotionLevel } from "@/lib/motion/useMotionLevel";
import { PHASE_1_THEMES } from "@/lib/rooms/living-01";
import {
  FINISH_SWATCHES,
  ROOM_SLOT_CATALOG,
  ROOM_TABS,
  SURFACE_MATERIAL_OPTIONS,
  getRoomPack,
  type SurfaceMaterialOption,
} from "@/lib/rooms/room-registry";
import {
  MATERIALS_BY_ID,
  getMaterialById,
} from "@/lib/scene/catalog";
import {
  ALL_HOUSE_TYPES,
} from "@/lib/scene/floorplan";
import {
  BESPOKE_EVENT,
  computeBespokeTargetIds,
  readStoredBespokePicks,
  readStoredBespokeTargetIds,
  type StoredBespokePick,
} from "@/lib/scene/diff";

const EMPTY_STORED_BESPOKE: string[] = [];
const EMPTY_STORED_PICKS: StoredBespokePick[] = [];
function subscribeStoredBespoke(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(BESPOKE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(BESPOKE_EVENT, cb);
  };
}
import { readCustomFloorPlanSketch } from "@/lib/floorplan-sketch";
import {
  getGlobalSceneStore,
  readStoredSceneDocument,
} from "@/lib/scene/store";
import {
  projectSceneDocumentToDesignState,
  type SceneDocument,
} from "@/lib/scene/schema";

type DesignDrawerProps = {
  open: boolean;
  onClose: () => void;
  source?: "studio" | "header";
  sceneDoc?: SceneDocument;
  baselineSceneDoc?: SceneDocument;
  readOnly?: boolean;
  onSelectObject?: (objectId: string) => void;
};

type ResolvedDrawerTheme = {
  id: string;
  name: string;
  accentHex: string;
  secondaryHex?: string;
  washHex: string;
};

type SnapshotFilterKey = "all" | "key" | "orbit" | "overview" | "detail";

const SNAPSHOT_FILTERS: ReadonlyArray<{ key: SnapshotFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "key", label: "Key" },
  { key: "orbit", label: "360°" },
  { key: "overview", label: "High" },
  { key: "detail", label: "Details" },
];

const SNAPSHOT_PAGE_SIZE = 6;
const SLIDE_DURATION_MS = 300;

type SpecZoneKey =
  | "architectural"
  | "seating"
  | "tables-storage"
  | "lighting"
  | "textiles-art-fixtures";

const SPEC_ZONE_META: ReadonlyArray<{ key: SpecZoneKey; label: string }> = [
  { key: "architectural", label: "Architectural Shell" },
  { key: "seating", label: "Seating & Lounge" },
  { key: "tables-storage", label: "Tables & Storage" },
  { key: "lighting", label: "Lighting & Atmosphere" },
  { key: "textiles-art-fixtures", label: "Textiles, Art & Fixtures" },
];

type SpecGroupRow = {
  id: string;
  focusKind: "surface" | "slot" | "object";
  focusTargetId: string;
  title: string;
  materialSummary: string;
  finishName: string | null;
  swatchHex?: string;
};

// Module-level lookup maps derived from room-registry & scene catalog for clean specification labels
const ITEM_LABEL_BY_ID = new Map<string, string>();
for (const options of Object.values(ROOM_SLOT_CATALOG)) {
  for (const opt of options) {
    if (!ITEM_LABEL_BY_ID.has(opt.itemId)) {
      ITEM_LABEL_BY_ID.set(opt.itemId, opt.label);
    }
  }
}

const SURFACE_OPTION_BY_COMPOSITE = new Map<string, SurfaceMaterialOption>();
const MATERIAL_LABEL_BY_ID = new Map<string, string>();
const FINISH_NAME_BY_HEX = new Map<string, string>();

for (const [surfaceId, options] of Object.entries(SURFACE_MATERIAL_OPTIONS)) {
  for (const opt of options) {
    SURFACE_OPTION_BY_COMPOSITE.set(`${surfaceId}:${opt.materialId}`, opt);
    if (!MATERIAL_LABEL_BY_ID.has(opt.materialId)) {
      MATERIAL_LABEL_BY_ID.set(opt.materialId, opt.label);
    }
    for (const swatch of opt.swatches) {
      const hexKey = swatch.hex.toLowerCase();
      if (!FINISH_NAME_BY_HEX.has(hexKey)) {
        FINISH_NAME_BY_HEX.set(hexKey, swatch.name);
      }
    }
  }
}

for (const mat of MATERIALS_BY_ID.values()) {
  if (!MATERIAL_LABEL_BY_ID.has(mat.id)) {
    MATERIAL_LABEL_BY_ID.set(mat.id, mat.name);
  }
  const hexKey = mat.defaultHex.toLowerCase();
  if (!FINISH_NAME_BY_HEX.has(hexKey)) {
    FINISH_NAME_BY_HEX.set(hexKey, mat.name);
  }
}

for (const swatch of FINISH_SWATCHES) {
  FINISH_NAME_BY_HEX.set(swatch.hex.toLowerCase(), swatch.name);
}

function matchesSnapshotFilter(snap: RoomSnapshot, filter: SnapshotFilterKey): boolean {
  if (filter === "all") return true;
  if (filter === "key") return snap.category === "key" || snap.category === undefined;
  if (filter === "orbit") return snap.category === "orbit";
  if (filter === "overview") return snap.category === "overview";
  return snap.category === "detail" || snap.category === "custom";
}

function categoryDisplayLabel(category: RoomSnapshot["category"]): string {
  switch (category) {
    case "orbit":
      return "360° Orbit";
    case "overview":
      return "High Overview";
    case "detail":
      return "Detail";
    case "custom":
      return "Custom Angle";
    case "key":
    default:
      return "Key View";
  }
}

function resolveDrawerTheme(themeId: string): ResolvedDrawerTheme {
  const normalized = themeId.trim().toLowerCase();

  const exactPref = GALLERY_PREFERENCE_THEMES.find((t) => t.id === normalized);
  if (exactPref) {
    return {
      id: exactPref.id,
      name: exactPref.name,
      accentHex: exactPref.accentHex,
      secondaryHex: exactPref.secondaryHex,
      washHex: exactPref.washHex,
    };
  }

  const phase1 = PHASE_1_THEMES.find((t) => t.id === normalized);
  if (phase1) {
    return {
      id: phase1.id,
      name: phase1.name,
      accentHex: phase1.accentHex,
      washHex: phase1.washHex,
    };
  }

  const fallback = getPreferenceTheme(themeId);
  return {
    id: fallback.id,
    name: fallback.name,
    accentHex: fallback.accentHex,
    secondaryHex: fallback.secondaryHex,
    washHex: fallback.washHex,
  };
}

function humanizeInternalId(raw: string): string {
  const cleaned = raw
    .replace(/\s*\[PLACEHOLDER\]\s*/gi, "")
    .replace(/^(mat|itm)_/i, "")
    .replace(/^(shared|k|b|d)_/i, "")
    .trim();

  if (!cleaned) return "";

  return cleaned
    .split(/[_\-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

const HEX_VALUE_RE = /^#[0-9a-f]{3,8}$/i;

function isRawId(value: string): boolean {
  return /^(mat|itm)_/i.test(value) || value.includes("_");
}

function formatItemLabel(rawName: string | undefined, itemId?: string | null): string {
  if (itemId) {
    const curated = ITEM_LABEL_BY_ID.get(itemId);
    if (curated) return curated;
  }
  if (!rawName) return "";
  const directCurated = ITEM_LABEL_BY_ID.get(rawName);
  if (directCurated) return directCurated;

  const stripped = rawName.replace(/\s*\[PLACEHOLDER\]\s*/gi, "").trim();
  if (HEX_VALUE_RE.test(stripped)) return "Bespoke finish";
  if (isRawId(stripped)) {
    return humanizeInternalId(stripped);
  }
  return stripped;
}

function formatMaterialLabel(
  rawMaterial: string,
  surfaceId?: string,
  materialId?: string,
): string {
  const lookupId = materialId ?? rawMaterial;
  if (surfaceId) {
    const surfaceOpt = SURFACE_OPTION_BY_COMPOSITE.get(`${surfaceId}:${lookupId}`);
    if (surfaceOpt) return surfaceOpt.label;
  }
  const byId = MATERIAL_LABEL_BY_ID.get(lookupId) ?? MATERIAL_LABEL_BY_ID.get(rawMaterial);
  if (byId) return byId;

  const stripped = rawMaterial.replace(/\s*\[PLACEHOLDER\]\s*/gi, "").trim();
  if (HEX_VALUE_RE.test(stripped)) return "Bespoke finish";
  if (isRawId(stripped)) {
    return humanizeInternalId(stripped);
  }
  return stripped;
}

function resolveFinishName(
  tintHex: string | undefined,
  surfaceId?: string,
  materialId?: string,
): string | null {
  if (!tintHex) return null;
  const normalized = tintHex.toLowerCase();
  if (surfaceId && materialId) {
    const opt = SURFACE_OPTION_BY_COMPOSITE.get(`${surfaceId}:${materialId}`);
    const match = opt?.swatches.find((s) => s.hex.toLowerCase() === normalized);
    if (match) return match.name;
  }
  return FINISH_NAME_BY_HEX.get(normalized) ?? null;
}

function formatBomDetail(
  line: BomLine,
  rawSurfaceChoice?: { materialId: string; tint?: string },
  rawSlotChoice?: { itemId: string | null; tint?: string },
): { primary: string; finishName: string | null; swatchHex?: string } {
  if (line.zone === "Surfaces") {
    const materialId = rawSurfaceChoice?.materialId;
    const tint = rawSurfaceChoice?.tint ?? line.parts[0]?.tint;
    const rawMat = line.parts[0]?.materialName ?? materialId ?? "";
    const materialLabel = formatMaterialLabel(rawMat, line.targetId, materialId);
    const finishName = resolveFinishName(tint, line.targetId, materialId);
    return {
      primary: materialLabel,
      finishName,
      swatchHex: tint,
    };
  }

  const itemLabel = formatItemLabel(line.itemName, rawSlotChoice?.itemId);
  const partTint = rawSlotChoice?.tint ?? line.parts[0]?.tint;
  const finishName = resolveFinishName(partTint);
  const partsSummary =
    line.parts.length > 0
      ? line.parts.map((p) => formatMaterialLabel(p.materialName)).join(" · ")
      : "";

  const primary = itemLabel || partsSummary || humanizeInternalId(line.targetId);

  return {
    primary,
    finishName,
    swatchHex: partTint,
  };
}

function mapCategoryToSpecZone(category: string): SpecZoneKey {
  const c = category.toLowerCase();
  if (c === "floor" || c === "wall" || c === "ceiling" || c === "window" || c === "door") {
    return "architectural";
  }
  if (c === "sofa" || c === "chair" || c === "footrest") {
    return "seating";
  }
  if (
    c === "coffee-table" ||
    c === "dining-table" ||
    c === "desk" ||
    c === "shelf" ||
    c === "storage" ||
    c === "media-unit" ||
    c === "wardrobe" ||
    c === "kitchen-island" ||
    c === "cabinetry" ||
    c === "bed" ||
    c === "bedside-table"
  ) {
    return "tables-storage";
  }
  if (
    c === "chandelier" ||
    c === "pendant" ||
    c === "flush-light" ||
    c === "floor-lamp" ||
    c === "table-lamp" ||
    c === "wall-sconce"
  ) {
    return "lighting";
  }
  return "textiles-art-fixtures";
}

function mapBomLineToSpecZone(line: BomLine): SpecZoneKey {
  if (line.zone === "Surfaces") return "architectural";
  if (line.zone === "Lighting") return "lighting";
  if (line.zone === "Soft Furnishings" || line.zone === "Décor") {
    return "textiles-art-fixtures";
  }
  const id = line.targetId.toLowerCase();
  if (id.includes("sofa") || id.includes("chair") || id.includes("footrest") || id.includes("stool")) {
    return "seating";
  }
  if (id.includes("tv") || id.includes("ac") || id.includes("fan") || id.includes("socket")) {
    return "textiles-art-fixtures";
  }
  return "tables-storage";
}

function formatSurfaceTitle(surfaceKey: string): string {
  switch (surfaceKey) {
    case "floor":
      return "Flooring";
    case "wall":
    case "wall_main":
      return "Main Walls";
    case "feature_wall":
    case "wall_feature":
      return "Feature Wall";
    case "ceiling":
      return "Ceiling";
    default:
      return humanizeInternalId(surfaceKey);
  }
}

/**
 * R10/R11 "Your design" right-hand smooth sliding drawer inspired by Lanterns editorial bag drawer.
 */
export function DesignDrawer({
  open,
  onClose,
  source = "header",
  sceneDoc,
  baselineSceneDoc,
  readOnly = false,
  onSelectObject,
}: DesignDrawerProps) {
  const router = useRouter();
  const { isReduced } = useMotionLevel();
  const appearance = useAppearanceMode();
  const isDark = appearance === "burgundy";
  const rawState = useActiveDesignState();
  const snapshots = useFullRoomSnapshots();
  const captureProgress = useCaptureProgress();
  const preferences = useCustomerPreferences();
  const customArtUrl = useCustomArtUrl();
  const briefNotes = useDesignBriefNotes();
  const hasLiveCapturer = useHasLiveSnapshotCapturer();
  const storedBespokeIds = useSyncExternalStore(
    subscribeStoredBespoke,
    readStoredBespokeTargetIds,
    () => EMPTY_STORED_BESPOKE,
  );
  const storedBespokePicks = useSyncExternalStore(
    subscribeStoredBespoke,
    readStoredBespokePicks,
    () => EMPTY_STORED_PICKS,
  );

  const projectedFromSceneDoc = useMemo(
    () => (sceneDoc ? projectSceneDocumentToDesignState(sceneDoc) : null),
    [sceneDoc],
  );

  const state = projectedFromSceneDoc ??
    rawState ?? {
      v: 1 as const,
      roomId: "living-01",
      roomVersion: 1,
      themeId: "neutral",
      mode: "owner" as const,
      surfaces: {},
      slots: {},
      lighting: { preset: "daylight" as const },
      camera: { viewpointId: "entry", yaw: 0, pitch: 0 },
    };

  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(open && isReduced);
  const [prevOpen, setPrevOpen] = useState(open);

  const [activeFilter, setActiveFilter] = useState<SnapshotFilterKey>("all");
  const [visibleSnapshotsCount, setVisibleSnapshotsCount] = useState(SNAPSHOT_PAGE_SIZE);
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [snapBusy, setSnapBusy] = useState(false);
  const [saveBusy, setSaveBusy] = useState(false);
  const [consultBusy, setConsultBusy] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [specExpanded, setSpecExpanded] = useState(false);
  const [baselineExpanded, setBaselineExpanded] = useState(false);
  const [galleryExpanded, setGalleryExpanded] = useState(false);
  const [notesExpanded, setNotesExpanded] = useState(false);
  const roomBrief = useBespokeRoomBrief();
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setRendered(true);
      setVisible(isReduced);
    } else {
      setVisible(false);
      setLightboxId(null);
      if (isReduced) {
        setRendered(false);
      }
    }
  }

  useEffect(() => {
    if (open) {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (isReduced) return;
      let raf2 = 0;
      const raf1 = window.requestAnimationFrame(() => {
        raf2 = window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
      return () => {
        window.cancelAnimationFrame(raf1);
        window.cancelAnimationFrame(raf2);
      };
    }

    if (!rendered) return;
    const timer = setTimeout(() => {
      setRendered(false);
      setLightboxId(null);
    }, isReduced ? 0 : SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isReduced, open, rendered]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
    };
  }, []);

  const handleRequestClose = useCallback(() => {
    if (isReduced) {
      setVisible(false);
      setRendered(false);
      onClose();
      return;
    }
    if (closeTimerRef.current) return;
    setVisible(false);
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setRendered(false);
      onClose();
    }, SLIDE_DURATION_MS);
  }, [isReduced, onClose]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent("aureve:drawer-opened", { detail: { source } }));
  }, [open, source]);

  useEffect(() => {
    if (!open || source === "studio" || typeof window === "undefined") return;
    const onStudioPanelOpened = () => {
      handleRequestClose();
    };
    window.addEventListener("aureve:studio-panel-opened", onStudioPanelOpened);
    return () => window.removeEventListener("aureve:studio-panel-opened", onStudioPanelOpened);
  }, [handleRequestClose, open, source]);

  useEffect(() => {
    if (!rendered) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevDocOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevDocOverflow;
    };
  }, [rendered]);

  const filteredSnapshots = useMemo(
    () => snapshots.filter((snap) => matchesSnapshotFilter(snap, activeFilter)),
    [activeFilter, snapshots],
  );

  const filterCounts = useMemo(() => {
    const counts: Record<SnapshotFilterKey, number> = {
      all: snapshots.length,
      key: 0,
      orbit: 0,
      overview: 0,
      detail: 0,
    };
    for (const snap of snapshots) {
      if (snap.category === "orbit") counts.orbit += 1;
      else if (snap.category === "overview") counts.overview += 1;
      else if (snap.category === "detail" || snap.category === "custom") counts.detail += 1;
      else counts.key += 1;
    }
    return counts;
  }, [snapshots]);

  const lightboxIndex = useMemo(() => {
    if (!lightboxId) return -1;
    return filteredSnapshots.findIndex((snap) => snap.viewpointId === lightboxId);
  }, [filteredSnapshots, lightboxId]);

  const activeLightboxSnap = lightboxIndex >= 0 ? filteredSnapshots[lightboxIndex] ?? null : null;

  useEffect(() => {
    if (!rendered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxId) {
          setLightboxId(null);
          return;
        }
        if (!qrOpen) {
          handleRequestClose();
        }
      } else if (lightboxId && filteredSnapshots.length > 1) {
        if (e.key === "ArrowRight") {
          const nextIdx = (lightboxIndex + 1) % filteredSnapshots.length;
          setLightboxId(filteredSnapshots[nextIdx]?.viewpointId ?? null);
        } else if (e.key === "ArrowLeft") {
          const prevIdx =
            (lightboxIndex - 1 + filteredSnapshots.length) % filteredSnapshots.length;
          setLightboxId(filteredSnapshots[prevIdx]?.viewpointId ?? null);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filteredSnapshots, handleRequestClose, lightboxId, lightboxIndex, qrOpen, rendered]);

  const activeRoomPack = getRoomPack(state.roomId);
  const ctx = getValidationContext();
  const bom = useMemo(
    () => buildBom(state, activeRoomPack, ctx.itemsById, ctx.materialsById),
    [activeRoomPack, ctx.itemsById, ctx.materialsById, state],
  );

  const groupedZones = useMemo(() => {
    const groups: Record<SpecZoneKey, SpecGroupRow[]> = {
      architectural: [],
      seating: [],
      "tables-storage": [],
      lighting: [],
      "textiles-art-fixtures": [],
    };

    if (sceneDoc) {
      const seenSurfaceBuckets = new Set<string>();
      for (const [surfaceKey, choice] of Object.entries(sceneDoc.room.surfaces)) {
        const canonical =
          surfaceKey === "wall_main"
            ? "wall"
            : surfaceKey === "wall_feature"
              ? "feature_wall"
              : surfaceKey;
        if (seenSurfaceBuckets.has(canonical)) continue;
        seenSurfaceBuckets.add(canonical);

        const matDef = getMaterialById(choice.materialId);
        const hex = choice.customColor ?? choice.tint ?? matDef?.defaultHex;
        const finishName = resolveFinishName(hex, canonical, choice.materialId);
        groups.architectural.push({
          id: surfaceKey,
          focusKind: "surface",
          focusTargetId: canonical === "wall" ? "wall_main" : canonical === "feature_wall" ? "wall_feature" : canonical,
          title: formatSurfaceTitle(surfaceKey),
          materialSummary: formatMaterialLabel(matDef?.name ?? choice.materialId, canonical, choice.materialId),
          finishName,
          swatchHex: hex,
        });
      }

      for (const obj of Object.values(sceneDoc.objects)) {
        if (!obj.visible) continue;
        const zoneKey = mapCategoryToSpecZone(obj.category);
        const partEntries = Object.values(obj.parts);
        const firstPart = partEntries[0];
        const matNames = Array.from(
          new Set(
            partEntries
              .map((p) => getMaterialById(p.materialId)?.name ?? formatMaterialLabel(p.materialId))
              .filter(Boolean),
          ),
        );
        const hex = firstPart?.customColor ?? firstPart?.tint;
        groups[zoneKey].push({
          id: obj.id,
          focusKind: "object",
          focusTargetId: obj.slotId ?? obj.id,
          title: obj.label,
          materialSummary: matNames.join(" · ") || "Studio finish",
          finishName: resolveFinishName(hex),
          swatchHex: hex,
        });
      }
      return groups;
    }

    for (const line of bom) {
      const zoneKey = mapBomLineToSpecZone(line);
      const detail = formatBomDetail(
        line,
        state.surfaces[line.targetId],
        state.slots[line.targetId],
      );
      groups[zoneKey].push({
        id: `${line.zone}-${line.targetId}`,
        focusKind: line.zone === "Surfaces" ? "surface" : "slot",
        focusTargetId: line.targetId,
        title: line.targetLabel,
        materialSummary: detail.primary,
        finishName: detail.finishName,
        swatchHex: detail.swatchHex,
      });
    }

    return groups;
  }, [bom, sceneDoc, state.slots, state.surfaces]);

  const totalChosenPieces = useMemo(
    () =>
      SPEC_ZONE_META.reduce((sum, meta) => sum + groupedZones[meta.key].length, 0),
    [groupedZones],
  );

  // All derived spec memos MUST live above any early return so hook count stays invariant across open/close.
  const flatSpecRows = useMemo(
    () =>
      SPEC_ZONE_META.flatMap((meta) =>
        groupedZones[meta.key].map((row) => ({ ...row, zoneLabel: meta.label })),
      ),
    [groupedZones],
  );
  const bespokeTargetSet = useMemo(() => {
    const ids =
      sceneDoc && baselineSceneDoc
        ? computeBespokeTargetIds(sceneDoc, baselineSceneDoc)
        : storedBespokeIds;
    return new Set(ids);
  }, [baselineSceneDoc, sceneDoc, storedBespokeIds]);
  const bespokeRows = useMemo(() => {
    if (sceneDoc) {
      return flatSpecRows.filter(
        (row) => bespokeTargetSet.has(row.id) || bespokeTargetSet.has(row.focusTargetId),
      );
    }
    if (storedBespokePicks.length > 0) {
      return storedBespokePicks.map((p) => ({
        id: p.id,
        focusKind: p.focusKind,
        focusTargetId: p.focusTargetId,
        title: p.title,
        materialSummary: p.materialSummary,
        finishName: resolveFinishName(p.swatchHex),
        swatchHex: p.swatchHex,
        zoneLabel: p.zoneLabel,
      }));
    }
    const matched = flatSpecRows.filter(
      (row) => bespokeTargetSet.has(row.id) || bespokeTargetSet.has(row.focusTargetId),
    );
    if (matched.length > 0 || storedBespokeIds.length === 0) return matched;
    return storedBespokeIds.map((id) => ({
      id,
      focusKind: "object" as const,
      focusTargetId: id,
      title: humanizeInternalId(id) || "Custom studio piece",
      materialSummary: "Customised in 3D studio",
      finishName: null,
      swatchHex: undefined,
      zoneLabel: "Bespoke Edit",
    }));
  }, [bespokeTargetSet, flatSpecRows, sceneDoc, storedBespokeIds, storedBespokePicks]);
  const baselineRows = useMemo(
    () =>
      flatSpecRows.filter(
        (row) => !bespokeTargetSet.has(row.id) && !bespokeTargetSet.has(row.focusTargetId),
      ),
    [bespokeTargetSet, flatSpecRows],
  );

  if (!rendered) return null;

  const isShown = visible;
  const activeTheme = resolveDrawerTheme(state.themeId);
  const itemCount = sceneDoc ? totalChosenPieces : countDesignItems(state);
  const houseShortName = sceneDoc
    ? ALL_HOUSE_TYPES.find((h) => h.id === sceneDoc.houseType)?.shortName ?? "Residence"
    : "Room & Parlour";
  const roomDisplayName = sceneDoc?.room.name ?? activeRoomPack.name;
  const roomDimsLabel = sceneDoc
    ? `${sceneDoc.room.dimsM.widthM.toFixed(1)} × ${sceneDoc.room.dimsM.depthM.toFixed(1)} m`
    : ROOM_TABS.find((t) => t.id === state.roomId)?.dimensionsLabel ?? "5.4 × 4.2 m";

  const shareHash = `#theme=${encodeURIComponent(state.themeId)}&room=${encodeURIComponent(state.roomId)}`;
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/visualise${shareHash}`
      : `/visualise${shareHash}`;

  const progressPct =
    captureProgress.total > 0
      ? Math.min(100, Math.round((captureProgress.completed / captureProgress.total) * 100))
      : 0;

  const visibleGridSnapshots = filteredSnapshots.slice(0, visibleSnapshotsCount);
  const remainingSnapshots = Math.max(0, filteredSnapshots.length - visibleGridSnapshots.length);

  const persistCurrentDesign = (
    capturedSnapshots: RoomSnapshot[],
    attachedBrief?: BespokeRoomBrief | null,
  ) => {
    const accent = themeAccents[state.themeId as keyof typeof themeAccents] ?? {
      accent: activeTheme.accentHex,
      wash: activeTheme.washHex,
    };
    const id = `des_${Date.now().toString(36)}`;
    const savedEntry: SavedDesignSummary = {
      id,
      title: `${activeTheme.name} · ${roomDisplayName}`,
      themeId: state.themeId,
      themeName: activeTheme.name,
      mode: state.mode,
      updatedAt: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      itemCount,
      accentHex: activeTheme.accentHex || accent.accent,
      washHex: activeTheme.washHex || accent.wash,
      state,
      snapshots: capturedSnapshots.length > 0 ? capturedSnapshots : undefined,
      snapshotCount: capturedSnapshots.length > 0 ? capturedSnapshots.length : undefined,
      notes: briefNotes.trim() ? briefNotes.trim() : undefined,
      preferences: preferences.length > 0 ? preferences : undefined,
      customArtUrl: customArtUrl ?? undefined,
      roomBrief: attachedBrief ?? roomBrief ?? undefined,
    };
    addSavedDesign(savedEntry);
    void syncSavedDesignToDb(savedEntry);
  };

  const handleCaptureFullSweep = async () => {
    if (captureProgress.active) return;
    setActionError(null);
    try {
      await triggerFullRoomSweepCapture();
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Could not capture all room views. Please try again.",
      );
    }
  };

  const handleCaptureSingleAngle = async () => {
    if (snapBusy || captureProgress.active) return;
    setSnapBusy(true);
    setActionError(null);
    try {
      await triggerSingleAngleCapture();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not capture this angle. Please try again.",
      );
    } finally {
      setSnapBusy(false);
    }
  };

  const handleRemoveSnapshot = async (viewpointId: string) => {
    setActionError(null);
    try {
      if (lightboxId === viewpointId) {
        setLightboxId(null);
      }
      await removeRoomSnapshot(viewpointId);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not remove that captured view.",
      );
    }
  };

  const handleSpecRowClick = (row: SpecGroupRow) => {
    if (row.focusKind === "object" && onSelectObject) {
      onSelectObject(row.id);
      handleRequestClose();
      return;
    }

    const isOnStudio =
      typeof window !== "undefined" && window.location.pathname === "/visualise";
    if (isOnStudio) {
      dispatchStudioFocusTarget(
        row.focusKind === "surface" ? "surface" : "slot",
        row.focusTargetId,
      );
      handleRequestClose();
      return;
    }

    const focusUrl = `/visualise#theme=${encodeURIComponent(state.themeId)}&room=${encodeURIComponent(state.roomId)}&focus=${encodeURIComponent(row.focusTargetId)}`;
    onClose();
    router.push(focusUrl);
  };

  const handleSaveToLine = async () => {
    if (saveBusy) return;
    setSaveBusy(true);
    setActionError(null);
    setSavedFeedback("");
    try {
      const latestSnapshots =
        snapshots.length > 0
          ? snapshots
          : hasLiveCapturer
            ? await triggerRoomSnapshotCapture()
            : snapshots;
      persistCurrentDesign(latestSnapshots);
      setSavedFeedback("Saved to Design Line");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Could not save your design right now. Please try again.",
      );
    } finally {
      setSaveBusy(false);
    }
  };

  const handleRequestConsultation = async () => {
    if (consultBusy) return;
    setConsultBusy(true);
    setActionError(null);
    try {
      const latestSnapshots =
        hasLiveCapturer && snapshots.length < 4
          ? await triggerFullRoomSweepCapture()
          : snapshots;

      const { buildDeterministicRoomBrief, extractRoomBriefInputFromDoc } = await import(
        "@/lib/ai/room-brief"
      );
      const effectiveDoc = sceneDoc ?? readStoredSceneDocument();
      const sketch = readCustomFloorPlanSketch();
      const fallbackDimsM = sketch
        ? { widthM: sketch.widthM, depthM: sketch.depthM, heightM: sketch.heightM }
        : { widthM: 5.4, depthM: 4.2, heightM: 2.9 };

      const briefInput = effectiveDoc
        ? extractRoomBriefInputFromDoc(effectiveDoc, {
            preferences,
            notes: briefNotes,
            snapshotCount: latestSnapshots.length,
            captureKind: latestSnapshots.length > 1 ? "full-sweep" : "single-angle",
            hasCustomArt: Boolean(customArtUrl),
          })
        : {
            houseTypeLabel: houseShortName,
            roomName: roomDisplayName,
            themeName: activeTheme.name,
            mode: state.mode,
            lightingPreset: state.lighting.preset,
            dimsM: fallbackDimsM,
            surfaces: groupedZones.architectural.map((row) => ({
              id: row.focusTargetId,
              label: row.title,
              material: row.materialSummary,
              tint: row.swatchHex,
            })),
            objects: SPEC_ZONE_META.filter((z) => z.key !== "architectural")
              .flatMap((z) =>
                groupedZones[z.key].map((row) => ({
                  label: row.title,
                  category: z.key,
                  finish: row.materialSummary,
                })),
              )
              .slice(0, 50),
            preferences: preferences.length > 0 ? preferences : undefined,
            notes: briefNotes.trim() ? briefNotes.trim() : undefined,
            snapshotCount: latestSnapshots.length,
            captureKind: (latestSnapshots.length > 1 ? "full-sweep" : "single-angle") as
              | "full-sweep"
              | "single-angle",
            hasCustomArt: Boolean(customArtUrl),
          };

      let generatedBrief: BespokeRoomBrief = {
        ...buildDeterministicRoomBrief(briefInput),
        generatedAt: new Date().toISOString(),
      };
      try {
        const res = await fetch("/api/ai/room-brief", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(briefInput),
        });
        if (res.ok) {
          const data = (await res.json()) as { ok?: boolean; brief?: BespokeRoomBrief };
          if (data.brief?.narrative) {
            generatedBrief = data.brief;
          }
        } else {
          setActionError(
            "Prepared your studio specification brief (AI summary was temporarily unavailable).",
          );
        }
      } catch {
        setActionError(
          "Prepared your studio specification brief (AI summary could not be reached).",
        );
      }

      saveBespokeRoomBrief(generatedBrief);
      persistCurrentDesign(latestSnapshots, generatedBrief);
      onClose();
      router.push("/contact?from=studio#consultation-form");
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Could not prepare your consultation brief. Please try again.",
      );
    } finally {
      setConsultBusy(false);
    }
  };

  const headingText = isDark ? "text-[#F2ECE2]" : "text-[#2A0C16]";
  const bodyText = isDark ? "text-[#F2ECE2]" : "text-[#1E1418]";
  const mutedText = isDark ? "text-[#F2ECE2]/65" : "text-[#6B5A60]";
  const accentLabel = isDark ? "text-[#E8C98F]" : "text-[#7A5E35]";
  const hairline = isDark ? "border-[#F2ECE2]/18" : "border-[#1E1418]/14";
  const drawerBg = isDark ? "bg-[#231F29]" : "bg-[#FAF7F2]";
  const cardSurface = isDark ? "border-[#F2ECE2]/16 bg-[#2A2631]/70" : "border-[#E3DACB] bg-white/80";
  const matBorder = isDark ? "border-[#B8893E]/70 bg-[#2C2933]" : "border-[#C89B54]/55 bg-[#EFEAE1]";
  const secondaryBtn = isDark
    ? "border-[#F2ECE2]/30 bg-transparent text-[#F2ECE2] hover:bg-[#F2ECE2]/10"
    : "border-[#1E1418]/24 bg-transparent text-[#2A0C16] hover:bg-[#1E1418]/5";
  const customBriefCount = bespokeRows.length + snapshots.length + (customArtUrl ? 1 : 0);

  return (
    <div
      data-surface={isDark ? "dark" : "light"}
      data-lenis-prevent
      aria-hidden={!isShown}
      onWheel={(e) => e.stopPropagation()}
      className="fixed inset-0 z-50 overscroll-contain"
    >
      {/* Clear dark-smoke dim backdrop (no pinkish tint) */}
      <div
        aria-hidden="true"
        onClick={handleRequestClose}
        className={`fixed inset-0 z-40 bg-[rgb(18_14_16_/_0.42)] backdrop-blur-[8px] ${
          isReduced ? "" : "transition-opacity duration-300 ease-out"
        } ${isShown ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      {/* Lanterns-Inspired Editorial Drawer (392px right rail, hairline rules, 3:4 framed rows) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={copy.gallery.drawerTitle}
        data-surface={isDark ? "dark" : "light"}
        data-lenis-prevent
        onWheel={(e) => e.stopPropagation()}
        className={`fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-[392px] flex-col overflow-hidden border-l overscroll-contain will-change-transform ${drawerBg} ${hairline} ${bodyText} ${
          isReduced ? "" : "transition-transform duration-[450ms] ease-[cubic-bezier(0.1,0.85,0.2,1)]"
        } ${isShown ? "translate-x-0" : "translate-x-full"}`}
      >
        {/* Fixed Editorial Header */}
        <div className={`flex shrink-0 items-center justify-between border-b px-6 pt-6 pb-4 ${hairline}`}>
          <div className="min-w-0 pr-3">
            <h2 className={`font-display text-[26px] font-semibold tracking-[0.04em] uppercase ${headingText}`}>
              {copy.gallery.drawerTitle}
            </h2>
            <p className={`mt-0.5 truncate font-mono text-[10.5px] tracking-[0.12em] uppercase ${mutedText}`}>
              {roomDisplayName} · {roomDimsLabel} · {activeTheme.name}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestClose}
            aria-label="Close your design drawer"
            className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border text-sm transition-colors ${secondaryBtn}`}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Editorial Line-Item Body */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-6 py-5"
        >
          {totalChosenPieces === 0 && snapshots.length === 0 && !customArtUrl ? (
            <div className="pt-20 text-center">
              <p className={`font-mono text-xs tracking-[0.18em] uppercase ${mutedText}`}>
                YOUR DESIGN IS EMPTY
              </p>
              <p className={`mx-auto mt-3 max-w-[26ch] text-sm ${bodyText}`}>
                {copy.empty.drawer}
              </p>
              <Link
                href="/visualise"
                onClick={onClose}
                className="mt-6 inline-flex h-[46px] items-center justify-center bg-[#4A0E1E] px-6 font-mono text-[11px] tracking-[0.16em] uppercase text-[#FAF9F6]"
              >
                ENTER 3D STUDIO →
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Compact Captured Views & Brief Gallery Strip (Lanterns editorial mat frames) */}
              <section aria-label="Captured room views and brief" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10px] tracking-[0.16em] uppercase ${accentLabel}`}>
                    ROOM CAPTURES &amp; BRIEF
                  </span>
                  {snapshots.length > 0 ? (
                    <span className={`font-mono text-[10.5px] tabular-nums ${mutedText}`}>
                      {snapshots.length} {snapshots.length === 1 ? "VIEW" : "VIEWS"}
                    </span>
                  ) : null}
                </div>

                {captureProgress.active ? (
                  <div role="status" aria-live="polite" className={`border p-3 ${cardSurface}`}>
                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                      <span className="truncate">
                        {captureProgress.completed}/{captureProgress.total} · {captureProgress.label}
                      </span>
                      <span className="tabular-nums">{progressPct}%</span>
                    </div>
                    <div className="mt-2 h-[2px] w-full bg-current/15">
                      <div
                        className={`h-full transition-[width] duration-150 ${
                          isDark ? "bg-[#F3B562]" : "bg-[#4A0E1E]"
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                ) : null}

                {snapshots.length > 0 ? (
                  <div className="space-y-2.5">
                    {!galleryExpanded ? (
                      <>
                        <div className="grid grid-cols-4 gap-2">
                          {snapshots.slice(0, 4).map((snap) => (
                            <button
                              key={snap.viewpointId}
                              type="button"
                              onClick={() => setLightboxId(snap.viewpointId)}
                              aria-label={`Inspect ${snap.label} snapshot`}
                              className={`group relative cursor-pointer overflow-hidden border p-1 ${matBorder}`}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={snap.dataUrl}
                                alt={`${roomDisplayName} — ${snap.label}`}
                                loading="lazy"
                                className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </button>
                          ))}
                        </div>
                        {snapshots.length > 4 || hasLiveCapturer ? (
                          <button
                            type="button"
                            onClick={() => setGalleryExpanded(true)}
                            className={`flex w-full cursor-pointer items-center justify-between py-1 font-mono text-[10px] tracking-[0.14em] uppercase ${mutedText} hover:underline`}
                          >
                            <span>Browse all {snapshots.length} captured views</span>
                            <ChevronDown size={13} aria-hidden="true" />
                          </button>
                        ) : null}
                      </>
                    ) : (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div role="tablist" aria-label="Filter captured room angles" className="no-scrollbar flex flex-wrap gap-1">
                            {SNAPSHOT_FILTERS.map((filter) => {
                              const count = filterCounts[filter.key];
                              const isActive = activeFilter === filter.key;
                              return (
                                <button
                                  key={filter.key}
                                  type="button"
                                  role="tab"
                                  aria-selected={isActive}
                                  onClick={() => {
                                    setActiveFilter(filter.key);
                                    setVisibleSnapshotsCount(SNAPSHOT_PAGE_SIZE);
                                  }}
                                  className={`cursor-pointer border px-2 py-1 font-mono text-[9.5px] tracking-[0.08em] uppercase transition-colors ${
                                    isActive
                                      ? "border-[#F3B562] bg-[#F3B562] text-[#1F1D24]"
                                      : secondaryBtn
                                  }`}
                                >
                                  {filter.label} ({count})
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => setGalleryExpanded(false)}
                            className={`shrink-0 cursor-pointer font-mono text-[10px] uppercase underline ${mutedText}`}
                          >
                            Close
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          {visibleGridSnapshots.map((snap) => (
                            <figure key={snap.viewpointId} className={`group relative overflow-hidden border p-1 ${matBorder}`}>
                              <button
                                type="button"
                                onClick={() => setLightboxId(snap.viewpointId)}
                                aria-label={`Inspect ${snap.label} snapshot`}
                                className="block w-full cursor-pointer text-left"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={snap.dataUrl}
                                  alt={`${roomDisplayName} — ${snap.label}`}
                                  loading="lazy"
                                  className="aspect-[16/10] w-full object-cover"
                                />
                                <figcaption className="mt-1 truncate font-mono text-[9.5px] tracking-[0.08em] uppercase opacity-80">
                                  {snap.label}
                                </figcaption>
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove ${snap.label}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  void handleRemoveSnapshot(snap.viewpointId);
                                }}
                                className="absolute top-2 right-2 inline-flex h-6 w-6 cursor-pointer items-center justify-center bg-black/65 text-white opacity-85 hover:opacity-100"
                              >
                                <X size={11} aria-hidden="true" />
                              </button>
                            </figure>
                          ))}
                        </div>

                        {remainingSnapshots > 0 ? (
                          <button
                            type="button"
                            onClick={() => setVisibleSnapshotsCount((prev) => prev + SNAPSHOT_PAGE_SIZE)}
                            className={`w-full cursor-pointer border py-1.5 font-mono text-[10px] tracking-[0.14em] uppercase ${secondaryBtn}`}
                          >
                            Show {Math.min(SNAPSHOT_PAGE_SIZE, remainingSnapshots)} more
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className={`text-xs leading-relaxed ${mutedText}`}>
                    {hasLiveCapturer
                      ? "Capture your angles to generate rich architectural views for the Auréve team."
                      : "Your 3D room selections carry directly into your studio consultation."}
                  </p>
                )}

                {hasLiveCapturer ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={captureProgress.active}
                      onClick={() => void handleCaptureFullSweep()}
                      className={`inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 border px-3 font-mono text-[10px] tracking-[0.12em] uppercase transition-colors disabled:opacity-60 ${
                        isDark ? "border-[#F2ECE2] bg-[#F2ECE2] text-[#1F1D24]" : "border-[#4A0E1E] bg-[#4A0E1E] text-[#FAF9F6]"
                      }`}
                    >
                      <Camera size={12} aria-hidden="true" />
                      <span>
                        {captureProgress.active
                          ? `${captureProgress.completed}/${captureProgress.total}…`
                          : snapshots.length >= 40
                            ? "Refresh views"
                            : "Capture 42+ views"}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={snapBusy || captureProgress.active}
                      onClick={() => void handleCaptureSingleAngle()}
                      className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-1 border px-3 font-mono text-[10px] tracking-[0.12em] uppercase ${secondaryBtn}`}
                    >
                      <Plus size={12} aria-hidden="true" />
                      <span>{snapBusy ? "…" : "Snap angle"}</span>
                    </button>
                  </div>
                ) : null}
              </section>

              {/* Lanterns Bag-Style Line Items — Foreground ONLY what the user actually edited/added/customized */}
              <section aria-label="Your curated picks" className="space-y-1">
                <div className={`flex items-center justify-between border-b pb-2 ${hairline}`}>
                  <span className={`font-mono text-[10px] tracking-[0.16em] uppercase ${accentLabel}`}>
                    YOUR CUSTOM PICKS ({bespokeRows.length})
                  </span>
                  {bespokeRows.length > 6 ? (
                    <button
                      type="button"
                      onClick={() => setSpecExpanded((prev) => !prev)}
                      className={`cursor-pointer font-mono text-[10px] tracking-[0.12em] uppercase ${mutedText} hover:underline`}
                    >
                      {specExpanded ? "Collapse −" : "Show all +"}
                    </button>
                  ) : null}
                </div>

                {bespokeRows.length === 0 ? (
                  <p className={`py-3 text-xs leading-relaxed ${mutedText}`}>
                    No bespoke edits yet — tap any piece in 3D, add from Search / + Add, or snap room angles to build your personal studio brief.
                  </p>
                ) : (
                  <ul className={`divide-y ${hairline}`}>
                    {(specExpanded ? bespokeRows : bespokeRows.slice(0, 6)).map((row, rIdx) => {
                      const thumbSnap = snapshots[rIdx % Math.max(1, snapshots.length)];
                      return (
                        <li key={row.id} className="py-3.5">
                          <button
                            type="button"
                            onClick={() => handleSpecRowClick(row)}
                            className="group flex w-full cursor-pointer items-center gap-3.5 text-left"
                          >
                            <div className={`relative h-[78px] w-[58px] shrink-0 overflow-hidden border p-1 ${matBorder}`}>
                              {row.swatchHex ? (
                                <div
                                  className="flex h-full w-full items-end justify-end p-1.5"
                                  style={{ backgroundColor: row.swatchHex }}
                                >
                                  {thumbSnap ? (
                                    <img
                                      src={thumbSnap.dataUrl}
                                      alt=""
                                      className="h-full w-full object-cover opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                                    />
                                  ) : null}
                                </div>
                              ) : thumbSnap ? (
                                <img
                                  src={thumbSnap.dataUrl}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div
                                  className="h-full w-full"
                                  style={{ backgroundColor: activeTheme.washHex }}
                                />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p className={`font-display truncate text-[15px] font-medium leading-snug ${headingText}`}>
                                {row.title}
                              </p>
                              <p className={`truncate font-display italic text-[13px] ${mutedText}`}>
                                {row.materialSummary}
                                {row.finishName ? ` · ${row.finishName}` : ""}
                              </p>
                              <p className={`pt-0.5 font-mono text-[10px] tracking-[0.12em] uppercase ${accentLabel}`}>
                                {row.zoneLabel} · CUSTOMISED
                              </p>
                            </div>

                            <ChevronRight
                              size={15}
                              aria-hidden="true"
                              className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${mutedText}`}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Collapsible Starter Room Baseline Specification (never floods drawer on arrival) */}
              {baselineRows.length > 0 ? (
                <section aria-label="Baseline room specification" className={`border-t pt-1 ${hairline}`}>
                  <button
                    type="button"
                    aria-expanded={baselineExpanded}
                    onClick={() => setBaselineExpanded((prev) => !prev)}
                    className="flex min-h-[42px] w-full cursor-pointer items-center justify-between py-2 text-left"
                  >
                    <span className={`font-mono text-[10px] tracking-[0.14em] uppercase ${mutedText}`}>
                      Starter room specification ({baselineRows.length})
                    </span>
                    <span
                      className={`font-mono text-base transition-transform duration-200 ${
                        baselineExpanded ? "rotate-45" : ""
                      }`}
                      aria-hidden="true"
                    >
                      +
                    </span>
                  </button>

                  {baselineExpanded ? (
                    <ul className={`divide-y border-t ${hairline}`}>
                      {baselineRows.map((row, rIdx) => {
                        const thumbSnap = snapshots[rIdx % Math.max(1, snapshots.length)];
                        return (
                          <li key={row.id} className="py-3">
                            <button
                              type="button"
                              onClick={() => handleSpecRowClick(row)}
                              className="group flex w-full cursor-pointer items-center gap-3 text-left"
                            >
                              <div className={`relative h-[58px] w-[44px] shrink-0 overflow-hidden border p-0.5 ${matBorder}`}>
                                {row.swatchHex ? (
                                  <div
                                    className="h-full w-full"
                                    style={{ backgroundColor: row.swatchHex }}
                                  />
                                ) : thumbSnap ? (
                                  <img
                                    src={thumbSnap.dataUrl}
                                    alt=""
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div
                                    className="h-full w-full"
                                    style={{ backgroundColor: activeTheme.washHex }}
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <p className={`font-display truncate text-[14px] font-medium leading-snug ${headingText}`}>
                                  {row.title}
                                </p>
                                <p className={`truncate font-display italic text-[12px] ${mutedText}`}>
                                  {row.materialSummary}
                                  {row.finishName ? ` · ${row.finishName}` : ""}
                                </p>
                              </div>
                              <ChevronRight
                                size={14}
                                aria-hidden="true"
                                className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${mutedText}`}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </section>
              ) : null}

              {/* Minimal Accordion Row: Preferences & Studio Notes */}
              <section aria-label="Preferences and notes" className={`border-y ${hairline}`}>
                <button
                  type="button"
                  aria-expanded={notesExpanded}
                  onClick={() => setNotesExpanded((prev) => !prev)}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-between py-2.5 text-left"
                >
                  <span className={`font-display text-[15px] ${headingText}`}>
                    Preferences &amp; studio notes
                    {preferences.length > 0 ? ` (${preferences.length})` : ""}
                  </span>
                  <span
                    className={`font-mono text-base transition-transform duration-200 ${
                      notesExpanded ? "rotate-45" : ""
                    }`}
                    aria-hidden="true"
                  >
                    +
                  </span>
                </button>

                {notesExpanded ? (
                  <div className="space-y-3 pb-4">
                    <div className="flex flex-wrap gap-1.5">
                      {CUSTOMER_PREFERENCE_OPTIONS.map((pref) => {
                        const selected = preferences.includes(pref);
                        return (
                          <button
                            key={pref}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleCustomerPreference(pref)}
                            className={`cursor-pointer border px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] transition-colors ${
                              selected
                                ? "border-[#F3B562] bg-[#F3B562] text-[#1F1D24]"
                                : secondaryBtn
                            }`}
                          >
                            {pref}
                          </button>
                        );
                      })}
                    </div>

                    <textarea
                      id="drawer-studio-notes"
                      rows={3}
                      value={briefNotes}
                      onChange={(e) => setDesignBriefNotes(e.target.value)}
                      placeholder="Dimensions, preferred delivery window, pieces to keep, or notes…"
                      className={`w-full resize-none border px-3 py-2 text-xs leading-relaxed outline-none focus:outline-none ${
                        isDark
                          ? "border-[#F2ECE2]/22 bg-black/20 text-[#F2ECE2] placeholder:text-[#F2ECE2]/45"
                          : "border-[#1E1418]/20 bg-white text-[#1E1418] placeholder:text-[#6B5A60]/70"
                      }`}
                    />
                  </div>
                ) : null}
              </section>

              {customArtUrl ? (
                <div className={`flex items-center gap-3 border p-2 ${cardSurface}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={customArtUrl}
                    alt="Your uploaded artwork"
                    className={`h-12 w-10 shrink-0 border object-cover ${hairline}`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`flex items-center gap-1.5 text-xs font-medium ${headingText}`}>
                      <ImageIcon size={12} aria-hidden="true" />
                      <span>Uploaded reference</span>
                    </p>
                    <p className={`truncate font-mono text-[10px] uppercase ${mutedText}`}>
                      Attached to brief
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => {
                      if (readOnly) return;
                      setActionError(null);
                      try {
                        setCustomArtUrl(null);
                        const storeState = getGlobalSceneStore().getState();
                        const targetDoc = sceneDoc ?? storeState.doc;
                        const matchingIds = Object.values(targetDoc.objects)
                          .filter((o) => Boolean(o.customArtUrl))
                          .map((o) => o.id);
                        if (matchingIds.length > 0) {
                          storeState.dispatchBatch(
                            matchingIds.map((objectId) => ({
                              type: "set_custom_art" as const,
                              objectId,
                              imageUrl: null,
                            })),
                          );
                        }
                      } catch (err) {
                        setActionError(
                          err instanceof Error
                            ? err.message
                            : "Could not remove the uploaded reference photo.",
                        );
                      }
                    }}
                    aria-label="Remove uploaded reference photo"
                    className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 font-mono text-[10px] uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${hairline} ${mutedText} hover:opacity-100`}
                  >
                    <Trash2 size={11} aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>

        {/* Fixed Lanterns-Style Editorial Footer */}
        <div className={`shrink-0 space-y-2.5 border-t px-6 pt-4 pb-5 ${hairline} ${drawerBg}`}>
          {actionError ? (
            <div
              role="alert"
              className={`flex items-start justify-between gap-2 border px-3 py-2 text-[11px] leading-snug ${
                isDark
                  ? "border-red-400/40 bg-red-950/35 text-[#FFE4E6]"
                  : "border-[#9B1C2E]/35 bg-[#9B1C2E]/10 text-[#9B1C2E]"
              }`}
            >
              <span>{actionError}</span>
              <button
                type="button"
                onClick={() => setActionError(null)}
                aria-label="Dismiss error"
                className="shrink-0 cursor-pointer opacity-80 hover:opacity-100"
              >
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          {savedFeedback ? (
            <div
              role="status"
              aria-live="polite"
              className={`flex items-center justify-between gap-2 border px-3 py-1.5 text-[11px] font-medium ${hairline}`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Check size={12} aria-hidden="true" />
                <span>{savedFeedback}</span>
              </span>
              <Link href="/designs" onClick={onClose} className="underline underline-offset-2">
                Open Design Line →
              </Link>
            </div>
          ) : null}

          <div className="flex items-center justify-between font-mono text-[11px] tracking-[0.08em] uppercase">
            <span className={mutedText}>Bespoke brief</span>
            <span className={`tabular-nums ${headingText}`}>
              {customBriefCount} {customBriefCount === 1 ? "pick" : "picks"} · {snapshots.length}{" "}
              {snapshots.length === 1 ? "view" : "views"}
            </span>
          </div>

          <button
            type="button"
            disabled={consultBusy || captureProgress.active}
            onClick={() => void handleRequestConsultation()}
            className={`flex h-[48px] w-full cursor-pointer items-center justify-center font-display text-[15px] font-semibold tracking-[0.12em] uppercase transition-colors disabled:opacity-60 ${
              isDark
                ? "bg-[#F2ECE2] text-[#1F1D24] hover:bg-[#E2D8C8]"
                : "bg-[#4A0E1E] text-[#FAF9F6] hover:bg-[#3A0A17]"
            }`}
          >
            {consultBusy
              ? captureProgress.active
                ? `Capturing views (${captureProgress.completed}/${captureProgress.total})…`
                : "Preparing room brief…"
              : `${copy.gallery.drawerCta} →`}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={saveBusy}
              onClick={() => void handleSaveToLine()}
              className={`flex min-h-[38px] cursor-pointer items-center justify-center border px-2 font-mono text-[10px] tracking-[0.08em] uppercase transition-colors disabled:opacity-60 ${secondaryBtn}`}
            >
              {saveBusy ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className={`flex min-h-[38px] cursor-pointer items-center justify-center border px-2 font-mono text-[10px] tracking-[0.08em] uppercase transition-colors ${secondaryBtn}`}
            >
              Phone
            </button>
            <WhatsAppButton
              className="flex min-h-[38px] !rounded-none px-2 !text-[10px]"
              label="WhatsApp"
            />
          </div>
        </div>
      </aside>

      {/* Full-Size Snapshot Lightbox Modal */}
      {activeLightboxSnap ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${activeLightboxSnap.label}`}
          onClick={() => setLightboxId(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgb(18_4_8_/_0.84)] p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl overflow-hidden rounded-2xl border border-[#C89B54]/45 bg-[#1E0710] text-[#FAF9F6] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#C89B54]/25 px-4 py-3">
              <div className="min-w-0">
                <p className="font-micro text-[10px] text-[#E6C78A]">
                  {categoryDisplayLabel(activeLightboxSnap.category)} · {lightboxIndex + 1} /{" "}
                  {filteredSnapshots.length}
                </p>
                <p className="truncate text-sm font-medium text-[#FAF9F6]">
                  {activeLightboxSnap.label}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleRemoveSnapshot(activeLightboxSnap.viewpointId)}
                  aria-label={`Remove ${activeLightboxSnap.label}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C89B54]/35 px-3 text-xs text-[#FAF9F6]/85 transition-colors hover:bg-[#4A0E1E] hover:text-[#FAF9F6]"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>Remove</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxId(null)}
                  aria-label="Close snapshot preview"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#C89B54]/35 text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="relative bg-black/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeLightboxSnap.dataUrl}
                alt={`${roomDisplayName} — ${activeLightboxSnap.label}`}
                className="max-h-[70dvh] w-full object-contain"
              />

              {filteredSnapshots.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous room view"
                    onClick={() => {
                      const prevIdx =
                        (lightboxIndex - 1 + filteredSnapshots.length) %
                        filteredSnapshots.length;
                      setLightboxId(filteredSnapshots[prevIdx]?.viewpointId ?? null);
                    }}
                    className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#C89B54]/45 bg-[rgb(24_6_11_/_0.75)] text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next room view"
                    onClick={() => {
                      const nextIdx = (lightboxIndex + 1) % filteredSnapshots.length;
                      setLightboxId(filteredSnapshots[nextIdx]?.viewpointId ?? null);
                    }}
                    className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#C89B54]/45 bg-[rgb(24_6_11_/_0.75)] text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {qrOpen ? (
        <div className="relative z-[60]">
          <Suspense fallback={null}>
            <QrHandoff open={qrOpen} url={shareUrl} onClose={() => setQrOpen(false)} />
          </Suspense>
        </div>
      ) : null}
    </div>
  );
}
