"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Check, Pencil, RotateCcw, Sparkles, Square, Trash2, Undo2 } from "lucide-react";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import {
  readCustomFloorPlanSketch,
  saveCustomFloorPlanSketch,
  type CustomFloorPlanSketch,
  type DrawnWallPoint,
  type DrawnWallSegment,
} from "@/lib/floorplan-sketch";
import {
  ROOM_DEPTH_MAX_M,
  ROOM_DEPTH_MIN_M,
  ROOM_HEIGHT_MAX_M,
  ROOM_HEIGHT_MIN_M,
  ROOM_WIDTH_MAX_M,
  ROOM_WIDTH_MIN_M,
} from "@/lib/scene/floorplan";

type FloorPlanSketchCanvasProps = {
  roomLabel: string;
  initialWidthM: number;
  initialDepthM: number;
  initialHeightM: number;
  unit: "m" | "cm";
  isDark: boolean;
  readOnly?: boolean;
  onApplyTo3D: (result: {
    widthM: number;
    depthM: number;
    heightM: number;
    sketch: CustomFloorPlanSketch;
  }) => void;
};

const CANVAS_W = 800;
const CANVAS_H = 560;
const PX_PER_M = 76; // ~10.5m x 7.3m drafting table
const SNAP_M = 0.25;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function roundCm(v: number): number {
  return Math.round(v * 100) / 100;
}

function snapGrid(v: number): number {
  return Math.round(v / SNAP_M) * SNAP_M;
}

function makeRectPoints(w: number, d: number): DrawnWallPoint[] {
  const ox = roundCm((CANVAS_W / PX_PER_M - w) / 2);
  const oy = roundCm((CANVAS_H / PX_PER_M - d) / 2);
  return [
    { xM: ox, yM: oy },
    { xM: roundCm(ox + w), yM: oy },
    { xM: roundCm(ox + w), yM: roundCm(oy + d) },
    { xM: ox, yM: roundCm(oy + d) },
  ];
}

function makeLShapePoints(w: number, d: number): DrawnWallPoint[] {
  const ox = roundCm((CANVAS_W / PX_PER_M - w) / 2);
  const oy = roundCm((CANVAS_H / PX_PER_M - d) / 2);
  const cutW = roundCm(w * 0.42);
  const cutD = roundCm(d * 0.42);
  return [
    { xM: ox, yM: oy },
    { xM: roundCm(ox + w), yM: oy },
    { xM: roundCm(ox + w), yM: roundCm(oy + d - cutD) },
    { xM: roundCm(ox + w - cutW), yM: roundCm(oy + d - cutD) },
    { xM: roundCm(ox + w - cutW), yM: roundCm(oy + d) },
    { xM: ox, yM: roundCm(oy + d) },
  ];
}

function computeBounds(points: DrawnWallPoint[]) {
  if (points.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, widthM: 0, depthM: 0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.xM < minX) minX = p.xM;
    if (p.xM > maxX) maxX = p.xM;
    if (p.yM < minY) minY = p.yM;
    if (p.yM > maxY) maxY = p.yM;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    widthM: roundCm(Math.max(0.5, maxX - minX)),
    depthM: roundCm(Math.max(0.5, maxY - minY)),
  };
}

function computePolygonAreaSqm(points: DrawnWallPoint[]): number {
  if (points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    sum += a.xM * b.yM - b.xM * a.yM;
  }
  return Math.round(Math.abs(sum * 0.5) * 10) / 10;
}

function computeWalls(points: DrawnWallPoint[], closed: boolean): DrawnWallSegment[] {
  const segs: DrawnWallSegment[] = [];
  if (points.length < 2) return segs;
  const count = closed ? points.length : points.length - 1;
  for (let i = 0; i < count; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    const len = roundCm(Math.hypot(b.xM - a.xM, b.yM - a.yM));
    segs.push({
      id: `wall-${i + 1}`,
      label: `Wall ${i + 1}`,
      lengthM: len,
    });
  }
  return segs;
}

/**
 * Renders a crisp high-resolution architectural blueprint PNG from the client's drawn walls
 * for direct display in the Consultation Brief and inline attachment to the Owner Email.
 */
function renderBlueprintPng(
  points: DrawnWallPoint[],
  walls: DrawnWallSegment[],
  roomLabel: string,
  widthM: number,
  depthM: number,
  heightM: number,
  areaSqm: number,
): string {
  if (typeof document === "undefined" || points.length < 3) return "";
  const w = 960;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  // Archival ivory drafting paper background
  ctx.fillStyle = "#FAF6EE";
  ctx.fillRect(0, 0, w, h);

  // Subtle 1m architectural grid
  const bounds = computeBounds(points);
  const padX = 120;
  const padTop = 105;
  const padBottom = 115;
  const availW = w - padX * 2;
  const availH = h - padTop - padBottom;
  const scale = Math.min(availW / Math.max(1, bounds.widthM), availH / Math.max(1, bounds.depthM));
  const offsetX = (w - bounds.widthM * scale) / 2 - bounds.minX * scale;
  const offsetY = padTop + (availH - bounds.depthM * scale) / 2 - bounds.minY * scale;

  ctx.strokeStyle = "rgba(74, 14, 30, 0.065)";
  ctx.lineWidth = 1;
  const stepPx = Math.max(24, scale);
  for (let gx = offsetX % stepPx; gx < w; gx += stepPx) {
    ctx.beginPath();
    ctx.moveTo(gx, 60);
    ctx.lineTo(gx, h - 68);
    ctx.stroke();
  }
  for (let gy = offsetY % stepPx; gy < h - 68; gy += stepPx) {
    if (gy < 60) continue;
    ctx.beginPath();
    ctx.moveTo(32, gy);
    ctx.lineTo(w - 32, gy);
    ctx.stroke();
  }

  // Title header block
  ctx.fillStyle = "#7A5E35";
  ctx.font = "600 12px monospace";
  ctx.fillText("AURÉVE STUDIO · CLIENT ARCHITECTURAL LAYOUT", 40, 38);
  ctx.fillStyle = "#2A0C16";
  ctx.font = "600 22px Georgia, serif";
  ctx.fillText(`${roomLabel} — Custom Drawn Plan`, 40, 66);

  // Floor polygon fill & masonry perimeter walls
  ctx.beginPath();
  points.forEach((p, idx) => {
    const px = p.xM * scale + offsetX;
    const py = p.yM * scale + offsetY;
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(232, 222, 206, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "#3A0B18";
  ctx.lineWidth = 7;
  ctx.lineJoin = "miter";
  ctx.stroke();

  // Inner subtle architectural trim line
  ctx.strokeStyle = "rgba(197, 160, 89, 0.65)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Wall corner nodes & exact length callout pills
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % points.length]!;
    const ax = a.xM * scale + offsetX;
    const ay = a.yM * scale + offsetY;
    const bx = b.xM * scale + offsetX;
    const by = b.yM * scale + offsetY;

    // Corner dot
    ctx.fillStyle = "#C5A059";
    ctx.beginPath();
    ctx.arc(ax, ay, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2A0C16";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Wall midpoint pill label
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const dx = bx - ax;
    const dy = by - ay;
    const lenPx = Math.max(1, Math.hypot(dx, dy));
    // Outward normal nudge
    const nx = (dy / lenPx) * 22;
    const ny = (-dx / lenPx) * 22;
    const lx = mx + nx;
    const ly = my + ny;
    const labelText = `${(walls[i]?.lengthM ?? 0).toFixed(2)} m`;

    ctx.font = "600 13px monospace";
    const tw = ctx.measureText(labelText).width + 16;
    const th = 24;
    ctx.fillStyle = "#2A0C16";
    ctx.beginPath();
    ctx.roundRect(lx - tw / 2, ly - th / 2, tw, th, 12);
    ctx.fill();

    ctx.fillStyle = "#FAF6EE";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(labelText, lx, ly + 0.5);
  }

  // Footer specification bar
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#2A0C16";
  ctx.fillRect(0, h - 56, w, 56);
  ctx.fillStyle = "#E3C27A";
  ctx.font = "600 13px monospace";
  ctx.fillText(
    `BOUNDING: ${widthM.toFixed(2)} m × ${depthM.toFixed(2)} m   ·   CEILING: ${heightM.toFixed(2)} m   ·   AREA: ${areaSqm.toFixed(1)} m²   ·   WALLS: ${walls.length}`,
    40,
    h - 23,
  );

  return canvas.toDataURL("image/jpeg", 0.88);
}

/**
 * Interactive Architectural Layout Sketch Canvas inside FloorPlanModal.
 * Lets clients draw their exact room/space shape with cursor or touch, drag corners,
 * type exact Width / Breadth / Ceiling Height, click any wall dimension to edit it,
 * and build a clean blueprint PNG + live 3D room dimensions automatically.
 */
export function FloorPlanSketchCanvas({
  roomLabel,
  initialWidthM,
  initialDepthM,
  initialHeightM,
  unit,
  isDark,
  readOnly = false,
  onApplyTo3D,
}: FloorPlanSketchCanvasProps) {
  const glass = getStudioGlass(isDark);
  const svgRef = useRef<SVGSVGElement>(null);

  const savedInitial = useMemo(() => readCustomFloorPlanSketch(), []);
  const [points, setPoints] = useState<DrawnWallPoint[]>(() =>
    savedInitial && savedInitial.points.length >= 3
      ? savedInitial.points
      : makeRectPoints(initialWidthM, initialDepthM),
  );
  const [isClosed, setIsClosed] = useState<boolean>(true);
  const [heightM, setHeightM] = useState<number>(() => savedInitial?.heightM ?? initialHeightM);
  const [draggingVertex, setDraggingVertex] = useState<number | null>(null);
  const [editingWallIdx, setEditingWallIdx] = useState<number | null>(null);
  const [wallDraft, setWallDraft] = useState<string>("");
  const [hoverPoint, setHoverPoint] = useState<DrawnWallPoint | null>(null);
  const [builtNotice, setBuiltNotice] = useState<string | null>(null);

  const bounds = useMemo(() => computeBounds(points), [points]);
  const walls = useMemo(() => computeWalls(points, isClosed), [points, isClosed]);
  const areaSqm = useMemo(
    () => (isClosed ? computePolygonAreaSqm(points) : roundCm(bounds.widthM * bounds.depthM)),
    [bounds.depthM, bounds.widthM, isClosed, points],
  );

  const clientToMetres = useCallback((clientX: number, clientY: number): DrawnWallPoint => {
    const svg = svgRef.current;
    if (!svg) return { xM: 2, yM: 2 };
    const rect = svg.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    return {
      xM: roundCm(clamp(snapGrid(sx / PX_PER_M), 0.5, CANVAS_W / PX_PER_M - 0.5)),
      yM: roundCm(clamp(snapGrid(sy / PX_PER_M), 0.5, CANVAS_H / PX_PER_M - 0.5)),
    };
  }, []);

  const scaleLayoutToDimensions = (nextW: number, nextD: number) => {
    const safeW = roundCm(clamp(nextW, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M));
    const safeD = roundCm(clamp(nextD, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M));
    if (points.length < 3) {
      setPoints(makeRectPoints(safeW, safeD));
      setIsClosed(true);
      return;
    }
    const b = computeBounds(points);
    const scaleX = safeW / Math.max(0.5, b.widthM);
    const scaleY = safeD / Math.max(0.5, b.depthM);
    const targetOx = roundCm((CANVAS_W / PX_PER_M - safeW) / 2);
    const targetOy = roundCm((CANVAS_H / PX_PER_M - safeD) / 2);
    setPoints((prev) =>
      prev.map((p) => ({
        xM: roundCm(targetOx + (p.xM - b.minX) * scaleX),
        yM: roundCm(targetOy + (p.yM - b.minY) * scaleY),
      })),
    );
    setBuiltNotice(null);
  };

  const applyWallLengthEdit = (wallIdx: number, rawVal: string) => {
    setEditingWallIdx(null);
    const parsed = Number.parseFloat(rawVal.trim().replace(/,/g, "."));
    if (!Number.isFinite(parsed) || parsed < 0.4 || parsed > 14) return;
    const targetM = unit === "cm" ? roundCm(parsed / 100) : roundCm(parsed);

    setPoints((prev) => {
      if (prev.length < 2) return prev;
      const a = prev[wallIdx]!;
      const bIdx = (wallIdx + 1) % prev.length;
      const b = prev[bIdx]!;
      const dx = b.xM - a.xM;
      const dy = b.yM - a.yM;
      const curLen = Math.max(0.01, Math.hypot(dx, dy));
      const ux = dx / curLen;
      const uy = dy / curLen;
      const deltaX = (ux * targetM - dx);
      const deltaY = (uy * targetM - dy);

      // For rectangular 4-corner shapes, keep opposite walls parallel cleanly!
      if (prev.length === 4 && Math.abs(ux) > 0.9) {
        const nextX = roundCm(a.xM + ux * targetM);
        return prev.map((pt, i) => {
          if (i === bIdx) return { ...pt, xM: nextX };
          if (Math.abs(pt.xM - b.xM) < 0.08) return { ...pt, xM: nextX };
          return pt;
        });
      }
      if (prev.length === 4 && Math.abs(uy) > 0.9) {
        const nextY = roundCm(a.yM + uy * targetM);
        return prev.map((pt, i) => {
          if (i === bIdx) return { ...pt, yM: nextY };
          if (Math.abs(pt.yM - b.yM) < 0.08) return { ...pt, yM: nextY };
          return pt;
        });
      }

      // General polygon: shift target endpoint cleanly along wall vector
      return prev.map((pt, i) =>
        i === bIdx
          ? {
              xM: roundCm(clamp(pt.xM + deltaX, 0.35, CANVAS_W / PX_PER_M - 0.35)),
              yM: roundCm(clamp(pt.yM + deltaY, 0.35, CANVAS_H / PX_PER_M - 0.35)),
            }
          : pt,
      );
    });
    setBuiltNotice(null);
  };

  const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (readOnly || draggingVertex !== null) return;
    if (isClosed) return;
    const pt = clientToMetres(e.clientX, e.clientY);

    // Close polygon cleanly if clicking near the first point (when >= 3 corners placed)
    if (points.length >= 3) {
      const first = points[0]!;
      if (Math.hypot(pt.xM - first.xM, pt.yM - first.yM) <= 0.45) {
        setIsClosed(true);
        setHoverPoint(null);
        return;
      }
    }

    // Avoid duplicate consecutive corner
    const prevPt = points[points.length - 1];
    if (prevPt && Math.hypot(pt.xM - prevPt.xM, pt.yM - prevPt.yM) < 0.25) return;

    setPoints((prev) => [...prev, pt]);
    setBuiltNotice(null);
  };

  const handleBuildAndApply = () => {
    if (readOnly || points.length < 3) return;
    const finalClosed = true;
    setIsClosed(finalClosed);
    const finalWalls = computeWalls(points, true);
    const b = computeBounds(points);
    const finalW = roundCm(clamp(b.widthM, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M));
    const finalD = roundCm(clamp(b.depthM, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M));
    const finalH = roundCm(clamp(heightM, ROOM_HEIGHT_MIN_M, ROOM_HEIGHT_MAX_M));
    const finalArea = computePolygonAreaSqm(points) || roundCm(finalW * finalD);

    const imageDataUrl = renderBlueprintPng(
      points,
      finalWalls,
      roomLabel,
      finalW,
      finalD,
      finalH,
      finalArea,
    );

    const sketch: CustomFloorPlanSketch = {
      roomLabel,
      widthM: finalW,
      depthM: finalD,
      heightM: finalH,
      areaSqm: finalArea,
      points,
      walls: finalWalls,
      imageDataUrl,
      updatedAt: new Date().toISOString(),
    };

    saveCustomFloorPlanSketch(sketch);
    onApplyTo3D({
      widthM: finalW,
      depthM: finalD,
      heightM: finalH,
      sketch,
    });
    setBuiltNotice(`Applied ${finalW.toFixed(2)} × ${finalD.toFixed(2)} m layout to 3D room & consultation brief`);
  };

  const formatVal = (m: number) => (unit === "cm" ? `${Math.round(m * 100)} cm` : `${m.toFixed(2)} m`);

  return (
    <div className="flex flex-col gap-3">
      {/* Quick Width / Breadth / Ceiling Inputs + Shape Starters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => {
              setPoints([]);
              setIsClosed(false);
              setEditingWallIdx(null);
              setBuiltNotice(null);
            }}
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${
              !isClosed ? glass.activePill : `${glass.divider} ${glass.inactivePill}`
            }`}
          >
            <Pencil size={12} aria-hidden="true" />
            <span>Draw Freeform</span>
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => {
              setPoints(makeRectPoints(bounds.widthM || initialWidthM, bounds.depthM || initialDepthM));
              setIsClosed(true);
              setBuiltNotice(null);
            }}
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
          >
            <Square size={11} aria-hidden="true" />
            <span>Rectangle</span>
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => {
              setPoints(makeLShapePoints(bounds.widthM || initialWidthM, bounds.depthM || initialDepthM));
              setIsClosed(true);
              setBuiltNotice(null);
            }}
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
          >
            <span>L-Shape</span>
          </button>
          <button
            type="button"
            disabled={readOnly || points.length === 0}
            onClick={() => {
              setPoints((prev) => prev.slice(0, -1));
              setIsClosed(false);
            }}
            aria-label="Undo last corner"
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${glass.divider} ${glass.inactivePill}`}
          >
            <Undo2 size={12} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => {
              setPoints([]);
              setIsClosed(false);
              saveCustomFloorPlanSketch(null);
              setBuiltNotice(null);
            }}
            aria-label="Clear canvas"
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
          >
            <Trash2 size={12} aria-hidden="true" />
          </button>
        </div>

        {/* Direct Width × Breadth × Height Inputs */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <label className="inline-flex items-center gap-1">
            <span className={glass.muted}>W</span>
            <input
              type="number"
              step="0.1"
              min={ROOM_WIDTH_MIN_M}
              max={ROOM_WIDTH_MAX_M}
              value={bounds.widthM ? Number(bounds.widthM.toFixed(2)) : ""}
              onChange={(e) => {
                const v = Number.parseFloat(e.target.value);
                if (Number.isFinite(v)) scaleLayoutToDimensions(v, bounds.depthM || initialDepthM);
              }}
              aria-label="Drawn room width in metres"
              className={`w-16 rounded-full border px-2 py-1 text-center font-mono text-[11px] ${glass.divider} bg-transparent ${glass.heading}`}
            />
          </label>
          <label className="inline-flex items-center gap-1">
            <span className={glass.muted}>B</span>
            <input
              type="number"
              step="0.1"
              min={ROOM_DEPTH_MIN_M}
              max={ROOM_DEPTH_MAX_M}
              value={bounds.depthM ? Number(bounds.depthM.toFixed(2)) : ""}
              onChange={(e) => {
                const v = Number.parseFloat(e.target.value);
                if (Number.isFinite(v)) scaleLayoutToDimensions(bounds.widthM || initialWidthM, v);
              }}
              aria-label="Drawn room breadth in metres"
              className={`w-16 rounded-full border px-2 py-1 text-center font-mono text-[11px] ${glass.divider} bg-transparent ${glass.heading}`}
            />
          </label>
          <label className="inline-flex items-center gap-1">
            <span className={glass.muted}>H</span>
            <input
              type="number"
              step="0.05"
              min={ROOM_HEIGHT_MIN_M}
              max={ROOM_HEIGHT_MAX_M}
              value={Number(heightM.toFixed(2))}
              onChange={(e) => {
                const v = Number.parseFloat(e.target.value);
                if (Number.isFinite(v)) setHeightM(clamp(v, ROOM_HEIGHT_MIN_M, ROOM_HEIGHT_MAX_M));
              }}
              aria-label="Drawn ceiling height in metres"
              className={`w-15 rounded-full border px-2 py-1 text-center font-mono text-[11px] ${glass.divider} bg-transparent ${glass.heading}`}
            />
          </label>
        </div>
      </div>

      {/* Inline Wall Length Editor Bar when any wall label is clicked */}
      {editingWallIdx !== null && walls[editingWallIdx] ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyWallLengthEdit(editingWallIdx, wallDraft);
          }}
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
            isDark
              ? "border-[var(--gold-400)]/45 bg-[var(--burgundy-900)]/90"
              : "border-[var(--burgundy-800)]/25 bg-[var(--ivory-100)]"
          }`}
        >
          <span className={`font-medium ${glass.heading}`}>
            Edit {walls[editingWallIdx]!.label} length ({unit}):
          </span>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              inputMode="decimal"
              autoFocus
              value={wallDraft}
              onChange={(e) => setWallDraft(e.target.value)}
              className={`w-20 rounded-full border px-2.5 py-1 text-center font-mono text-xs ${glass.divider} bg-transparent ${glass.heading}`}
            />
            <button
              type="submit"
              className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-medium ${glass.activePill}`}
            >
              <Check size={12} aria-hidden="true" />
              Apply
            </button>
            <button
              type="button"
              onClick={() => setEditingWallIdx(null)}
              className={`inline-flex min-h-[30px] cursor-pointer items-center rounded-full border px-2.5 text-[11px] ${glass.divider} ${glass.inactivePill}`}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {/* Interactive Grid-Snapped Drafting SVG Surface */}
      <div
        className={`relative aspect-[4/3] w-full overflow-hidden rounded-xl border ${
          isDark
            ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-[var(--burgundy-950)]/90"
            : "border-[color-mix(in_srgb,var(--burgundy-800)_16%,transparent)] bg-[#FAF6EE]"
        }`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          onClick={handleCanvasClick}
          onPointerMove={(e) => {
            const pt = clientToMetres(e.clientX, e.clientY);
            if (draggingVertex !== null) {
              setPoints((prev) =>
                prev.map((p, i) => (i === draggingVertex ? pt : p)),
              );
              setBuiltNotice(null);
            } else if (!isClosed) {
              setHoverPoint(pt);
            }
          }}
          onPointerUp={() => setDraggingVertex(null)}
          onPointerLeave={() => {
            setDraggingVertex(null);
            setHoverPoint(null);
          }}
          className={`h-full w-full select-none ${!isClosed ? "cursor-crosshair" : "cursor-default"}`}
          role="img"
          aria-label="Interactive room layout drawing canvas"
        >
          {/* 1m & 0.25m drafting grid */}
          <g aria-hidden="true">
            {Array.from({ length: Math.ceil(CANVAS_W / PX_PER_M) + 1 }).map((_, idx) => (
              <line
                key={`vx-${idx}`}
                x1={idx * PX_PER_M}
                y1={0}
                x2={idx * PX_PER_M}
                y2={CANVAS_H}
                stroke={isDark ? "rgba(217,165,102,0.12)" : "rgba(74,14,30,0.08)"}
                strokeWidth={1}
              />
            ))}
            {Array.from({ length: Math.ceil(CANVAS_H / PX_PER_M) + 1 }).map((_, idx) => (
              <line
                key={`hz-${idx}`}
                x1={0}
                y1={idx * PX_PER_M}
                x2={CANVAS_W}
                y2={idx * PX_PER_M}
                stroke={isDark ? "rgba(217,165,102,0.12)" : "rgba(74,14,30,0.08)"}
                strokeWidth={1}
              />
            ))}
          </g>

          {/* Drawn Room Fill */}
          {points.length >= 3 && isClosed ? (
            <polygon
              points={points.map((p) => `${p.xM * PX_PER_M},${p.yM * PX_PER_M}`).join(" ")}
              fill={isDark ? "rgba(107, 34, 54, 0.36)" : "rgba(235, 224, 208, 0.72)"}
              stroke={isDark ? "var(--gold-400)" : "#3A0B18"}
              strokeWidth={6}
              strokeLinejoin="miter"
            />
          ) : points.length >= 2 ? (
            <polyline
              points={points.map((p) => `${p.xM * PX_PER_M},${p.yM * PX_PER_M}`).join(" ")}
              fill="none"
              stroke={isDark ? "var(--gold-400)" : "#3A0B18"}
              strokeWidth={5}
            />
          ) : null}

          {/* Rubberband preview line while sketching walls */}
          {!isClosed && points.length >= 1 && hoverPoint ? (
            <line
              x1={points[points.length - 1]!.xM * PX_PER_M}
              y1={points[points.length - 1]!.yM * PX_PER_M}
              x2={hoverPoint.xM * PX_PER_M}
              y2={hoverPoint.yM * PX_PER_M}
              stroke={isDark ? "var(--gold-300)" : "#8B6A3E"}
              strokeWidth={2.5}
              strokeDasharray="6 5"
            />
          ) : null}

          {/* Clickable Wall Dimension Pills */}
          {walls.map((seg, i) => {
            const a = points[i]!;
            const b = points[(i + 1) % points.length]!;
            const ax = a.xM * PX_PER_M;
            const ay = a.yM * PX_PER_M;
            const bx = b.xM * PX_PER_M;
            const by = b.yM * PX_PER_M;
            const mx = (ax + bx) / 2;
            const my = (ay + by) / 2;
            const isEditing = editingWallIdx === i;

            return (
              <g
                key={seg.id}
                onClick={(e) => {
                  e.stopPropagation();
                  if (readOnly) return;
                  setEditingWallIdx(i);
                  setWallDraft(
                    unit === "cm" ? String(Math.round(seg.lengthM * 100)) : seg.lengthM.toFixed(2),
                  );
                }}
                className="cursor-pointer"
              >
                <rect
                  x={mx - 36}
                  y={my - 13}
                  width={72}
                  height={26}
                  rx={13}
                  fill={
                    isEditing
                      ? "#C5A059"
                      : isDark
                        ? "#1E0810"
                        : "#2A0C16"
                  }
                  stroke={isDark ? "#E3C27A" : "#FAF6EE"}
                  strokeWidth={1.5}
                />
                <text
                  x={mx}
                  y={my + 4}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fontFamily="monospace"
                  fill={isEditing ? "#1E0810" : "#FAF6EE"}
                >
                  {formatVal(seg.lengthM)}
                </text>
              </g>
            );
          })}

          {/* Draggable Corner Nodes */}
          {points.map((pt, idx) => (
            <g
              key={`pt-${idx}`}
              onPointerDown={(e) => {
                if (readOnly) return;
                e.stopPropagation();
                if (!isClosed && idx === 0 && points.length >= 3) {
                  setIsClosed(true);
                  return;
                }
                setDraggingVertex(idx);
              }}
              className="cursor-move"
            >
              <circle
                cx={pt.xM * PX_PER_M}
                cy={pt.yM * PX_PER_M}
                r={14}
                fill="transparent"
              />
              <circle
                cx={pt.xM * PX_PER_M}
                cy={pt.yM * PX_PER_M}
                r={idx === 0 && !isClosed ? 8 : 6.5}
                fill={idx === 0 && !isClosed ? "#E3C27A" : isDark ? "#FAF6EE" : "#C5A059"}
                stroke={isDark ? "#2A0C16" : "#2A0C16"}
                strokeWidth={2}
              />
            </g>
          ))}
        </svg>

        {/* Bottom Canvas Instruction Cue */}
        <div
          className={`pointer-events-none absolute inset-x-2.5 bottom-2.5 flex items-center justify-between gap-2 text-[10px] ${glass.muted}`}
        >
          <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[#FAF6EE] backdrop-blur-sm">
            {!isClosed
              ? points.length < 3
                ? "Click corners to trace walls (snap 25 cm)"
                : "Click first gold dot or Close Shape to finish"
              : "Drag any corner · Click any wall pill to type exact length"}
          </span>
          {!isClosed && points.length >= 3 ? (
            <button
              type="button"
              onClick={() => setIsClosed(true)}
              className={`pointer-events-auto cursor-pointer rounded-full px-3 py-1 font-medium ${glass.activePill}`}
            >
              Close Shape
            </button>
          ) : null}
        </div>
      </div>

      {/* Build & Sync to 3D Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`text-[11px] tabular-nums ${glass.muted}`}>
          {bounds.widthM > 0 ? (
            <>
              Drawn plan: <strong className={glass.heading}>{formatVal(bounds.widthM)} × {formatVal(bounds.depthM)}</strong> ·{" "}
              <strong className={glass.heading}>{areaSqm} m²</strong> · {walls.length} walls
            </>
          ) : (
            "Click on the grid to start tracing your space."
          )}
        </div>

        <button
          type="button"
          disabled={readOnly || points.length < 3}
          onClick={handleBuildAndApply}
          className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-medium transition-opacity disabled:opacity-40 ${glass.activePill}`}
        >
          <Sparkles size={13} aria-hidden="true" />
          <span>Build Layout &amp; Apply to 3D</span>
        </button>
      </div>

      {builtNotice ? (
        <p className={`text-[11px] font-medium ${isDark ? "text-[var(--gold-300)]" : "text-[#5A0F24]"}`}>
          ✓ {builtNotice}
        </p>
      ) : null}
    </div>
  );
}
