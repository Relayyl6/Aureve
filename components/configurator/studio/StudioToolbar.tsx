"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Home,
  Lamp,
  LayoutGrid,
  Moon,
  Palette,
  PanelRightOpen,
  Plus,
  Redo2,
  Sparkles,
  Sun,
  Sunrise,
  Undo2,
  X,
} from "lucide-react";
import type { DesignState, LightingPreset, RoomPack, ThemePack } from "@/lib/configurator/schema";
import { LIVING_01_LIGHTING_PRESETS, type LightGroupId } from "@/lib/configurator/lighting";
import type { DeviceTier } from "@/lib/configurator/tier";
import { copy } from "@/lib/copy";
import {
  CUSTOMER_PREFERENCE_OPTIONS,
  setDesignBriefNotes,
  toggleCustomerPreference,
  useCaptureProgress,
  useCustomerPreferences,
  useDesignBriefNotes,
  useFullRoomSnapshots,
} from "@/lib/design-session";
import type { RoomId } from "@/lib/rooms/room-registry";
import type { SceneCommand } from "@/lib/scene/commands";
import { ALL_HOUSE_TYPES } from "@/lib/scene/floorplan";
import type { HouseTypeId, SceneDocument } from "@/lib/scene/schema";
import type { SpatialWarning } from "@/lib/scene/spatial";
import { AddObjectSheet } from "./AddObjectSheet";
import { RoomSheet } from "./RoomSheet";
import { StyleSheet } from "./StyleSheet";
import { getStudioGlass } from "./studioGlass";

export type ActiveStudioPanel =
  | null
  | "inspector"
  | "add"
  | "style"
  | "room"
  | "ai"
  | "floorplan"
  | "drawer"
  | "qr"
  | "capture"
  | "switcher"
  | "themes"
  | "items"
  | "lighting";

const LIGHTING_PRESETS: ReadonlyArray<{
  id: LightingPreset;
  icon: typeof Sun;
}> = [
  { id: "daylight", icon: Sun },
  { id: "golden", icon: Sunrise },
  { id: "evening", icon: Lamp },
  { id: "night", icon: Moon },
];

const LIGHT_GROUPS: ReadonlyArray<{ id: LightGroupId; label: string; hint: string }> = [
  { id: "daylight", label: "Daylight", hint: "Window sun & bounce" },
  { id: "ceiling", label: "Ceiling", hint: "Pendant & cove wash" },
  { id: "lamps", label: "Lamps", hint: "Floor & table glow" },
];

function isLightGroupOn(lighting: DesignState["lighting"], groupId: LightGroupId): boolean {
  const override = lighting.groups?.[groupId];
  if (override) {
    return override.on && override.level > 0.01;
  }
  return LIVING_01_LIGHTING_PRESETS[lighting.preset][groupId].intensity > 0.01;
}

type StudioToolbarProps = {
  activeRoomId: RoomId;
  activeRoomPack: RoomPack;
  activeTheme: ThemePack;
  state: DesignState;
  pastCount: number;
  futureCount: number;
  itemCount: number;
  tier: DeviceTier;
  readOnly: boolean;
  isDark: boolean;
  activePanel: ActiveStudioPanel;
  onSetActivePanel: (next: ActiveStudioPanel) => void;
  onSwitchRoom: (roomId: RoomId) => void;
  onUndo: () => void;
  onRedo: () => void;
  onSelectLightingPreset: (preset: LightingPreset) => void;
  onToggleLightGroup: (groupId: LightGroupId) => void;
  onChangeMode: (mode: "owner" | "renter") => void;
  onResetRoom: () => void;
  onToggleLighterMode: () => void;
  onSaveDesign: () => void;
  onCaptureFullSweep: () => Promise<void>;
  onCaptureSingleAngle: () => Promise<void>;
  onSendToConsultant: () => Promise<void>;
  onSelectViewpoint: (viewpointId: string, label: string) => void;
  /** Optional v2 SceneDocument & Studio wiring props */
  sceneDoc?: SceneDocument;
  fitWarnings?: SpatialWarning[];
  onDispatch?: (cmd: SceneCommand) => void;
  onSelectHouseType?: (houseType: HouseTypeId) => void;
  onSelectRoomInPlan?: (roomId: string) => void;
  onOpenFloorPlan?: () => void;
  onSelectObject?: (objectId: string) => void;
  onSelectTheme?: (themeId: string) => void;
  onOpenAi?: () => void;
  onOpenSpaceSwitcher?: () => void;
  managedSheetsExternally?: boolean;
};

/**
 * Floating 4-Action Reflective-Glass Studio Chrome:
 * - Top bar: Active House Type + Room Name pill
 * - Always-handy Undo & Redo pills + 4 clear labeled actions (Add, Style, Room, Ask AI)
 * - Compact Viewpoints dock cleanly above the mobile action bar on mobile / bottom-center on desktop
 */
export function StudioToolbar({
  activeRoomId,
  activeRoomPack,
  activeTheme,
  state,
  pastCount,
  futureCount,
  itemCount,
  tier,
  readOnly,
  isDark,
  activePanel,
  onSetActivePanel,
  onSwitchRoom,
  onUndo,
  onRedo,
  onSelectLightingPreset,
  onToggleLightGroup,
  onChangeMode,
  onResetRoom,
  onToggleLighterMode,
  onSaveDesign,
  onCaptureFullSweep,
  onCaptureSingleAngle,
  onSendToConsultant,
  onSelectViewpoint,
  sceneDoc,
  fitWarnings,
  onDispatch,
  onSelectHouseType,
  onSelectRoomInPlan,
  onOpenFloorPlan,
  onSelectObject,
  onSelectTheme,
  onOpenAi,
  onOpenSpaceSwitcher,
  managedSheetsExternally = false,
}: StudioToolbarProps) {
  const desktopClusterRef = useRef<HTMLDivElement>(null);
  const mobileRailRef = useRef<HTMLDivElement>(null);
  const floatingPanelRef = useRef<HTMLDivElement>(null);
  const glass = getStudioGlass(isDark);

  const snapshots = useFullRoomSnapshots();
  const captureProgress = useCaptureProgress();
  const preferences = useCustomerPreferences();
  const briefNotes = useDesignBriefNotes();

  const [snapBusy, setSnapBusy] = useState(false);
  const [snapJustAdded, setSnapJustAdded] = useState(false);
  const [sendBusy, setSendBusy] = useState(false);

  const isLegacyPopoverOpen =
    activePanel === "lighting" || (!managedSheetsExternally && activePanel === "capture");

  useEffect(() => {
    if (!isLegacyPopoverOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        floatingPanelRef.current?.contains(target) ||
        desktopClusterRef.current?.contains(target) ||
        mobileRailRef.current?.contains(target)
      ) {
        return;
      }
      onSetActivePanel(null);
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [isLegacyPopoverOpen, onSetActivePanel]);

  const houseInfo = ALL_HOUSE_TYPES.find(
    (h) => h.id === (sceneDoc?.houseType ?? "single-bedroom-parlour"),
  );
  const houseShortName = houseInfo?.shortName ?? "Room & Parlour";
  const activeRoomDisplayName = sceneDoc?.room.name ?? activeRoomPack.name;
  const shortThemeName = activeTheme.name.replace("Personalised Lifestyle: ", "");
  const stageText = isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]";

  const progressPct =
    captureProgress.total > 0
      ? Math.min(100, Math.round((captureProgress.completed / captureProgress.total) * 100))
      : 0;

  const togglePanel = (panel: Exclude<ActiveStudioPanel, null>) => {
    onSetActivePanel(activePanel === panel ? null : panel);
  };

  const handleAiClick = () => {
    if (onOpenAi) {
      onOpenAi();
    } else {
      togglePanel("ai");
    }
  };

  const handleSingleAngleClick = async () => {
    if (snapBusy || captureProgress.active) return;
    setSnapBusy(true);
    try {
      await onCaptureSingleAngle();
      setSnapJustAdded(true);
      setTimeout(() => setSnapJustAdded(false), 1800);
    } finally {
      setSnapBusy(false);
    }
  };

  const handleSendClick = async () => {
    if (sendBusy) return;
    setSendBusy(true);
    try {
      await onSendToConsultant();
    } finally {
      setSendBusy(false);
    }
  };

  const hideMobileDocks = activePanel !== null;
  const isStyleOpen = activePanel === "style" || activePanel === "themes";

  return (
    <>
      {/* Top Floating Chrome Row */}
      <div className="pointer-events-none fixed inset-x-2 top-[calc(var(--studio-top,72px)+8px)] z-20 flex items-center justify-between gap-2 md:inset-x-6">
        {/* Top-left: Restored Active House Type + Room Pill beside Interactive "Switch Space" Pill */}
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            aria-expanded={activePanel === "room"}
            aria-haspopup="dialog"
            onClick={() => togglePanel("room")}
            aria-label={`Active space: ${houseShortName}, ${activeRoomDisplayName}. Change house type or room`}
            className={`glass-surface-stage glass-surface-interactive inline-flex min-h-[44px] min-w-0 max-w-[175px] items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors sm:max-w-[270px] sm:px-3.5 ${stageText}`}
          >
            <Home size={14} aria-hidden="true" className="shrink-0 opacity-80" />
            <span className="truncate">
              {houseShortName} · {activeRoomDisplayName}
            </span>
            <ChevronDown size={13} aria-hidden="true" className="shrink-0 opacity-70" />
          </button>

          <button
            type="button"
            aria-expanded={activePanel === "switcher"}
            aria-haspopup="dialog"
            onClick={() => (onOpenSpaceSwitcher ? onOpenSpaceSwitcher() : togglePanel("switcher"))}
            aria-label={`Active direction: ${shortThemeName}. Switch space`}
            className={`glass-surface-stage glass-surface-interactive inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors sm:gap-2 sm:px-3.5 ${stageText}`}
          >
            <ArrowLeftRight size={13} aria-hidden="true" className="shrink-0 opacity-75" />
            <span className="hidden max-w-[140px] truncate lg:inline">{shortThemeName}</span>
            <span
              className={`font-mono text-[9.5px] tracking-[0.14em] uppercase opacity-80 lg:border-l lg:pl-2 ${
                isDark ? "lg:border-white/20" : "lg:border-[#2A0C16]/18"
              }`}
            >
              <span className="sm:hidden">Switch</span>
              <span className="hidden sm:inline">Switch Space</span>
            </span>
            <ChevronDown size={12} aria-hidden="true" className="hidden shrink-0 opacity-70 sm:inline" />
          </button>
        </div>

        {/* Desktop (md+) top-right: Undo / Redo + 4 Labeled Actions (Add, Style, Room, Ask AI) */}
        <div
          ref={desktopClusterRef}
          className="pointer-events-auto hidden items-center gap-1.5 md:flex"
        >
          {!readOnly ? (
            <div
              className={`glass-surface-stage inline-flex items-center rounded-full p-0.5 ${stageText}`}
            >
              <button
                type="button"
                onClick={onUndo}
                disabled={pastCount === 0}
                aria-label={copy.viz.undo}
                title={copy.viz.undo}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-colors disabled:opacity-35 ${glass.inactivePill}`}
              >
                <Undo2 size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={futureCount === 0}
                aria-label={copy.viz.redo}
                title={copy.viz.redo}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition-colors disabled:opacity-35 ${glass.inactivePill}`}
              >
                <Redo2 size={15} aria-hidden="true" />
              </button>
            </div>
          ) : null}

          <div
            role="toolbar"
            aria-label="Primary studio actions"
            className={`glass-surface-stage inline-flex items-center gap-1 rounded-full p-1 ${stageText}`}
          >
            {!readOnly ? (
              <button
                type="button"
                aria-expanded={activePanel === "add"}
                aria-haspopup="dialog"
                onClick={() => togglePanel("add")}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  activePanel === "add" ? glass.activePill : glass.inactivePill
                }`}
              >
                <Plus size={15} aria-hidden="true" />
                <span>Add</span>
              </button>
            ) : null}

            <button
              type="button"
              aria-expanded={isStyleOpen}
              aria-haspopup="dialog"
              onClick={() => togglePanel("style")}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isStyleOpen ? glass.activePill : glass.inactivePill
              }`}
            >
              <Palette size={15} aria-hidden="true" />
              <span>Style</span>
            </button>

            <button
              type="button"
              aria-expanded={activePanel === "room"}
              aria-haspopup="dialog"
              onClick={() => togglePanel("room")}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activePanel === "room" ? glass.activePill : glass.inactivePill
              }`}
            >
              <LayoutGrid size={15} aria-hidden="true" />
              <span>Room</span>
            </button>

            <button
              type="button"
              aria-expanded={activePanel === "capture"}
              aria-haspopup="dialog"
              onClick={() => togglePanel("capture")}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activePanel === "capture" ? glass.activePill : glass.inactivePill
              }`}
            >
              <Camera size={15} aria-hidden="true" />
              <span>Capture</span>
              {snapshots.length > 0 ? (
                <span className="ml-0.5 rounded-full bg-[var(--gold-400)]/25 px-1.5 py-0.5 text-[10px] leading-none font-semibold tabular-nums">
                  {snapshots.length}
                </span>
              ) : null}
            </button>

            <button
              type="button"
              aria-expanded={activePanel === "ai"}
              aria-haspopup="dialog"
              onClick={handleAiClick}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-4 text-xs font-medium whitespace-nowrap transition-colors ${
                activePanel === "ai"
                  ? "border-[#C89B54] bg-[#5E1428] text-[#FAF9F6]"
                  : "border-[#C89B54]/60 bg-[#4A0E1E] text-[#FAF9F6] hover:bg-[#5E1428]"
              }`}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Ask AI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom-center floating Viewpoints dock (sits cleanly above mobile action bar on < md) */}
      <div
        role="group"
        aria-label="Room camera viewpoints"
        className={`glass-surface-stage no-scrollbar pointer-events-auto fixed bottom-[76px] left-1/2 z-20 flex max-w-[calc(100vw-16px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full p-1 transition-opacity duration-150 md:bottom-5 ${stageText} ${
          hideMobileDocks ? "max-md:pointer-events-none max-md:opacity-0" : ""
        }`}
      >
        {activeRoomPack.viewpoints.map((vp) => {
          const isActive = state.camera.viewpointId === vp.id;
          return (
            <button
              key={vp.id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectViewpoint(vp.id, vp.label)}
              className={`min-h-[40px] shrink-0 rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors md:min-h-[36px] md:px-3.5 ${
                isActive ? glass.activePill : glass.inactivePill
              }`}
            >
              {vp.label}
            </button>
          );
        })}
      </div>

      {/* Mobile (< md) Bottom Glass Action Bar: Undo & Redo + 4 Clear Labeled Actions (Add, Style, Room, Ask AI) */}
      <div
        ref={mobileRailRef}
        role="toolbar"
        aria-label="Studio controls"
        className={`glass-surface-stage pointer-events-auto fixed inset-x-2 bottom-2.5 z-20 mx-auto flex max-w-[calc(100vw-16px)] items-center gap-1 rounded-2xl p-1 transition-opacity duration-150 md:hidden ${stageText} ${
          hideMobileDocks ? "pointer-events-none opacity-0" : ""
        }`}
      >
        {!readOnly ? (
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={onUndo}
              disabled={pastCount === 0}
              aria-label={copy.viz.undo}
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-35 ${glass.inactivePill}`}
            >
              <Undo2 size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={futureCount === 0}
              aria-label={copy.viz.redo}
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-35 ${glass.inactivePill}`}
            >
              <Redo2 size={16} aria-hidden="true" />
            </button>
            <span aria-hidden="true" className={`mx-0.5 h-6 w-px border-r ${glass.divider}`} />
          </div>
        ) : null}

        {!readOnly ? (
          <button
            type="button"
            aria-expanded={activePanel === "add"}
            aria-haspopup="dialog"
            onClick={() => togglePanel("add")}
            className={`inline-flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] leading-none font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
              activePanel === "add" ? glass.activePill : glass.inactivePill
            }`}
          >
            <Plus size={15} aria-hidden="true" className="shrink-0" />
            <span className="truncate">Add</span>
          </button>
        ) : null}

        <button
          type="button"
          aria-expanded={isStyleOpen}
          aria-haspopup="dialog"
          onClick={() => togglePanel("style")}
          className={`inline-flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[11px] leading-none font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
            isStyleOpen ? glass.activePill : glass.inactivePill
          }`}
        >
          <Palette size={15} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Style</span>
        </button>

        <button
          type="button"
          aria-expanded={activePanel === "room"}
          aria-haspopup="dialog"
          onClick={() => togglePanel("room")}
          className={`inline-flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10.5px] leading-none font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
            activePanel === "room" ? glass.activePill : glass.inactivePill
          }`}
        >
          <LayoutGrid size={15} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Room</span>
        </button>

        <button
          type="button"
          aria-expanded={activePanel === "capture"}
          aria-haspopup="dialog"
          onClick={() => togglePanel("capture")}
          className={`inline-flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10.5px] leading-none font-medium transition-colors sm:flex-row sm:gap-1.5 sm:text-xs ${
            activePanel === "capture" ? glass.activePill : glass.inactivePill
          }`}
        >
          <Camera size={15} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Capture</span>
        </button>

        <button
          type="button"
          aria-expanded={activePanel === "ai"}
          aria-haspopup="dialog"
          onClick={handleAiClick}
          className="inline-flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border border-[#C89B54]/60 bg-[#4A0E1E] px-1 text-[11px] leading-none font-medium text-[#FAF9F6] shadow-xs transition-colors hover:bg-[#5E1428] sm:flex-row sm:gap-1.5 sm:text-xs"
        >
          <Sparkles size={14} aria-hidden="true" className="shrink-0" />
          <span className="truncate">Ask AI</span>
        </button>
      </div>

      {/* Unified Floating Sheets (mounted automatically unless ConfiguratorShell manages them externally) */}
      {!managedSheetsExternally ? (
        <>
          <AddObjectSheet
            open={activePanel === "add"}
            isDark={isDark}
            readOnly={readOnly}
            mode={sceneDoc?.mode ?? state.mode}
            onDispatch={onDispatch}
            onClose={() => onSetActivePanel(null)}
          />

          <StyleSheet
            open={activePanel === "style"}
            isDark={isDark}
            readOnly={readOnly}
            roomName={activeRoomDisplayName}
            selectedThemeId={state.themeId}
            mode={state.mode}
            lighting={state.lighting}
            sceneDoc={sceneDoc}
            onSelectTheme={onSelectTheme}
            onSelectLightingPreset={onSelectLightingPreset}
            onToggleLightGroup={onToggleLightGroup}
            onChangeMode={onChangeMode}
            onResetRoom={onResetRoom}
            onDispatch={onDispatch}
            onClose={() => onSetActivePanel(null)}
          />

          <RoomSheet
            open={activePanel === "room"}
            isDark={isDark}
            readOnly={readOnly}
            activeRoomId={activeRoomId}
            activeRoomPack={activeRoomPack}
            activeViewpointId={state.camera.viewpointId}
            tier={tier}
            itemCount={itemCount}
            sceneDoc={sceneDoc}
            fitWarnings={fitWarnings}
            onSwitchRoom={onSwitchRoom}
            onSelectHouseType={onSelectHouseType}
            onSelectRoomInPlan={onSelectRoomInPlan}
            onOpenFloorPlan={
              onOpenFloorPlan ?? (() => onSetActivePanel("floorplan"))
            }
            onSelectObject={onSelectObject}
            onSelectViewpoint={onSelectViewpoint}
            onCaptureFullSweep={onCaptureFullSweep}
            onCaptureSingleAngle={onCaptureSingleAngle}
            onOpenDrawer={() => {
              onSaveDesign();
              onSetActivePanel("drawer");
            }}
            onOpenQr={() => onSetActivePanel("qr")}
            onToggleLighterMode={onToggleLighterMode}
            onDispatch={onDispatch}
            onClose={() => onSetActivePanel(null)}
          />
        </>
      ) : null}

      {/* Legacy Popover Compatibility ("lighting" | "capture") during transition */}
      {isLegacyPopoverOpen ? (
        <div
          ref={floatingPanelRef}
          role="dialog"
          aria-label={
            activePanel === "lighting"
              ? "Room lighting controls"
              : "Capture room tour and send to consultant"
          }
          data-surface={isDark ? "dark" : "light"}
          data-glass-tone={isDark ? "dark" : "light"}
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className={`glass-surface-strong pointer-events-auto fixed inset-x-2 bottom-2 z-40 flex max-h-[60dvh] flex-col overflow-hidden rounded-3xl md:inset-x-auto md:top-[calc(var(--studio-top,72px)+62px)] md:right-6 md:bottom-auto md:max-h-[min(78dvh,600px)] md:rounded-2xl ${stageText} ${
            activePanel === "capture" ? "md:w-[368px]" : "md:w-[300px]"
          }`}
        >
          <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
            <span
              className={`h-1 w-10 rounded-full ${
                isDark ? "bg-[var(--ivory-50)]/28" : "bg-[#4A0E1E]/22"
              }`}
            />
          </div>

          {activePanel === "lighting" ? (
            <>
              <div
                className={`flex shrink-0 items-center justify-between gap-2 border-b px-4 pt-2 pb-3 md:pt-3.5 ${glass.divider}`}
              >
                <div>
                  <p className={`font-micro text-[10px] ${glass.muted}`}>Lighting mood</p>
                  <p className={`mt-0.5 text-sm font-medium ${glass.heading}`}>
                    {copy.viz.lights[state.lighting.preset]}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSetActivePanel(null)}
                  aria-label="Close lighting controls"
                  className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Lighting presets">
                  {LIGHTING_PRESETS.map(({ id, icon: Icon }) => {
                    const active = state.lighting.preset === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={readOnly}
                        aria-pressed={active}
                        onClick={() => onSelectLightingPreset(id)}
                        className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors disabled:opacity-50 md:min-h-[38px] ${
                          active
                            ? isDark
                              ? "border-[var(--gold-400)] bg-[var(--burgundy-700)] text-[var(--ivory-50)]"
                              : "border-[var(--gold-700)] bg-[#4A0E1E] text-[var(--ivory-50)]"
                            : isDark
                              ? "border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] bg-[var(--ivory-50)]/5 text-[var(--ivory-50)]/85 hover:bg-[var(--ivory-50)]/12"
                              : "border-[rgb(90_15_36_/_0.12)] bg-white/60 text-[#2A0C16] hover:border-[#5A0F24]/35 hover:bg-white/90"
                        }`}
                      >
                        <Icon size={14} aria-hidden="true" className="shrink-0" />
                        <span className="truncate">{copy.viz.lights[id]}</span>
                      </button>
                    );
                  })}
                </div>

                <div className={`mt-3.5 border-t pt-3 ${glass.divider}`}>
                  <p className={`font-micro mb-2 text-[10px] ${glass.muted}`}>Light layers</p>
                  <div className="space-y-1.5">
                    {LIGHT_GROUPS.map((group) => {
                      const on = isLightGroupOn(state.lighting, group.id);
                      return (
                        <button
                          key={group.id}
                          type="button"
                          role="switch"
                          disabled={readOnly}
                          aria-checked={on}
                          onClick={() => onToggleLightGroup(group.id)}
                          className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left transition-colors disabled:opacity-50 md:min-h-[38px] ${
                            isDark ? "hover:bg-[var(--ivory-50)]/8" : "hover:bg-[#5A0F24]/6"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className={`block text-xs font-medium ${glass.heading}`}>
                              {group.label}
                            </span>
                            <span className={`block text-[10px] ${glass.muted}`}>{group.hint}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                              on
                                ? isDark
                                  ? "border-[var(--gold-400)] bg-[var(--burgundy-700)]"
                                  : "border-[#4A0E1E] bg-[#4A0E1E]"
                                : isDark
                                  ? "border-[var(--ivory-50)]/25 bg-[var(--ivory-50)]/10"
                                  : "border-[rgb(90_15_36_/_0.2)] bg-[rgb(90_15_36_/_0.1)]"
                            }`}
                          >
                            <span
                              className={`h-3.5 w-3.5 rounded-full transition-transform ${
                                on
                                  ? "translate-x-[17px] bg-[var(--gold-300)]"
                                  : isDark
                                    ? "translate-x-[3px] bg-[var(--ivory-50)]/70"
                                    : "translate-x-[3px] bg-white"
                              }`}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <>
              <div
                className={`flex shrink-0 items-start justify-between gap-2 border-b px-4 pt-2 pb-3 md:pt-4 ${glass.divider}`}
              >
                <div className="min-w-0">
                  <p className={`font-micro text-[10px] ${glass.badge}`}>
                    3D Room Capture &amp; Brief
                  </p>
                  <p className={`mt-0.5 truncate text-xs font-medium ${glass.heading}`}>
                    {activeRoomDisplayName} · {shortThemeName}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSetActivePanel(null)}
                  aria-label="Close capture and brief panel"
                  className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={captureProgress.active || tier === "T3"}
                    onClick={() => void onCaptureFullSweep()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-[#C89B54]/60 bg-[#4A0E1E] px-4 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-60"
                  >
                    <Camera size={14} aria-hidden="true" />
                    <span>
                      {captureProgress.active
                        ? `Capturing 360° room views… ${captureProgress.completed} / ${captureProgress.total}`
                        : snapshots.length >= 40
                          ? "Re-capture Full 42-View Room Tour"
                          : "Capture Full 42-View Room Tour"}
                    </span>
                  </button>

                  {captureProgress.active ? (
                    <div
                      role="status"
                      aria-live="polite"
                      className={`rounded-xl border p-2.5 ${
                        isDark
                          ? "border-[#C89B54]/30 bg-black/25"
                          : "border-[#5A0F24]/15 bg-[#5A0F24]/5"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={`truncate font-medium ${glass.heading}`}>
                          {captureProgress.label || "Capturing architectural angles…"}
                        </span>
                        <span className={`shrink-0 tabular-nums ${glass.muted}`}>
                          {captureProgress.completed} / {captureProgress.total}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/15">
                        <div
                          className="h-full rounded-full bg-[#C89B54] transition-[width] duration-150"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  ) : null}

                  <button
                    type="button"
                    disabled={snapBusy || captureProgress.active || tier === "T3"}
                    onClick={() => void handleSingleAngleClick()}
                    className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors disabled:opacity-50 md:min-h-[38px] ${
                      isDark
                        ? "border-[#C89B54]/35 bg-white/5 text-[#FAF9F6] hover:bg-white/10"
                        : "border-[#5A0F24]/22 bg-white/80 text-[#5A0F24] hover:bg-white"
                    }`}
                  >
                    {snapJustAdded ? (
                      <>
                        <Check size={13} aria-hidden="true" />
                        <span>Current angle added to brief</span>
                      </>
                    ) : (
                      <>
                        <Plus size={13} aria-hidden="true" />
                        <span>{snapBusy ? "Snapping angle…" : "Snap current angle"}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className={`mt-3 border-t pt-3 ${glass.divider}`}>
                  <p className={`font-micro text-[10px] ${glass.muted}`}>
                    Your consultation preferences
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {CUSTOMER_PREFERENCE_OPTIONS.map((pref) => {
                      const active = preferences.includes(pref);
                      return (
                        <button
                          key={pref}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleCustomerPreference(pref)}
                          className={`rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-[#C89B54] bg-[#4A0E1E] text-[#FAF9F6]"
                              : isDark
                                ? "border-[#C89B54]/25 bg-white/5 text-[#FAF9F6]/80 hover:border-[#C89B54]/50 hover:text-[#FAF9F6]"
                                : "border-[#5A0F24]/18 bg-white/70 text-[#2A0C16]/85 hover:border-[#5A0F24]/35 hover:text-[#5A0F24]"
                          }`}
                        >
                          {pref}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3">
                  <label
                    htmlFor="toolbar-consult-notes"
                    className={`font-micro block text-[10px] ${glass.muted}`}
                  >
                    Notes for consultant
                  </label>
                  <textarea
                    id="toolbar-consult-notes"
                    rows={2}
                    value={briefNotes}
                    onChange={(e) => setDesignBriefNotes(e.target.value)}
                    placeholder="Room dimensions, pieces to keep, or timeline..."
                    className={`mt-1.5 w-full resize-none rounded-xl border px-3 py-2 text-xs leading-relaxed focus:outline-none ${
                      isDark
                        ? "border-[#C89B54]/30 bg-black/30 text-[#FAF9F6] placeholder:text-[#FAF9F6]/45 focus:border-[#C89B54]"
                        : "border-[#5A0F24]/20 bg-white text-[#2A0C16] placeholder:text-[#2A0C16]/50 focus:border-[#5A0F24]"
                    }`}
                  />
                </div>

                <div className={`mt-3 grid grid-cols-1 gap-2 border-t pt-3 ${glass.divider}`}>
                  <button
                    type="button"
                    disabled={sendBusy || captureProgress.active}
                    onClick={() => void handleSendClick()}
                    className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border border-[#C89B54]/60 bg-[#4A0E1E] px-4 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-60"
                  >
                    <span>{sendBusy ? "Preparing room brief…" : "Send to Consultant"}</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSetActivePanel("drawer")}
                    className={`flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors md:min-h-[38px] ${
                      isDark
                        ? "border-[#C89B54]/35 bg-white/5 text-[#FAF9F6] hover:bg-white/10"
                        : "border-[#5A0F24]/22 bg-white/80 text-[#5A0F24] hover:bg-white"
                    }`}
                  >
                    <PanelRightOpen size={13} aria-hidden="true" />
                    <span>Open Sidebar &amp; Review</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      ) : null}
    </>
  );
}
