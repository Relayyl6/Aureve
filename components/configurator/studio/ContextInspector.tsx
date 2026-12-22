"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  ImagePlus,
  Move,
  Palette,
  RefreshCw,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { searchVaultItemsClient } from "@/lib/scene/vault-client";
import type { VaultCatalogItem } from "@/lib/scene/vault-types";
import type { RoomTarget } from "@/components/configurator/rooms/ProceduralMaterials";
import type { DesignState, RoomPack } from "@/lib/configurator/schema";
import { copy } from "@/lib/copy";
import {
  setCustomArtUrl,
  useCustomArtUrl,
} from "@/lib/design-session";
import { readAndResizeImageFile } from "@/lib/image-resize";
import {
  FINISH_SWATCHES,
  ROOM_SLOT_CATALOG,
  SURFACE_MATERIAL_OPTIONS,
  type SlotStyleOption,
  type SurfaceMaterialOption,
} from "@/lib/rooms/room-registry";
import {
  CATALOG_BY_ID,
  MATERIAL_CATALOG,
  SURFACE_MATERIALS,
  checkMaterialPlausibility,
  getCatalogAlternatives,
  getCategoryLabel,
  getMaterialsForPart,
  type CatalogPartDef,
  type MaterialFamily,
  type SurfaceId,
} from "@/lib/scene/catalog";
import { findSupportedChildIds, type SceneCommand } from "@/lib/scene/commands";
import type { SceneDocument, SceneObject } from "@/lib/scene/schema";
import type { SpatialWarning } from "@/lib/scene/spatial";
import { getGlobalSceneStore } from "@/lib/scene/store";
import { getStudioGlass } from "./studioGlass";

const SwapTypeAiComposer = dynamic(
  () =>
    import("@/components/configurator/ai/SwapTypeAiComposer").then(
      (m) => m.SwapTypeAiComposer,
    ),
  { ssr: false },
);

const ARTWORK_SLOT_IDS = new Set(["art_main", "wall_art_main", "gallery"]);

function isCustomArtSlot(roomId: string, slotId: string): boolean {
  if (ARTWORK_SLOT_IDS.has(slotId)) return true;
  return roomId === "kitchen-01" && slotId === "counter_decor";
}

function CustomArtworkSection({
  isDark,
  readOnly,
  compact = false,
  customArtOverride,
  onSetObjectArt,
}: {
  isDark: boolean;
  readOnly: boolean;
  compact?: boolean;
  customArtOverride?: string | null;
  onSetObjectArt?: (dataUrl: string | null) => void;
}) {
  const glass = getStudioGlass(isDark);
  const globalCustomArtUrl = useCustomArtUrl();
  const customArtUrl = customArtOverride !== undefined ? customArtOverride : globalCustomArtUrl;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadBusy(true);
    setUploadError(null);
    try {
      const dataUrl = await readAndResizeImageFile(file);
      setCustomArtUrl(dataUrl);
      onSetObjectArt?.(dataUrl);
    } catch {
      setUploadError("Could not process that image. Please try a JPEG or PNG file.");
    } finally {
      setUploadBusy(false);
    }
  };

  return (
    <div className={`border-t pt-3.5 ${glass.divider}`}>
      <p className={`font-micro text-[10px] ${glass.muted}`}>
        {compact ? "Custom wall art" : "Custom artwork upload"}
      </p>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        disabled={readOnly || uploadBusy}
        onChange={handleFileChange}
        aria-label="Upload your picture for the 3D frame"
        className="sr-only"
      />

      <div className="mt-2 flex items-center gap-3">
        {customArtUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={customArtUrl}
            alt="Uploaded custom artwork preview"
            className={`h-14 w-14 shrink-0 rounded-lg border object-cover ${
              isDark
                ? "border-[var(--gold-400)]/45 bg-[#2A000A]/60"
                : "border-[var(--gold-700)]/45 bg-[var(--ivory-100)]"
            }`}
          />
        ) : null}

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={readOnly || uploadBusy}
              onClick={() => fileInputRef.current?.click()}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                isDark
                  ? "border-[var(--gold-400)] bg-[var(--burgundy-700)] text-[var(--ivory-50)] hover:bg-[var(--burgundy-600)]"
                  : "border-[var(--gold-700)] bg-[#4A0E1E] text-[var(--ivory-50)] hover:bg-[#5A0F24]"
              }`}
            >
              <ImagePlus size={13} aria-hidden="true" />
              <span>
                {uploadBusy
                  ? "Loading photo…"
                  : customArtUrl
                    ? "Replace picture"
                    : "Upload your picture"}
              </span>
            </button>

            {customArtUrl && !readOnly ? (
              <button
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setCustomArtUrl(null);
                  onSetObjectArt?.(null);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
              >
                <Trash2 size={12} aria-hidden="true" />
                <span>Remove photo</span>
              </button>
            ) : null}
          </div>

          <p className={`text-[11px] leading-snug ${glass.muted}`}>
            Appears live inside the 3D frame and on your collection boards.
          </p>

          {uploadError ? (
            <p role="alert" className="text-[11px] font-medium text-[#9B1C2E]">
              {uploadError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

const CEILING_POP_TRAY_OPTION: SurfaceMaterialOption = {
  materialId: "mat_ceiling_pop_tray",
  label: "POP Tray + Cove LED",
  swatches: [
    { name: "Soft Ivory", hex: "#FAF7F2" },
    { name: "Warm White", hex: "#F4EFE6" },
    { name: "Pale Putty", hex: "#E7DFD2" },
  ],
};

function mapTargetToSceneSurfaceId(targetId: string): SurfaceId {
  if (targetId === "floor") return "floor";
  if (targetId === "ceiling") return "ceiling";
  if (targetId === "wall_feature" || targetId === "feature_wall") return "feature_wall";
  return "wall";
}

function getSurfaceOptionsForTarget(surfaceId: string, useSceneCatalog: boolean): SurfaceMaterialOption[] {
  if (useSceneCatalog) {
    const mapped = mapTargetToSceneSurfaceId(surfaceId);
    const catalogOpts = SURFACE_MATERIALS[mapped];
    const legacyList = SURFACE_MATERIAL_OPTIONS[surfaceId] ?? SURFACE_MATERIAL_OPTIONS.wall_main ?? [];
    if (catalogOpts && catalogOpts.length > 0) {
      return catalogOpts.map((item) => {
        const legacyMatch = legacyList.find((l) => l.materialId === item.id);
        const swatches =
          legacyMatch && legacyMatch.swatches.length > 0
            ? legacyMatch.swatches
            : [
                { name: item.name, hex: item.colorHex },
                { name: "Warm Ivory", hex: "#F4EEE3" },
                { name: "Natural Sand", hex: "#DDD0BC" },
              ];
        return {
          materialId: item.id,
          label: item.name,
          swatches,
        };
      });
    }
  }

  const base = SURFACE_MATERIAL_OPTIONS[surfaceId] ?? SURFACE_MATERIAL_OPTIONS.wall_main ?? [];
  if (surfaceId !== "ceiling") return base;

  const plainOption = base[0]
    ? { ...base[0], label: "Plain ceiling" }
    : {
        materialId: "mat_097",
        label: "Plain ceiling",
        swatches: [
          { name: "Soft Ivory", hex: "#FAF7F2" },
          { name: "Warm White", hex: "#F4EFE6" },
          { name: "Pale Putty", hex: "#E7DFD2" },
        ],
      };

  return [plainOption, CEILING_POP_TRAY_OPTION, ...base.slice(1)];
}

function isTrayCeilingState(state: DesignState): boolean {
  const matId = (state.surfaces.ceiling?.materialId ?? "").toLowerCase();
  return (
    matId.includes("tray") ||
    matId.includes("cove") ||
    matId.includes("coffer") ||
    matId.includes("pop") ||
    Boolean(state.slots.cove?.itemId)
  );
}

const HEX_COLOR_RE = /^#[0-9a-f]{3,8}$/i;

const ALL_KNOWN_SWATCH_NAMES = new Map<string, string>();
for (const sw of FINISH_SWATCHES) {
  ALL_KNOWN_SWATCH_NAMES.set(sw.hex.toLowerCase(), sw.name);
}
for (const options of Object.values(SURFACE_MATERIAL_OPTIONS)) {
  for (const opt of options) {
    for (const sw of opt.swatches) {
      const key = sw.hex.toLowerCase();
      if (!ALL_KNOWN_SWATCH_NAMES.has(key)) {
        ALL_KNOWN_SWATCH_NAMES.set(key, sw.name);
      }
    }
  }
}
for (const mat of MATERIAL_CATALOG) {
  const key = mat.defaultHex.toLowerCase();
  if (!ALL_KNOWN_SWATCH_NAMES.has(key)) {
    ALL_KNOWN_SWATCH_NAMES.set(key, mat.name);
  }
}

function resolveHumanSwatchLabel(
  rawValue: string | undefined,
  preferredSwatches?: ReadonlyArray<{ name: string; hex: string }>,
): string | null {
  if (!rawValue) return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (preferredSwatches) {
    const match = preferredSwatches.find((sw) => sw.hex.toLowerCase() === lower);
    if (match) return match.name;
  }
  const known = ALL_KNOWN_SWATCH_NAMES.get(lower);
  if (known) return known;
  if (HEX_COLOR_RE.test(trimmed)) {
    return "Custom tone";
  }
  return trimmed;
}

const EXPLORABLE_FAMILIES: ReadonlyArray<{ family: MaterialFamily; label: string }> = [
  { family: "boucle", label: "Bouclé" },
  { family: "velvet", label: "Velvet" },
  { family: "linen", label: "Linen" },
  { family: "leather", label: "Leather" },
  { family: "wood", label: "Timber" },
  { family: "marble", label: "Marble" },
  { family: "travertine", label: "Travertine" },
  { family: "glass", label: "Glass" },
  { family: "metal", label: "Metal" },
  { family: "ceramic", label: "Ceramic" },
];

type MovingPartAction = {
  partKind: "drawer" | "door" | "curtain" | "light" | "fan";
  label: string;
  isActive: boolean;
};

function resolveMovingPartAction(obj: SceneObject): MovingPartAction | null {
  const cat = CATALOG_BY_ID.get(obj.catalogId);
  const moving = cat?.movingPart;
  const st = obj.state ?? {};

  if (moving === "drawer" || obj.category === "bedside-table") {
    const open = Boolean(st.drawerOpen);
    return {
      partKind: "drawer",
      label: open ? "Close Drawer" : "Open Drawer",
      isActive: open,
    };
  }
  if (
    moving === "door" ||
    obj.category === "door" ||
    obj.category === "wardrobe" ||
    obj.category === "storage" ||
    obj.category === "cabinetry" ||
    obj.category === "media-unit"
  ) {
    const open = Boolean(st.doorOpen);
    return {
      partKind: "door",
      label: open ? "Close Doors" : "Open Doors",
      isActive: open,
    };
  }
  if (moving === "open_close" || obj.category === "curtain" || obj.category === "blinds") {
    const open = (st.curtainOpen ?? 0) > 0.5;
    const noun = obj.category === "blinds" ? "Blinds" : obj.category === "window" ? "Window" : "Curtains";
    return {
      partKind: "curtain",
      label: open ? `Close ${noun}` : `Open ${noun}`,
      isActive: open,
    };
  }
  if (moving === "spin" || obj.category === "fan") {
    const spinning = Boolean(st.fanSpinning);
    return {
      partKind: "fan",
      label: spinning ? "Pause Fan Spin" : "Toggle Fan Spin",
      isActive: spinning,
    };
  }
  if (
    moving === "switch" ||
    obj.category === "chandelier" ||
    obj.category === "pendant" ||
    obj.category === "flush-light" ||
    obj.category === "floor-lamp" ||
    obj.category === "table-lamp" ||
    obj.category === "wall-sconce"
  ) {
    const on = st.lightOn ?? true;
    return {
      partKind: "light",
      label: on ? "Switch Light Off" : "Switch Light On",
      isActive: on,
    };
  }
  return null;
}

type InspectorTab = "finish" | "swap" | "transform";

type ContextInspectorProps = {
  open: boolean;
  room: RoomPack;
  state: DesignState;
  selectedTarget: RoomTarget | null;
  readOnly: boolean;
  isDark: boolean;
  onClose: () => void;
  onSelectSlotItem: (slotId: string, itemId: string | null, defaultTint?: string, label?: string) => void;
  onSetSlotTint: (slotId: string, hex: string, swatchName: string) => void;
  onSetSurfaceMaterial: (
    surfaceId: string,
    materialId: string,
    hex: string | undefined,
    announcement: string,
  ) => void;
  onSwitchToOwner: () => void;
  /** v2 SceneDocument & spatial object customisation props */
  sceneDoc?: SceneDocument;
  selectedObject?: SceneObject | null;
  fitWarnings?: SpatialWarning[];
  onDispatch?: (cmd: SceneCommand) => void;
  onSelectPart?: (partId: string) => void;
};

/**
 * Floating Click-to-Decorate Context Inspector.
 * Supports full v2 SceneObject customisation (Swap Type, Per-Part Materials & Custom Colour,
 * Plausible Material checks, Move/Rotate/Resize, Interactive Moving Parts, Custom Art, Hide/Remove)
 * as well as Surfaces and backward-compatible v1 DesignState slots.
 */
export function ContextInspector({
  open,
  room,
  state,
  selectedTarget,
  readOnly,
  isDark,
  onClose,
  onSelectSlotItem,
  onSetSlotTint,
  onSetSurfaceMaterial,
  onSwitchToOwner,
  sceneDoc,
  selectedObject: selectedObjectProp,
  fitWarnings,
  onDispatch,
  onSelectPart,
}: ContextInspectorProps) {
  const glass = getStudioGlass(isDark);
  const [activeTab, setActiveTab] = useState<InspectorTab>("finish");
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [nudgeStepM, setNudgeStepM] = useState<0.01 | 0.1 | 0.25>(0.1);
  const [plausibilityNotice, setPlausibilityNotice] = useState<{
    reason: string;
    closestMaterialId: string;
    closestLabel: string;
  } | null>(null);
  const [swapSearchQuery, setSwapSearchQuery] = useState("");
  const [swapVaultItems, setSwapVaultItems] = useState<VaultCatalogItem[]>([]);
  const [swapVaultLoading, setSwapVaultLoading] = useState(false);

  const selectedObjCategory = selectedObjectProp?.category ?? null;
  const activeThemeForSwap = sceneDoc?.themeId ?? state.themeId;

  useEffect(() => {
    if (activeTab !== "swap" || !open || !selectedObjCategory) return;
    const trimmed = swapSearchQuery.trim();
    if (trimmed.length < 2) {
      setSwapVaultItems([]);
      setSwapVaultLoading(false);
      return;
    }

    const controller = new AbortController();
    setSwapVaultLoading(true);
    const timer = setTimeout(() => {
      void searchVaultItemsClient(
        {
          q: trimmed,
          themeId: activeThemeForSwap,
          category: selectedObjCategory,
          limit: 12,
        },
        controller.signal,
      )
        .then((res) => setSwapVaultItems(res.items))
        .catch(() => {
          if (!controller.signal.aborted) setSwapVaultItems([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setSwapVaultLoading(false);
        });
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeTab, activeThemeForSwap, open, selectedObjCategory, swapSearchQuery]);

  const resolvedObject = useMemo<SceneObject | null>(() => {
    if (selectedObjectProp) return selectedObjectProp;
    if (!sceneDoc || selectedTarget?.kind !== "slot") return null;
    if (sceneDoc.objects[selectedTarget.id]) {
      return sceneDoc.objects[selectedTarget.id] ?? null;
    }
    return (
      Object.values(sceneDoc.objects).find((o) => o.slotId === selectedTarget.id) ?? null
    );
  }, [sceneDoc, selectedObjectProp, selectedTarget]);

  const dispatchCmd = (cmd: SceneCommand) => {
    if (readOnly) return;
    if (onDispatch) {
      onDispatch(cmd);
    } else {
      getGlobalSceneStore().getState().dispatch(cmd);
    }
  };

  const selectedSlotMeta = useMemo(
    () =>
      selectedTarget?.kind === "slot"
        ? room.slots.find((s) => s.id === selectedTarget.id) ?? null
        : null,
    [room.slots, selectedTarget],
  );

  const selectedSlotCatalog = useMemo<SlotStyleOption[]>(() => {
    if (selectedTarget?.kind !== "slot") return [];
    const catalog = ROOM_SLOT_CATALOG[selectedTarget.id];
    if (catalog && catalog.length > 0) return catalog;
    const currentSlot = state.slots[selectedTarget.id];
    return [
      {
        itemId: currentSlot?.itemId ?? `itm_${selectedTarget.id}_default`,
        label: selectedSlotMeta?.label ?? selectedTarget.id.replace(/_/g, " "),
        description: "Bespoke studio piece tailored to this slot.",
        defaultTint: currentSlot?.variantId ?? "#EDE6DA",
      },
    ];
  }, [selectedSlotMeta, selectedTarget, state.slots]);

  const selectedSurfaceMeta = useMemo(
    () =>
      selectedTarget?.kind === "surface"
        ? room.surfaces.find((s) => s.id === selectedTarget.id) ?? null
        : null,
    [room.surfaces, selectedTarget],
  );

  const selectedSurfaceMaterials = useMemo(
    () =>
      selectedTarget?.kind === "surface"
        ? getSurfaceOptionsForTarget(selectedTarget.id, Boolean(sceneDoc))
        : [],
    [sceneDoc, selectedTarget],
  );

  if (!open || (!selectedTarget && !resolvedObject)) return null;

  // =========================================================================
  // V2 SCENE OBJECT INSPECTOR
  // =========================================================================
  if (resolvedObject) {
    const obj = resolvedObject;
    const catEntry = CATALOG_BY_ID.get(obj.catalogId);
    const catalogParts: readonly CatalogPartDef[] =
      catEntry?.parts ??
      Object.keys(obj.parts).map((pid) => ({
        id: pid,
        label: pid.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        role: "surface" as const,
        allowedFamilies: ["fabric", "wood", "stone", "metal"] as const,
        defaultMaterialId: obj.parts[pid]?.materialId ?? "mat_097",
        defaultColor: obj.parts[pid]?.tint ?? "#EDE6DA",
      }));

    const activePartDef =
      catalogParts.find((p) => p.id === selectedPartId) ?? catalogParts[0];
    const activePartId = activePartDef?.id ?? "primary";
    const activePartState = obj.parts[activePartId];
    const activeColorHex =
      activePartState?.customColor ?? activePartState?.tint ?? activePartDef?.defaultColor ?? "#EDE6DA";
    const activeSwatchName = resolveHumanSwatchLabel(activeColorHex, FINISH_SWATCHES);

    const swapAlternatives = getCatalogAlternatives(obj.category);
    const plausibleMaterials = getMaterialsForPart(obj.catalogId, activePartId);
    const movingPartAction = resolveMovingPartAction(obj);
    const objectWarnings = (fitWarnings ?? []).filter((w) => w.objectIds.includes(obj.id));
    const supportedChildCount = sceneDoc ? findSupportedChildIds(sceneDoc, obj).length : 0;

    const wCm = Math.round(obj.dimsM.w * obj.transform.scale[0] * 100);
    const dCm = Math.round(obj.dimsM.d * obj.transform.scale[2] * 100);
    const hCm = Math.round(obj.dimsM.h * obj.transform.scale[1] * 100);
    const deg = Math.round((((obj.transform.rotationY * 180) / Math.PI) % 360 + 360) % 360);

    const handlePartSelect = (partId: string) => {
      setSelectedPartId(partId);
      setPlausibilityNotice(null);
      onSelectPart?.(partId);
    };

    const handleFamilyTest = (family: MaterialFamily) => {
      if (!activePartDef) {
        dispatchCmd({
          type: "set_part_material",
          objectId: obj.id,
          partId: activePartId,
          materialIdOrFamily: family,
        });
        return;
      }
      const check = checkMaterialPlausibility(activePartDef, family);
      if (!check.plausible) {
        setPlausibilityNotice({
          reason: check.reason,
          closestMaterialId: check.closestMaterialId,
          closestLabel: check.closestLabel,
        });
        return;
      }
      setPlausibilityNotice(null);
      dispatchCmd({
        type: "set_part_material",
        objectId: obj.id,
        partId: activePartId,
        materialIdOrFamily: check.resolvedMaterialId,
      });
    };

    return (
      <aside
        aria-label={`${obj.label} inspector`}
        data-surface={isDark ? "dark" : "light"}
        data-glass-tone={isDark ? "dark" : "light"}
        data-lenis-prevent
        onWheel={(e) => e.stopPropagation()}
        style={{ touchAction: "pan-y" }}
        className={`glass-surface-strong pointer-events-auto fixed inset-x-2 bottom-2 z-40 flex max-h-[66dvh] flex-col overflow-hidden rounded-3xl md:inset-x-auto md:right-6 md:bottom-20 md:w-[392px] md:max-h-[min(70dvh,560px)] md:rounded-2xl ${
          isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
        }`}
      >
        {/* Mobile drag-handle cue */}
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <span
            className={`h-1 w-10 rounded-full ${
              isDark ? "bg-[var(--ivory-50)]/28" : "bg-[#4A0E1E]/22"
            }`}
          />
        </div>

        {/* Header */}
        <div
          className={`flex shrink-0 items-start justify-between gap-2 border-b px-4 pt-2 pb-3 md:pt-4 ${glass.divider}`}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>
                {getCategoryLabel(obj.category)}
              </p>
              <span className={`text-[10px] tabular-nums ${glass.muted}`}>
                · {wCm} × {dCm} × {hCm} cm
              </span>
            </div>
            <h2 className={`font-display mt-0.5 truncate text-xl leading-tight ${glass.heading}`}>
              {obj.label}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {activeTab !== "transform" && !readOnly ? (
              <button
                type="button"
                onClick={() => setActiveTab("transform")}
                aria-label={`Move and resize ${obj.label}`}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[11px] font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
              >
                <Move size={12} aria-hidden="true" />
                <span>Move</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Calm architectural fit note if applicable */}
        {objectWarnings.length > 0 ? (
          <div
            className={`shrink-0 border-b px-4 py-2 text-[11px] leading-snug ${glass.divider} ${
              isDark ? "bg-[var(--ivory-50)]/6 text-[var(--ivory-50)]/90" : "bg-[#FAF4E8] text-[#4A0E1E]"
            }`}
          >
            {objectWarnings[0]!.message}
          </div>
        ) : null}

        {/* Interactive Moving Part Bar + Smooth Curtain Opening Slider + 3 Section Tabs */}
        <div className={`shrink-0 space-y-2.5 border-b px-4 py-2.5 ${glass.divider}`}>
          {movingPartAction ? (
            <div className="space-y-2">
              <button
                type="button"
                disabled={readOnly}
                onClick={() =>
                  dispatchCmd({
                    type: "toggle_moving_part",
                    objectId: obj.id,
                    partKind: movingPartAction.partKind,
                  })
                }
                className={`flex min-h-[42px] w-full touch-manipulation items-center justify-between gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                  movingPartAction.isActive
                    ? glass.activePill
                    : isDark
                      ? "border-[color-mix(in_srgb,var(--gold-400)_35%,transparent)] bg-[var(--ivory-50)]/8 text-[var(--ivory-50)] hover:bg-[var(--ivory-50)]/14"
                      : "border-[#C89B54]/45 bg-[#FAF4E8] text-[#4A0E1E] hover:bg-white"
                }`}
              >
                <span>{movingPartAction.label}</span>
                <span className="text-[10px] opacity-80">
                  {movingPartAction.isActive ? "Active · 2× click in 3D" : "Tap or 2× click in 3D"}
                </span>
              </button>

              {movingPartAction.partKind === "curtain" ? (
                <label className="block px-0.5">
                  <span className="mb-1 flex items-center justify-between text-[11px] opacity-80">
                    <span>
                      {obj.category === "blinds" ? "Blinds height" : "Drape opening"}
                    </span>
                    <span className="font-mono tabular-nums">
                      {Math.round((obj.state?.curtainOpen ?? 0.35) * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    disabled={readOnly}
                    aria-label={obj.category === "blinds" ? "Adjust blinds opening" : "Adjust curtain opening"}
                    value={Math.round((obj.state?.curtainOpen ?? 0.35) * 100)}
                    onPointerDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                    style={{ touchAction: "none" }}
                    onChange={(e) =>
                      dispatchCmd({
                        type: "toggle_moving_part",
                        objectId: obj.id,
                        partKind: "curtain",
                        value: Number(e.currentTarget.value) / 100,
                      })
                    }
                    className="h-2 w-full cursor-pointer touch-none accent-[#C89B54]"
                  />
                </label>
              ) : null}
            </div>
          ) : null}

          <div
            role="tablist"
            aria-label="Object customisation sections"
            className={`grid grid-cols-3 gap-1 rounded-full border p-0.5 ${glass.divider}`}
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "finish"}
              onClick={() => setActiveTab("finish")}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors ${
                activeTab === "finish" ? glass.activePill : glass.inactivePill
              }`}
            >
              <Palette size={12} aria-hidden="true" />
              <span>Finish</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "swap"}
              onClick={() => setActiveTab("swap")}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors ${
                activeTab === "swap" ? glass.activePill : glass.inactivePill
              }`}
            >
              <RefreshCw size={12} aria-hidden="true" />
              <span>Swap Type</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "transform"}
              onClick={() => setActiveTab("transform")}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full px-2 text-[11px] font-medium transition-colors ${
                activeTab === "transform" ? glass.activePill : glass.inactivePill
              }`}
            >
              <Move size={12} aria-hidden="true" />
              <span>Move &amp; Size</span>
            </button>
          </div>
        </div>

        {/* Scrollable Inspector Body */}
        <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
          {activeTab === "finish" ? (
            <div className="mt-3.5 space-y-4">
              {/* Per-part selector tabs */}
              {catalogParts.length > 1 ? (
                <div>
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Piece part</p>
                  <div className="no-scrollbar mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5">
                    {catalogParts.map((part) => {
                      const isPartActive = part.id === activePartId;
                      return (
                        <button
                          key={part.id}
                          type="button"
                          onClick={() => handlePartSelect(part.id)}
                          className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full border px-3 text-xs font-medium transition-colors ${
                            isPartActive
                              ? glass.activePill
                              : `${glass.divider} ${glass.inactivePill}`
                          }`}
                        >
                          {part.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Finish & Colour Swatches + Custom Native Color Picker */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className={`font-micro text-[10px] ${glass.muted}`}>
                    {activePartDef?.label ?? "Finish"} colour
                  </p>
                  {activeSwatchName ? (
                    <span className={`truncate text-[11px] font-medium ${glass.heading}`}>
                      {activeSwatchName}
                    </span>
                  ) : null}
                </div>

                <div
                  role="radiogroup"
                  aria-label={`${obj.label} colour swatches`}
                  className="mt-2 grid grid-cols-8 gap-2"
                >
                  {FINISH_SWATCHES.map((sw) => {
                    const isSelected = activeColorHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.name}
                        type="button"
                        disabled={readOnly}
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={sw.name}
                        title={sw.name}
                        onClick={() =>
                          dispatchCmd({
                            type: "set_part_color",
                            objectId: obj.id,
                            partId: activePartId,
                            color: sw.hex,
                          })
                        }
                        className={`relative h-7 w-7 rounded-full border transition-transform disabled:opacity-50 ${
                          isSelected
                            ? isDark
                              ? "scale-110 border-[var(--ivory-50)] ring-2 ring-[var(--gold-300)] ring-offset-1 ring-offset-[#1C060D]"
                              : "scale-110 border-white ring-2 ring-[#4A0E1E] ring-offset-1 ring-offset-[#FAF7F2]"
                            : "border-black/25 hover:scale-105"
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}

                  {/* Native Custom Colour Picker Swatch Circle */}
                  <label
                    title="Choose custom colour"
                    className={`relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-transform hover:scale-105 ${
                      isDark ? "border-[var(--gold-400)]/60" : "border-[#5A0F24]/35"
                    }`}
                    style={{
                      background:
                        "conic-gradient(#C5A059, #5C1B2C, #232B3A, #6B7455, #9C5B42, #C5A059)",
                    }}
                  >
                    <input
                      type="color"
                      disabled={readOnly}
                      value={HEX_COLOR_RE.test(activeColorHex) ? activeColorHex : "#EDE6DA"}
                      onChange={(e) =>
                        dispatchCmd({
                          type: "set_part_color",
                          objectId: obj.id,
                          partId: activePartId,
                          color: e.target.value,
                        })
                      }
                      aria-label="Custom colour picker"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span className="sr-only">Custom colour</span>
                  </label>
                </div>
              </div>

              {/* Plausible Material Picker */}
              <div className="space-y-2">
                <p className={`font-micro text-[10px] ${glass.muted}`}>
                  Plausible materials
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {plausibleMaterials.map((mat) => {
                    const active = activePartState?.materialId === mat.id;
                    const highlightedClosest =
                      plausibilityNotice?.closestMaterialId === mat.id;
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        disabled={readOnly}
                        aria-pressed={active}
                        onClick={() => {
                          setPlausibilityNotice(null);
                          dispatchCmd({
                            type: "set_part_material",
                            objectId: obj.id,
                            partId: activePartId,
                            materialIdOrFamily: mat.id,
                          });
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors disabled:opacity-50 ${
                          active
                            ? glass.activePill
                            : highlightedClosest
                              ? "border-[#C89B54] bg-[#FAF4E8] text-[#4A0E1E] ring-1 ring-[#C89B54]"
                              : `${glass.divider} ${glass.inactivePill}`
                        }`}
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: mat.defaultHex }}
                          aria-hidden="true"
                        />
                        <span>{mat.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Material Family Explorer (shows 1 calm explanation line if physically implausible) */}
                <div className="pt-1">
                  <p className={`text-[10px] ${glass.muted}`}>Try a material family</p>
                  <div className="no-scrollbar mt-1.5 flex gap-1 overflow-x-auto pb-0.5">
                    {EXPLORABLE_FAMILIES.map((fam) => {
                      const allowed = activePartDef?.allowedFamilies.includes(fam.family) ?? true;
                      return (
                        <button
                          key={fam.family}
                          type="button"
                          disabled={readOnly}
                          onClick={() => handleFamilyTest(fam.family)}
                          className={`inline-flex min-h-[32px] shrink-0 items-center rounded-full border px-2.5 text-[11px] transition-colors ${
                            allowed
                              ? `${glass.divider} ${glass.inactivePill}`
                              : isDark
                                ? "border-white/10 text-white/55 hover:border-white/25"
                                : "border-black/10 text-[#2A0C16]/55 hover:border-black/25"
                          }`}
                        >
                          {fam.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {plausibilityNotice ? (
                  <div
                    role="status"
                    className={`space-y-2 rounded-xl border p-2.5 text-xs ${
                      isDark
                        ? "border-[#C89B54]/40 bg-black/25 text-[var(--ivory-50)]"
                        : "border-[#C89B54]/55 bg-[#FAF4E8] text-[#2A0C16]"
                    }`}
                  >
                    <p className="leading-snug">{plausibilityNotice.reason}</p>
                    <button
                      type="button"
                      onClick={() => {
                        dispatchCmd({
                          type: "set_part_material",
                          objectId: obj.id,
                          partId: activePartId,
                          materialIdOrFamily: plausibilityNotice.closestMaterialId,
                        });
                        setPlausibilityNotice(null);
                      }}
                      className="inline-flex min-h-[34px] items-center rounded-full bg-[#4A0E1E] px-3 text-[11px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428]"
                    >
                      Use {plausibilityNotice.closestLabel}
                    </button>
                  </div>
                ) : null}
              </div>

              {/* Custom Artwork Upload for artwork objects */}
              {catEntry?.supportsCustomArt || obj.category === "artwork" ? (
                <CustomArtworkSection
                  isDark={isDark}
                  readOnly={readOnly}
                  customArtOverride={obj.customArtUrl ?? null}
                  onSetObjectArt={(imageUrl) =>
                    dispatchCmd({
                      type: "set_custom_art",
                      objectId: obj.id,
                      imageUrl,
                    })
                  }
                />
              ) : null}
            </div>
          ) : activeTab === "swap" ? (
            <div className="mt-3.5 space-y-2.5">
              <p className={`font-micro text-[10px] ${glass.muted}`}>
                Swap silhouette in place (keeps compatible colours)
              </p>

              <input
                type="search"
                value={swapSearchQuery}
                onChange={(e) => setSwapSearchQuery(e.target.value)}
                placeholder={`Search ${getCategoryLabel(obj.category).toLowerCase()} archive silhouettes...`}
                aria-label="Search swap silhouettes"
                className={`min-h-[38px] w-full appearance-none rounded-full border px-3.5 text-xs outline-none ring-0 transition-colors focus:outline-none focus:ring-0 ${
                  isDark
                    ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-black/25 text-[var(--ivory-50)] placeholder:text-[var(--ivory-50)]/45 focus:border-[var(--gold-400)]"
                    : "border-[rgb(90_15_36_/_0.16)] bg-white/80 text-[#2A0C16] placeholder:text-[#2A0C16]/45 focus:border-[#5A0F24]"
                }`}
              />

              {swapVaultLoading ? (
                <p className={`text-[11px] ${glass.muted}`}>
                  Searching archive silhouettes...
                </p>
              ) : null}

              {swapVaultItems.length > 0 ? (
                <div className="grid gap-2">
                  {swapVaultItems.map((vaultAlt) => (
                    <button
                      key={vaultAlt.id}
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        dispatchCmd({
                          type: "replace_object",
                          objectId: obj.id,
                          newCatalogId: vaultAlt.id,
                          preserveMaterials: false,
                          label: vaultAlt.name,
                          parametricSpec: vaultAlt.parametricSpec,
                        })
                      }
                      className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-50 ${
                        isDark
                          ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-[var(--ivory-50)]/8 hover:border-[var(--gold-400)]/55"
                          : "border-[rgb(90_15_36_/_0.16)] bg-[#FCF8F0] hover:border-[#5A0F24]/35"
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                            style={{ backgroundColor: vaultAlt.previewHex }}
                            aria-hidden="true"
                          />
                          <span className={`truncate text-xs font-medium ${glass.heading}`}>
                            {vaultAlt.name}
                          </span>
                        </div>
                        <p className={`line-clamp-2 text-[11px] leading-snug ${glass.muted}`}>
                          {vaultAlt.shortDesc}
                        </p>
                        <p className={`text-[10px] tabular-nums ${glass.muted}`}>
                          {Math.round(vaultAlt.dimsM.w * 100)} × {Math.round(vaultAlt.dimsM.d * 100)} cm · {vaultAlt.themeLabel}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              ) : null}

              {swapAlternatives.length === 0 && swapVaultItems.length === 0 ? (
                <p className={`text-xs ${glass.muted}`}>
                  No alternative silhouettes available for this piece yet.
                </p>
              ) : (
                <div className="grid gap-2">
                  {swapAlternatives.map((alt) => {
                    const isCurrent = alt.id === obj.catalogId;
                    return (
                      <button
                        key={alt.id}
                        type="button"
                        disabled={readOnly}
                        aria-pressed={isCurrent}
                        onClick={() =>
                          dispatchCmd({
                            type: "replace_object",
                            objectId: obj.id,
                            newCatalogId: alt.id,
                            preserveMaterials: true,
                          })
                        }
                        className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-50 ${
                          isCurrent
                            ? isDark
                              ? "border-[var(--gold-400)] bg-[var(--burgundy-800)]/70"
                              : "border-[var(--gold-700)] bg-[var(--ivory-100)]"
                            : isDark
                              ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 hover:border-[var(--gold-400)]/45"
                              : "border-[rgb(90_15_36_/_0.14)] bg-white/70 hover:border-[#5A0F24]/35"
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                              style={{ backgroundColor: alt.previewHex }}
                              aria-hidden="true"
                            />
                            <span className={`truncate text-xs font-medium ${glass.heading}`}>
                              {alt.name}
                            </span>
                          </div>
                          <p className={`line-clamp-2 text-[11px] leading-snug ${glass.muted}`}>
                            {alt.shortDesc}
                          </p>
                          <p className={`text-[10px] tabular-nums ${glass.muted}`}>
                            {Math.round(alt.dimsM.w * 100)} × {Math.round(alt.dimsM.d * 100)} cm
                          </p>
                        </div>

                        {isCurrent ? (
                          <Check
                            size={14}
                            aria-hidden="true"
                            className={`mt-0.5 shrink-0 ${glass.heading}`}
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Custom AI Swap Prompt + Photo Upload / Image URL / Voice (above Hide / Remove) */}
              <SwapTypeAiComposer obj={obj} isDark={isDark} readOnly={readOnly} />
            </div>
          ) : (
            /* Move, Rotate & Resize */
            <div className="mt-3.5 space-y-4">
              <div
                className={`space-y-1 rounded-xl border px-3 py-2 text-xs ${glass.divider} ${glass.muted}`}
              >
                <p>Use precision controls below or Arrow keys (Shift = 1 cm · R = rotate).</p>
                {supportedChildCount > 0 ? (
                  <p className={`font-medium ${glass.heading}`}>
                    Carrying {supportedChildCount}{" "}
                    {supportedChildCount === 1 ? "item" : "items"} on top — moves &amp; rotates
                    together.
                  </p>
                ) : null}
              </div>

              {/* Fine Position Nudges */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Move position</p>
                  <div
                    role="group"
                    aria-label="Nudge step size"
                    className={`inline-flex rounded-full border p-0.5 ${glass.divider}`}
                  >
                    <button
                      type="button"
                      aria-pressed={nudgeStepM === 0.01}
                      onClick={() => setNudgeStepM(0.01)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                        nudgeStepM === 0.01 ? glass.activePill : glass.inactivePill
                      }`}
                    >
                      1 cm
                    </button>
                    <button
                      type="button"
                      aria-pressed={nudgeStepM === 0.1}
                      onClick={() => setNudgeStepM(0.1)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                        nudgeStepM === 0.1 ? glass.activePill : glass.inactivePill
                      }`}
                    >
                      10 cm
                    </button>
                    <button
                      type="button"
                      aria-pressed={nudgeStepM === 0.25}
                      onClick={() => setNudgeStepM(0.25)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${
                        nudgeStepM === 0.25 ? glass.activePill : glass.inactivePill
                      }`}
                    >
                      25 cm
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "move_object",
                        objectId: obj.id,
                        delta: [-nudgeStepM, 0, 0],
                        snap: false,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <ArrowLeft size={13} aria-hidden="true" />
                    <span>Left</span>
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "move_object",
                        objectId: obj.id,
                        delta: [nudgeStepM, 0, 0],
                        snap: false,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <span>Right</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "move_object",
                        objectId: obj.id,
                        delta: [0, 0, -nudgeStepM],
                        snap: false,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <ArrowUp size={13} aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "move_object",
                        objectId: obj.id,
                        delta: [0, 0, nudgeStepM],
                        snap: false,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <ArrowDown size={13} aria-hidden="true" />
                    <span>Forward</span>
                  </button>
                  {obj.anchor === "wall" || obj.anchor === "window" || obj.anchor === "tabletop" ? (
                    <>
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() =>
                          dispatchCmd({
                            type: "move_object",
                            objectId: obj.id,
                            delta: [0, nudgeStepM, 0],
                            snap: false,
                          })
                        }
                        className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                      >
                        <ArrowUp size={13} aria-hidden="true" />
                        <span>Higher</span>
                      </button>
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() =>
                          dispatchCmd({
                            type: "move_object",
                            objectId: obj.id,
                            delta: [0, -nudgeStepM, 0],
                            snap: false,
                          })
                        }
                        className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                      >
                        <ArrowDown size={13} aria-hidden="true" />
                        <span>Lower</span>
                      </button>
                    </>
                  ) : null}
                </div>
              </div>

              {/* Rotation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Rotate</p>
                  <span className={`text-xs font-medium tabular-nums ${glass.heading}`}>
                    {deg}°
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "rotate_object",
                        objectId: obj.id,
                        deltaRad: (-15 * Math.PI) / 180,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    <span>-15°</span>
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "rotate_object",
                        objectId: obj.id,
                        deltaRad: (15 * Math.PI) / 180,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <RotateCw size={13} aria-hidden="true" />
                    <span>+15°</span>
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "rotate_object",
                        objectId: obj.id,
                        deltaRad: Math.PI / 2,
                      })
                    }
                    className={`flex min-h-[40px] items-center justify-center gap-1 rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    <span>90° turn</span>
                  </button>
                </div>
              </div>

              {/* Width & Scale */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Width &amp; scale</p>
                  <span className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${glass.heading}`}>
                    <SlidersHorizontal size={11} aria-hidden="true" />
                    <span>Width: {wCm} cm</span>
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "resize_object",
                        objectId: obj.id,
                        scaleMultiplier: [0.9, 0.9, 0.9],
                      })
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    -10%
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "resize_object",
                        objectId: obj.id,
                        scaleMultiplier: [1.1, 1.1, 1.1],
                      })
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    +10%
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "resize_object",
                        objectId: obj.id,
                        targetDimsM: { w: Math.max(0.25, (wCm - 5) / 100) },
                      })
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    -5 cm
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      dispatchCmd({
                        type: "resize_object",
                        objectId: obj.id,
                        targetDimsM: { w: (wCm + 5) / 100 },
                      })
                    }
                    className={`min-h-[40px] rounded-xl border text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    +5 cm
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Hide / Restore & Remove Footer */}
          {!readOnly ? (
            <div className={`mt-4 flex items-center justify-between gap-2 border-t pt-3 ${glass.divider}`}>
              <button
                type="button"
                onClick={() =>
                  dispatchCmd({
                    type: "toggle_visibility",
                    objectId: obj.id,
                    visible: !obj.visible,
                  })
                }
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
              >
                {obj.visible ? (
                  <>
                    <EyeOff size={13} aria-hidden="true" />
                    <span>Hide</span>
                  </>
                ) : (
                  <>
                    <Eye size={13} aria-hidden="true" />
                    <span>Restore</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  dispatchCmd({ type: "remove_object", objectId: obj.id });
                  onClose();
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
              >
                <Trash2 size={13} aria-hidden="true" />
                <span>Remove</span>
              </button>
            </div>
          ) : null}
        </div>
      </aside>
    );
  }

  // =========================================================================
  // LEGACY SLOT + SURFACE INSPECTOR (v1 compatible + v2 Surface Materials)
  // =========================================================================
  if (!selectedTarget) return null;

  const isSlot = selectedTarget.kind === "slot";
  const slotState = isSlot ? state.slots[selectedTarget.id] : undefined;
  const v2SurfaceKey = !isSlot ? mapTargetToSceneSurfaceId(selectedTarget.id) : undefined;
  const surfaceState:
    | { materialId: string; tint?: string; customColor?: string }
    | undefined = !isSlot
    ? (sceneDoc?.room.surfaces[selectedTarget.id] ??
      (v2SurfaceKey ? sceneDoc?.room.surfaces[v2SurfaceKey] : undefined) ??
      state.surfaces[selectedTarget.id])
    : undefined;

  const title = isSlot
    ? selectedSlotMeta?.label ?? selectedTarget.id
    : selectedSurfaceMeta?.label ?? selectedTarget.id;

  const activeSurfaceMaterial = (() => {
    if (isSlot || selectedSurfaceMaterials.length === 0) return null;
    if (selectedTarget.id === "ceiling" && !sceneDoc) {
      const matId = surfaceState?.materialId;
      if (matId === "mat_ceiling_limewash" || matId === "mat_ceiling_timber") {
        return selectedSurfaceMaterials.find((m) => m.materialId === matId) ?? selectedSurfaceMaterials[0]!;
      }
      if (isTrayCeilingState(state)) {
        return CEILING_POP_TRAY_OPTION;
      }
      return selectedSurfaceMaterials[0]!;
    }
    return (
      selectedSurfaceMaterials.find((m) => m.materialId === surfaceState?.materialId) ??
      selectedSurfaceMaterials[0] ??
      null
    );
  })();

  const isLockedInRenter =
    !isSlot &&
    (sceneDoc?.mode ?? state.mode) === "renter" &&
    selectedSurfaceMeta?.reversibility === "permanent";

  const activeSlotSwatchName = resolveHumanSwatchLabel(slotState?.variantId, FINISH_SWATCHES);
  const currentSurfaceHex: string | undefined =
    surfaceState?.customColor ?? surfaceState?.tint;

  const activeSurfaceSwatchName = activeSurfaceMaterial
    ? resolveHumanSwatchLabel(currentSurfaceHex, activeSurfaceMaterial.swatches)
    : null;

  const applySurfaceChange = (materialId: string, hex: string | undefined, announcement: string) => {
    if (onDispatch) {
      onDispatch({
        type: "set_surface_material",
        surfaceId: selectedTarget.id,
        materialId,
        tint: hex,
      });
    }
    onSetSurfaceMaterial(selectedTarget.id, materialId, hex, announcement);
  };

  return (
    <aside
      aria-label={`${title} customiser`}
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      className={`glass-surface-strong pointer-events-auto fixed inset-x-2 bottom-2 z-40 flex max-h-[60dvh] flex-col overflow-hidden rounded-3xl md:inset-x-auto md:right-6 md:bottom-20 md:w-[368px] md:max-h-[min(64dvh,500px)] md:rounded-2xl ${
        isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
      }`}
    >
      <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
        <span
          className={`h-1 w-10 rounded-full ${
            isDark ? "bg-[var(--ivory-50)]/28" : "bg-[#4A0E1E]/22"
          }`}
        />
      </div>

      <div
        className={`flex shrink-0 items-start justify-between gap-2 border-b px-4 pt-2 pb-3 md:pt-4 ${glass.divider}`}
      >
        <div className="min-w-0">
          <p className={`font-micro text-[10px] ${glass.muted}`}>
            {isSlot ? "Furniture piece" : "Room surface"}
          </p>
          <h2 className={`font-display mt-0.5 truncate text-xl leading-tight ${glass.heading}`}>
            {title}
          </h2>
          {!isSlot &&
          (sceneDoc?.mode ?? state.mode) === "renter" &&
          selectedSurfaceMeta?.reversibility === "landlord-approval" ? (
            <p className={`mt-1 text-[11px] ${glass.muted}`}>{copy.viz.landlordTag}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4">
        {isSlot ? (
          <div className="mt-3.5 space-y-4">
            <div>
              <p className={`font-micro text-[10px] ${glass.muted}`}>Style</p>
              <div
                className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1.5"
                role="group"
                aria-label={`${title} styles`}
              >
                {selectedSlotCatalog.map((option) => {
                  const isActive = slotState?.itemId === option.itemId;
                  return (
                    <button
                      key={option.itemId}
                      type="button"
                      disabled={readOnly}
                      aria-pressed={isActive}
                      onClick={() =>
                        onSelectSlotItem(
                          selectedTarget.id,
                          option.itemId,
                          option.defaultTint,
                          option.label,
                        )
                      }
                      className={`flex w-[148px] shrink-0 flex-col justify-between rounded-xl border p-2.5 text-left transition-colors disabled:opacity-50 ${
                        isActive
                          ? isDark
                            ? "border-[var(--gold-400)] bg-[var(--burgundy-800)]/70"
                            : "border-[var(--gold-700)] bg-[var(--ivory-100)]"
                          : isDark
                            ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 hover:border-[var(--gold-400)]/50"
                            : "border-[rgb(90_15_36_/_0.14)] bg-white/65 hover:border-[#5A0F24]/40 hover:bg-white/95"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="h-4 w-4 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: option.defaultTint }}
                          aria-hidden="true"
                        />
                        {isActive ? (
                          <Check
                            size={13}
                            aria-hidden="true"
                            className={isDark ? "text-[var(--gold-300)]" : "text-[#5A0F24]"}
                          />
                        ) : null}
                      </div>
                      <span className={`mt-2 block text-xs font-medium leading-snug ${glass.heading}`}>
                        {option.label}
                      </span>
                      <span className={`mt-0.5 line-clamp-2 block text-[10px] leading-snug ${glass.muted}`}>
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {slotState?.itemId !== null ? (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Finish &amp; colour</p>
                  {activeSlotSwatchName ? (
                    <span className={`truncate text-[11px] font-medium ${glass.heading}`}>
                      {activeSlotSwatchName}
                    </span>
                  ) : null}
                </div>
                <div
                  role="radiogroup"
                  aria-label={`${title} finish and colour swatches`}
                  className="mt-2 grid grid-cols-8 gap-2"
                >
                  {FINISH_SWATCHES.map((sw) => {
                    const isSelected =
                      slotState?.variantId?.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.name}
                        type="button"
                        disabled={readOnly}
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={sw.name}
                        title={sw.name}
                        onClick={() => onSetSlotTint(selectedTarget.id, sw.hex, sw.name)}
                        className={`relative h-7 w-7 rounded-full border transition-transform disabled:opacity-50 ${
                          isSelected
                            ? isDark
                              ? "scale-110 border-[var(--ivory-50)] ring-2 ring-[var(--gold-300)] ring-offset-1 ring-offset-[#1C060D]"
                              : "scale-110 border-white ring-2 ring-[#4A0E1E] ring-offset-1 ring-offset-[#FAF7F2]"
                            : "border-black/25 hover:scale-105"
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    );
                  })}

                  <label
                    title="Choose custom colour"
                    className={`relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-transform hover:scale-105 ${
                      isDark ? "border-[var(--gold-400)]/60" : "border-[#5A0F24]/35"
                    }`}
                    style={{
                      background:
                        "conic-gradient(#C5A059, #5C1B2C, #232B3A, #6B7455, #9C5B42, #C5A059)",
                    }}
                  >
                    <input
                      type="color"
                      disabled={readOnly}
                      value={
                        slotState?.variantId && HEX_COLOR_RE.test(slotState.variantId)
                          ? slotState.variantId
                          : "#EDE6DA"
                      }
                      onChange={(e) =>
                        onSetSlotTint(selectedTarget.id, e.target.value, "Custom tone")
                      }
                      aria-label="Custom colour picker"
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                    <span className="sr-only">Custom colour</span>
                  </label>
                </div>
              </div>
            ) : null}

            {isCustomArtSlot(room.id, selectedTarget.id) ? (
              <CustomArtworkSection isDark={isDark} readOnly={readOnly} />
            ) : null}

            {!readOnly ? (
              <div className={`flex items-center justify-between gap-2 border-t pt-3 ${glass.divider}`}>
                {slotState?.itemId === null ? (
                  <button
                    type="button"
                    onClick={() => {
                      const fallback = selectedSlotCatalog[0];
                      onSelectSlotItem(
                        selectedTarget.id,
                        fallback?.itemId ?? "default",
                        fallback?.defaultTint,
                        fallback?.label,
                      );
                    }}
                    className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                      isDark
                        ? "border-[var(--gold-400)] bg-[var(--burgundy-700)] text-[var(--ivory-50)]"
                        : "border-[var(--gold-700)] bg-[var(--ivory-100)] text-[#5A0F24] hover:bg-white"
                    }`}
                  >
                    <Eye size={13} aria-hidden="true" />
                    <span>Restore piece</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectSlotItem(selectedTarget.id, null)}
                    className={`inline-flex min-h-[36px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
                  >
                    <EyeOff size={13} aria-hidden="true" />
                    <span>Hide piece</span>
                  </button>
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-3.5 space-y-4">
            {isLockedInRenter ? (
              <div
                className={`space-y-3 rounded-xl border p-3.5 text-xs ${glass.divider} ${
                  isDark ? "bg-[var(--ivory-50)]/5" : "bg-white/60"
                }`}
              >
                <p className={glass.muted}>{copy.viz.permanentHidden}</p>
                <button
                  type="button"
                  onClick={onSwitchToOwner}
                  className="min-h-[36px] rounded-full bg-[#4A0E1E] px-4 text-xs font-medium text-[var(--ivory-50)] transition-colors hover:bg-[#5A0F24]"
                >
                  Switch to Owner mode
                </button>
              </div>
            ) : (
              <>
                <div>
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Material finish</p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {selectedSurfaceMaterials.map((mat) => {
                      const isActive = activeSurfaceMaterial?.materialId === mat.materialId;
                      return (
                        <button
                          key={mat.materialId}
                          type="button"
                          disabled={readOnly}
                          aria-pressed={isActive}
                          onClick={() => {
                            const keepTint =
                              currentSurfaceHex &&
                              mat.swatches.some(
                                (s) => s.hex.toLowerCase() === currentSurfaceHex.toLowerCase(),
                              )
                                ? currentSurfaceHex
                                : mat.swatches[0]?.hex;
                            applySurfaceChange(
                              mat.materialId,
                              keepTint,
                              `${title} changed to ${mat.label}`,
                            );
                          }}
                          className={`min-h-[38px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors disabled:opacity-50 ${
                            isActive
                              ? isDark
                                ? "border-[var(--gold-400)] bg-[var(--burgundy-700)] text-[var(--ivory-50)]"
                                : "border-[var(--gold-700)] bg-[#4A0E1E] text-[var(--ivory-50)]"
                              : isDark
                                ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/85 hover:border-[var(--gold-400)]/50"
                                : "border-[rgb(90_15_36_/_0.14)] bg-white/65 text-[#2A0C16] hover:border-[#5A0F24]/40 hover:bg-white/95"
                          }`}
                        >
                          {mat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {activeSurfaceMaterial ? (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`font-micro text-[10px] ${glass.muted}`}>
                        {activeSurfaceMaterial.label} tones
                      </p>
                      <div className="flex items-center gap-2">
                        {activeSurfaceSwatchName ? (
                          <span className={`truncate text-[11px] font-medium ${glass.heading}`}>
                            {activeSurfaceSwatchName}
                          </span>
                        ) : null}
                        <label
                          title="Choose custom colour"
                          className={`relative flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border ${
                            isDark ? "border-[var(--gold-400)]/60" : "border-[#5A0F24]/35"
                          }`}
                          style={{
                            background:
                              "conic-gradient(#C5A059, #5C1B2C, #232B3A, #6B7455, #9C5B42, #C5A059)",
                          }}
                        >
                          <input
                            type="color"
                            disabled={readOnly}
                            value={
                              currentSurfaceHex && HEX_COLOR_RE.test(currentSurfaceHex)
                                ? currentSurfaceHex
                                : activeSurfaceMaterial.swatches[0]?.hex ?? "#F4EEE3"
                            }
                            onChange={(e) =>
                              applySurfaceChange(
                                activeSurfaceMaterial.materialId,
                                e.target.value,
                                `${title} changed to custom tone`,
                              )
                            }
                            aria-label="Custom surface colour picker"
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                          <span className="sr-only">Custom colour</span>
                        </label>
                      </div>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label={`${title} colour swatches`}
                      className="mt-2 grid gap-1.5"
                    >
                      {activeSurfaceMaterial.swatches.map((sw) => {
                        const isSelected =
                          currentSurfaceHex?.toLowerCase() === sw.hex.toLowerCase();
                        return (
                          <button
                            key={sw.name}
                            type="button"
                            disabled={readOnly}
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() =>
                              applySurfaceChange(
                                activeSurfaceMaterial.materialId,
                                sw.hex,
                                `${title} changed to ${sw.name}`,
                              )
                            }
                            className={`flex min-h-[38px] items-center gap-2.5 rounded-full border px-2.5 py-1.5 text-left text-xs transition-colors disabled:opacity-50 ${
                              isSelected
                                ? isDark
                                  ? "border-[var(--gold-400)] bg-[var(--burgundy-800)]/75 text-[var(--ivory-50)]"
                                  : "border-[var(--gold-700)] bg-[var(--ivory-100)] font-medium text-[#5A0F24]"
                                : isDark
                                  ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/90 hover:border-[var(--gold-400)]/50"
                                  : "border-[rgb(90_15_36_/_0.14)] bg-white/70 text-[#2A0C16] hover:border-[#5A0F24]/35 hover:bg-white/95"
                            }`}
                          >
                            <span
                              className={`h-5 w-5 shrink-0 rounded-full border ${
                                isSelected
                                  ? isDark
                                    ? "border-white ring-2 ring-[var(--gold-300)]"
                                    : "border-white ring-2 ring-[#4A0E1E]"
                                  : "border-black/20"
                              }`}
                              style={{ backgroundColor: sw.hex }}
                              aria-hidden="true"
                            />
                            <span className="min-w-0 flex-1 truncate">{sw.name}</span>
                            {isSelected ? <Check size={13} aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {(selectedTarget.id === "wall_feature" ||
                  selectedTarget.id === "feature_wall") ? (
                  <CustomArtworkSection isDark={isDark} readOnly={readOnly} compact />
                ) : null}
              </>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
