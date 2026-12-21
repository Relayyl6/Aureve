import {
  DesignStateSchema,
  type CatalogueItem,
  type DesignState,
  type Material,
  type RoomPack,
} from "./schema";

export const MAX_DESIGN_BYTES = 16 * 1024;

export type ValidationIssue = {
  path: string;
  code:
    | "PAYLOAD_TOO_LARGE"
    | "SCHEMA_INVALID"
    | "ROOM_MISMATCH"
    | "UNKNOWN_SURFACE"
    | "UNKNOWN_SLOT"
    | "UNKNOWN_ITEM"
    | "UNPUBLISHED_ITEM"
    | "SLOT_CATEGORY_MISMATCH"
    | "FOOTPRINT_OVERFLOW"
    | "INVALID_LAYOUT_PRESET"
    | "UNKNOWN_MATERIAL"
    | "UNPUBLISHED_MATERIAL"
    | "MATERIAL_NOT_ALLOWED"
    | "RENTER_PERMANENT_FORBIDDEN"
    | "UNKNOWN_VIEWPOINT";
  message: string;
};

export type ValidationContext = {
  room: RoomPack;
  itemsById: ReadonlyMap<string, CatalogueItem>;
  materialsById: ReadonlyMap<string, Material>;
};

export type ValidationResult =
  | { ok: true; state: DesignState }
  | { ok: false; issues: ValidationIssue[] };

/**
 * Shared client + server validation of DesignState against RoomPack + Catalogue allowlist.
 * Enforces payload cap, published status, slot/surface/part allowlists, footprint limits,
 * and renter-mode exclusion of `permanent` items and materials (ARCHITECTURE.md §4.1).
 */
export function validateDesignState(raw: unknown, ctx: ValidationContext): ValidationResult {
  const serialized = JSON.stringify(raw ?? null);
  if (Buffer.byteLength(serialized, "utf8") > MAX_DESIGN_BYTES) {
    return {
      ok: false,
      issues: [
        {
          path: "",
          code: "PAYLOAD_TOO_LARGE",
          message: "Design payload exceeds the 16 KB limit.",
        },
      ],
    };
  }

  const parsed = DesignStateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((i) => ({
        path: i.path.join("."),
        code: "SCHEMA_INVALID" as const,
        message: i.message,
      })),
    };
  }

  const state = parsed.data;
  const issues: ValidationIssue[] = [];

  if (state.roomId !== ctx.room.id || state.roomVersion !== ctx.room.version) {
    issues.push({
      path: "roomId",
      code: "ROOM_MISMATCH",
      message: `Design targets ${state.roomId}@${state.roomVersion}, expected ${ctx.room.id}@${ctx.room.version}.`,
    });
  }

  const viewpointIds = new Set(ctx.room.viewpoints.map((v) => v.id));
  if (!viewpointIds.has(state.camera.viewpointId)) {
    issues.push({
      path: "camera.viewpointId",
      code: "UNKNOWN_VIEWPOINT",
      message: `Unknown viewpoint: ${state.camera.viewpointId}`,
    });
  }

  const surfacesById = new Map(ctx.room.surfaces.map((s) => [s.id, s]));
  for (const [surfaceId, surfaceChoice] of Object.entries(state.surfaces)) {
    const surfaceDef = surfacesById.get(surfaceId);
    if (!surfaceDef) {
      issues.push({
        path: `surfaces.${surfaceId}`,
        code: "UNKNOWN_SURFACE",
        message: `Unknown surface: ${surfaceId}`,
      });
      continue;
    }

    const material = ctx.materialsById.get(surfaceChoice.materialId);
    if (!material) {
      issues.push({
        path: `surfaces.${surfaceId}.materialId`,
        code: "UNKNOWN_MATERIAL",
        message: `Unknown material: ${surfaceChoice.materialId}`,
      });
      continue;
    }
    if (material.status !== "published") {
      issues.push({
        path: `surfaces.${surfaceId}.materialId`,
        code: "UNPUBLISHED_MATERIAL",
        message: `Material ${material.id} is not published.`,
      });
    }
    if (!surfaceDef.allowedGroups.includes(material.group)) {
      issues.push({
        path: `surfaces.${surfaceId}.materialId`,
        code: "MATERIAL_NOT_ALLOWED",
        message: `Material group ${material.group} is not allowed on surface ${surfaceId}.`,
      });
    }
    if (
      state.mode === "renter" &&
      (surfaceDef.reversibility === "permanent" || material.reversibility === "permanent")
    ) {
      issues.push({
        path: `surfaces.${surfaceId}`,
        code: "RENTER_PERMANENT_FORBIDDEN",
        message: `Permanent surface change on ${surfaceId} is not allowed in renter mode.`,
      });
    }
  }

  const slotsById = new Map(ctx.room.slots.map((s) => [s.id, s]));
  for (const [slotId, slotChoice] of Object.entries(state.slots)) {
    const slotDef = slotsById.get(slotId);
    if (!slotDef) {
      issues.push({
        path: `slots.${slotId}`,
        code: "UNKNOWN_SLOT",
        message: `Unknown slot: ${slotId}`,
      });
      continue;
    }

    if (
      slotChoice.layoutPreset &&
      slotDef.layoutPresets &&
      !slotDef.layoutPresets.includes(slotChoice.layoutPreset)
    ) {
      issues.push({
        path: `slots.${slotId}.layoutPreset`,
        code: "INVALID_LAYOUT_PRESET",
        message: `Invalid layout preset ${slotChoice.layoutPreset} for slot ${slotId}.`,
      });
    }

    if (slotChoice.itemId === null) continue;

    const item = ctx.itemsById.get(slotChoice.itemId);
    if (!item) {
      issues.push({
        path: `slots.${slotId}.itemId`,
        code: "UNKNOWN_ITEM",
        message: `Unknown item: ${slotChoice.itemId}`,
      });
      continue;
    }
    if (item.status !== "published") {
      issues.push({
        path: `slots.${slotId}.itemId`,
        code: "UNPUBLISHED_ITEM",
        message: `Item ${item.id} is not published.`,
      });
    }
    const categoryMatch = item.slotCategories.some((c) => slotDef.categories.includes(c));
    if (!categoryMatch) {
      issues.push({
        path: `slots.${slotId}.itemId`,
        code: "SLOT_CATEGORY_MISMATCH",
        message: `Item ${item.id} cannot be placed in slot ${slotId}.`,
      });
    }
    if (
      item.dimsM.w > slotDef.footprintM.w * 1.03 ||
      item.dimsM.d > slotDef.footprintM.d * 1.03 ||
      item.dimsM.h > slotDef.footprintM.h * 1.03
    ) {
      issues.push({
        path: `slots.${slotId}.itemId`,
        code: "FOOTPRINT_OVERFLOW",
        message: `Item ${item.id} exceeds footprint for slot ${slotId}.`,
      });
    }
    if (state.mode === "renter" && item.reversibility === "permanent") {
      issues.push({
        path: `slots.${slotId}.itemId`,
        code: "RENTER_PERMANENT_FORBIDDEN",
        message: `Permanent item ${item.id} is not allowed in renter mode.`,
      });
    }

    if (slotChoice.parts) {
      const partsById = new Map(item.parts.map((p) => [p.id, p]));
      for (const [partId, partChoice] of Object.entries(slotChoice.parts)) {
        const partDef = partsById.get(partId);
        const material = ctx.materialsById.get(partChoice.materialId);
        if (!material) {
          issues.push({
            path: `slots.${slotId}.parts.${partId}.materialId`,
            code: "UNKNOWN_MATERIAL",
            message: `Unknown material: ${partChoice.materialId}`,
          });
          continue;
        }
        if (material.status !== "published") {
          issues.push({
            path: `slots.${slotId}.parts.${partId}.materialId`,
            code: "UNPUBLISHED_MATERIAL",
            message: `Material ${material.id} is not published.`,
          });
        }
        if (partDef && !partDef.allowedMaterialGroups.includes(material.group)) {
          issues.push({
            path: `slots.${slotId}.parts.${partId}.materialId`,
            code: "MATERIAL_NOT_ALLOWED",
            message: `Material ${material.id} (${material.group}) is not allowed on part ${partId}.`,
          });
        }
        if (state.mode === "renter" && material.reversibility === "permanent") {
          issues.push({
            path: `slots.${slotId}.parts.${partId}`,
            code: "RENTER_PERMANENT_FORBIDDEN",
            message: `Permanent material ${material.id} is not allowed in renter mode.`,
          });
        }
      }
    }
  }

  return issues.length === 0 ? { ok: true, state } : { ok: false, issues };
}
