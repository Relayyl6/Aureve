"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, Pencil, Sparkles, Square, Trash2, Undo2 } from "lucide-react";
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
    widthM: roundCm(Math.max(0, maxX - minX)),
    depthM: roundCm(Math.max(0, maxY - minY)),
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

function orientation(a: DrawnWallPoint, b: DrawnWallPoint, c: DrawnWallPoint): number {
  const val = (b.yM - a.yM) * (c.xM - b.xM) - (b.xM - a.xM) * (c.yM - b.yM);
  if (Math.abs(val) < 1e-9) return 0;
  return val > 0 ? 1 : 2;
}

function pointOnSegment(a: DrawnWallPoint, b: DrawnWallPoint, p: DrawnWallPoint): boolean {
  return (
    p.xM <= Math.max(a.xM, b.xM) + 1e-6 &&
    p.xM >= Math.min(a.xM, b.xM) - 1e-6 &&
    p.yM <= Math.max(a.yM, b.yM) + 1e-6 &&
    p.yM >= Math.min(a.yM, b.yM) - 1e-6
  );
}

function segmentsIntersect(
  a: DrawnWallPoint,
  b: DrawnWallPoint,
  c: DrawnWallPoint,
  d: DrawnWallPoint,
): boolean {
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  if (o1 !== o2 && o3 !== o4) return true;
  if (o1 === 0 && pointOnSegment(a, b, c)) return true;
  if (o2 === 0 && pointOnSegment(a, b, d)) return true;
  if (o3 === 0 && pointOnSegment(c, d, a)) return true;
  if (o4 === 0 && pointOnSegment(c, d, b)) return true;
  return false;
}

function hasDuplicatePoints(points: DrawnWallPoint[], eps = 0.05): boolean {
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const a = points[i]!;
      const b = points[j]!;
      if (Math.hypot(a.xM - b.xM, a.yM - b.yM) < eps) return true;
    }
  }
  return false;
}

function hasSelfIntersection(points: DrawnWallPoint[]): boolean {
  const n = points.length;
  if (n < 4) return false;
  for (let i = 0; i < n; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % n]!;
    for (let j = i + 1; j < n; j++) {
      // Skip same edge and adjacent edges sharing a vertex
      if (j === i || j === i + 1 || (i === 0 && j === n - 1)) continue;
      const c = points[j]!;
      const d = points[(j + 1) % n]!;
      if (segmentsIntersect(a, b, c, d)) return true;
    }
  }
  return false;
}

function validatePolygonForApply(points: DrawnWallPoint[]): string | null {
  if (points.length < 3) {
    return "Place at least 3 corners to form a closed room before applying.";
  }
  if (hasDuplicatePoints(points)) {
    return "Two corners overlap — drag or undo duplicate points before applying.";
  }
  if (hasSelfIntersection(points)) {
    return "Walls cross each other — adjust corners so edges do not intersect.";
  }
  if (computePolygonAreaSqm(points) < 1.0) {
    return "Room area is too small (minimum 1.0 m²) — expand the outline before applying.";
  }
  return null;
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
  const [snapCloseActive, setSnapCloseActive] = useState<boolean>(false);
  const [builtNotice, setBuiltNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [dimDrafts, setDimDrafts] = useState<{ w?: string; d?: string; h?: string }>({});
  const [buildState, setBuildState] = useState<"idle" | "building" | "done">("idle");
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [doneAction, setDoneAction] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const id of timersRef.current) window.clearTimeout(id);
      timersRef.current = [];
    };
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const runAction = useCallback(
    (key: string, fn: () => void, holdMs = 170) => {
      if (readOnly || busyAction !== null || buildState === "building") return;
      setBusyAction(key);
      setDoneAction(null);
      window.requestAnimationFrame(() => {
        fn();
        scheduleTimer(() => {
          setBusyAction(null);
          setDoneAction(key);
          scheduleTimer(() => {
            setDoneAction((curr) => (curr === key ? null : curr));
          }, 900);
        }, holdMs);
      });
    },
    [buildState, busyAction, readOnly, scheduleTimer],
  );

  const bounds = useMemo(() => computeBounds(points), [points]);
  const walls = useMemo(() => computeWalls(points, isClosed), [points, isClosed]);
  const areaSqm = useMemo(
    () => (isClosed ? computePolygonAreaSqm(points) : roundCm(bounds.widthM * bounds.depthM)),
    [bounds.depthM, bounds.widthM, isClosed, points],
  );

  const clientToMetres = useCallback((clientX: number, clientY: number): DrawnWallPoint => {
    const svg = svgRef.current;
    if (!svg) return { xM: 2, yM: 2 };
    let sx = 0;
    let sy = 0;
    const ctm = svg.getScreenCTM();
    if (ctm && typeof svg.createSVGPoint === "function") {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgPt = pt.matrixTransform(ctm.inverse());
      sx = svgPt.x;
      sy = svgPt.y;
    } else {
      const rect = svg.getBoundingClientRect();
      sx = ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
      sy = ((clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    }
    return {
      xM: roundCm(clamp(snapGrid(sx / PX_PER_M), 0.25, CANVAS_W / PX_PER_M - 0.25)),
      yM: roundCm(clamp(snapGrid(sy / PX_PER_M), 0.25, CANVAS_H / PX_PER_M - 0.25)),
    };
  }, []);

  /**
   * Applies magnetic close-snap (when hovering near the first corner with >= 3 points)
   * and subtle horizontal/vertical axis alignment to the previous or first corner.
   */
  const snapDrawingPoint = useCallback(
    (raw: DrawnWallPoint): { point: DrawnWallPoint; closing: boolean } => {
      if (points.length >= 3) {
        const first = points[0]!;
        if (Math.hypot(raw.xM - first.xM, raw.yM - first.yM) <= 0.55) {
          return { point: { ...first }, closing: true };
        }
      }
      let nextX = raw.xM;
      let nextY = raw.yM;
      const prev = points[points.length - 1];
      if (prev) {
        if (Math.abs(nextX - prev.xM) <= 0.2) nextX = prev.xM;
        if (Math.abs(nextY - prev.yM) <= 0.2) nextY = prev.yM;
      }
      if (points.length >= 2) {
        const first = points[0]!;
        if (Math.abs(nextX - first.xM) <= 0.18) nextX = first.xM;
        if (Math.abs(nextY - first.yM) <= 0.18) nextY = first.yM;
      }
      return {
        point: { xM: roundCm(nextX), yM: roundCm(nextY) },
        closing: false,
      };
    },
    [points],
  );

  const scaleLayoutToDimensions = (nextW: number, nextD: number) => {
    const safeW = roundCm(clamp(nextW, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M));
    const safeD = roundCm(clamp(nextD, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M));
    const canvasMaxW = CANVAS_W / PX_PER_M;
    const canvasMaxD = CANVAS_H / PX_PER_M;
    const padM = 0.35;
    const fitScale = Math.min(
      1,
      (canvasMaxW - padM * 2) / Math.max(0.5, safeW),
      (canvasMaxD - padM * 2) / Math.max(0.5, safeD),
    );
    const drawW = safeW * fitScale;
    const drawD = safeD * fitScale;
    if (points.length < 3) {
      setPoints(makeRectPoints(drawW, drawD));
      setIsClosed(true);
      setValidationError(null);
      return;
    }
    const b = computeBounds(points);
    const scaleX = drawW / Math.max(0.5, b.widthM);
    const scaleY = drawD / Math.max(0.5, b.depthM);
    const targetOx = roundCm((canvasMaxW - drawW) / 2);
    const targetOy = roundCm((canvasMaxD - drawD) / 2);
    setPoints((prev) =>
      prev.map((p) => ({
        xM: roundCm(clamp(targetOx + (p.xM - b.minX) * scaleX, padM, canvasMaxW - padM)),
        yM: roundCm(clamp(targetOy + (p.yM - b.minY) * scaleY, padM, canvasMaxD - padM)),
      })),
    );
    setBuiltNotice(null);
    setValidationError(null);
  };

  const commitSketchDimDraft = (axis: "w" | "d" | "h") => {
    const raw = dimDrafts[axis];
    setDimDrafts((prev) => {
      const next = { ...prev };
      delete next[axis];
      return next;
    });
    if (raw === undefined) return;
    const parsed = Number.parseFloat(raw.trim().replace(/,/g, "."));
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    if (axis === "w") {
      scaleLayoutToDimensions(parsed, bounds.depthM || initialDepthM);
    } else if (axis === "d") {
      scaleLayoutToDimensions(bounds.widthM || initialWidthM, parsed);
    } else {
      setHeightM(roundCm(clamp(parsed, ROOM_HEIGHT_MIN_M, ROOM_HEIGHT_MAX_M)));
      setBuiltNotice(null);
    }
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
    setValidationError(null);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (readOnly || e.button !== 0 || draggingVertex !== null) return;
    if (isClosed) return;
    const raw = clientToMetres(e.clientX, e.clientY);
    const { point: pt, closing } = snapDrawingPoint(raw);

    // Close polygon cleanly if clicking near the first point (when >= 3 corners placed)
    if (closing) {
      setIsClosed(true);
      setHoverPoint(null);
      setSnapCloseActive(false);
      return;
    }

    // Avoid duplicate consecutive corner
    const prevPt = points[points.length - 1];
    if (prevPt && Math.hypot(pt.xM - prevPt.xM, pt.yM - prevPt.yM) < 0.24) return;

    setPoints((prev) => [...prev, pt]);
    setHoverPoint(pt);
    setSnapCloseActive(false);
    setBuiltNotice(null);
    setValidationError(null);
  };

  const handleBuildAndApply = () => {
    if (readOnly || buildState === "building") return;
    const err = validatePolygonForApply(points);
    if (err) {
      setValidationError(err);
      setBuiltNotice(null);
      return;
    }
    setValidationError(null);
    setBuildState("building");
    setBuiltNotice(null);
    window.requestAnimationFrame(() => {
      scheduleTimer(() => {
        const finalClosed = true;
        setIsClosed(finalClosed);
        const b = computeBounds(points);
        const finalW = roundCm(clamp(b.widthM, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M));
        const finalD = roundCm(clamp(b.depthM, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M));
        const finalH = roundCm(clamp(heightM, ROOM_HEIGHT_MIN_M, ROOM_HEIGHT_MAX_M));
        const scaleX = finalW / Math.max(0.01, b.widthM);
        const scaleY = finalD / Math.max(0.01, b.depthM);
        const scaledPoints = points.map((p) => ({
          xM: roundCm(b.minX + (p.xM - b.minX) * scaleX),
          yM: roundCm(b.minY + (p.yM - b.minY) * scaleY),
        }));
        const finalArea = computePolygonAreaSqm(scaledPoints);
        if (finalArea < 1.0) {
          setBuildState("idle");
          setValidationError("Scaled room area is too small (minimum 1.0 m²).");
          return;
        }
        const finalWalls = computeWalls(scaledPoints, true);

        const imageDataUrl = renderBlueprintPng(
          scaledPoints,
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
          points: scaledPoints,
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
        setBuildState("done");
        setBuiltNotice(
          `Applied ${finalW.toFixed(2)} × ${finalD.toFixed(2)} m layout to 3D room & consultation brief`,
        );
        scheduleTimer(() => {
          setBuildState((curr) => (curr === "done" ? "idle" : curr));
        }, 2200);
      }, 280);
    });
  };

  const formatVal = (m: number) => (unit === "cm" ? `${Math.round(m * 100)} cm` : `${m.toFixed(2)} m`);

  return (
    <div className="flex flex-col gap-3">
      {/* Quick Width / Breadth / Ceiling Inputs + Shape Starters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={readOnly || busyAction !== null || buildState === "building"}
            aria-busy={busyAction === "freeform"}
            onClick={() =>
              runAction("freeform", () => {
                setPoints([]);
                setIsClosed(false);
                setEditingWallIdx(null);
                setHoverPoint(null);
                setSnapCloseActive(false);
                setBuiltNotice(null);
                setValidationError(null);
              })
            }
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-60 ${
              !isClosed ? glass.activePill : `${glass.divider} ${glass.inactivePill}`
            }`}
          >
            {busyAction === "freeform" ? (
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            ) : (
              <Pencil size={12} aria-hidden="true" />
            )}
            <span>{busyAction === "freeform" ? "Ready…" : "Draw Freeform"}</span>
          </button>
          <button
            type="button"
            disabled={readOnly || busyAction !== null || buildState === "building"}
            aria-busy={busyAction === "rect"}
            onClick={() =>
              runAction("rect", () => {
                setPoints(
                  makeRectPoints(
                    Math.max(ROOM_WIDTH_MIN_M, bounds.widthM || initialWidthM),
                    Math.max(ROOM_DEPTH_MIN_M, bounds.depthM || initialDepthM),
                  ),
                );
                setIsClosed(true);
                setHoverPoint(null);
                setSnapCloseActive(false);
                setBuiltNotice(null);
                setValidationError(null);
              })
            }
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-60 ${glass.divider} ${glass.inactivePill}`}
          >
            {busyAction === "rect" ? (
              <Loader2 size={11} className="animate-spin" aria-hidden="true" />
            ) : doneAction === "rect" ? (
              <Check size={11} aria-hidden="true" />
            ) : (
              <Square size={11} aria-hidden="true" />
            )}
            <span>Rectangle</span>
          </button>
          <button
            type="button"
            disabled={readOnly || busyAction !== null || buildState === "building"}
            aria-busy={busyAction === "lshape"}
            onClick={() =>
              runAction("lshape", () => {
                setPoints(
                  makeLShapePoints(
                    Math.max(ROOM_WIDTH_MIN_M, bounds.widthM || initialWidthM),
                    Math.max(ROOM_DEPTH_MIN_M, bounds.depthM || initialDepthM),
                  ),
                );
                setIsClosed(true);
                setHoverPoint(null);
                setSnapCloseActive(false);
                setBuiltNotice(null);
                setValidationError(null);
              })
            }
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-60 ${glass.divider} ${glass.inactivePill}`}
          >
            {busyAction === "lshape" ? (
              <Loader2 size={11} className="animate-spin" aria-hidden="true" />
            ) : doneAction === "lshape" ? (
              <Check size={11} aria-hidden="true" />
            ) : null}
            <span>L-Shape</span>
          </button>
          <button
            type="button"
            disabled={readOnly || points.length === 0 || busyAction !== null || buildState === "building"}
            aria-busy={busyAction === "undo"}
            onClick={() =>
              runAction("undo", () => {
                setPoints((prev) => prev.slice(0, -1));
                setIsClosed(false);
                setSnapCloseActive(false);
                setValidationError(null);
              }, 110)
            }
            aria-label="Undo last corner"
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${glass.divider} ${glass.inactivePill}`}
          >
            {busyAction === "undo" ? (
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            ) : (
              <Undo2 size={12} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            disabled={readOnly || busyAction !== null || buildState === "building"}
            aria-busy={busyAction === "clear"}
            onClick={() =>
              runAction("clear", () => {
                setPoints([]);
                setIsClosed(false);
                setHoverPoint(null);
                setSnapCloseActive(false);
                saveCustomFloorPlanSketch(null);
                setBuiltNotice(null);
                setValidationError(null);
              }, 140)
            }
            aria-label="Clear canvas"
            className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors disabled:opacity-40 ${glass.divider} ${glass.inactivePill}`}
          >
            {busyAction === "clear" ? (
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 size={12} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Direct Width × Breadth × Height Inputs (commit cleanly on blur / Enter) */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <label className="inline-flex items-center gap-1">
            <span className={glass.muted}>W</span>
            <input
              type="text"
              inputMode="decimal"
              disabled={readOnly}
              value={dimDrafts.w ?? (bounds.widthM ? bounds.widthM.toFixed(2) : "")}
              onFocus={(e) => {
                setDimDrafts((prev) => ({
                  ...prev,
                  w: prev.w ?? (bounds.widthM ? bounds.widthM.toFixed(2) : ""),
                }));
                e.currentTarget.select();
              }}
              onChange={(e) => setDimDrafts((prev) => ({ ...prev, w: e.target.value }))}
              onBlur={() => commitSketchDimDraft("w")}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitSketchDimDraft("w");
                  e.currentTarget.blur();
                } else if (e.key === "Escape") {
                  setDimDrafts((prev) => {
                    const next = { ...prev };
                    delete next.w;
                    return next;
                  });
                  e.currentTarget.blur();
                }
              }}
              aria-label="Drawn room width in metres"
              className={`w-16 rounded-full border px-2 py-1 text-center font-mono text-[11px] ${glass.divider} bg-transparent ${glass.heading}`}
            />
          </label>
          <label className="inline-flex items-center gap-1">
            <span className={glass.muted}>B</span>
            <input
              type="text"
              inputMode="decimal"
              disabled={readOnly}
              value={dimDrafts.d ?? (bounds.depthM ? bounds.depthM.toFixed(2) : "")}
              onFocus={(e) => {
                setDimDrafts((prev) => ({
                  ...prev,
                  d: prev.d ?? (bounds.depthM ? bounds.depthM.toFixed(2) : ""),
                }));
                e.currentTarget.select();
              }}
              onChange={(e) => setDimDrafts((prev) => ({ ...prev, d: e.target.value }))}
              onBlur={() => commitSketchDimDraft("d")}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitSketchDimDraft("d");
                  e.currentTarget.blur();
                } else if (e.key === "Escape") {
                  setDimDrafts((prev) => {
                    const next = { ...prev };
                    delete next.d;
                    return next;
                  });
                  e.currentTarget.blur();
                }
              }}
              aria-label="Drawn room breadth in metres"
              className={`w-16 rounded-full border px-2 py-1 text-center font-mono text-[11px] ${glass.divider} bg-transparent ${glass.heading}`}
            />
          </label>
          <label className="inline-flex items-center gap-1">
            <span className={glass.muted}>H</span>
            <input
              type="text"
              inputMode="decimal"
              disabled={readOnly}
              value={dimDrafts.h ?? heightM.toFixed(2)}
              onFocus={(e) => {
                setDimDrafts((prev) => ({ ...prev, h: prev.h ?? heightM.toFixed(2) }));
                e.currentTarget.select();
              }}
              onChange={(e) => setDimDrafts((prev) => ({ ...prev, h: e.target.value }))}
              onBlur={() => commitSketchDimDraft("h")}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  commitSketchDimDraft("h");
                  e.currentTarget.blur();
                } else if (e.key === "Escape") {
                  setDimDrafts((prev) => {
                    const next = { ...prev };
                    delete next.h;
                    return next;
                  });
                  e.currentTarget.blur();
                }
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
            runAction("wall-apply", () => applyWallLengthEdit(editingWallIdx, wallDraft), 140);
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
              disabled={busyAction === "wall-apply"}
              aria-busy={busyAction === "wall-apply"}
              className={`inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-medium disabled:opacity-60 ${glass.activePill}`}
            >
              {busyAction === "wall-apply" ? (
                <Loader2 size={12} className="animate-spin" aria-hidden="true" />
              ) : (
                <Check size={12} aria-hidden="true" />
              )}
              {busyAction === "wall-apply" ? "Updating…" : "Apply"}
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

      {/* Interactive Grid-Snapped Drafting SVG Surface (10:7 matches 800×560 exactly — zero letterbox offset!) */}
      <div
        className={`relative aspect-[10/7] w-full overflow-hidden rounded-xl border ${
          isDark
            ? "border-[color-mix(in_srgb,var(--gold-400)_28%,transparent)] bg-[var(--burgundy-950)]/90"
            : "border-[color-mix(in_srgb,var(--burgundy-800)_16%,transparent)] bg-[#FAF6EE]"
        }`}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          preserveAspectRatio="xMidYMid meet"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={(e) => {
            const raw = clientToMetres(e.clientX, e.clientY);
            if (draggingVertex !== null) {
              setPoints((prev) =>
                prev.map((p, i) => (i === draggingVertex ? raw : p)),
              );
              setBuiltNotice(null);
              setValidationError(null);
            } else if (!isClosed) {
              const { point, closing } = snapDrawingPoint(raw);
              setHoverPoint(point);
              setSnapCloseActive(closing);
            }
          }}
          onPointerUp={(e) => {
            if (draggingVertex !== null) {
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
            setDraggingVertex(null);
          }}
          onPointerCancel={(e) => {
            if (draggingVertex !== null) {
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
            setDraggingVertex(null);
          }}
          onLostPointerCapture={() => setDraggingVertex(null)}
          onPointerLeave={() => {
            if (draggingVertex === null) {
              setHoverPoint(null);
              setSnapCloseActive(false);
            }
          }}
          className={`h-full w-full touch-none select-none ${!isClosed ? "cursor-crosshair" : "cursor-default"}`}
          role="img"
          aria-label="Interactive room layout drawing canvas"
        >
          {/* 1m & 0.25m drafting grid */}
          <g aria-hidden="true" pointerEvents="none">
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

          {/* Rubberband preview line, live cursor dot, axis guides & live length pill */}
          {!isClosed && hoverPoint ? (
            <g pointerEvents="none">
              {points.length >= 1 ? (
                <>
                  {/* Subtle full-canvas orthogonal alignment guide when lined up with previous corner */}
                  {Math.abs(hoverPoint.xM - points[points.length - 1]!.xM) < 0.01 ? (
                    <line
                      x1={hoverPoint.xM * PX_PER_M}
                      y1={0}
                      x2={hoverPoint.xM * PX_PER_M}
                      y2={CANVAS_H}
                      stroke={isDark ? "rgba(227,194,122,0.22)" : "rgba(139,106,62,0.22)"}
                      strokeWidth={1}
                      strokeDasharray="3 4"
                    />
                  ) : null}
                  {Math.abs(hoverPoint.yM - points[points.length - 1]!.yM) < 0.01 ? (
                    <line
                      x1={0}
                      y1={hoverPoint.yM * PX_PER_M}
                      x2={CANVAS_W}
                      y2={hoverPoint.yM * PX_PER_M}
                      stroke={isDark ? "rgba(227,194,122,0.22)" : "rgba(139,106,62,0.22)"}
                      strokeWidth={1}
                      strokeDasharray="3 4"
                    />
                  ) : null}

                  <line
                    x1={points[points.length - 1]!.xM * PX_PER_M}
                    y1={points[points.length - 1]!.yM * PX_PER_M}
                    x2={hoverPoint.xM * PX_PER_M}
                    y2={hoverPoint.yM * PX_PER_M}
                    stroke={snapCloseActive ? "#C5A059" : isDark ? "var(--gold-300)" : "#8B6A3E"}
                    strokeWidth={snapCloseActive ? 3.5 : 2.5}
                    strokeDasharray="6 5"
                  />

                  {/* Live preview segment length pill */}
                  {(() => {
                    const last = points[points.length - 1]!;
                    const segLen = roundCm(Math.hypot(hoverPoint.xM - last.xM, hoverPoint.yM - last.yM));
                    if (segLen < 0.25) return null;
                    const mx = ((last.xM + hoverPoint.xM) / 2) * PX_PER_M;
                    const my = ((last.yM + hoverPoint.yM) / 2) * PX_PER_M;
                    return (
                      <g transform={`translate(${mx} ${my})`}>
                        <rect
                          x={-34}
                          y={-11}
                          width={68}
                          height={22}
                          rx={11}
                          fill={snapCloseActive ? "#C5A059" : isDark ? "#33101D" : "#5A0F24"}
                          fillOpacity={0.92}
                        />
                        <text
                          x={0}
                          y={4}
                          textAnchor="middle"
                          fontSize={11}
                          fontWeight={600}
                          fontFamily="monospace"
                          fill={snapCloseActive ? "#180A0F" : "#FAF6EE"}
                        >
                          {snapCloseActive ? "CLOSE" : formatVal(segLen)}
                        </text>
                      </g>
                    );
                  })()}
                </>
              ) : null}

              {/* Snap preview dot exactly under pointer */}
              <circle
                cx={hoverPoint.xM * PX_PER_M}
                cy={hoverPoint.yM * PX_PER_M}
                r={snapCloseActive ? 13 : 9}
                fill={snapCloseActive ? "rgba(197,160,89,0.28)" : "rgba(139,106,62,0.18)"}
              />
              <circle
                cx={hoverPoint.xM * PX_PER_M}
                cy={hoverPoint.yM * PX_PER_M}
                r={5}
                fill={snapCloseActive ? "#C5A059" : isDark ? "#E3C27A" : "#5A0F24"}
                stroke="#FAF6EE"
                strokeWidth={1.8}
              />
            </g>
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
                onPointerDown={(e) => {
                  e.stopPropagation();
                }}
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
                if (readOnly || e.button !== 0) return;
                e.stopPropagation();
                if (!isClosed && idx === 0 && points.length >= 3) {
                  setIsClosed(true);
                  setHoverPoint(null);
                  setSnapCloseActive(false);
                  return;
                }
                if (!isClosed) return;
                setDraggingVertex(idx);
                try {
                  svgRef.current?.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
              }}
              className={isClosed ? "cursor-move" : idx === 0 && points.length >= 3 ? "cursor-pointer" : "pointer-events-none"}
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
              disabled={busyAction === "close"}
              aria-busy={busyAction === "close"}
              onClick={() =>
                runAction("close", () => {
                  setIsClosed(true);
                  setHoverPoint(null);
                  setSnapCloseActive(false);
                }, 140)
              }
              className={`pointer-events-auto inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 font-medium disabled:opacity-60 ${glass.activePill}`}
            >
              {busyAction === "close" ? (
                <Loader2 size={11} className="animate-spin" aria-hidden="true" />
              ) : null}
              <span>{busyAction === "close" ? "Closing…" : "Close Shape"}</span>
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
          disabled={readOnly || points.length < 3 || buildState === "building"}
          aria-busy={buildState === "building"}
          onClick={handleBuildAndApply}
          className={`inline-flex min-h-[38px] min-w-[210px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium transition-all disabled:opacity-55 ${
            buildState === "done"
              ? "bg-[#2C5234] text-[#FAF6EE]"
              : glass.activePill
          }`}
        >
          {buildState === "building" ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              <span>Building &amp; syncing 3D…</span>
            </>
          ) : buildState === "done" ? (
            <>
              <Check size={14} aria-hidden="true" />
              <span>Applied to 3D Room</span>
            </>
          ) : (
            <>
              <Sparkles size={13} aria-hidden="true" />
              <span>Build Layout &amp; Apply to 3D</span>
            </>
          )}
        </button>
      </div>

      {validationError ? (
        <p
          role="alert"
          className={`rounded-xl border px-3 py-2 text-[11px] font-medium ${
            isDark
              ? "border-amber-400/45 bg-amber-950/45 text-amber-200"
              : "border-[#9A3412]/30 bg-[#FFF7ED] text-[#7C2D12]"
          }`}
        >
          {validationError}
        </p>
      ) : null}

      {builtNotice ? (
        <p className={`text-[11px] font-medium ${isDark ? "text-[var(--gold-300)]" : "text-[#5A0F24]"}`}>
          ✓ {builtNotice}
        </p>
      ) : null}
    </div>
  );
}
