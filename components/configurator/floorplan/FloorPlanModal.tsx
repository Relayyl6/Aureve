"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  DoorOpen,
  Layers,
  Loader2,
  Maximize2,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Ruler,
  X,
} from "lucide-react";
import { FloorPlanSketchCanvas } from "@/components/configurator/floorplan/FloorPlanSketchCanvas";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import type { SceneCommand } from "@/lib/scene/commands";
import {
  ALL_HOUSE_TYPES,
  getFloorPlanTemplateById,
  getHouseTemplates,
  ROOM_DEPTH_MAX_M,
  ROOM_DEPTH_MIN_M,
  ROOM_HEIGHT_MAX_M,
  ROOM_HEIGHT_MIN_M,
  ROOM_WIDTH_MAX_M,
  ROOM_WIDTH_MIN_M,
  type FloorPlanWallResizeMode,
} from "@/lib/scene/floorplan";
import type {
  FloorPlanRoom,
  HouseTypeId,
  RoomOpening,
  SceneDocument,
  SceneObject,
  WallSide,
} from "@/lib/scene/schema";
import {
  resolveOpeningPolygonPlacements,
  runSpatialFitCheck,
  type OpeningPolygonPlacement,
} from "@/lib/scene/spatial";
import { getGlobalSceneStore } from "@/lib/scene/store";

export type FloorPlanModalProps = {
  open: boolean;
  doc: SceneDocument;
  isDark: boolean;
  readOnly?: boolean;
  onSelectHouseType: (houseType: HouseTypeId) => void;
  onSelectRoom: (roomId: string) => void;
  onApplyTemplate?: (templateId: string) => void;
  onDispatch?: (cmd: SceneCommand) => void;
  onClose: () => void;
};

const SVG_SCALE = 100; // 100 SVG units = 1 metre (1 unit = 1 cm)
const PLAN_PADDING_M = 0.85;

const WIDTH_MIN_M = ROOM_WIDTH_MIN_M;
const WIDTH_MAX_M = ROOM_WIDTH_MAX_M;
const DEPTH_MIN_M = ROOM_DEPTH_MIN_M;
const DEPTH_MAX_M = ROOM_DEPTH_MAX_M;
const HEIGHT_MIN_M = ROOM_HEIGHT_MIN_M;
const HEIGHT_MAX_M = ROOM_HEIGHT_MAX_M;

const WALL_LABELS: Record<WallSide, string> = {
  north: "North Wall",
  south: "South Wall",
  east: "East Wall",
  west: "West Wall",
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function roundCm(valM: number): number {
  return Math.round(valM * 100) / 100;
}

function formatMetres(valM: number): string {
  return `${valM.toFixed(2)} m`;
}

function formatCm(valM: number): string {
  return `${Math.round(valM * 100)} cm`;
}

function formatOpeningName(opening: RoomOpening, indexInKind: number, totalOfKind: number): string {
  const wallShort = opening.wall.charAt(0).toUpperCase() + opening.wall.slice(1);
  if (opening.kind === "door") {
    return totalOfKind > 1 ? `Door ${indexInKind + 1} (${wallShort})` : "Entry Door";
  }
  if (opening.kind === "archway") {
    return totalOfKind > 1 ? `Archway ${indexInKind + 1}` : "Open Archway";
  }
  return totalOfKind > 1 ? `${wallShort} Window` : "Window";
}

function getOpeningMaxOffset(opening: RoomOpening, dims: { widthM: number; depthM: number }): number {
  const wallSpan =
    opening.wall === "north" || opening.wall === "south" ? dims.widthM : dims.depthM;
  return Math.max(0, roundCm(wallSpan / 2 - opening.widthM / 2 - 0.15));
}

/**
 * Renders architectural door swing arcs, glazing windows, and open archways
 * along a room rectangle in SVG units (100 units = 1 metre).
 */
function BlueprintOpening({
  opening,
  roomX,
  roomZ,
  roomW,
  roomD,
  polygonPlacement,
  isActiveRoom,
  isSelected,
  isDark,
  onSelect,
}: {
  opening: RoomOpening;
  roomX: number;
  roomZ: number;
  roomW: number;
  roomD: number;
  polygonPlacement?: OpeningPolygonPlacement;
  isActiveRoom: boolean;
  isSelected: boolean;
  isDark: boolean;
  onSelect?: () => void;
}) {
  const rx = roomX * SVG_SCALE;
  const ry = roomZ * SVG_SCALE;
  const rw = roomW * SVG_SCALE;
  const rd = roomD * SVG_SCALE;
  const spanPx = (polygonPlacement ? polygonPlacement.fitWidthM : opening.widthM) * SVG_SCALE;
  const halfSpan = spanPx / 2;
  const offsetPx = opening.offsetM * SVG_SCALE;
  const swingPx = (opening.swingDepthM > 0 ? opening.swingDepthM : (polygonPlacement ? polygonPlacement.fitWidthM : opening.widthM)) * SVG_SCALE;

  const isHorizontal = opening.wall === "north" || opening.wall === "south";
  let cx: number;
  let cy: number;
  let nx = 0;
  let nz = 1;
  let tx = 1;
  let tz = 0;
  let x1: number;
  let y1: number;
  let x2: number;
  let y2: number;
  let leafX2: number;
  let leafY2: number;
  let arcPath = "";

  if (polygonPlacement) {
    cx = (roomX + roomW / 2 + polygonPlacement.xM) * SVG_SCALE;
    cy = (roomZ + roomD / 2 + polygonPlacement.zM) * SVG_SCALE;
    nx = polygonPlacement.nx;
    nz = polygonPlacement.nz;
    tx = -nz;
    tz = nx;
    x1 = cx - tx * halfSpan;
    y1 = cy - tz * halfSpan;
    x2 = cx + tx * halfSpan;
    y2 = cy + tz * halfSpan;
    leafX2 = x1;
    leafY2 = y1;
    if (opening.kind === "door") {
      const r = Math.min(spanPx, swingPx);
      leafX2 = x1 + nx * r;
      leafY2 = y1 + nz * r;
      const closedX = x1 + tx * r;
      const closedY = y1 + tz * r;
      const sweepFlag = nx * tz - nz * tx > 0 ? 1 : 0;
      arcPath = `M ${leafX2} ${leafY2} A ${r} ${r} 0 0 ${sweepFlag} ${closedX} ${closedY}`;
    }
  } else {
    cx = isHorizontal
      ? rx + rw / 2 + offsetPx
      : opening.wall === "east"
        ? rx + rw
        : rx;
    cy = !isHorizontal
      ? ry + rd / 2 + offsetPx
      : opening.wall === "south"
        ? ry + rd
        : ry;
    if (opening.wall === "north") {
      nx = 0;
      nz = 1;
      tx = 1;
      tz = 0;
    } else if (opening.wall === "south") {
      nx = 0;
      nz = -1;
      tx = 1;
      tz = 0;
    } else if (opening.wall === "east") {
      nx = -1;
      nz = 0;
      tx = 0;
      tz = 1;
    } else {
      nx = 1;
      nz = 0;
      tx = 0;
      tz = 1;
    }
    x1 = isHorizontal ? cx - halfSpan : cx;
    y1 = isHorizontal ? cy : cy - halfSpan;
    x2 = isHorizontal ? cx + halfSpan : cx;
    y2 = isHorizontal ? cy : cy + halfSpan;
    leafX2 = x1;
    leafY2 = y1;
    if (opening.kind === "door") {
      const r = Math.min(spanPx, swingPx);
      if (opening.wall === "north") {
        leafX2 = x1;
        leafY2 = y1 + r;
        arcPath = `M ${leafX2} ${leafY2} A ${r} ${r} 0 0 0 ${x1 + r} ${y1}`;
      } else if (opening.wall === "south") {
        leafX2 = x1;
        leafY2 = y1 - r;
        arcPath = `M ${leafX2} ${leafY2} A ${r} ${r} 0 0 1 ${x1 + r} ${y1}`;
      } else if (opening.wall === "east") {
        leafX2 = x1 - r;
        leafY2 = y1;
        arcPath = `M ${leafX2} ${leafY2} A ${r} ${r} 0 0 0 ${x1} ${y1 + r}`;
      } else {
        leafX2 = x1 + r;
        leafY2 = y1;
        arcPath = `M ${leafX2} ${leafY2} A ${r} ${r} 0 0 1 ${x1} ${y1 + r}`;
      }
    }
  }

  const wallClearStroke = isDark ? "var(--burgundy-950)" : "var(--ivory-50)";
  const accentStroke = isSelected
    ? isDark
      ? "var(--gold-300)"
      : "var(--burgundy-800)"
    : isActiveRoom
      ? isDark
        ? "var(--gold-400)"
        : "var(--burgundy-700)"
      : isDark
        ? "rgba(250,247,242,0.45)"
        : "rgba(74,14,30,0.42)";

  const windowGlassStroke = isSelected
    ? isDark
      ? "var(--gold-300)"
      : "var(--burgundy-800)"
    : isActiveRoom
      ? isDark
        ? "var(--ivory-50)"
        : "var(--gold-700)"
      : isDark
        ? "rgba(250,247,242,0.45)"
        : "rgba(138,106,42,0.55)";

  return (
    <g
      onClick={
        onSelect
          ? (e) => {
              e.stopPropagation();
              onSelect();
            }
          : undefined
      }
      className={onSelect ? "cursor-pointer" : undefined}
    >
      {/* Clear wall line under opening */}
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={wallClearStroke}
        strokeWidth={isActiveRoom ? 12 : 9}
        strokeLinecap="butt"
      />

      {/* Selection halo */}
      {isSelected ? (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={isDark ? "var(--gold-300)" : "var(--gold-400)"}
          strokeOpacity={0.45}
          strokeWidth={22}
          strokeLinecap="round"
        />
      ) : null}

      {opening.kind === "window" ? (
        <>
          <line
            x1={x1 - nx * 4}
            y1={y1 - nz * 4}
            x2={x2 - nx * 4}
            y2={y2 - nz * 4}
            stroke={windowGlassStroke}
            strokeWidth={2.5}
          />
          <line
            x1={x1 + nx * 4}
            y1={y1 + nz * 4}
            x2={x2 + nx * 4}
            y2={y2 + nz * 4}
            stroke={windowGlassStroke}
            strokeWidth={2.5}
          />
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={windowGlassStroke}
            strokeOpacity={0.35}
            strokeWidth={6}
          />
        </>
      ) : opening.kind === "archway" ? (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={accentStroke}
          strokeWidth={2}
          strokeDasharray="6 6"
        />
      ) : (
        <>
          <path
            d={arcPath}
            fill="none"
            stroke={accentStroke}
            strokeOpacity={isSelected ? 0.95 : 0.6}
            strokeWidth={isSelected ? 2.5 : 1.75}
            strokeDasharray="5 4"
          />
          <line
            x1={x1}
            y1={y1}
            x2={leafX2}
            y2={leafY2}
            stroke={accentStroke}
            strokeWidth={isSelected ? 4 : 3}
            strokeLinecap="round"
          />
        </>
      )}

      {/* Generous invisible hit area for tapping/clicking openings directly on the plan */}
      {onSelect ? (
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="transparent"
          strokeWidth={34}
          strokeLinecap="round"
        />
      ) : null}
    </g>
  );
}

/**
 * Renders top-down architectural furniture silhouettes for all visible placed objects
 * inside the active room, synced live with the 3D SceneDocument.
 */
function BlueprintFurnitureLayer({
  objects,
  roomCenterX,
  roomCenterZ,
  isDark,
}: {
  objects: readonly SceneObject[];
  roomCenterX: number;
  roomCenterZ: number;
  isDark: boolean;
}) {
  const ordered = useMemo(() => {
    const visible = objects.filter(
      (o) =>
        o.visible &&
        o.category !== "floor" &&
        o.category !== "wall" &&
        o.category !== "ceiling",
    );
    // Paint rugs beneath floor furniture, ceiling fixtures softly on top
    return visible.sort((a, b) => {
      const rank = (o: SceneObject) =>
        o.category === "rug" ? 0 : o.anchor === "ceiling" ? 2 : 1;
      return rank(a) - rank(b);
    });
  }, [objects]);

  return (
    <g aria-hidden="true">
      {ordered.map((obj) => {
        const [px, , pz] = obj.transform.position;
        const [sx, , sz] = obj.transform.scale;
        const wPx = Math.max(10, obj.dimsM.w * sx * SVG_SCALE);
        const dPx = Math.max(10, obj.dimsM.d * sz * SVG_SCALE);
        const cx = (roomCenterX + px) * SVG_SCALE;
        const cz = (roomCenterZ + pz) * SVG_SCALE;
        const deg = (-obj.transform.rotationY * 180) / Math.PI;

        if (obj.category === "rug") {
          return (
            <g key={obj.id} transform={`translate(${cx} ${cz}) rotate(${deg})`}>
              <rect
                x={-wPx / 2}
                y={-dPx / 2}
                width={wPx}
                height={dPx}
                rx={6}
                fill={isDark ? "rgba(217,165,102,0.10)" : "rgba(138,106,42,0.10)"}
                stroke={isDark ? "rgba(217,165,102,0.38)" : "rgba(138,106,42,0.42)"}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            </g>
          );
        }

        if (obj.anchor === "ceiling") {
          const r = Math.min(wPx, dPx) / 2;
          return (
            <g key={obj.id} transform={`translate(${cx} ${cz})`} opacity={0.55}>
              <circle
                cx={0}
                cy={0}
                r={Math.max(12, r)}
                fill="none"
                stroke={isDark ? "var(--gold-300)" : "var(--gold-700)"}
                strokeWidth={1.4}
                strokeDasharray="4 4"
              />
              <circle
                cx={0}
                cy={0}
                r={3.5}
                fill={isDark ? "var(--gold-300)" : "var(--gold-700)"}
              />
            </g>
          );
        }

        if (obj.category === "plant" || obj.category === "footrest") {
          const r = Math.max(12, Math.min(wPx, dPx) / 2);
          return (
            <g key={obj.id} transform={`translate(${cx} ${cz})`}>
              <circle
                cx={0}
                cy={0}
                r={r}
                fill={isDark ? "rgba(250,247,242,0.10)" : "rgba(74,14,30,0.08)"}
                stroke={isDark ? "rgba(250,247,242,0.55)" : "rgba(74,14,30,0.48)"}
                strokeWidth={1.75}
              />
            </g>
          );
        }

        const isSoft =
          obj.category === "sofa" || obj.category === "chair" || obj.category === "bed";
        return (
          <g key={obj.id} transform={`translate(${cx} ${cz}) rotate(${deg})`}>
            <rect
              x={-wPx / 2}
              y={-dPx / 2}
              width={wPx}
              height={dPx}
              rx={isSoft ? 8 : 3}
              fill={
                isSoft
                  ? isDark
                    ? "rgba(250,247,242,0.14)"
                    : "rgba(90,15,36,0.10)"
                  : isDark
                    ? "rgba(217,165,102,0.16)"
                    : "rgba(138,106,42,0.12)"
              }
              stroke={isDark ? "rgba(250,247,242,0.68)" : "rgba(74,14,30,0.62)"}
              strokeWidth={1.75}
            />
            {obj.category === "sofa" ? (
              <rect
                x={-wPx / 2 + 4}
                y={-dPx / 2 + 4}
                width={Math.max(4, wPx - 8)}
                height={Math.max(4, dPx * 0.24)}
                rx={3}
                fill={isDark ? "rgba(250,247,242,0.18)" : "rgba(74,14,30,0.14)"}
              />
            ) : null}
            {obj.category === "bed" ? (
              <>
                <rect
                  x={-wPx / 2 + 6}
                  y={-dPx / 2 + 8}
                  width={Math.max(6, wPx / 2 - 10)}
                  height={Math.max(6, dPx * 0.16)}
                  rx={4}
                  fill={isDark ? "rgba(250,247,242,0.22)" : "rgba(74,14,30,0.16)"}
                />
                <rect
                  x={4}
                  y={-dPx / 2 + 8}
                  width={Math.max(6, wPx / 2 - 10)}
                  height={Math.max(6, dPx * 0.16)}
                  rx={4}
                  fill={isDark ? "rgba(250,247,242,0.22)" : "rgba(74,14,30,0.16)"}
                />
              </>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/**
 * Interactive Synced 2D/3D Floor Plan & House Type Studio Modal.
 * Supports all 6 residential house types, 4 architectural layout templates per house type,
 * tap-to-enter room switching, live cm/m room resizing, and door/window nudging.
 */
export function FloorPlanModal({
  open,
  doc,
  isDark,
  readOnly = false,
  onSelectHouseType,
  onSelectRoom,
  onApplyTemplate,
  onDispatch,
  onClose,
}: FloorPlanModalProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [unit, setUnit] = useState<"m" | "cm">("m");
  const [stepCm, setStepCm] = useState<10 | 1>(10);
  const [wallMode, setWallMode] = useState<FloorPlanWallResizeMode>("expand");
  const [canvasMode, setCanvasMode] = useState<"blueprint" | "draw">("blueprint");
  const [inlineWallEdit, setInlineWallEdit] = useState<{
    axis: "widthM" | "depthM";
    value: string;
  } | null>(null);
  const [dimDrafts, setDimDrafts] = useState<
    Partial<Record<"widthM" | "depthM" | "heightM", string>>
  >({});
  const [selectedOpeningId, setSelectedOpeningId] = useState<string | null>(
    doc.room.openings[0]?.id ?? null,
  );
  const [busyBtn, setBusyBtn] = useState<string | null>(null);
  const [doneBtn, setDoneBtn] = useState<string | null>(null);
  const btnTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of btnTimersRef.current) window.clearTimeout(id);
      btnTimersRef.current = [];
    };
  }, []);

  const runBtn = (key: string, fn: () => void, holdMs = 170) => {
    if (busyBtn !== null) return;
    setBusyBtn(key);
    setDoneBtn(null);
    window.requestAnimationFrame(() => {
      fn();
      const t1 = window.setTimeout(() => {
        btnTimersRef.current = btnTimersRef.current.filter((id) => id !== t1);
        setBusyBtn(null);
        setDoneBtn(key);
        const t2 = window.setTimeout(() => {
          btnTimersRef.current = btnTimersRef.current.filter((id) => id !== t2);
          setDoneBtn((curr) => (curr === key ? null : curr));
        }, 700);
        btnTimersRef.current.push(t2);
      }, holdMs);
      btnTimersRef.current.push(t1);
    });
  };

  // Clear pending text drafts whenever active room or unit switches
  useEffect(() => {
    setDimDrafts({});
  }, [doc.room.id, unit]);

  // Sync selected opening cleanly whenever active room or openings list changes
  useEffect(() => {
    if (!doc.room.openings.some((o) => o.id === selectedOpeningId)) {
      setSelectedOpeningId(doc.room.openings[0]?.id ?? null);
    }
  }, [doc.room.openings, selectedOpeningId]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const templates = useMemo(() => getHouseTemplates(doc.houseType), [doc.houseType]);
  const activeTemplate = useMemo(
    () => getFloorPlanTemplateById(doc.floorPlan.templateId),
    [doc.floorPlan.templateId],
  );
  const activeHouseType = useMemo(
    () => ALL_HOUSE_TYPES.find((h) => h.id === doc.houseType) ?? ALL_HOUSE_TYPES[0]!,
    [doc.houseType],
  );

  const liveRooms = useMemo<FloorPlanRoom[]>(() => {
    return doc.floorPlan.rooms.map((r) =>
      r.id === doc.room.id || r.id === doc.floorPlan.activeRoomId
        ? {
            ...r,
            widthM: doc.room.dimsM.widthM,
            depthM: doc.room.dimsM.depthM,
            heightM: doc.room.dimsM.heightM,
          }
        : r,
    );
  }, [doc.floorPlan.activeRoomId, doc.floorPlan.rooms, doc.room.dimsM, doc.room.id]);

  const activePlanRoom = useMemo(
    () =>
      liveRooms.find((r) => r.id === doc.room.id) ??
      liveRooms.find((r) => r.id === doc.floorPlan.activeRoomId) ??
      liveRooms[0]!,
    [doc.floorPlan.activeRoomId, doc.room.id, liveRooms],
  );

  const totalPlanAreaSqm = useMemo(
    () => Math.round(liveRooms.reduce((sum, r) => sum + r.widthM * r.depthM, 0)),
    [liveRooms],
  );

  const activeOpeningPolygonPlacements = useMemo<Map<string, OpeningPolygonPlacement> | null>(() => {
    if (!doc.room.customPolygon || doc.room.customPolygon.length < 3) return null;
    return resolveOpeningPolygonPlacements(
      doc.room.openings,
      doc.room.customPolygon,
      doc.room.dimsM,
    );
  }, [doc.room.customPolygon, doc.room.openings, doc.room.dimsM]);

  const fitWarnings = useMemo(() => runSpatialFitCheck(doc), [doc]);
  const primaryFitNote = useMemo(
    () => fitWarnings.find((w) => w.severity === "warning") ?? fitWarnings[0] ?? null,
    [fitWarnings],
  );

  const blueprintBounds = useMemo(() => {
    const minX = Math.min(...liveRooms.map((r) => r.xM));
    const minZ = Math.min(...liveRooms.map((r) => r.zM));
    const maxX = Math.max(...liveRooms.map((r) => r.xM + r.widthM));
    const maxZ = Math.max(...liveRooms.map((r) => r.zM + r.depthM));
    const vbX = (minX - PLAN_PADDING_M) * SVG_SCALE;
    const vbY = (minZ - PLAN_PADDING_M) * SVG_SCALE;
    const vbW = (maxX - minX + PLAN_PADDING_M * 2) * SVG_SCALE;
    const vbH = (maxZ - minZ + PLAN_PADDING_M * 2) * SVG_SCALE;
    return { minX, minZ, maxX, maxZ, vbX, vbY, vbW, vbH };
  }, [liveRooms]);

  const gridLines = useMemo(() => {
    const xs: number[] = [];
    const zs: number[] = [];
    const startX = Math.floor(blueprintBounds.minX);
    const endX = Math.ceil(blueprintBounds.maxX);
    const startZ = Math.floor(blueprintBounds.minZ);
    const endZ = Math.ceil(blueprintBounds.maxZ);
    for (let x = startX; x <= endX; x += 1) xs.push(x * SVG_SCALE);
    for (let z = startZ; z <= endZ; z += 1) zs.push(z * SVG_SCALE);
    return { xs, zs };
  }, [blueprintBounds]);

  // Human-friendly labels for all openings in active room
  const openingItems = useMemo(() => {
    const countsByKind = new Map<string, number>();
    for (const o of doc.room.openings) {
      countsByKind.set(o.kind, (countsByKind.get(o.kind) ?? 0) + 1);
    }
    const seenByKind = new Map<string, number>();
    return doc.room.openings.map((opening) => {
      const idx = seenByKind.get(opening.kind) ?? 0;
      seenByKind.set(opening.kind, idx + 1);
      const total = countsByKind.get(opening.kind) ?? 1;
      return {
        opening,
        label: formatOpeningName(opening, idx, total),
        maxOffsetM: getOpeningMaxOffset(opening, doc.room.dimsM),
      };
    });
  }, [doc.room.dimsM, doc.room.openings]);

  if (!open) return null;

  const glass = getStudioGlass(isDark);
  const stepM = stepCm / 100;

  const dispatchCommand = (cmd: SceneCommand) => {
    if (readOnly) return;
    if (onDispatch) {
      onDispatch(cmd);
      return;
    }
    getGlobalSceneStore().getState().dispatch(cmd);
  };

  const handleApplyTemplate = (templateId: string) => {
    if (readOnly) return;
    if (onApplyTemplate) {
      onApplyTemplate(templateId);
      return;
    }
    getGlobalSceneStore().getState().applyTemplate(templateId);
  };

  const handleResizeDimension = (
    axis: "widthM" | "depthM" | "heightM",
    nextRaw: number,
  ) => {
    if (!Number.isFinite(nextRaw)) return;
    const bounds =
      axis === "widthM"
        ? [WIDTH_MIN_M, WIDTH_MAX_M]
        : axis === "depthM"
          ? [DEPTH_MIN_M, DEPTH_MAX_M]
          : [HEIGHT_MIN_M, HEIGHT_MAX_M];
    const clamped = roundCm(clamp(nextRaw, bounds[0]!, bounds[1]!));
    dispatchCommand({
      type: "resize_room",
      [axis]: clamped,
      wallMode,
    });
  };

  const commitDimDraft = (axis: "widthM" | "depthM" | "heightM") => {
    const raw = dimDrafts[axis];
    setDimDrafts((prev) => {
      const next = { ...prev };
      delete next[axis];
      return next;
    });
    if (raw === undefined) return;
    const trimmed = raw.trim().toLowerCase().replace(/,/g, ".");
    if (!trimmed) return;
    // Allow users to type explicit unit suffixes like "520cm" or "5.2m" regardless of active toggle
    const isExplicitCm = trimmed.endsWith("cm");
    const isExplicitM = !isExplicitCm && trimmed.endsWith("m");
    const numericPart = Number.parseFloat(trimmed.replace(/(cm|m)$/i, "").trim());
    if (!Number.isFinite(numericPart) || numericPart <= 0) return;
    const nextMetres = isExplicitCm
      ? numericPart / 100
      : isExplicitM
        ? numericPart
        : unit === "cm"
          ? numericPart / 100
          : numericPart;
    handleResizeDimension(axis, nextMetres);
  };

  const handleNudgeOpening = (openingId: string, deltaM: number) => {
    dispatchCommand({
      type: "move_opening",
      openingId,
      deltaM,
    });
  };

  const handleCenterOpening = (openingId: string) => {
    dispatchCommand({
      type: "move_opening",
      openingId,
      offsetM: 0,
    });
  };

  const selectedOpeningEntry =
    openingItems.find((item) => item.opening.id === selectedOpeningId) ?? openingItems[0] ?? null;

  const activeRoomAreaSqm = (doc.room.dimsM.widthM * doc.room.dimsM.depthM).toFixed(1);

  const orderedRoomsForSvg = [
    ...liveRooms.filter((r) => r.id !== activePlanRoom.id),
    activePlanRoom,
  ];

  const surfaceText = isDark ? "text-[var(--ivory-50)]" : "text-[var(--ink)]";
  const cardIdleClass = isDark
    ? "border-[color-mix(in_srgb,var(--gold-400)_22%,transparent)] bg-[var(--ivory-50)]/5 hover:border-[var(--gold-400)]/55 hover:bg-[var(--ivory-50)]/10"
    : "border-[color-mix(in_srgb,var(--burgundy-800)_14%,transparent)] bg-[var(--white)]/70 hover:border-[var(--burgundy-800)]/35 hover:bg-[var(--white)]/95";
  const cardActiveClass = isDark
    ? "border-[var(--gold-400)] bg-[var(--burgundy-800)]/78 ring-1 ring-[var(--gold-400)]/45"
    : "border-[var(--gold-700)] bg-[var(--ivory-100)]/95 ring-1 ring-[var(--gold-700)]/40";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Floor plan and house layout studio"
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex w-full max-w-[100vw] items-end justify-center overflow-hidden bg-[color-mix(in_srgb,var(--burgundy-950)_52%,transparent)] backdrop-blur-sm md:items-center md:p-5"
    >
      <div
        className={`glass-surface-strong fixed inset-x-0 bottom-0 flex max-h-[92dvh] w-full max-w-full min-w-0 flex-col overflow-hidden rounded-t-3xl md:static md:max-h-[min(90dvh,840px)] md:w-full md:max-w-[1120px] md:rounded-3xl ${surfaceText}`}
      >
        {/* Mobile sheet drag cue */}
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <span
            className={`h-1 w-10 rounded-full ${
              isDark ? "bg-[var(--ivory-50)]/28" : "bg-[var(--burgundy-800)]/22"
            }`}
          />
        </div>

        {/* Header */}
        <header
          className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3 md:px-7 md:py-4 ${glass.divider}`}
        >
          <div className="min-w-0">
            <p className={`font-micro truncate text-[10px] ${glass.muted}`}>
              Architectural Blueprint · {activeHouseType.name} · {totalPlanAreaSqm} m²
            </p>
            <h2 className={`font-display mt-0.5 truncate text-xl sm:text-2xl md:text-3xl ${glass.heading}`}>
              Floor Plan &amp; Residence Layout
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Unit display toggle (m / cm) */}
            <div
              role="group"
              aria-label="Measurement display unit"
              className={`hidden rounded-full border p-0.5 text-xs sm:inline-flex ${glass.divider}`}
            >
              {(["m", "cm"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`min-h-[36px] rounded-full px-3 font-medium transition-colors ${
                    unit === u ? glass.activePill : glass.inactivePill
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close floor plan editor"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Scrollable Body */}
        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 w-full max-w-full min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-4 py-4 md:px-7 md:py-5"
        >
          {/* 1. House Type Selector (all 6 residential types) */}
          <section aria-labelledby="fp-house-type-heading" className="w-full min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="fp-house-type-heading" className={`font-micro text-[10px] ${glass.muted}`}>
                Residence Type (6 Nigerian &amp; Modern Typologies)
              </h3>
              <p className={`text-xs ${glass.muted}`}>{activeHouseType.tagline}</p>
            </div>

            <div
              role="radiogroup"
              aria-label="Residential house types"
              className="no-scrollbar mt-2 flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-6 lg:overflow-visible"
            >
              {ALL_HOUSE_TYPES.map((ht) => {
                const active = doc.houseType === ht.id;
                return (
                  <button
                    key={ht.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={readOnly || busyBtn !== null}
                    aria-busy={busyBtn === `ht-${ht.id}`}
                    onClick={() => runBtn(`ht-${ht.id}`, () => onSelectHouseType(ht.id), 220)}
                    className={`flex min-h-[44px] min-w-[146px] shrink-0 flex-col justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all disabled:opacity-60 lg:min-w-0 ${
                      active ? cardActiveClass : cardIdleClass
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className={`text-xs font-semibold ${glass.heading}`}>
                        {ht.shortName}
                      </span>
                      {busyBtn === `ht-${ht.id}` ? (
                        <Loader2 size={12} className={`shrink-0 animate-spin ${glass.badge}`} aria-hidden="true" />
                      ) : active ? (
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                            isDark
                              ? "bg-[var(--gold-400)] text-[var(--burgundy-950)]"
                              : "bg-[var(--burgundy-800)] text-[var(--ivory-50)]"
                          }`}
                        >
                          <Check size={10} aria-hidden="true" />
                        </span>
                      ) : null}
                    </div>
                    <span className={`mt-1 text-[11px] tabular-nums ${glass.muted}`}>
                      ~{ht.typicalAreaSqm} m²
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Layout Template Picker */}
          <section aria-labelledby="fp-template-heading" className="mt-4 w-full min-w-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 id="fp-template-heading" className={`font-micro text-[10px] ${glass.muted}`}>
                Floor Plan Arrangement · {activeHouseType.name}
              </h3>
              <div
                role="group"
                aria-label="Measurement display unit mobile"
                className={`inline-flex rounded-full border p-0.5 text-[11px] sm:hidden ${glass.divider}`}
              >
                {(["m", "cm"] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    aria-pressed={unit === u}
                    onClick={() => setUnit(u)}
                    className={`min-h-[34px] rounded-full px-2.5 font-medium transition-colors ${
                      unit === u ? glass.activePill : glass.inactivePill
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            <div
              role="radiogroup"
              aria-label="Layout templates"
              className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-4"
            >
              {templates.map((tpl) => {
                const active = doc.floorPlan.templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    disabled={readOnly || busyBtn !== null}
                    aria-busy={busyBtn === `tpl-${tpl.id}`}
                    onClick={() => runBtn(`tpl-${tpl.id}`, () => handleApplyTemplate(tpl.id), 220)}
                    className={`flex min-h-[44px] flex-col justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all disabled:opacity-60 ${
                      active ? cardActiveClass : cardIdleClass
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${glass.heading}`}>
                        {busyBtn === `tpl-${tpl.id}` ? (
                          <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                        ) : null}
                        {tpl.style}
                      </span>
                      <span className={`text-[11px] tabular-nums ${glass.muted}`}>
                        {tpl.rooms.length} rooms
                      </span>
                    </div>
                    <p className={`mt-1 hidden line-clamp-2 text-[11px] leading-snug sm:block ${glass.muted}`}>
                      {tpl.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Main Split: Interactive SVG 2D Architectural Blueprint + Live Room Controls */}
          <div className="mt-5 grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            {/* Interactive Blueprint Canvas */}
            <section
              aria-labelledby="fp-blueprint-heading"
              className={`flex min-w-0 w-full max-w-full flex-col overflow-hidden rounded-2xl border p-3.5 md:p-4 ${
                isDark
                  ? "border-[color-mix(in_srgb,var(--gold-400)_26%,transparent)] bg-[color-mix(in_srgb,var(--burgundy-950)_72%,transparent)]"
                  : "border-[color-mix(in_srgb,var(--burgundy-800)_14%,transparent)] bg-[var(--ivory-50)]/85"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
                <div className="flex items-center gap-2">
                  <Compass size={15} className={glass.badge} aria-hidden="true" />
                  <h3 id="fp-blueprint-heading" className={`text-xs font-semibold ${glass.heading}`}>
                    {canvasMode === "draw" ? "Draw Your Space" : "Interactive 2D Blueprint"}
                  </h3>
                </div>
                <div
                  role="group"
                  aria-label="Floor plan canvas mode"
                  className={`inline-flex rounded-full border p-0.5 text-[11px] ${glass.divider}`}
                >
                  <button
                    type="button"
                    aria-pressed={canvasMode === "blueprint"}
                    aria-busy={busyBtn === "mode-bp"}
                    disabled={busyBtn !== null}
                    onClick={() => runBtn("mode-bp", () => setCanvasMode("blueprint"), 140)}
                    className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full px-2.5 font-medium transition-colors disabled:opacity-70 ${
                      canvasMode === "blueprint" ? glass.activePill : glass.inactivePill
                    }`}
                  >
                    {busyBtn === "mode-bp" ? (
                      <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>2D Blueprint</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={canvasMode === "draw"}
                    aria-busy={busyBtn === "mode-draw"}
                    disabled={busyBtn !== null}
                    onClick={() =>
                      runBtn(
                        "mode-draw",
                        () => {
                          setInlineWallEdit(null);
                          setCanvasMode("draw");
                        },
                        140,
                      )
                    }
                    className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full px-2.5 font-medium transition-colors disabled:opacity-70 ${
                      canvasMode === "draw" ? glass.activePill : glass.inactivePill
                    }`}
                  >
                    {busyBtn === "mode-draw" ? (
                      <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                    ) : (
                      <Pencil size={11} aria-hidden="true" />
                    )}
                    <span>Draw Layout</span>
                  </button>
                </div>
              </div>

              {canvasMode === "draw" ? (
                <FloorPlanSketchCanvas
                  roomLabel={activePlanRoom.label}
                  initialWidthM={doc.room.dimsM.widthM}
                  initialDepthM={doc.room.dimsM.depthM}
                  initialHeightM={doc.room.dimsM.heightM}
                  unit={unit}
                  isDark={isDark}
                  readOnly={readOnly}
                  onApplyTo3D={({ widthM, depthM, heightM, sketch }) => {
                    // Convert drawn canvas points to bounding-box centered room coordinates (metres).
                    // If the shape is a pure axis-aligned 4-corner rectangle, clear customPolygon
                    // so standard recessed window/door cutouts keep fitting seamlessly.
                    const pts = sketch.points;
                    let customPolygon: Array<{ xM: number; zM: number }> | null = null;
                    if (pts.length >= 3) {
                      let minX = Infinity;
                      let maxX = -Infinity;
                      let minY = Infinity;
                      let maxY = -Infinity;
                      for (const p of pts) {
                        if (p.xM < minX) minX = p.xM;
                        if (p.xM > maxX) maxX = p.xM;
                        if (p.yM < minY) minY = p.yM;
                        if (p.yM > maxY) maxY = p.yM;
                      }
                      const rawW = Math.max(0.5, maxX - minX);
                      const rawD = Math.max(0.5, maxY - minY);
                      const cx = (minX + maxX) / 2;
                      const cy = (minY + maxY) / 2;
                      const scaleX = widthM / rawW;
                      const scaleZ = depthM / rawD;

                      const polyArea = Math.abs(
                        pts.reduce((acc, p, idx) => {
                          const next = pts[(idx + 1) % pts.length]!;
                          return acc + (p.xM * next.yM - next.xM * p.yM);
                        }, 0) * 0.5,
                      );
                      const isAxisAlignedRect =
                        pts.length === 4 &&
                        polyArea > 0.5 &&
                        pts.every((p, idx) => {
                          const next = pts[(idx + 1) % pts.length]!;
                          return (
                            Math.abs(p.xM - next.xM) < 0.04 ||
                            Math.abs(p.yM - next.yM) < 0.04
                          );
                        });

                      if (!isAxisAlignedRect) {
                        customPolygon = pts.map((p) => ({
                          xM: Math.round((p.xM - cx) * scaleX * 1000) / 1000,
                          zM: Math.round((p.yM - cy) * scaleZ * 1000) / 1000,
                        }));
                      }
                    }

                    dispatchCommand({
                      type: "resize_room",
                      widthM,
                      depthM,
                      heightM,
                      wallMode: "expand",
                      customPolygon,
                    });
                    // Switch right back to the 2D blueprint after the confirmation paints
                    // so the user immediately sees the transformed room shape & new W × D dimensions.
                    window.setTimeout(() => setCanvasMode("blueprint"), 420);
                  }}
                />
              ) : (
                <>
              {/* Quick room tap pills for effortless touch & screen-reader switching */}
              <div
                role="tablist"
                aria-label="Rooms in floor plan"
                className="no-scrollbar mb-3 flex items-center gap-1.5 overflow-x-auto pb-0.5"
              >
                {liveRooms.map((room) => {
                  const isActive = room.id === activePlanRoom.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-busy={busyBtn === `room-${room.id}`}
                      disabled={busyBtn !== null}
                      onClick={() => runBtn(`room-${room.id}`, () => onSelectRoom(room.id), 220)}
                      className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-70 md:min-h-[34px] ${
                        isActive
                          ? glass.activePill
                          : `${glass.divider} ${glass.inactivePill}`
                      }`}
                    >
                      {busyBtn === `room-${room.id}` ? (
                        <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                      ) : null}
                      <span>{room.label}</span>
                      <span className="opacity-70 tabular-nums">
                        {unit === "cm"
                          ? `${Math.round(room.widthM * 100)}×${Math.round(room.depthM * 100)}`
                          : `${room.widthM.toFixed(1)}×${room.depthM.toFixed(1)}m`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Proportional SVG Architectural Floor Plan */}
              <div
                className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border ${
                  isDark
                    ? "border-[color-mix(in_srgb,var(--gold-400)_22%,transparent)] bg-[var(--burgundy-950)]/85"
                    : "border-[color-mix(in_srgb,var(--burgundy-800)_12%,transparent)] bg-[var(--white)]/80"
                }`}
              >
                <svg
                  viewBox={`${blueprintBounds.vbX} ${blueprintBounds.vbY} ${blueprintBounds.vbW} ${blueprintBounds.vbH}`}
                  className="h-full w-full select-none"
                  role="img"
                  aria-label={`Architectural floor plan showing ${liveRooms.length} rooms; active room is ${activePlanRoom.label}`}
                >
                  {/* 1-metre architectural reference grid */}
                  <g aria-hidden="true">
                    {gridLines.xs.map((gx) => (
                      <line
                        key={`gx_${gx}`}
                        x1={gx}
                        y1={blueprintBounds.vbY}
                        x2={gx}
                        y2={blueprintBounds.vbY + blueprintBounds.vbH}
                        stroke={
                          isDark ? "rgba(217,165,102,0.08)" : "rgba(74,14,30,0.06)"
                        }
                        strokeWidth={1}
                        strokeDasharray="4 6"
                      />
                    ))}
                    {gridLines.zs.map((gz) => (
                      <line
                        key={`gz_${gz}`}
                        x1={blueprintBounds.vbX}
                        y1={gz}
                        x2={blueprintBounds.vbX + blueprintBounds.vbW}
                        y2={gz}
                        stroke={
                          isDark ? "rgba(217,165,102,0.08)" : "rgba(74,14,30,0.06)"
                        }
                        strokeWidth={1}
                        strokeDasharray="4 6"
                      />
                    ))}
                  </g>

                  {/* Rooms (inactive first, active on top so its walls & furniture never clip) */}
                  {orderedRoomsForSvg.map((room) => {
                    const isActive = room.id === activePlanRoom.id;
                    const rx = room.xM * SVG_SCALE;
                    const ry = room.zM * SVG_SCALE;
                    const rw = room.widthM * SVG_SCALE;
                    const rd = room.depthM * SVG_SCALE;

                    const openingsForRoom: readonly RoomOpening[] = isActive
                      ? doc.room.openings
                      : (activeTemplate?.rooms.find((tr) => tr.roomId === room.id)?.openings ??
                        []);

                    const roomDimLabel =
                      unit === "cm"
                        ? `${Math.round(room.widthM * 100)} × ${Math.round(room.depthM * 100)} cm`
                        : `${room.widthM.toFixed(2)} × ${room.depthM.toFixed(2)} m`;

                    return (
                      <g
                        key={room.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`Enter ${room.label}, ${roomDimLabel}${isActive ? ", currently active in 3D" : ""}`}
                        onClick={() => onSelectRoom(room.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectRoom(room.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        {/* Room Floor Slab (renders custom drawn polygon when applied!) */}
                        {isActive &&
                        doc.room.customPolygon &&
                        doc.room.customPolygon.length >= 3 ? (
                          <polygon
                            points={doc.room.customPolygon
                              .map(
                                (p) =>
                                  `${(room.xM + room.widthM / 2 + p.xM) * SVG_SCALE},${(room.zM + room.depthM / 2 + p.zM) * SVG_SCALE}`,
                              )
                              .join(" ")}
                            fill={
                              isDark
                                ? "rgba(88, 34, 45, 0.56)"
                                : "rgba(242, 236, 226, 0.96)"
                            }
                            stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                            strokeWidth={8}
                            strokeLinejoin="miter"
                          />
                        ) : (
                        <rect
                          x={rx}
                          y={ry}
                          width={rw}
                          height={rd}
                          fill={
                            isActive
                              ? isDark
                                ? "rgba(88, 34, 45, 0.42)"
                                : "rgba(242, 236, 226, 0.92)"
                              : isDark
                                ? "rgba(250, 247, 242, 0.04)"
                                : "rgba(74, 14, 30, 0.03)"
                          }
                          stroke={
                            isActive
                              ? isDark
                                ? "var(--gold-400)"
                                : "var(--burgundy-800)"
                              : isDark
                                ? "rgba(250, 247, 242, 0.32)"
                                : "rgba(74, 14, 30, 0.28)"
                          }
                          strokeWidth={isActive ? 8 : 4}
                        />
                        )}

                        {/* Subtle inner architectural wall double-line on active room (suppressed for custom polygons) */}
                        {isActive &&
                        !(doc.room.customPolygon && doc.room.customPolygon.length >= 3) ? (
                          <rect
                            x={rx + 6}
                            y={ry + 6}
                            width={Math.max(0, rw - 12)}
                            height={Math.max(0, rd - 12)}
                            fill="none"
                            stroke={
                              isDark
                                ? "rgba(217, 165, 102, 0.28)"
                                : "rgba(138, 106, 42, 0.28)"
                            }
                            strokeWidth={1.25}
                          />
                        ) : null}

                        {/* Live Furniture Silhouettes inside active room */}
                        {isActive ? (
                          <BlueprintFurnitureLayer
                            objects={Object.values(doc.objects)}
                            roomCenterX={room.xM + room.widthM / 2}
                            roomCenterZ={room.zM + room.depthM / 2}
                            isDark={isDark}
                          />
                        ) : null}

                        {/* Architectural Doors, Windows & Archways */}
                        {openingsForRoom.map((opening) => (
                          <BlueprintOpening
                            key={opening.id}
                            opening={opening}
                            roomX={room.xM}
                            roomZ={room.zM}
                            roomW={room.widthM}
                            roomD={room.depthM}
                            polygonPlacement={
                              isActive
                                ? activeOpeningPolygonPlacements?.get(opening.id)
                                : undefined
                            }
                            isActiveRoom={isActive}
                            isSelected={isActive && opening.id === selectedOpeningEntry?.opening.id}
                            isDark={isDark}
                            onSelect={
                              isActive ? () => setSelectedOpeningId(opening.id) : undefined
                            }
                          />
                        ))}

                        {/* Room Name & Metric Dimensions Tag */}
                        <g pointerEvents="none">
                          <text
                            x={rx + rw / 2}
                            y={ry + (isActive ? 28 : rd / 2 - 6)}
                            textAnchor="middle"
                            fontSize={isActive ? 20 : 18}
                            fontWeight={isActive ? 600 : 500}
                            fill={
                              isActive
                                ? isDark
                                  ? "var(--ivory-50)"
                                  : "var(--burgundy-950)"
                                : isDark
                                  ? "rgba(250,247,242,0.72)"
                                  : "rgba(42,12,22,0.68)"
                            }
                          >
                            {room.label}
                          </text>
                          <text
                            x={rx + rw / 2}
                            y={ry + (isActive ? 49 : rd / 2 + 16)}
                            textAnchor="middle"
                            fontSize={14}
                            fill={
                              isActive
                                ? isDark
                                  ? "var(--gold-300)"
                                  : "var(--burgundy-700)"
                                : isDark
                                  ? "rgba(250,247,242,0.52)"
                                  : "rgba(42,12,22,0.52)"
                            }
                          >
                            {roomDimLabel}
                          </text>
                        </g>

                        {/* Clickable External Width & Depth Architectural Callout Lines for Active Room */}
                        {isActive ? (
                          <g>
                            {/* Clickable Width callout above north wall */}
                            <g
                              role="button"
                              tabIndex={0}
                              aria-label={`Edit room width (${formatMetres(room.widthM)})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (readOnly) return;
                                setInlineWallEdit({
                                  axis: "widthM",
                                  value:
                                    unit === "cm"
                                      ? String(Math.round(room.widthM * 100))
                                      : room.widthM.toFixed(2),
                                });
                              }}
                              className="cursor-pointer"
                            >
                              <line
                                x1={rx}
                                y1={ry - 24}
                                x2={rx + rw}
                                y2={ry - 24}
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.5}
                              />
                              <line
                                x1={rx}
                                y1={ry - 31}
                                x2={rx}
                                y2={ry - 17}
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.5}
                              />
                              <line
                                x1={rx + rw}
                                y1={ry - 31}
                                x2={rx + rw}
                                y2={ry - 17}
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.5}
                              />
                              <rect
                                x={rx + rw / 2 - 48}
                                y={ry - 50}
                                width={96}
                                height={24}
                                rx={12}
                                fill={
                                  inlineWallEdit?.axis === "widthM"
                                    ? "#C5A059"
                                    : isDark
                                      ? "rgba(26,7,14,0.92)"
                                      : "rgba(255,252,246,0.96)"
                                }
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.4}
                              />
                              <text
                                x={rx + rw / 2}
                                y={ry - 34}
                                textAnchor="middle"
                                fontSize={13.5}
                                fontWeight={600}
                                fill={
                                  inlineWallEdit?.axis === "widthM"
                                    ? "#180A0F"
                                    : isDark
                                      ? "var(--gold-300)"
                                      : "var(--burgundy-800)"
                                }
                              >
                                W {unit === "cm" ? formatCm(room.widthM) : formatMetres(room.widthM)} ✎
                              </text>
                            </g>

                            {/* Clickable Depth callout left of west wall */}
                            <g
                              role="button"
                              tabIndex={0}
                              aria-label={`Edit room depth (${formatMetres(room.depthM)})`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (readOnly) return;
                                setInlineWallEdit({
                                  axis: "depthM",
                                  value:
                                    unit === "cm"
                                      ? String(Math.round(room.depthM * 100))
                                      : room.depthM.toFixed(2),
                                });
                              }}
                              className="cursor-pointer"
                            >
                              <line
                                x1={rx - 24}
                                y1={ry}
                                x2={rx - 24}
                                y2={ry + rd}
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.5}
                              />
                              <line
                                x1={rx - 31}
                                y1={ry}
                                x2={rx - 17}
                                y2={ry}
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.5}
                              />
                              <line
                                x1={rx - 31}
                                y1={ry + rd}
                                x2={rx - 17}
                                y2={ry + rd}
                                stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                strokeWidth={1.5}
                              />
                              <g transform={`rotate(-90 ${rx - 38} ${ry + rd / 2})`}>
                                <rect
                                  x={rx - 38 - 48}
                                  y={ry + rd / 2 - 12}
                                  width={96}
                                  height={24}
                                  rx={12}
                                  fill={
                                    inlineWallEdit?.axis === "depthM"
                                      ? "#C5A059"
                                      : isDark
                                        ? "rgba(26,7,14,0.92)"
                                        : "rgba(255,252,246,0.96)"
                                  }
                                  stroke={isDark ? "var(--gold-400)" : "var(--burgundy-800)"}
                                  strokeWidth={1.4}
                                />
                                <text
                                  x={rx - 38}
                                  y={ry + rd / 2 + 4}
                                  textAnchor="middle"
                                  fontSize={13.5}
                                  fontWeight={600}
                                  fill={
                                    inlineWallEdit?.axis === "depthM"
                                      ? "#180A0F"
                                      : isDark
                                        ? "var(--gold-300)"
                                        : "var(--burgundy-800)"
                                  }
                                >
                                  D {unit === "cm" ? formatCm(room.depthM) : formatMetres(room.depthM)} ✎
                                </text>
                              </g>
                            </g>
                          </g>
                        ) : null}
                      </g>
                    );
                  })}
                </svg>

                {/* Floating Inline Wall Dimension Editor when clicking W or D callout directly on blueprint */}
                {inlineWallEdit ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const raw = inlineWallEdit.value.trim().toLowerCase().replace(/,/g, ".");
                      const isCm = raw.endsWith("cm");
                      const isM = !isCm && raw.endsWith("m");
                      const num = Number.parseFloat(raw.replace(/(cm|m)$/i, "").trim());
                      runBtn("inline-set", () => {
                        if (Number.isFinite(num) && num > 0) {
                          const metres = isCm
                            ? num / 100
                            : isM
                              ? num
                              : unit === "cm"
                                ? num / 100
                                : num;
                          handleResizeDimension(inlineWallEdit.axis, metres);
                        }
                        setInlineWallEdit(null);
                      }, 180);
                    }}
                    className={`absolute top-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border px-3 py-1.5 shadow-lg backdrop-blur-md ${
                      isDark
                        ? "border-[var(--gold-400)]/55 bg-[var(--burgundy-950)]/95"
                        : "border-[var(--burgundy-800)]/30 bg-[#FAF6EE]/96"
                    }`}
                  >
                    <span className={`font-mono text-[10px] tracking-[0.12em] uppercase ${glass.muted}`}>
                      {inlineWallEdit.axis === "widthM" ? "Width" : "Depth"} ({unit})
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoFocus
                      value={inlineWallEdit.value}
                      onChange={(e) =>
                        setInlineWallEdit((prev) => (prev ? { ...prev, value: e.target.value } : null))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setInlineWallEdit(null);
                      }}
                      className={`w-18 rounded-full border px-2 py-0.5 text-center font-mono text-xs ${glass.divider} bg-transparent ${glass.heading}`}
                    />
                    <button
                      type="submit"
                      disabled={busyBtn === "inline-set"}
                      aria-busy={busyBtn === "inline-set"}
                      className={`inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-medium disabled:opacity-65 ${glass.activePill}`}
                    >
                      {busyBtn === "inline-set" ? (
                        <Loader2 size={11} className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Check size={11} aria-hidden="true" />
                      )}
                      {busyBtn === "inline-set" ? "Setting…" : "Set"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setInlineWallEdit(null)}
                      aria-label="Cancel inline wall edit"
                      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border ${glass.divider} ${glass.inactivePill}`}
                    >
                      <X size={11} aria-hidden="true" />
                    </button>
                  </form>
                ) : null}

                {/* Compass / North cue */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute right-2.5 bottom-2.5 flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium ${glass.divider} ${glass.muted}`}
                >
                  <span>Click W / D to edit</span>
                  <span>·</span>
                  <span>N ↑</span>
                  <span>·</span>
                  <span>1 grid = 1 m</span>
                </div>
              </div>

              {/* Blueprint Legend */}
              <div className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] ${glass.muted}`}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-block h-2.5 w-2.5 rounded-xs border ${
                        isDark
                          ? "border-[var(--gold-400)] bg-[var(--burgundy-700)]"
                          : "border-[var(--burgundy-800)] bg-[var(--ivory-100)]"
                      }`}
                    />
                    Active 3D room
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-block h-0.5 w-3.5 ${
                        isDark ? "bg-[var(--gold-300)]" : "bg-[var(--burgundy-800)]"
                      }`}
                    />
                    Door swing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`inline-block h-1 w-3.5 border-y ${
                        isDark ? "border-[var(--ivory-50)]" : "border-[var(--gold-700)]"
                      }`}
                    />
                    Window
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {doc.room.customPolygon && doc.room.customPolygon.length >= 3 ? (
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        runBtn("reset-rect", () =>
                          dispatchCommand({
                            type: "resize_room",
                            widthM: doc.room.dimsM.widthM,
                            depthM: doc.room.dimsM.depthM,
                            heightM: doc.room.dimsM.heightM,
                            wallMode: "expand",
                            customPolygon: null,
                          }),
                        )
                      }
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium ${glass.divider} ${glass.inactivePill}`}
                    >
                      {busyBtn === "reset-rect" ? (
                        <Loader2 size={10} className="animate-spin" aria-hidden="true" />
                      ) : null}
                      <span>Custom {doc.room.customPolygon.length}-wall · Reset rect</span>
                    </button>
                  ) : null}
                  <span className="tabular-nums">
                    {activePlanRoom.label}: <strong className={glass.heading}>{activeRoomAreaSqm} m²</strong>
                  </span>
                </div>
              </div>
                </>
              )}
            </section>

            {/* Live Room Dimensions & Door/Window Adjusters */}
            <div className="flex min-w-0 w-full max-w-full flex-col gap-4">
              {/* Live Room Dimensions */}
              <section
                aria-labelledby="fp-dims-heading"
                className={`min-w-0 w-full overflow-hidden rounded-2xl border p-3.5 sm:p-4 ${
                  isDark
                    ? "border-[color-mix(in_srgb,var(--gold-400)_24%,transparent)] bg-[var(--ivory-50)]/5"
                    : "border-[color-mix(in_srgb,var(--burgundy-800)_14%,transparent)] bg-[var(--white)]/75"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Ruler size={15} className={glass.badge} aria-hidden="true" />
                    <h3 id="fp-dims-heading" className={`text-xs font-semibold ${glass.heading}`}>
                      Live Room Dimensions
                    </h3>
                  </div>

                  {/* Precision step toggle: 10 cm or 1 cm */}
                  <div
                    role="group"
                    aria-label="Dimension adjustment step"
                    className={`inline-flex rounded-full border p-0.5 text-[11px] ${glass.divider}`}
                  >
                    {([10, 1] as const).map((step) => (
                      <button
                        key={step}
                        type="button"
                        aria-pressed={stepCm === step}
                        onClick={() => setStepCm(step)}
                        className={`min-h-[34px] rounded-full px-2.5 font-medium transition-colors ${
                          stepCm === step ? glass.activePill : glass.inactivePill
                        }`}
                      >
                        {step} cm
                      </button>
                    ))}
                  </div>
                </div>

                <p className={`mt-1 text-[11px] ${glass.muted}`}>
                  Type exact custom {unit} values or slide — attached rooms stay flush live with 3D walls.
                </p>

                {/* Attached Wall Propagation Mode */}
                {liveRooms.length > 1 ? (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className={`text-[11px] font-medium ${glass.muted}`}>
                      Attached walls:
                    </span>
                    <div
                      role="group"
                      aria-label="Attached wall resize mode"
                      className={`inline-flex rounded-full border p-0.5 text-[11px] ${glass.divider}`}
                    >
                      {(
                        [
                          { id: "expand" as const, label: "Sync Attached" },
                          { id: "partition" as const, label: "Shift Shared Wall" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={wallMode === opt.id}
                          onClick={() => setWallMode(opt.id)}
                          className={`min-h-[32px] rounded-full px-2.5 font-medium transition-colors ${
                            wallMode === opt.id ? glass.activePill : glass.inactivePill
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="mt-3.5 space-y-3.5">
                  {(
                    [
                      {
                        axis: "widthM" as const,
                        label: "Room Width",
                        value: doc.room.dimsM.widthM,
                        min: WIDTH_MIN_M,
                        max: WIDTH_MAX_M,
                      },
                      {
                        axis: "depthM" as const,
                        label: "Room Depth",
                        value: doc.room.dimsM.depthM,
                        min: DEPTH_MIN_M,
                        max: DEPTH_MAX_M,
                      },
                      {
                        axis: "heightM" as const,
                        label: "Ceiling Height",
                        value: doc.room.dimsM.heightM,
                        min: HEIGHT_MIN_M,
                        max: HEIGHT_MAX_M,
                      },
                    ] as const
                  ).map(({ axis, label, value, min, max }) => {
                    const formattedValue =
                      unit === "cm" ? String(Math.round(value * 100)) : value.toFixed(2);
                    const inputValue = dimDrafts[axis] ?? formattedValue;
                    return (
                      <div key={axis} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor={`fp-input-${axis}`}
                            className={`text-xs font-medium ${glass.heading}`}
                          >
                            {label}
                          </label>
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[11px] tabular-nums ${glass.muted}`}>
                              {unit === "cm" ? formatMetres(value) : formatCm(value)}
                            </span>
                            <div
                              className={`inline-flex items-center rounded-lg border px-2 py-0.5 transition-colors ${glass.divider} ${
                                isDark
                                  ? "bg-[var(--burgundy-950)]/65 focus-within:border-[var(--gold-400)]"
                                  : "bg-[var(--ivory-50)] focus-within:border-[var(--burgundy-800)]/55"
                              }`}
                            >
                              <input
                                id={`fp-input-${axis}`}
                                type="text"
                                inputMode="decimal"
                                disabled={readOnly}
                                aria-label={`Custom ${label} in ${unit === "cm" ? "centimetres" : "metres"}`}
                                value={inputValue}
                                onFocus={(e) => {
                                  setDimDrafts((prev) => ({
                                    ...prev,
                                    [axis]: prev[axis] ?? formattedValue,
                                  }));
                                  e.currentTarget.select();
                                }}
                                onChange={(e) =>
                                  setDimDrafts((prev) => ({ ...prev, [axis]: e.target.value }))
                                }
                                onBlur={() => commitDimDraft(axis)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    commitDimDraft(axis);
                                    e.currentTarget.blur();
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setDimDrafts((prev) => {
                                      const next = { ...prev };
                                      delete next[axis];
                                      return next;
                                    });
                                    e.currentTarget.blur();
                                  }
                                }}
                                className={`w-14 bg-transparent text-right text-xs font-semibold tabular-nums focus:outline-none disabled:opacity-45 ${glass.heading}`}
                              />
                              <span className={`ml-1 text-[10px] font-medium ${glass.muted}`}>
                                {unit}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={readOnly || value <= min + 0.001}
                            onClick={() => handleResizeDimension(axis, value - stepM)}
                            aria-label={`Decrease ${label} by ${stepCm} cm`}
                            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors disabled:opacity-35 md:min-h-[36px] md:min-w-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            <Minus size={14} aria-hidden="true" />
                          </button>

                          <input
                            id={`fp-slider-${axis}`}
                            type="range"
                            min={min}
                            max={max}
                            step={stepM}
                            disabled={readOnly}
                            value={value}
                            onChange={(e) =>
                              handleResizeDimension(axis, Number.parseFloat(e.target.value))
                            }
                            className="h-2 w-full cursor-pointer accent-[var(--burgundy-800)] disabled:opacity-45"
                          />

                          <button
                            type="button"
                            disabled={readOnly || value >= max - 0.001}
                            onClick={() => handleResizeDimension(axis, value + stepM)}
                            aria-label={`Increase ${label} by ${stepCm} cm`}
                            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors disabled:opacity-35 md:min-h-[36px] md:min-w-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Door & Window Position Adjustment */}
              <section
                aria-labelledby="fp-openings-heading"
                className={`min-w-0 w-full overflow-hidden rounded-2xl border p-3.5 sm:p-4 ${
                  isDark
                    ? "border-[color-mix(in_srgb,var(--gold-400)_24%,transparent)] bg-[var(--ivory-50)]/5"
                    : "border-[color-mix(in_srgb,var(--burgundy-800)_14%,transparent)] bg-[var(--white)]/75"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <DoorOpen size={15} className={glass.badge} aria-hidden="true" />
                    <h3 id="fp-openings-heading" className={`text-xs font-semibold ${glass.heading}`}>
                      Doors &amp; Windows
                    </h3>
                  </div>
                  <span className={`text-[11px] ${glass.muted}`}>
                    {openingItems.length} opening{openingItems.length === 1 ? "" : "s"}
                  </span>
                </div>

                {openingItems.length === 0 ? (
                  <p className={`mt-2 text-xs ${glass.muted}`}>
                    No adjustable doors or windows on this room envelope.
                  </p>
                ) : (
                  <>
                    {/* Opening Selector Chips */}
                    <div className="mt-2.5 flex flex-wrap gap-1.5" role="tablist" aria-label="Wall openings">
                      {openingItems.map(({ opening, label }) => {
                        const active = selectedOpeningEntry?.opening.id === opening.id;
                        return (
                          <button
                            key={opening.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => setSelectedOpeningId(opening.id)}
                            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors md:min-h-[34px] ${
                              active ? glass.activePill : `${glass.divider} ${glass.inactivePill}`
                            }`}
                          >
                            <span>{label}</span>
                            <span className="opacity-70 tabular-nums">
                              {formatCm(opening.widthM)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Selected Opening Nudge Controls */}
                    {selectedOpeningEntry ? (
                      <div
                        className={`mt-3 rounded-xl border p-3 ${glass.divider} ${
                          isDark ? "bg-[var(--burgundy-950)]/45" : "bg-[var(--ivory-50)]/75"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className={`text-xs font-semibold ${glass.heading}`}>
                              {selectedOpeningEntry.label}
                            </p>
                            <p className={`text-[11px] ${glass.muted}`}>
                              {WALL_LABELS[selectedOpeningEntry.opening.wall]} · Width{" "}
                              {unit === "cm"
                                ? formatCm(selectedOpeningEntry.opening.widthM)
                                : formatMetres(selectedOpeningEntry.opening.widthM)}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className={`font-micro block text-[9px] ${glass.muted}`}>
                              Wall Offset
                            </span>
                            <span className={`text-xs font-semibold tabular-nums ${glass.heading}`}>
                              {Math.abs(selectedOpeningEntry.opening.offsetM) < 0.005
                                ? "Centered"
                                : `${selectedOpeningEntry.opening.offsetM > 0 ? "+" : ""}${
                                    unit === "cm"
                                      ? formatCm(selectedOpeningEntry.opening.offsetM)
                                      : formatMetres(selectedOpeningEntry.opening.offsetM)
                                  }`}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-5 gap-1.5">
                          <button
                            type="button"
                            disabled={
                              readOnly ||
                              busyBtn !== null ||
                              selectedOpeningEntry.opening.offsetM <=
                                -selectedOpeningEntry.maxOffsetM + 0.001
                            }
                            aria-busy={busyBtn === "op-l10"}
                            onClick={() =>
                              runBtn("op-l10", () => handleNudgeOpening(selectedOpeningEntry.opening.id, -0.1), 100)
                            }
                            aria-label={`Move ${selectedOpeningEntry.label} left by 10 cm`}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-35 md:min-h-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            {busyBtn === "op-l10" ? (
                              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <ChevronLeft size={13} aria-hidden="true" />
                            )}
                            <span>10 cm</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              readOnly ||
                              busyBtn !== null ||
                              selectedOpeningEntry.opening.offsetM <=
                                -selectedOpeningEntry.maxOffsetM + 0.001
                            }
                            aria-busy={busyBtn === "op-l1"}
                            onClick={() =>
                              runBtn("op-l1", () => handleNudgeOpening(selectedOpeningEntry.opening.id, -0.01), 100)
                            }
                            aria-label={`Move ${selectedOpeningEntry.label} left by 1 cm`}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-35 md:min-h-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            {busyBtn === "op-l1" ? (
                              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <ChevronLeft size={13} aria-hidden="true" />
                            )}
                            <span>1 cm</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              readOnly ||
                              busyBtn !== null ||
                              Math.abs(selectedOpeningEntry.opening.offsetM) < 0.005
                            }
                            aria-busy={busyBtn === "op-center"}
                            onClick={() =>
                              runBtn("op-center", () => handleCenterOpening(selectedOpeningEntry.opening.id), 140)
                            }
                            aria-label={`Center ${selectedOpeningEntry.label} on wall`}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border text-xs font-medium transition-colors disabled:opacity-35 md:min-h-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            {busyBtn === "op-center" ? (
                              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                            ) : doneBtn === "op-center" ? (
                              <Check size={12} aria-hidden="true" />
                            ) : (
                              <RotateCcw size={12} aria-hidden="true" />
                            )}
                            <span className="hidden sm:inline">Center</span>
                          </button>

                          <button
                            type="button"
                            disabled={
                              readOnly ||
                              busyBtn !== null ||
                              selectedOpeningEntry.opening.offsetM >=
                                selectedOpeningEntry.maxOffsetM - 0.001
                            }
                            aria-busy={busyBtn === "op-r1"}
                            onClick={() =>
                              runBtn("op-r1", () => handleNudgeOpening(selectedOpeningEntry.opening.id, 0.01), 100)
                            }
                            aria-label={`Move ${selectedOpeningEntry.label} right by 1 cm`}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-35 md:min-h-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            <span>1 cm</span>
                            {busyBtn === "op-r1" ? (
                              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <ChevronRight size={13} aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={
                              readOnly ||
                              busyBtn !== null ||
                              selectedOpeningEntry.opening.offsetM >=
                                selectedOpeningEntry.maxOffsetM - 0.001
                            }
                            aria-busy={busyBtn === "op-r10"}
                            onClick={() =>
                              runBtn("op-r10", () => handleNudgeOpening(selectedOpeningEntry.opening.id, 0.1), 100)
                            }
                            aria-label={`Move ${selectedOpeningEntry.label} right by 10 cm`}
                            className={`inline-flex min-h-[44px] items-center justify-center gap-0.5 rounded-xl border text-xs font-medium transition-colors disabled:opacity-35 md:min-h-[36px] ${glass.divider} ${glass.inactivePill}`}
                          >
                            <span>10 cm</span>
                            {busyBtn === "op-r10" ? (
                              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <ChevronRight size={13} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </>
                )}
              </section>

              {/* Calm Architectural Fit Status */}
              {primaryFitNote ? (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs ${
                    isDark
                      ? "border-[color-mix(in_srgb,var(--gold-400)_35%,transparent)] bg-[var(--burgundy-800)]/45 text-[var(--ivory-50)]"
                      : "border-[color-mix(in_srgb,var(--gold-700)_30%,transparent)] bg-[var(--ivory-100)] text-[var(--ink)]"
                  }`}
                >
                  <Maximize2 size={14} className={`mt-0.5 shrink-0 ${glass.badge}`} aria-hidden="true" />
                  <span>{primaryFitNote.message}</span>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer
          className={`flex shrink-0 flex-col items-stretch justify-between gap-2.5 border-t px-4 py-3 sm:flex-row sm:items-center md:px-7 md:py-3.5 ${glass.divider}`}
        >
          <div className={`flex min-w-0 items-center gap-2 text-xs ${glass.muted}`}>
            <Layers size={14} className={`shrink-0 ${glass.badge}`} aria-hidden="true" />
            <span className="truncate">
              Viewing{" "}
              <strong className={`font-medium ${glass.heading}`}>
                {activePlanRoom.label}
              </strong>{" "}
              ({formatMetres(doc.room.dimsM.widthM)} × {formatMetres(doc.room.dimsM.depthM)} ·{" "}
              {formatMetres(doc.room.dimsM.heightM)} ceiling)
            </span>
          </div>
          <button
            type="button"
            disabled={busyBtn === "return-3d"}
            aria-busy={busyBtn === "return-3d"}
            onClick={() => runBtn("return-3d", () => onClose(), 180)}
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--burgundy-800)] px-6 text-xs font-medium text-[var(--ivory-50)] transition-colors hover:bg-[var(--burgundy-700)] disabled:opacity-75 sm:w-auto"
          >
            {busyBtn === "return-3d" ? (
              <>
                <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                <span>Returning to 3D…</span>
              </>
            ) : (
              <span>Return to 3D Room</span>
            )}
          </button>
        </footer>
      </div>
    </div>
  );
}
