import { z } from "zod";
import { hexColor, LightingPresetSchema } from "@/lib/configurator/schema";
import {
  CATALOG_BY_ID,
  checkMaterialPlausibility,
  getHouseTypeTemplate,
  MATERIALS_BY_ID,
} from "./catalog";
import {
  buildDefaultOpeningsForRoom,
  getFloorPlanTemplateById,
  getOpeningsForTemplateRoom,
  propagateFloorPlanRoomResize,
} from "./floorplan";
import {
  HouseTypeIdSchema,
  ParametricPartSchema,
  type MaterialChoice,
  type ParametricPart,
  type SceneDocument,
  type SceneObject,
} from "./schema";
import {
  clampFootprintInsidePolygon,
  reconcileRoomObjectsToPolygon,
  runSpatialFitCheck,
  snapPositionToRoomBounds,
  type SpatialWarning,
} from "./spatial";

/**
 * Single validated Command Schema — used identically by UI buttons, drag gestures,
 * exact measurement inputs, voice transcripts, and the AI assistant.
 * Every mutation goes through here so validation, material plausibility, spatial fit-checks,
 * and atomic undo/redo work uniformly across the entire app.
 */
export const SceneCommandSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("add_object"),
    catalogId: z.string().min(1),
    objectId: z.string().optional(),
    label: z.string().optional(),
    position: z.tuple([z.number(), z.number(), z.number()]).optional(),
    rotationY: z.number().optional(),
    parametricSpec: z
      .object({
        parts: z.array(ParametricPartSchema).min(1).max(48),
        sourcePrompt: z.string().max(400).optional(),
        sizeAssumption: z.string().max(200).optional(),
        dimsM: z.object({ w: z.number().positive(), d: z.number().positive(), h: z.number().positive() }),
        category: z.string().min(1),
        anchor: z.enum(["floor", "wall", "ceiling", "tabletop", "window"]).default("floor"),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("remove_object"),
    objectId: z.string().min(1),
  }),
  z.object({
    type: z.literal("replace_object"),
    objectId: z.string().min(1),
    newCatalogId: z.string().min(1),
    preserveMaterials: z.boolean().default(true),
    label: z.string().optional(),
    parametricSpec: z
      .object({
        parts: z.array(ParametricPartSchema).min(1).max(48),
        sourcePrompt: z.string().max(400).optional(),
        sizeAssumption: z.string().max(200).optional(),
        dimsM: z.object({ w: z.number().positive(), d: z.number().positive(), h: z.number().positive() }),
        category: z.string().min(1),
        anchor: z.enum(["floor", "wall", "ceiling", "tabletop", "window"]).default("floor"),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("move_object"),
    objectId: z.string().min(1),
    position: z.tuple([z.number(), z.number(), z.number()]).optional(),
    /** Relative nudge in metres (e.g. "move window by 1 cm" => delta: [0.01, 0, 0]) */
    delta: z.tuple([z.number(), z.number(), z.number()]).optional(),
    snap: z.boolean().default(true),
  }),
  z.object({
    type: z.literal("rotate_object"),
    objectId: z.string().min(1),
    rotationY: z.number().optional(),
    deltaRad: z.number().optional(),
  }),
  z.object({
    type: z.literal("resize_object"),
    objectId: z.string().min(1),
    /** Uniform or per-axis scale multiplier (e.g. 0.9 for "10% narrower") */
    scale: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]).optional(),
    /** Multiply existing scale by [mx, my, mz] */
    scaleMultiplier: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]).optional(),
    /** Target absolute dimensions in metres */
    targetDimsM: z
      .object({
        w: z.number().positive().optional(),
        d: z.number().positive().optional(),
        h: z.number().positive().optional(),
      })
      .optional(),
  }),
  z.object({
    type: z.literal("set_part_material"),
    objectId: z.string().min(1),
    partId: z.string().min(1),
    materialIdOrFamily: z.string().min(1),
    tint: hexColor.optional(),
    pattern: z.string().optional(),
  }),
  z.object({
    type: z.literal("set_part_color"),
    objectId: z.string().min(1),
    partId: z.string().min(1),
    color: hexColor,
  }),
  z.object({
    type: z.literal("set_surface_material"),
    surfaceId: z.string().min(1),
    materialId: z.string().min(1),
    tint: hexColor.optional(),
    uvScaleM: z.number().positive().optional(),
  }),
  z.object({
    type: z.literal("toggle_visibility"),
    objectId: z.string().min(1),
    visible: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("toggle_moving_part"),
    objectId: z.string().min(1),
    partKind: z.enum(["drawer", "door", "curtain", "light", "fan"]),
    value: z.union([z.boolean(), z.number().min(0).max(1)]).optional(),
  }),
  z.object({
    type: z.literal("set_custom_art"),
    objectId: z.string().min(1),
    imageUrl: z.string().nullable(),
  }),
  z.object({
    type: z.literal("apply_theme"),
    themeId: z.string().min(1),
  }),
  z.object({
    type: z.literal("set_lighting"),
    preset: LightingPresetSchema,
  }),
  z.object({
    type: z.literal("set_house_type"),
    houseType: HouseTypeIdSchema,
    floorPlanTemplateId: z.string().optional(),
  }),
  z.object({
    type: z.literal("set_room_in_plan"),
    roomId: z.string().min(1),
  }),
  z.object({
    type: z.literal("resize_room"),
    widthM: z.number().min(1.8).max(15).optional(),
    depthM: z.number().min(1.8).max(15).optional(),
    heightM: z.number().min(2.2).max(6).optional(),
    wallMode: z.enum(["expand", "partition"]).optional(),
    customPolygon: z
      .array(z.object({ xM: z.number(), zM: z.number() }))
      .min(3)
      .max(24)
      .nullable()
      .optional(),
  }),
  z.object({
    type: z.literal("move_opening"),
    openingId: z.string().min(1),
    deltaM: z.number().optional(),
    offsetM: z.number().optional(),
  }),
]);

export type SceneCommand = z.infer<typeof SceneCommandSchema>;

export type CommandRejection = {
  command: SceneCommand;
  reason: string;
  suggestion?: string;
};

export type CommandExecutionResult = {
  ok: boolean;
  nextDoc: SceneDocument;
  applied: string[];
  rejected: CommandRejection[];
  warnings: SpatialWarning[];
};

function cloneDoc(doc: SceneDocument): SceneDocument {
  return structuredClone(doc);
}

const NON_SUPPORTING_CATEGORIES = new Set<string>([
  "rug",
  "curtain",
  "blinds",
  "artwork",
  "mirror",
  "wall-sconce",
  "chandelier",
  "pendant",
  "flush-light",
  "fan",
  "ac",
  "door",
  "window",
  "wall-socket",
]);

function roundMm(v: number): number {
  return Math.round(v * 1000) / 1000;
}

/**
 * Finds all scene objects resting directly (or recursively stacked) on top of `parent`
 * (e.g. books/candles on a coffee table, lamps on a nightstand, bowls/appliances on a kitchen
 * countertop or island, turntable/trophies on a media console, centerpiece on a dining table).
 * Uses the parent's rotated bounding footprint + 6 cm rim tolerance and ±8.5 cm top elevation tolerance.
 */
export function findSupportedChildIds(
  doc: SceneDocument,
  parent: SceneObject,
  includeHidden = false,
): string[] {
  if (
    parent.anchor === "ceiling" ||
    parent.anchor === "window" ||
    NON_SUPPORTING_CATEGORIES.has(parent.category)
  ) {
    return [];
  }

  const visited = new Set<string>([parent.id]);
  const result: string[] = [];
  const queue: SceneObject[] = [parent];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curTopY = cur.transform.position[1] + cur.dimsM.h * cur.transform.scale[1];
    if (curTopY < 0.14) continue;

    const halfW = (cur.dimsM.w * cur.transform.scale[0]) / 2 + 0.06;
    const halfD = (cur.dimsM.d * cur.transform.scale[2]) / 2 + 0.06;
    const cos = Math.cos(-cur.transform.rotationY);
    const sin = Math.sin(-cur.transform.rotationY);

    for (const cand of Object.values(doc.objects)) {
      if (visited.has(cand.id)) continue;
      if (!includeHidden && !cand.visible) continue;
      if (
        cand.anchor === "wall" ||
        cand.anchor === "ceiling" ||
        cand.anchor === "window" ||
        cand.category === "rug"
      ) {
        continue;
      }

      const candY = cand.transform.position[1];
      // Must sit above the floor and rest on cur's top surface
      if (candY < 0.12 || Math.abs(candY - curTopY) > 0.085) continue;

      const dx = cand.transform.position[0] - cur.transform.position[0];
      const dz = cand.transform.position[2] - cur.transform.position[2];
      // Transform world offset into cur's local unrotated XZ frame
      const localX = dx * cos + dz * sin;
      const localZ = -dx * sin + dz * cos;

      if (Math.abs(localX) <= halfW && Math.abs(localZ) <= halfD) {
        visited.add(cand.id);
        result.push(cand.id);
        queue.push(cand);
      }
    }
  }

  return result;
}

const FLOOR_SUPPORTING_CATEGORY_RE =
  /(table|console|cabinet|sideboard|credenza|desk|nightstand|bedside|dresser|wardrobe|island|counter|bench|shelf|bookcase|stand|vanity|ottoman|stool|bar|buffet|chest|furniture)/i;

function isFloorSupportingReplacement(obj: SceneObject): boolean {
  if (obj.anchor !== "floor") return false;
  if (NON_SUPPORTING_CATEGORIES.has(obj.category)) return false;
  return FLOOR_SUPPORTING_CATEGORY_RE.test(obj.category);
}

function clampChildXZ(
  child: SceneObject,
  x: number,
  y: number,
  z: number,
  roomDims: { widthM: number; depthM: number; heightM: number },
  customPolygon?: ReadonlyArray<{ xM: number; zM: number }>,
): [number, number, number] {
  const halfW = Math.max(0.1, roomDims.widthM / 2 - 0.06);
  const halfD = Math.max(0.1, roomDims.depthM / 2 - 0.06);
  let cx = Math.max(-halfW, Math.min(halfW, x));
  let cz = Math.max(-halfD, Math.min(halfD, z));
  if (customPolygon && customPolygon.length >= 3) {
    const clamped = clampFootprintInsidePolygon(cx, cz, 0.06, 0.06, customPolygon, 0.04);
    cx = clamped.x;
    cz = clamped.z;
  }
  return [
    roundMm(cx),
    roundMm(Math.max(0, Math.min(roomDims.heightM - 0.05, y))),
    roundMm(cz),
  ];
}

function resolveAnchorTransitionY(
  prevAnchor: string,
  nextAnchor: string,
  currentY: number,
  nextDimsH: number,
  roomHeightM: number,
  category: string,
): number {
  if (nextAnchor === "floor") {
    return category === "rug" ? 0.01 : 0;
  }
  if (nextAnchor === "ceiling") {
    return roomHeightM;
  }
  if (nextAnchor === "wall") {
    const minWallY = Math.max(1.15, Math.min(1.55, roomHeightM * 0.52));
    if (prevAnchor !== "wall" || currentY < 0.7) {
      return Math.round(Math.min(roomHeightM - nextDimsH * 0.5 - 0.15, Math.max(1.38, minWallY)) * 1000) / 1000;
    }
    return currentY;
  }
  if (nextAnchor === "window") {
    if (category === "curtain") return 0;
    if (prevAnchor !== "window" || currentY < 0.7) {
      return Math.round(roomHeightM * 0.5 * 1000) / 1000;
    }
    return currentY;
  }
  return currentY;
}

/**
 * Executes a single validated SceneCommand against a SceneDocument immutably.
 */
function normalizeFloorParametricParts(
  parts: ParametricPart[],
  anchor: string,
): ParametricPart[] {
  if (anchor !== "floor" || parts.length === 0) return parts;
  let minY = Number.POSITIVE_INFINITY;
  for (const p of parts) {
    const halfY = p.size[1] / 2;
    const bottomY = p.position[1] - halfY;
    if (bottomY < minY) minY = bottomY;
  }
  if (!Number.isFinite(minY) || Math.abs(minY) <= 0.012) return parts;
  return parts.map((p) => ({
    ...p,
    position: [
      p.position[0],
      Math.round((p.position[1] - minY) * 1000) / 1000,
      p.position[2],
    ] as [number, number, number],
  }));
}

const FLOOR_OVERLAP_EXEMPT_CATEGORIES = new Set([
  "rug",
  "curtain",
  "blinds",
  "artwork",
  "mirror",
  "wall-sconce",
  "ac",
  "chandelier",
  "pendant",
  "flush-light",
  "ceiling-fan",
]);

function halfFootprintXZ(obj: Pick<SceneObject, "dimsM" | "transform">): [number, number] {
  const w = obj.dimsM.w * (obj.transform.scale[0] ?? 1);
  const d = obj.dimsM.d * (obj.transform.scale[2] ?? 1);
  const c = Math.abs(Math.cos(obj.transform.rotationY));
  const s = Math.abs(Math.sin(obj.transform.rotationY));
  return [(w * c + d * s) * 0.5, (w * s + d * c) * 0.5];
}

function collidesWithFloorObjects(
  candidatePos: [number, number, number],
  obj: SceneObject,
  doc: SceneDocument,
  clearanceM = 0.14,
): boolean {
  const [hw, hd] = halfFootprintXZ(obj);
  for (const other of Object.values(doc.objects)) {
    if (!other.visible || other.id === obj.id) continue;
    if (other.anchor !== "floor" || FLOOR_OVERLAP_EXEMPT_CATEGORIES.has(other.category)) continue;
    const [ohw, ohd] = halfFootprintXZ(other);
    const dx = Math.abs(candidatePos[0] - other.transform.position[0]);
    const dz = Math.abs(candidatePos[2] - other.transform.position[2]);
    if (dx < hw + ohw + clearanceM && dz < hd + ohd + clearanceM) {
      return true;
    }
  }
  return false;
}

function findNonOverlappingFloorPosition(
  obj: SceneObject,
  desiredPos: [number, number, number],
  doc: SceneDocument,
): [number, number, number] {
  const base = snapPositionToRoomBounds(obj, desiredPos, doc.room.dimsM, true, doc.room.customPolygon);
  if (obj.anchor !== "floor" || FLOOR_OVERLAP_EXEMPT_CATEGORIES.has(obj.category)) {
    return base;
  }
  if (!collidesWithFloorObjects(base, obj, doc)) {
    return base;
  }

  const radii = [0.5, 0.78, 1.08, 1.4, 1.75, 2.15];
  const dirs: ReadonlyArray<[number, number]> = [
    [0, 1],
    [0, -1],
    [-1, 0],
    [1, 0],
    [-0.707, 0.707],
    [-0.707, -0.707],
    [0.707, 0.707],
    [0.707, -0.707],
    [-0.383, 0.924],
    [0.383, 0.924],
    [-0.924, 0.383],
    [0.924, -0.383],
  ];

  let bestPos: [number, number, number] | null = null;
  let bestDistSq = Infinity;

  for (const r of radii) {
    for (const [ux, uz] of dirs) {
      const trial = snapPositionToRoomBounds(
        obj,
        [base[0] + ux * r, base[1], base[2] + uz * r],
        doc.room.dimsM,
        true,
        doc.room.customPolygon,
      );
      if (!collidesWithFloorObjects(trial, obj, doc)) {
        const dSq = (trial[0] - base[0]) ** 2 + (trial[2] - base[2]) ** 2;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestPos = trial;
        }
      }
    }
    if (bestPos) return bestPos;
  }

  return base;
}

export function executeCommand(doc: SceneDocument, rawCmd: SceneCommand): CommandExecutionResult {
  const parsed = SceneCommandSchema.safeParse(rawCmd);
  if (!parsed.success) {
    return {
      ok: false,
      nextDoc: doc,
      applied: [],
      rejected: [{ command: rawCmd, reason: parsed.error.issues[0]?.message ?? "Invalid command." }],
      warnings: runSpatialFitCheck(doc),
    };
  }

  const cmd = parsed.data;
  const next = cloneDoc(doc);

  switch (cmd.type) {
    case "add_object": {
      const cat = CATALOG_BY_ID.get(cmd.catalogId);
      const id = cmd.objectId ?? `obj_${Date.now().toString(36)}_${Object.keys(next.objects).length}`;
      if (!cat && !cmd.parametricSpec) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Unknown catalog item "${cmd.catalogId}".` }],
          warnings: runSpatialFitCheck(doc),
        };
      }

      const parts: Record<string, MaterialChoice> = {};
      if (cat) {
        for (const p of cat.parts) {
          parts[p.id] = { materialId: p.defaultMaterialId, tint: p.defaultColor };
        }
      } else if (cmd.parametricSpec) {
        for (const p of cmd.parametricSpec.parts) {
          parts[p.id] = {
            materialId: p.metalness > 0.5 ? "mat_brass" : p.roughness < 0.35 ? "mat_marble" : "mat_097",
            tint: p.color,
            customColor: p.color,
          };
        }
      }

      const baseObj: SceneObject = {
        id,
        catalogId: cat?.id ?? cmd.catalogId,
        label: cmd.label ?? cat?.name ?? "Custom Studio Piece",
        category: cmd.parametricSpec?.category ?? cat?.category ?? "decor",
        anchor: cmd.parametricSpec?.anchor ?? cat?.anchor ?? "floor",
        transform: {
          position: cmd.position ? [...cmd.position] : [0, 0, 0],
          rotationY: cmd.rotationY ?? 0,
          scale: [1, 1, 1],
        },
        dimsM: cmd.parametricSpec?.dimsM
          ? { ...cmd.parametricSpec.dimsM }
          : cat
            ? { ...cat.dimsM }
            : { w: 0.6, d: 0.6, h: 0.6 },
        parts,
        visible: true,
        parametricSpec: cmd.parametricSpec
          ? {
              parts: normalizeFloorParametricParts(
                cmd.parametricSpec.parts,
                cmd.parametricSpec.anchor,
              ),
              sourcePrompt: cmd.parametricSpec.sourcePrompt,
              sizeAssumption: cmd.parametricSpec.sizeAssumption,
            }
          : undefined,
        reversibility: cat?.reversibility ?? "removable",
      };

      baseObj.transform.position = findNonOverlappingFloorPosition(
        baseObj,
        baseObj.transform.position,
        next,
      );
      next.objects[id] = baseObj;
      return {
        ok: true,
        nextDoc: next,
        applied: [`Added ${baseObj.label}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "remove_object": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const supportedIds = findSupportedChildIds(next, target, true);
      delete next.objects[cmd.objectId];
      for (const childId of supportedIds) {
        delete next.objects[childId];
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [
          supportedIds.length > 0
            ? `Removed ${target.label} (+ ${supportedIds.length} item${supportedIds.length === 1 ? "" : "s"} on top)`
            : `Removed ${target.label}`,
        ],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "replace_object": {
      const existing = next.objects[cmd.objectId];
      const nextCat = CATALOG_BY_ID.get(cmd.newCatalogId);
      if (!existing) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      if (!nextCat && !cmd.parametricSpec) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Replacement type "${cmd.newCatalogId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }

      const supportedBeforeReplace = findSupportedChildIds(next, existing, true);
      const prevAnchor = existing.anchor;
      const prevReplacePos: [number, number, number] = [...existing.transform.position];
      const prevReplaceTopY = existing.transform.position[1] + existing.dimsM.h * existing.transform.scale[1];

      if (cmd.parametricSpec) {
        existing.catalogId = cmd.newCatalogId;
        existing.label = cmd.label ?? existing.label;
        existing.category = cmd.parametricSpec.category;
        existing.anchor = cmd.parametricSpec.anchor;
        existing.dimsM = { ...cmd.parametricSpec.dimsM };
        existing.transform.scale = [1, 1, 1];
        existing.visible = true;
        const nextParts: Record<string, MaterialChoice> = {};
        for (const p of cmd.parametricSpec.parts) {
          nextParts[p.id] = {
            materialId: p.metalness > 0.5 ? "mat_brass" : p.roughness < 0.35 ? "mat_marble" : "mat_097",
            tint: p.color,
            customColor: p.color,
          };
        }
        existing.parts = nextParts;
        existing.parametricSpec = {
          parts: normalizeFloorParametricParts(
            cmd.parametricSpec.parts,
            cmd.parametricSpec.anchor,
          ),
          sourcePrompt: cmd.parametricSpec.sourcePrompt,
          sizeAssumption: cmd.parametricSpec.sizeAssumption,
        };
        const adjustedParamPos: [number, number, number] = [
          existing.transform.position[0],
          resolveAnchorTransitionY(
            prevAnchor,
            existing.anchor,
            existing.transform.position[1],
            existing.dimsM.h,
            next.room.dimsM.heightM,
            existing.category,
          ),
          existing.transform.position[2],
        ];
        existing.transform.position = snapPositionToRoomBounds(
          existing,
          adjustedParamPos,
          next.room.dimsM,
          false,
          next.room.customPolygon,
        );
        if (supportedBeforeReplace.length > 0 && isFloorSupportingReplacement(existing)) {
          const dx = existing.transform.position[0] - prevReplacePos[0];
          const dz = existing.transform.position[2] - prevReplacePos[2];
          const newTopY = existing.transform.position[1] + existing.dimsM.h * existing.transform.scale[1];
          const dy = newTopY - prevReplaceTopY;
          for (const childId of supportedBeforeReplace) {
            const child = next.objects[childId];
            if (!child) continue;
            child.transform.position = clampChildXZ(
              child,
              child.transform.position[0] + dx,
              child.transform.position[1] + dy,
              child.transform.position[2] + dz,
              next.room.dimsM,
              next.room.customPolygon,
            );
          }
        }
        return {
          ok: true,
          nextDoc: next,
          applied: [`Swapped to ${existing.label}`],
          rejected: [],
          warnings: runSpatialFitCheck(next),
        };
      }

      const resolvedCat = nextCat!;
      // Preserve existing part colours/materials where they remain physically plausible!
      const mergedParts: Record<string, MaterialChoice> = {};
      for (const partDef of resolvedCat.parts) {
        const prevPart = existing.parts[partDef.id] ?? existing.parts.primary;
        if (cmd.preserveMaterials && prevPart) {
          const check = checkMaterialPlausibility(partDef, prevPart.materialId);
          mergedParts[partDef.id] = check.plausible
            ? { ...prevPart }
            : {
                materialId: partDef.defaultMaterialId,
                tint: prevPart.customColor ?? prevPart.tint ?? partDef.defaultColor,
                customColor: prevPart.customColor,
              };
        } else {
          mergedParts[partDef.id] = {
            materialId: partDef.defaultMaterialId,
            tint: partDef.defaultColor,
          };
        }
      }

      const isCrossCategory = existing.category !== resolvedCat.category;
      existing.catalogId = resolvedCat.id;
      existing.label = cmd.label ?? resolvedCat.name;
      existing.category = resolvedCat.category;
      existing.anchor = resolvedCat.anchor;
      existing.dimsM = { ...resolvedCat.dimsM };
      if (isCrossCategory) {
        existing.transform.scale = [1, 1, 1];
      }
      existing.parts = mergedParts;
      existing.visible = true;
      existing.parametricSpec = undefined;
      existing.reversibility = resolvedCat.reversibility;
      // Keep XZ position & facing, restore proper mount elevation when switching anchor (e.g. floor ↔ wall)
      const adjustedCatPos: [number, number, number] = [
        existing.transform.position[0],
        resolveAnchorTransitionY(
          prevAnchor,
          existing.anchor,
          existing.transform.position[1],
          existing.dimsM.h * existing.transform.scale[1],
          next.room.dimsM.heightM,
          existing.category,
        ),
        existing.transform.position[2],
      ];
      existing.transform.position = snapPositionToRoomBounds(
        existing,
        adjustedCatPos,
        next.room.dimsM,
        false,
        next.room.customPolygon,
      );
      if (supportedBeforeReplace.length > 0 && isFloorSupportingReplacement(existing)) {
        const dx = existing.transform.position[0] - prevReplacePos[0];
        const dz = existing.transform.position[2] - prevReplacePos[2];
        const newTopY = existing.transform.position[1] + existing.dimsM.h * existing.transform.scale[1];
        const dy = newTopY - prevReplaceTopY;
        for (const childId of supportedBeforeReplace) {
          const child = next.objects[childId];
          if (!child) continue;
          child.transform.position = clampChildXZ(
            child,
            child.transform.position[0] + dx,
            child.transform.position[1] + dy,
            child.transform.position[2] + dz,
            next.room.dimsM,
            next.room.customPolygon,
          );
        }
      }

      return {
        ok: true,
        nextDoc: next,
        applied: [`Swapped to ${resolvedCat.name}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "move_object": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const supportedIds = findSupportedChildIds(next, target, false);
      const prevPos: [number, number, number] = [...target.transform.position];
      const raw: [number, number, number] = cmd.position
        ? [...cmd.position]
        : cmd.delta
          ? [
              target.transform.position[0] + cmd.delta[0],
              target.transform.position[1] + cmd.delta[1],
              target.transform.position[2] + cmd.delta[2],
            ]
          : [...target.transform.position];

      target.transform.position = snapPositionToRoomBounds(
        target,
        raw,
        next.room.dimsM,
        cmd.snap,
        next.room.customPolygon,
      );
      const dx = target.transform.position[0] - prevPos[0];
      const dy = target.transform.position[1] - prevPos[1];
      const dz = target.transform.position[2] - prevPos[2];

      if (supportedIds.length > 0 && (Math.abs(dx) > 1e-6 || Math.abs(dy) > 1e-6 || Math.abs(dz) > 1e-6)) {
        for (const childId of supportedIds) {
          const child = next.objects[childId];
          if (!child) continue;
          child.transform.position = clampChildXZ(
            child,
            child.transform.position[0] + dx,
            child.transform.position[1] + dy,
            child.transform.position[2] + dz,
            next.room.dimsM,
            next.room.customPolygon,
          );
        }
      }

      return {
        ok: true,
        nextDoc: next,
        applied: [
          supportedIds.length > 0
            ? `Moved ${target.label} (+ ${supportedIds.length} item${supportedIds.length === 1 ? "" : "s"} on top)`
            : `Moved ${target.label}`,
        ],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "rotate_object": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const supportedIds = findSupportedChildIds(next, target, false);
      const prevRotY = target.transform.rotationY;
      if (cmd.rotationY !== undefined) {
        target.transform.rotationY = cmd.rotationY;
      } else if (cmd.deltaRad !== undefined) {
        target.transform.rotationY += cmd.deltaRad;
      }
      const dTheta = target.transform.rotationY - prevRotY;
      if (supportedIds.length > 0 && Math.abs(dTheta) > 1e-6) {
        const cos = Math.cos(dTheta);
        const sin = Math.sin(dTheta);
        const px = target.transform.position[0];
        const pz = target.transform.position[2];
        for (const childId of supportedIds) {
          const child = next.objects[childId];
          if (!child) continue;
          const rx = child.transform.position[0] - px;
          const rz = child.transform.position[2] - pz;
          // Three.js Y-axis rotation: x' = x*cos + z*sin, z' = -x*sin + z*cos
          const nx = px + rx * cos + rz * sin;
          const nz = pz - rx * sin + rz * cos;
          child.transform.position = clampChildXZ(
            child,
            nx,
            child.transform.position[1],
            nz,
            next.room.dimsM,
            next.room.customPolygon,
          );
          child.transform.rotationY += dTheta;
        }
      }

      return {
        ok: true,
        nextDoc: next,
        applied: [`Rotated ${target.label}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "resize_object": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const supportedIds = findSupportedChildIds(next, target, false);
      const prevPos: [number, number, number] = [...target.transform.position];
      const prevScale: [number, number, number] = [...target.transform.scale];
      const prevTopY = target.transform.position[1] + target.dimsM.h * prevScale[1];

      const clampScale = (v: number) => Math.max(0.35, Math.min(2.5, Math.round(v * 1000) / 1000));
      const [sx, sy, sz] = target.transform.scale;
      if (cmd.scale) {
        target.transform.scale = [
          clampScale(cmd.scale[0]),
          clampScale(cmd.scale[1]),
          clampScale(cmd.scale[2]),
        ];
      } else if (cmd.scaleMultiplier) {
        target.transform.scale = [
          clampScale(sx * cmd.scaleMultiplier[0]),
          clampScale(sy * cmd.scaleMultiplier[1]),
          clampScale(sz * cmd.scaleMultiplier[2]),
        ];
      } else if (cmd.targetDimsM) {
        target.transform.scale = [
          cmd.targetDimsM.w ? clampScale(cmd.targetDimsM.w / target.dimsM.w) : sx,
          cmd.targetDimsM.h ? clampScale(cmd.targetDimsM.h / target.dimsM.h) : sy,
          cmd.targetDimsM.d ? clampScale(cmd.targetDimsM.d / target.dimsM.d) : sz,
        ];
      }
      target.transform.position = snapPositionToRoomBounds(
        target,
        target.transform.position,
        next.room.dimsM,
        false,
        next.room.customPolygon,
      );

      if (supportedIds.length > 0) {
        const newTopY = target.transform.position[1] + target.dimsM.h * target.transform.scale[1];
        const dy = newTopY - prevTopY;
        const ratioX = target.transform.scale[0] / prevScale[0];
        const ratioZ = target.transform.scale[2] / prevScale[2];
        const cosNeg = Math.cos(-target.transform.rotationY);
        const sinNeg = Math.sin(-target.transform.rotationY);
        const cosPos = Math.cos(target.transform.rotationY);
        const sinPos = Math.sin(target.transform.rotationY);

        for (const childId of supportedIds) {
          const child = next.objects[childId];
          if (!child) continue;
          const ox = child.transform.position[0] - prevPos[0];
          const oz = child.transform.position[2] - prevPos[2];
          // Scale local offset proportionally so items remain neatly on top if table shrinks/expands
          const localX = (ox * cosNeg + oz * sinNeg) * ratioX;
          const localZ = (-ox * sinNeg + oz * cosNeg) * ratioZ;
          const worldX = target.transform.position[0] + localX * cosPos + localZ * sinPos;
          const worldZ = target.transform.position[2] - localX * sinPos + localZ * cosPos;
          child.transform.position = clampChildXZ(
            child,
            worldX,
            child.transform.position[1] + dy,
            worldZ,
            next.room.dimsM,
            next.room.customPolygon,
          );
        }
      }

      return {
        ok: true,
        nextDoc: next,
        applied: [`Resized ${target.label}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_part_material": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const cat = CATALOG_BY_ID.get(target.catalogId);
      const partDef = cat?.parts.find((p) => p.id === cmd.partId) ?? cat?.parts[0];
      if (partDef) {
        const plausibility = checkMaterialPlausibility(partDef, cmd.materialIdOrFamily);
        if (!plausibility.plausible) {
          return {
            ok: false,
            nextDoc: doc,
            applied: [],
            rejected: [
              {
                command: cmd,
                reason: plausibility.reason,
                suggestion: plausibility.closestMaterialId,
              },
            ],
            warnings: runSpatialFitCheck(doc),
          };
        }
        const resolvedMat = MATERIALS_BY_ID.get(plausibility.resolvedMaterialId);
        target.parts[partDef.id] = {
          ...target.parts[partDef.id],
          materialId: plausibility.resolvedMaterialId,
          tint: cmd.tint ?? target.parts[partDef.id]?.tint ?? resolvedMat?.defaultHex,
          pattern: cmd.pattern,
        };
        return {
          ok: true,
          nextDoc: next,
          applied: [`Updated ${target.label} (${partDef.label}) to ${resolvedMat?.name ?? plausibility.resolvedMaterialId}`],
          rejected: [],
          warnings: runSpatialFitCheck(next),
        };
      }

      target.parts[cmd.partId] = {
        ...target.parts[cmd.partId],
        materialId: cmd.materialIdOrFamily,
        tint: cmd.tint ?? target.parts[cmd.partId]?.tint,
        pattern: cmd.pattern,
      };
      if (cmd.tint && target.parametricSpec) {
        target.parametricSpec = {
          ...target.parametricSpec,
          parts: target.parametricSpec.parts.map((p) =>
            p.id === cmd.partId ? { ...p, color: cmd.tint! } : p,
          ),
        };
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [`Updated ${target.label} material`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_part_color": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const prev = target.parts[cmd.partId] ?? { materialId: "mat_097" };
      target.parts[cmd.partId] = { ...prev, tint: cmd.color, customColor: cmd.color };
      if (target.parametricSpec) {
        target.parametricSpec = {
          ...target.parametricSpec,
          parts: target.parametricSpec.parts.map((p) =>
            p.id === cmd.partId ? { ...p, color: cmd.color } : p,
          ),
        };
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [`Updated ${target.label} colour`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_surface_material": {
      next.room.surfaces[cmd.surfaceId] = {
        ...next.room.surfaces[cmd.surfaceId],
        materialId: cmd.materialId,
        tint: cmd.tint ?? next.room.surfaces[cmd.surfaceId]?.tint,
        uvScaleM: cmd.uvScaleM ?? next.room.surfaces[cmd.surfaceId]?.uvScaleM,
      };
      return {
        ok: true,
        nextDoc: next,
        applied: [`Updated ${cmd.surfaceId.replace(/_/g, " ")} finish`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "toggle_visibility": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const supportedIds = findSupportedChildIds(next, target, true);
      const nextVis = cmd.visible !== undefined ? cmd.visible : !target.visible;
      target.visible = nextVis;
      for (const childId of supportedIds) {
        const child = next.objects[childId];
        if (child) child.visible = nextVis;
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [`${target.visible ? "Shown" : "Hidden"} ${target.label}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "toggle_moving_part": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const prev = target.state ?? {};
      if (cmd.partKind === "drawer") {
        const open = typeof cmd.value === "boolean" ? cmd.value : !prev.drawerOpen;
        target.state = { ...prev, drawerOpen: open };
      } else if (cmd.partKind === "door") {
        const open = typeof cmd.value === "boolean" ? cmd.value : !prev.doorOpen;
        target.state = { ...prev, doorOpen: open };
      } else if (cmd.partKind === "curtain") {
        const amount = typeof cmd.value === "number" ? cmd.value : (prev.curtainOpen ?? 0) > 0.5 ? 0 : 1;
        target.state = { ...prev, curtainOpen: amount };
      } else if (cmd.partKind === "light") {
        const on = typeof cmd.value === "boolean" ? cmd.value : !(prev.lightOn ?? true);
        target.state = { ...prev, lightOn: on };
      } else if (cmd.partKind === "fan") {
        const spinning = typeof cmd.value === "boolean" ? cmd.value : !prev.fanSpinning;
        target.state = { ...prev, fanSpinning: spinning };
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [`Updated ${target.label} ${cmd.partKind}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_custom_art": {
      const target = next.objects[cmd.objectId];
      if (!target) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Object "${cmd.objectId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      target.customArtUrl = cmd.imageUrl ?? undefined;
      return {
        ok: true,
        nextDoc: next,
        applied: [cmd.imageUrl ? `Placed custom artwork on ${target.label}` : `Cleared custom artwork`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "apply_theme": {
      next.themeId = cmd.themeId;
      return {
        ok: true,
        nextDoc: next,
        applied: [`Applied ${cmd.themeId} collection`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_lighting": {
      next.lighting.preset = cmd.preset;
      return {
        ok: true,
        nextDoc: next,
        applied: [`Switched lighting to ${cmd.preset}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_house_type": {
      const tmpl = getHouseTypeTemplate(cmd.houseType);
      const plan =
        tmpl.floorPlans.find((fp) => fp.templateId === cmd.floorPlanTemplateId) ??
        tmpl.floorPlans[0]!;
      const activeRoom = plan.rooms.find((r) => r.id === plan.activeRoomId) ?? plan.rooms[0]!;
      next.houseType = tmpl.id;
      next.floorPlan = structuredClone(plan);
      next.room.id = activeRoom.id;
      next.room.packId = activeRoom.roomPackId;
      next.room.name = activeRoom.label;
      next.room.kind = activeRoom.kind;
      next.room.dimsM = {
        widthM: activeRoom.widthM,
        depthM: activeRoom.depthM,
        heightM: activeRoom.heightM,
      };
      delete next.room.customPolygon;
      {
        const fpTpl = getFloorPlanTemplateById(plan.templateId);
        const exactTplRoom = fpTpl?.rooms.find((r) => r.roomId === activeRoom.id);
        next.room.openings = exactTplRoom
          ? getOpeningsForTemplateRoom(fpTpl!, exactTplRoom.roomId)
          : tmpl.defaultOpeningsByRoom?.[activeRoom.id]
            ? tmpl.defaultOpeningsByRoom[activeRoom.id]!.map((o) => ({ ...o }))
            : buildDefaultOpeningsForRoom(
                activeRoom.id,
                activeRoom.kind,
                activeRoom.widthM,
                activeRoom.depthM,
              );
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [`Switched house type to ${tmpl.name}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "set_room_in_plan": {
      const targetRoom = next.floorPlan.rooms.find((r) => r.id === cmd.roomId);
      if (!targetRoom) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Room "${cmd.roomId}" not found in floor plan.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      next.floorPlan.activeRoomId = targetRoom.id;
      next.room.id = targetRoom.id;
      next.room.packId = targetRoom.roomPackId;
      next.room.name = targetRoom.label;
      next.room.kind = targetRoom.kind;
      next.room.dimsM = {
        widthM: targetRoom.widthM,
        depthM: targetRoom.depthM,
        heightM: targetRoom.heightM,
      };
      delete next.room.customPolygon;
      {
        const fpTpl = getFloorPlanTemplateById(next.floorPlan.templateId);
        const exactTplRoom = fpTpl?.rooms.find((r) => r.roomId === targetRoom.id);
        next.room.openings = exactTplRoom
          ? getOpeningsForTemplateRoom(fpTpl!, exactTplRoom.roomId)
          : buildDefaultOpeningsForRoom(
              targetRoom.id,
              targetRoom.kind,
              targetRoom.widthM,
              targetRoom.depthM,
            );
      }
      return {
        ok: true,
        nextDoc: next,
        applied: [`Entered ${targetRoom.label}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "resize_room": {
      const prevW = next.room.dimsM.widthM;
      const prevD = next.room.dimsM.depthM;
      const hasCustomPolygon = Array.isArray(cmd.customPolygon) && cmd.customPolygon.length >= 3;
      const resolved = propagateFloorPlanRoomResize(
        next.floorPlan.rooms,
        next.room.id,
        {
          widthM: cmd.widthM,
          depthM: cmd.depthM,
          heightM: cmd.heightM,
        },
        hasCustomPolygon ? "expand" : (cmd.wallMode ?? "expand"),
      );
      next.room.dimsM.widthM = resolved.widthM;
      next.room.dimsM.depthM = resolved.depthM;
      next.room.dimsM.heightM = resolved.heightM;

      if (cmd.customPolygon === null) {
        delete next.room.customPolygon;
      } else if (hasCustomPolygon && cmd.customPolygon) {
        next.room.customPolygon = cmd.customPolygon.map((pt) => ({
          xM: Math.round(pt.xM * 1000) / 1000,
          zM: Math.round(pt.zM * 1000) / 1000,
        }));
      }

      // Scale proportional coordinates cleanly & keep wall/ceiling/floor objects anchored inside new dimensions
      const ratioX = prevW > 0 ? next.room.dimsM.widthM / prevW : 1;
      const ratioZ = prevD > 0 ? next.room.dimsM.depthM / prevD : 1;
      const newHalfW = next.room.dimsM.widthM / 2;
      const newHalfD = next.room.dimsM.depthM / 2;

      if (next.room.customPolygon && next.room.customPolygon.length >= 3) {
        reconcileRoomObjectsToPolygon(next, next.room.customPolygon, ratioX, ratioZ);
      } else {
      for (const obj of Object.values(next.objects)) {
        const [ox, oy, oz] = obj.transform.position;
        if (obj.anchor === "wall" || obj.anchor === "window") {
          const wallInset = Math.min(0.32, Math.max(0.02, (obj.dimsM.d * obj.transform.scale[2]) / 2 + 0.015));
          const cos = Math.cos(obj.transform.rotationY);
          const sin = Math.sin(obj.transform.rotationY);
          if (Math.abs(cos) >= Math.abs(sin)) {
            const isNorth = oz <= 0;
            const targetZ = isNorth ? -newHalfD + wallInset : newHalfD - wallInset;
            const halfSpan = (obj.dimsM.w * obj.transform.scale[0]) / 2 + 0.06;
            const clampedX = Math.max(-newHalfW + halfSpan, Math.min(newHalfW - halfSpan, ox * ratioX));
            const clampedY =
              obj.category === "curtain"
                ? 0
                : Math.max(0.2, Math.min(next.room.dimsM.heightM - 0.25, oy));
            obj.transform.position = [
              Math.round(clampedX * 1000) / 1000,
              Math.round(clampedY * 1000) / 1000,
              Math.round(targetZ * 1000) / 1000,
            ];
            obj.transform.rotationY = isNorth ? 0 : Math.PI;
          } else {
            const isWest = ox <= 0;
            const targetX = isWest ? -newHalfW + wallInset : newHalfW - wallInset;
            const halfSpan = (obj.dimsM.w * obj.transform.scale[0]) / 2 + 0.06;
            const clampedZ = Math.max(-newHalfD + halfSpan, Math.min(newHalfD - halfSpan, oz * ratioZ));
            const clampedY =
              obj.category === "curtain"
                ? 0
                : Math.max(0.2, Math.min(next.room.dimsM.heightM - 0.25, oy));
            obj.transform.position = [
              Math.round(targetX * 1000) / 1000,
              Math.round(clampedY * 1000) / 1000,
              Math.round(clampedZ * 1000) / 1000,
            ];
            obj.transform.rotationY = isWest ? Math.PI / 2 : -Math.PI / 2;
          }
        } else {
          const scaledPos: [number, number, number] = [
            ox * ratioX,
            obj.anchor === "ceiling" ? next.room.dimsM.heightM : oy,
            oz * ratioZ,
          ];
          obj.transform.position = snapPositionToRoomBounds(obj, scaledPos, next.room.dimsM, false);
        }
      }
      }

      // Keep openings within new wall spans
      for (const opening of next.room.openings) {
        const wallSpan =
          opening.wall === "north" || opening.wall === "south"
            ? next.room.dimsM.widthM
            : next.room.dimsM.depthM;
        opening.widthM =
          Math.round(Math.min(opening.widthM, Math.max(0.6, wallSpan - 0.36)) * 1000) / 1000;
        const maxOffset = Math.max(0, wallSpan / 2 - opening.widthM / 2 - 0.15);
        opening.offsetM =
          Math.round(Math.max(-maxOffset, Math.min(maxOffset, opening.offsetM * (opening.wall === "north" || opening.wall === "south" ? ratioX : ratioZ))) * 1000) /
          1000;
        if (opening.sillHeightM + opening.heightM > next.room.dimsM.heightM - 0.1) {
          opening.heightM =
            Math.round(Math.max(0.8, next.room.dimsM.heightM - opening.sillHeightM - 0.15) * 1000) /
            1000;
        }
      }

      return {
        ok: true,
        nextDoc: next,
        applied: [
          `Updated room dimensions to ${next.room.dimsM.widthM.toFixed(2)} × ${next.room.dimsM.depthM.toFixed(2)} × ${next.room.dimsM.heightM.toFixed(2)} m`,
        ],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }

    case "move_opening": {
      const opening = next.room.openings.find((o) => o.id === cmd.openingId);
      if (!opening) {
        return {
          ok: false,
          nextDoc: doc,
          applied: [],
          rejected: [{ command: cmd, reason: `Opening "${cmd.openingId}" not found.` }],
          warnings: runSpatialFitCheck(doc),
        };
      }
      const wallSpan =
        opening.wall === "north" || opening.wall === "south"
          ? next.room.dimsM.widthM
          : next.room.dimsM.depthM;
      const maxOffset = Math.max(0, wallSpan / 2 - opening.widthM / 2 - 0.15);
      const rawOffset =
        cmd.offsetM !== undefined
          ? cmd.offsetM
          : cmd.deltaM !== undefined
            ? opening.offsetM + cmd.deltaM
            : opening.offsetM;
      opening.offsetM = Math.round(Math.max(-maxOffset, Math.min(maxOffset, rawOffset)) * 1000) / 1000;
      return {
        ok: true,
        nextDoc: next,
        applied: [`Moved ${opening.kind} by ${cmd.deltaM !== undefined ? `${Math.round(cmd.deltaM * 100)} cm` : "exact position"}`],
        rejected: [],
        warnings: runSpatialFitCheck(next),
      };
    }
  }
}

/**
 * Executes a multi-part batch of commands (e.g. from AI or multi-object tool)
 * while reporting every applied and rejected step, returning ONE nextDoc so the entire
 * batch can be undone in a single step!
 */
export function executeCommandBatch(
  doc: SceneDocument,
  commands: readonly SceneCommand[],
): CommandExecutionResult {
  let current = doc;
  const applied: string[] = [];
  const rejected: CommandRejection[] = [];

  for (const cmd of commands) {
    const res = executeCommand(current, cmd);
    if (res.ok) {
      current = res.nextDoc;
      applied.push(...res.applied);
    } else {
      rejected.push(...res.rejected);
    }
  }

  return {
    ok: applied.length > 0 && rejected.length === 0,
    nextDoc: current,
    applied,
    rejected,
    warnings: runSpatialFitCheck(current),
  };
}
