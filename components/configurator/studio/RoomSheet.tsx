"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  Camera,
  Check,
  ChevronRight,
  Compass,
  LayoutGrid,
  Map as MapIcon,
  Plus,
  QrCode,
  Sparkles,
  X,
} from "lucide-react";
import type { RoomPack } from "@/lib/configurator/schema";
import type { DeviceTier } from "@/lib/configurator/tier";
import {
  saveBespokeRoomBrief,
  saveFullRoomSnapshots,
  useCaptureProgress,
  useFullRoomSnapshots,
  type RoomSnapshot,
} from "@/lib/design-session";
import type { RoomId } from "@/lib/rooms/room-registry";
import type { SceneCommand } from "@/lib/scene/commands";
import { ALL_HOUSE_TYPES, getHouseTemplates } from "@/lib/scene/floorplan";
import type { HouseTypeId, SceneDocument } from "@/lib/scene/schema";
import type { SpatialWarning } from "@/lib/scene/spatial";
import { getGlobalSceneStore } from "@/lib/scene/store";
import { getStudioGlass } from "./studioGlass";

export type RoomSheetProps = {
  open: boolean;
  isDark: boolean;
  readOnly?: boolean;
  activeRoomId: RoomId;
  activeRoomPack: RoomPack;
  activeViewpointId: string;
  tier: DeviceTier;
  itemCount: number;
  sceneDoc?: SceneDocument;
  fitWarnings?: SpatialWarning[];
  onSwitchRoom: (roomId: RoomId) => void;
  onSelectHouseType?: (houseType: HouseTypeId) => void;
  onSelectRoomInPlan?: (roomId: string) => void;
  onOpenFloorPlan?: () => void;
  onSelectObject?: (objectId: string) => void;
  onSelectViewpoint: (viewpointId: string, label: string) => void;
  onCaptureFullSweep: () => Promise<void>;
  onCaptureSingleAngle: () => Promise<void>;
  onOpenDrawer: () => void;
  onOpenQr: () => void;
  onToggleLighterMode: () => void;
  onDispatch?: (cmd: SceneCommand) => void;
  onClose: () => void;
};

type ShotGroupKey = "all" | "key" | "orbit" | "overview" | "detail";

const SHOT_GROUP_TABS: ReadonlyArray<{ key: ShotGroupKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "key", label: "Key" },
  { key: "orbit", label: "360° Orbit" },
  { key: "overview", label: "Overviews" },
  { key: "detail", label: "Details" },
];

const SHOTS_PAGE_SIZE = 6;

function matchesShotGroup(snap: RoomSnapshot, group: ShotGroupKey): boolean {
  if (group === "all") return true;
  if (group === "key") return snap.category === "key" || snap.category === undefined;
  if (group === "orbit") return snap.category === "orbit";
  if (group === "overview") return snap.category === "overview";
  return snap.category === "detail" || snap.category === "custom";
}

function toValidRoomId(packId: string): RoomId {
  if (
    packId === "living-01" ||
    packId === "kitchen-01" ||
    packId === "bedroom-01" ||
    packId === "dining-01"
  ) {
    return packId;
  }
  return "living-01";
}

/**
 * Unified Room Sheet ("Room" studio action):
 * - 6 residential House Types & active Floor Plan Room Selector
 * - 2D Floor Plan launcher
 * - Gentle architectural Fit Check nudges (tap to focus object)
 * - Quick camera viewpoints + 42+ Area-Grouped Shots gallery (6 at a time)
 */
export function RoomSheet({
  open,
  isDark,
  readOnly = false,
  activeRoomId,
  activeRoomPack,
  activeViewpointId,
  tier,
  itemCount,
  sceneDoc,
  fitWarnings,
  onSwitchRoom,
  onSelectHouseType,
  onSelectRoomInPlan,
  onOpenFloorPlan,
  onSelectObject,
  onSelectViewpoint,
  onCaptureFullSweep,
  onCaptureSingleAngle,
  onOpenDrawer,
  onOpenQr,
  onToggleLighterMode,
  onDispatch,
  onClose,
}: RoomSheetProps) {
  const snapshots = useFullRoomSnapshots();
  const captureProgress = useCaptureProgress();

  const [fallbackHouseType, setFallbackHouseType] = useState<HouseTypeId>(
    sceneDoc?.houseType ?? "single-bedroom-parlour",
  );
  const [fallbackPlanRoomId, setFallbackPlanRoomId] = useState<string | null>(null);
  const [shotGroup, setShotGroup] = useState<ShotGroupKey>("all");
  const [visibleShotsCount, setVisibleShotsCount] = useState(SHOTS_PAGE_SIZE);
  const [snapBusy, setSnapBusy] = useState(false);
  const [snapJustAdded, setSnapJustAdded] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  const activeHouseType = sceneDoc?.houseType ?? fallbackHouseType;

  const planRooms = useMemo(() => {
    if (sceneDoc?.floorPlan.rooms.length) {
      return sceneDoc.floorPlan.rooms;
    }
    const tmpl = getHouseTemplates(activeHouseType)[0];
    if (!tmpl) return [];
    return tmpl.rooms.map((r) => ({
      id: r.roomId,
      label: r.label,
      kind: r.roomType,
      widthM: r.widthM,
      depthM: r.depthM,
      heightM: r.heightM,
      roomPackId: r.roomPackId,
    }));
  }, [activeHouseType, sceneDoc]);

  const currentPlanRoomId =
    sceneDoc?.floorPlan.activeRoomId ?? fallbackPlanRoomId ?? activeRoomId;

  const warnings = fitWarnings ?? [];

  const groupCounts = useMemo(() => {
    const counts: Record<ShotGroupKey, number> = {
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

  const filteredShots = useMemo(
    () => snapshots.filter((snap) => matchesShotGroup(snap, shotGroup)),
    [shotGroup, snapshots],
  );

  if (!open) return null;

  const glass = getStudioGlass(isDark);
  const visibleShots = filteredShots.slice(0, visibleShotsCount);
  const remainingShots = Math.max(0, filteredShots.length - visibleShots.length);
  const progressPct =
    captureProgress.total > 0
      ? Math.min(100, Math.round((captureProgress.completed / captureProgress.total) * 100))
      : 0;

  const handleHouseTypePick = (houseType: HouseTypeId) => {
    if (readOnly) return;
    setFallbackHouseType(houseType);
    const tmpl = getHouseTemplates(houseType)[0];
    if (tmpl) {
      setFallbackPlanRoomId(tmpl.activeRoomId);
    }
    if (onSelectHouseType) {
      onSelectHouseType(houseType);
    } else if (onDispatch) {
      onDispatch({ type: "set_house_type", houseType });
    } else {
      getGlobalSceneStore().getState().setHouseType(houseType);
      const active = tmpl?.rooms.find((r) => r.roomId === tmpl.activeRoomId) ?? tmpl?.rooms[0];
      if (active) {
        onSwitchRoom(toValidRoomId(active.roomPackId));
      }
    }
  };

  const handleRoomPick = (roomId: string, roomPackId: string) => {
    if (readOnly) return;
    setFallbackPlanRoomId(roomId);
    if (onSelectRoomInPlan) {
      onSelectRoomInPlan(roomId);
    } else if (onDispatch) {
      onDispatch({ type: "set_room_in_plan", roomId });
    } else {
      getGlobalSceneStore().getState().selectRoomInPlan(roomId);
      onSwitchRoom(toValidRoomId(roomPackId));
    }
  };

  const handleSingleAngleClick = async () => {
    if (snapBusy || captureProgress.active || tier === "T3") return;
    setSnapBusy(true);
    try {
      await onCaptureSingleAngle();
      setSnapJustAdded(true);
      setTimeout(() => setSnapJustAdded(false), 1800);
    } finally {
      setSnapBusy(false);
    }
  };

  const handleWarningTap = (warning: SpatialWarning) => {
    const objId = warning.objectIds[0];
    if (!objId) return;
    if (onSelectObject) {
      onSelectObject(objId);
    } else {
      getGlobalSceneStore().getState().selectObject(objId);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="House type, rooms, floor plan and camera shots"
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(24_4_10_/_0.42)] backdrop-blur-xs md:items-center md:p-6"
    >
      <div
        className={`glass-surface-strong fixed inset-x-2 bottom-2 flex max-h-[68dvh] flex-col overflow-hidden rounded-3xl md:static md:max-h-[min(82dvh,700px)] md:w-full md:max-w-[700px] md:rounded-3xl ${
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
          className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 pt-2 pb-3 md:px-6 md:pt-5 md:pb-4 ${glass.divider}`}
        >
          <div className="min-w-0">
            <p className={`font-micro text-[10px] ${glass.muted}`}>Architecture &amp; cameras</p>
            <h2 className={`font-display mt-0.5 truncate text-xl md:text-2xl ${glass.heading}`}>
              {sceneDoc?.room.name ?? activeRoomPack.name}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {onOpenFloorPlan ? (
              <button
                type="button"
                onClick={() => {
                  onOpenFloorPlan();
                }}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
              >
                <MapIcon size={14} aria-hidden="true" />
                <span>2D Floor Plan</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close room controls"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 md:p-6"
        >
          {/* 1. House Type */}
          <section aria-label="House type" className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>House type</p>
              <span className={`text-[11px] ${glass.muted}`}>
                {ALL_HOUSE_TYPES.find((h) => h.id === activeHouseType)?.typicalAreaSqm ?? 48} m² typical
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {ALL_HOUSE_TYPES.map((house) => {
                const active = house.id === activeHouseType;
                return (
                  <button
                    key={house.id}
                    type="button"
                    disabled={readOnly}
                    aria-pressed={active}
                    onClick={() => handleHouseTypePick(house.id)}
                    className={`flex min-h-[44px] items-center justify-between gap-1.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors disabled:opacity-50 ${
                      active
                        ? glass.activePill
                        : isDark
                          ? "border-[color-mix(in_srgb,var(--gold-400)_22%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/85 hover:bg-[var(--ivory-50)]/10"
                          : "border-[rgb(90_15_36_/_0.14)] bg-white/75 text-[#2A0C16] hover:border-[#5A0F24]/35"
                    }`}
                  >
                    <span className="truncate">{house.shortName}</span>
                    {active ? <Check size={12} aria-hidden="true" className="shrink-0" /> : null}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Room Selector inside active floor plan */}
          <section
            aria-label="Rooms in this home"
            className={`space-y-2 border-t pt-4 ${glass.divider}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Room selector</p>
              <span className={`text-[11px] ${glass.muted}`}>{planRooms.length} spaces</span>
            </div>

            <div className="no-scrollbar flex flex-wrap gap-1.5">
              {planRooms.map((room) => {
                const active =
                  room.id === currentPlanRoomId ||
                  (!sceneDoc && !fallbackPlanRoomId && room.roomPackId === activeRoomId);
                return (
                  <button
                    key={room.id}
                    type="button"
                    disabled={readOnly}
                    aria-pressed={active}
                    onClick={() => handleRoomPick(room.id, room.roomPackId)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                      active
                        ? glass.activePill
                        : `${glass.divider} ${glass.inactivePill}`
                    }`}
                  >
                    <LayoutGrid size={13} aria-hidden="true" />
                    <span>{room.label}</span>
                    <span className="text-[10px] opacity-70 tabular-nums">
                      {room.widthM.toFixed(1)}×{room.depthM.toFixed(1)}m
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Gentle Fit Check Summary */}
          <section
            aria-label="Gentle fit check"
            className={`space-y-2 border-t pt-4 ${glass.divider}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Gentle fit check</p>
              <span className={`text-[11px] ${glass.muted}`}>
                {warnings.length === 0 ? "Clear proportions" : `${warnings.length} note${warnings.length === 1 ? "" : "s"}`}
              </span>
            </div>

            {warnings.length === 0 ? (
              <div
                className={`flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-xs ${
                  isDark
                    ? "border-[color-mix(in_srgb,var(--gold-400)_25%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/85"
                    : "border-[rgb(90_15_36_/_0.12)] bg-white/75 text-[#2A0C16]"
                }`}
              >
                <Check size={14} aria-hidden="true" className="shrink-0" />
                <span>Every piece sits comfortably inside the room with clear walkways.</span>
              </div>
            ) : (
              <div className="space-y-1.5">
                {warnings.map((w, idx) => (
                  <button
                    key={`${w.code}-${w.objectIds.join("-")}-${idx}`}
                    type="button"
                    onClick={() => handleWarningTap(w)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-xs transition-colors ${
                      isDark
                        ? "border-[color-mix(in_srgb,var(--gold-400)_32%,transparent)] bg-[var(--ivory-50)]/6 text-[var(--ivory-50)] hover:bg-[var(--ivory-50)]/12"
                        : "border-[#C89B54]/45 bg-[#FAF4E8] text-[#2A0C16] hover:bg-white"
                    }`}
                  >
                    <span className="min-w-0 flex-1 leading-snug">{w.message}</span>
                    {w.objectIds.length > 0 ? (
                      <span className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium ${glass.heading}`}>
                        <span>Focus</span>
                        <ChevronRight size={13} aria-hidden="true" />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 4. Camera Viewpoints & 42+ Area-Grouped Shots */}
          <section
            aria-label="Camera angles and 42+ shots"
            className={`space-y-3 border-t pt-4 ${glass.divider}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Camera viewpoints</p>
              <div className="flex items-center gap-2.5">
                <span className={`text-[11px] tabular-nums ${glass.muted}`}>
                  {snapshots.length} captured view{snapshots.length === 1 ? "" : "s"}
                </span>
                {snapshots.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      saveBespokeRoomBrief(null);
                      void saveFullRoomSnapshots([]);
                    }}
                    className={`cursor-pointer text-[10.5px] font-medium underline underline-offset-2 transition-opacity hover:opacity-100 ${glass.muted} opacity-75`}
                  >
                    Clear
                  </button>
                ) : null}
              </div>
            </div>

            <div className="no-scrollbar flex flex-wrap gap-1.5" role="group" aria-label="Quick viewpoints">
              {activeRoomPack.viewpoints.map((vp) => {
                const active = activeViewpointId === vp.id;
                return (
                  <button
                    key={vp.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelectViewpoint(vp.id, vp.label)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                      active ? glass.activePill : `${glass.divider} ${glass.inactivePill}`
                    }`}
                  >
                    <Compass size={13} aria-hidden="true" />
                    <span>{vp.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Capture 42+ & Snap current angle */}
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={captureProgress.active || tier === "T3"}
                onClick={() => void onCaptureFullSweep()}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#C89B54]/60 bg-[#4A0E1E] px-4 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-60"
              >
                <Camera size={14} aria-hidden="true" />
                <span>
                  {captureProgress.active
                    ? `Capturing ${captureProgress.completed}/${captureProgress.total}…`
                    : snapshots.length >= 40
                      ? "Re-capture 42+ room views"
                      : "Capture 42+ room views"}
                </span>
              </button>

              <button
                type="button"
                disabled={snapBusy || captureProgress.active || tier === "T3"}
                onClick={() => void handleSingleAngleClick()}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
              >
                {snapJustAdded ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    <span>Angle captured</span>
                  </>
                ) : (
                  <>
                    <Plus size={14} aria-hidden="true" />
                    <span>{snapBusy ? "Snapping angle…" : "Snap current angle"}</span>
                  </>
                )}
              </button>
            </div>

            {/* Live Progress Bar */}
            {captureProgress.active ? (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-2xl border p-3 ${
                  isDark
                    ? "border-[#C89B54]/30 bg-black/25"
                    : "border-[#5A0F24]/15 bg-[#5A0F24]/5"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`truncate font-medium ${glass.heading}`}>
                    {captureProgress.label || "Photographing architectural angles…"}
                  </span>
                  <span className={`shrink-0 tabular-nums ${glass.muted}`}>
                    {captureProgress.completed} / {captureProgress.total}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/15">
                  <div
                    className="h-full rounded-full bg-[#C89B54] transition-[width] duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            ) : null}

            {/* Area-Grouped Shots Gallery (6 at a time) */}
            {snapshots.length > 0 ? (
              <div className="space-y-2.5 pt-1">
                <div
                  role="tablist"
                  aria-label="Area-grouped room shots"
                  className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5"
                >
                  {SHOT_GROUP_TABS.map((tab) => {
                    const active = shotGroup === tab.key;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setShotGroup(tab.key);
                          setVisibleShotsCount(SHOTS_PAGE_SIZE);
                        }}
                        className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                          active ? glass.activePill : `${glass.divider} ${glass.inactivePill}`
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className="text-[10px] opacity-75 tabular-nums">
                          {groupCounts[tab.key]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {visibleShots.length > 0 ? (
                  <>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {visibleShots.map((snap) => (
                        <button
                          key={snap.viewpointId}
                          type="button"
                          onClick={onOpenDrawer}
                          className={`group relative overflow-hidden rounded-xl border text-left ${glass.divider}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={snap.dataUrl}
                            alt={snap.label}
                            loading="lazy"
                            className="aspect-[16/10] w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                          />
                          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgb(24_6_11_/_0.82)] via-[rgb(24_6_11_/_0.35)] to-transparent px-2 py-1 text-[10px] font-medium text-[#FAF9F6]">
                            <span className="block truncate">{snap.label}</span>
                          </span>
                        </button>
                      ))}
                    </div>

                    {remainingShots > 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          setVisibleShotsCount((prev) => prev + SHOTS_PAGE_SIZE)
                        }
                        className={`flex min-h-[44px] w-full items-center justify-center rounded-full border px-4 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
                      >
                        Show {Math.min(SHOTS_PAGE_SIZE, remainingShots)} more
                      </button>
                    ) : filteredShots.length > SHOTS_PAGE_SIZE ? (
                      <button
                        type="button"
                        onClick={() => setVisibleShotsCount(SHOTS_PAGE_SIZE)}
                        className={`flex min-h-[44px] w-full items-center justify-center rounded-full border px-4 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
                      >
                        Show fewer
                      </button>
                    ) : null}
                  </>
                ) : (
                  <p className={`rounded-xl border border-dashed px-3 py-3 text-xs ${glass.divider} ${glass.muted}`}>
                    No shots in this area yet.
                  </p>
                )}
              </div>
            ) : null}
          </section>

          {/* 5. Quick Handoff & View Mode Utilities */}
          <section
            aria-label="Room utilities"
            className={`grid gap-1.5 border-t pt-4 sm:grid-cols-3 ${glass.divider}`}
          >
            <button
              type="button"
              onClick={onOpenDrawer}
              className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <span className="flex items-center gap-2 truncate">
                <Bookmark size={14} aria-hidden="true" />
                <span className="truncate">My design</span>
              </span>
              <span className={`tabular-nums text-[11px] ${glass.muted}`}>{itemCount}</span>
            </button>

            <button
              type="button"
              onClick={onOpenQr}
              className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <QrCode size={14} aria-hidden="true" />
              <span className="truncate">Continue on phone</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleLighterMode();
                onClose();
              }}
              className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span className="truncate">
                {tier === "T3" ? "3D room view" : "Lighter view"}
              </span>
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
