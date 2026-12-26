import { GALLERY_PREFERENCE_THEMES } from "@/lib/gallery/theme-collections";
import { getRoomPack } from "@/lib/rooms/room-registry";
import {
  CATALOG_BY_ID,
  MATERIALS_BY_ID,
  SCENE_CATALOG,
  SURFACE_MATERIALS,
  type SurfaceId,
} from "@/lib/scene/catalog";
import type { SceneCommand } from "@/lib/scene/commands";
import type { ObjectAnchor, ParametricPart, SceneDocument, SceneObject } from "@/lib/scene/schema";
import type { VaultCatalogItem, VaultParametricSpec } from "@/lib/scene/vault-types";

function toVec3Tuple(coords: readonly number[]): [number, number, number] {
  return [coords[0] ?? 0, coords[1] ?? 0, coords[2] ?? 0];
}
import {
  AddObjectInputSchema,
  ApplyThemeInputSchema,
  BuildCustomObjectInputSchema,
  MoveObjectInputSchema,
  RemoveObjectInputSchema,
  ReplaceObjectInputSchema,
  ResizeObjectInputSchema,
  RotateObjectInputSchema,
  SetLightingInputSchema,
  SetPartColorInputSchema,
  SetPartMaterialInputSchema,
  SetRoomDimensionsInputSchema,
  SetSurfaceMaterialInputSchema,
  SetViewpointInputSchema,
  ToggleMovingPartInputSchema,
  type NamedPlacement,
  type SceneSummary,
} from "./schema";

export type CatalogSearchHit = {
  id: string;
  name: string;
  category: string;
  anchor: ObjectAnchor;
  dimsCm: string;
  parts: Array<{ id: string; label: string }>;
};

export type MappedAiAction =
  | {
      ok: true;
      toolName: string;
      summary: string;
      commands: SceneCommand[];
      storeAction?: {
        type: "apply_theme" | "set_viewpoint";
        value: string;
      };
    }
  | {
      ok: false;
      toolName: string;
      error: string;
    };

const VALID_THEME_IDS = new Set<string>([
  ...GALLERY_PREFERENCE_THEMES.map((t) => t.id),
  "neutral",
]);

const QUERY_SYNONYMS: Record<string, string[]> = {
  couch: ["sofa", "sectional"],
  settee: ["sofa"],
  armchair: ["chair", "lounge"],
  carpet: ["rug"],
  curtains: ["curtain", "drape"],
  drapes: ["curtain"],
  nightstand: ["bedside"],
  lamp: ["floor-lamp", "table-lamp", "pendant", "sconce"],
  light: ["chandelier", "pendant", "floor-lamp", "table-lamp", "sconce"],
  bookshelf: ["shelf", "bookcase"],
  tv: ["tv", "media"],
  television: ["tv"],
  art: ["artwork", "painting", "frame"],
  painting: ["artwork"],
  mirror: ["mirror"],
  greenery: ["plant"],
  tree: ["plant"],
  stool: ["chair", "footrest", "bar-stool"],
  ottoman: ["footrest"],
};

export function searchCatalogForAi(
  query: string,
  category?: string,
  limit = 6,
): CatalogSearchHit[] {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9-]+/)
    .filter((t) => t.length >= 2);
  const expanded = new Set<string>(tokens);
  for (const t of tokens) {
    const syns = QUERY_SYNONYMS[t];
    if (syns) syns.forEach((s) => expanded.add(s));
  }

  const normalizedCategory = category?.trim().toLowerCase();

  const scored = SCENE_CATALOG.map((entry) => {
    let score = 0;
    const haystack =
      `${entry.id} ${entry.name} ${entry.category} ${entry.shortDesc}`.toLowerCase();

    if (normalizedCategory && entry.category.toLowerCase() === normalizedCategory) {
      score += 12;
    }
    for (const token of expanded) {
      if (entry.category.toLowerCase() === token) score += 8;
      else if (entry.name.toLowerCase().includes(token)) score += 6;
      else if (haystack.includes(token)) score += 3;
    }
    return { entry, score };
  })
    .filter((item) => item.score > 0 || (normalizedCategory && item.entry.category.toLowerCase() === normalizedCategory))
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, Math.min(12, limit)));

  return scored.map(({ entry }) => ({
    id: entry.id,
    name: entry.name,
    category: entry.category,
    anchor: entry.anchor,
    dimsCm: `${Math.round(entry.dimsM.w * 100)}×${Math.round(entry.dimsM.d * 100)}×${Math.round(entry.dimsM.h * 100)} cm`,
    parts: entry.parts.map((p) => ({ id: p.id, label: p.label })),
  }));
}

export function buildSceneSummary(
  doc: SceneDocument,
  selectedObjectId: string | null,
): SceneSummary {
  const objects = Object.values(doc.objects)
    .filter((o) => o.visible)
    .slice(0, 80)
    .map((o) => {
      const cat = CATALOG_BY_ID.get(o.catalogId);
      const effW = Math.round(o.dimsM.w * o.transform.scale[0] * 100) / 100;
      const effD = Math.round(o.dimsM.d * o.transform.scale[2] * 100) / 100;
      const effH = Math.round(o.dimsM.h * o.transform.scale[1] * 100) / 100;
      const rotDeg = Math.round((((o.transform.rotationY * 180) / Math.PI) % 360 + 540) % 360 - 180);
      return {
        id: o.id,
        label: o.label,
        category: o.category,
        catalogId: o.catalogId,
        anchor: o.anchor,
        position: [
          Math.round(o.transform.position[0] * 100) / 100,
          Math.round(o.transform.position[1] * 100) / 100,
          Math.round(o.transform.position[2] * 100) / 100,
        ] as [number, number, number],
        dimsM: { w: effW, d: effD, h: effH },
        rotationDeg: rotDeg,
        partIds: cat ? cat.parts.map((p) => p.id) : Object.keys(o.parts),
      };
    });

  const openings = doc.room.openings.slice(0, 16).map((op) => ({
    id: op.id,
    kind: op.kind,
    wall: op.wall,
    offsetM: Math.round(op.offsetM * 100) / 100,
    widthM: Math.round(op.widthM * 100) / 100,
  }));

  const customPolygon =
    doc.room.customPolygon && doc.room.customPolygon.length >= 3
      ? doc.room.customPolygon.slice(0, 24).map((p) => ({
          xM: Math.round(p.xM * 100) / 100,
          zM: Math.round(p.zM * 100) / 100,
        }))
      : undefined;

  return {
    roomId: doc.room.id,
    roomName: doc.room.name,
    roomKind: doc.room.kind,
    houseType: doc.houseType,
    themeId: doc.themeId,
    mode: doc.mode,
    lightingPreset: doc.lighting.preset,
    roomDimsM: { ...doc.room.dimsM },
    ...(customPolygon ? { customPolygon } : {}),
    openings,
    selectedObjectId,
    objects,
  };
}

function resolvePlacementRotationY(
  placement: NamedPlacement,
  doc: SceneDocument,
): number | undefined {
  let effectivePlacement = placement;
  if (placement === "window_wall") {
    const win = doc.room.openings.find((o) => o.kind === "window");
    if (win?.wall === "north") effectivePlacement = "north_wall";
    else if (win?.wall === "south") effectivePlacement = "south_wall";
    else if (win?.wall === "west") effectivePlacement = "west_wall";
    else effectivePlacement = "east_wall";
  }

  switch (effectivePlacement) {
    case "north_wall":
      return 0;
    case "south_wall":
      return Math.PI;
    case "west_wall":
      return Math.PI / 2;
    case "east_wall":
      return -Math.PI / 2;
    case "back_left_corner":
      return Math.PI / 4;
    case "back_right_corner":
      return -Math.PI / 4;
    case "front_left_corner":
      return (3 * Math.PI) / 4;
    case "front_right_corner":
      return -(3 * Math.PI) / 4;
    default:
      return undefined;
  }
}

export function resolveNamedPlacement(
  placement: NamedPlacement,
  doc: SceneDocument,
  anchor: ObjectAnchor,
  dimsM: { w: number; d: number; h: number },
): [number, number, number] {
  const halfW = doc.room.dimsM.widthM / 2;
  const halfD = doc.room.dimsM.depthM / 2;
  const padX = Math.min(halfW - 0.15, dimsM.w / 2 + 0.14);
  const padZ = Math.min(halfD - 0.15, dimsM.d / 2 + 0.14);
  const y =
    anchor === "ceiling"
      ? doc.room.dimsM.heightM
      : anchor === "wall" || anchor === "window"
        ? Math.min(doc.room.dimsM.heightM - 0.5, 1.55)
        : 0;

  let effectivePlacement = placement;
  if (placement === "window_wall") {
    const win = doc.room.openings.find((o) => o.kind === "window");
    if (win?.wall === "north") effectivePlacement = "north_wall";
    else if (win?.wall === "south") effectivePlacement = "south_wall";
    else if (win?.wall === "west") effectivePlacement = "west_wall";
    else effectivePlacement = "east_wall";
  }

  switch (effectivePlacement) {
    case "center":
      return [0, y, 0];
    case "north_wall":
      return [0, y, -halfD + padZ];
    case "south_wall":
      return [0, y, halfD - padZ];
    case "east_wall":
      return [halfW - padX, y, 0];
    case "west_wall":
      return [-halfW + padX, y, 0];
    case "back_left_corner":
      return [-halfW + padX + 0.15, y, -halfD + padZ + 0.15];
    case "back_right_corner":
      return [halfW - padX - 0.15, y, -halfD + padZ + 0.15];
    case "front_left_corner":
      return [-halfW + padX + 0.15, y, halfD - padZ - 0.15];
    case "front_right_corner":
      return [halfW - padX - 0.15, y, halfD - padZ - 0.15];
    default:
      return [0, y, 0];
  }
}

function resolvePrimaryPartId(obj: SceneObject, requested?: string): string {
  const cat = CATALOG_BY_ID.get(obj.catalogId);
  if (requested) {
    if (obj.parts[requested] || cat?.parts.some((p) => p.id === requested)) {
      return requested;
    }
  }
  return cat?.parts[0]?.id ?? Object.keys(obj.parts)[0] ?? "body";
}

function formatSurfaceName(surfaceId: SurfaceId): string {
  switch (surfaceId) {
    case "feature_wall":
      return "feature wall";
    case "wall":
      return "main walls";
    case "floor":
      return "floor";
    case "ceiling":
      return "ceiling";
  }
}

function formatPlacementLabel(placement: NamedPlacement): string {
  return placement.replace(/_/g, " ");
}

/**
 * Validates a client-side AI tool call and converts it into concrete SceneCommand(s)
 * plus a human-readable step description for the plan card.
 */
export function mapAiToolCallToAction(
  toolName: string,
  rawInput: unknown,
  doc: SceneDocument,
  vaultItem?: VaultCatalogItem | null,
): MappedAiAction {
  switch (toolName) {
    case "add_object": {
      const parsed = AddObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid add_object input." };
      }
      const cat = CATALOG_BY_ID.get(parsed.data.catalogId);
      const vault =
        !cat && vaultItem && vaultItem.id === parsed.data.catalogId ? vaultItem : null;
      if (!cat && !vault) {
        return {
          ok: false,
          toolName,
          error: `Unknown catalog item "${parsed.data.catalogId}". Use search_catalog first to get an exact catalog id.`,
        };
      }
      const resolvedAnchor = cat ? cat.anchor : vault!.anchor;
      const resolvedDims = cat ? cat.dimsM : vault!.dimsM;
      const resolvedCategory = cat ? cat.category : vault!.category;
      const resolvedName = cat ? cat.name : vault!.name;
      const resolvedParts = cat
        ? cat.parts.map((p) => ({ id: p.id }))
        : vault!.parametricSpec.parts.map((p) => ({ id: p.id }));

      const newObjId = `ai_${resolvedCategory}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const pos = parsed.data.position
        ? toVec3Tuple(parsed.data.position)
        : parsed.data.placement
          ? resolveNamedPlacement(parsed.data.placement, doc, resolvedAnchor, resolvedDims)
          : undefined;
      const rotationY =
        parsed.data.rotationDeg !== undefined
          ? (parsed.data.rotationDeg * Math.PI) / 180
          : parsed.data.placement
            ? resolvePlacementRotationY(parsed.data.placement, doc)
            : undefined;

      const commands: SceneCommand[] = [
        {
          type: "add_object",
          catalogId: parsed.data.catalogId,
          objectId: newObjId,
          label: parsed.data.label || resolvedName,
          position: pos,
          rotationY,
          parametricSpec: vault?.parametricSpec as VaultParametricSpec | undefined,
        },
      ];

      const primaryPartId = resolvedParts[0]?.id ?? "body";
      if (parsed.data.materialIdOrFamily) {
        commands.push({
          type: "set_part_material",
          objectId: newObjId,
          partId: primaryPartId,
          materialIdOrFamily: parsed.data.materialIdOrFamily,
          tint: parsed.data.color,
        });
      } else if (parsed.data.color) {
        commands.push({
          type: "set_part_color",
          objectId: newObjId,
          partId: primaryPartId,
          color: parsed.data.color,
        });
      }

      const where = parsed.data.placement ? ` near the ${formatPlacementLabel(parsed.data.placement)}` : "";
      return {
        ok: true,
        toolName,
        summary: `Add ${parsed.data.label || resolvedName}${where}`,
        commands,
      };
    }

    case "remove_object": {
      const parsed = RemoveObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid remove_object input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      return {
        ok: true,
        toolName,
        summary: `Remove ${target.label}`,
        commands: [{ type: "remove_object", objectId: target.id }],
      };
    }

    case "replace_object": {
      const parsed = ReplaceObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid replace_object input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      const nextCat = CATALOG_BY_ID.get(parsed.data.newCatalogId);
      const nextVault =
        !nextCat && vaultItem && vaultItem.id === parsed.data.newCatalogId ? vaultItem : null;
      if (!nextCat && !nextVault) {
        return {
          ok: false,
          toolName,
          error: `Unknown catalog item "${parsed.data.newCatalogId}". Call search_catalog first.`,
        };
      }
      const nextName = nextCat ? nextCat.name : nextVault!.name;
      const nextParts = nextCat
        ? nextCat.parts.map((p) => ({ id: p.id }))
        : nextVault!.parametricSpec.parts.map((p) => ({ id: p.id }));

      const commands: SceneCommand[] = [
        {
          type: "replace_object",
          objectId: target.id,
          newCatalogId: parsed.data.newCatalogId,
          preserveMaterials: parsed.data.preserveMaterials,
          label: nextName,
          parametricSpec: nextVault?.parametricSpec as VaultParametricSpec | undefined,
        },
      ];
      const primaryPartId = nextParts[0]?.id ?? "body";
      if (parsed.data.materialIdOrFamily) {
        commands.push({
          type: "set_part_material",
          objectId: target.id,
          partId: primaryPartId,
          materialIdOrFamily: parsed.data.materialIdOrFamily,
          tint: parsed.data.color,
        });
      } else if (parsed.data.color) {
        commands.push({
          type: "set_part_color",
          objectId: target.id,
          partId: primaryPartId,
          color: parsed.data.color,
        });
      }
      return {
        ok: true,
        toolName,
        summary: `Swap ${target.label} for ${nextName}`,
        commands,
      };
    }

    case "move_object": {
      const parsed = MoveObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid move_object input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      if (!parsed.data.delta && !parsed.data.position && !parsed.data.placement) {
        return { ok: false, toolName, error: "Specify delta, position, or placement for move_object." };
      }
      const position = parsed.data.position
        ? toVec3Tuple(parsed.data.position)
        : parsed.data.placement
          ? resolveNamedPlacement(parsed.data.placement, doc, target.anchor, target.dimsM)
          : undefined;
      const delta = parsed.data.delta ? toVec3Tuple(parsed.data.delta) : undefined;

      const labelWhere = parsed.data.placement
        ? `to the ${formatPlacementLabel(parsed.data.placement)}`
        : delta
          ? `by ${Math.round(Math.hypot(delta[0], delta[2]) * 100)} cm`
          : "to a new spot";

      return {
        ok: true,
        toolName,
        summary: `Move ${target.label} ${labelWhere}`,
        commands: [
          {
            type: "move_object",
            objectId: target.id,
            position,
            delta: position ? undefined : delta,
            snap: true,
          },
        ],
      };
    }

    case "rotate_object": {
      const parsed = RotateObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid rotate_object input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      const deltaRad =
        parsed.data.deltaDeg !== undefined ? (parsed.data.deltaDeg * Math.PI) / 180 : undefined;
      const rotationY =
        parsed.data.angleDeg !== undefined ? (parsed.data.angleDeg * Math.PI) / 180 : undefined;
      if (deltaRad === undefined && rotationY === undefined) {
        return { ok: false, toolName, error: "Provide deltaDeg or angleDeg for rotate_object." };
      }
      return {
        ok: true,
        toolName,
        summary: `Rotate ${target.label} ${parsed.data.deltaDeg !== undefined ? `${parsed.data.deltaDeg}°` : `to ${parsed.data.angleDeg}°`}`,
        commands: [{ type: "rotate_object", objectId: target.id, deltaRad, rotationY }],
      };
    }

    case "resize_object": {
      const parsed = ResizeObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid resize_object input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      if (parsed.data.scalePercent !== undefined) {
        const factor = parsed.data.scalePercent / 100;
        return {
          ok: true,
          toolName,
          summary: `Resize ${target.label} to ${Math.round(parsed.data.scalePercent)}%`,
          commands: [
            {
              type: "resize_object",
              objectId: target.id,
              scaleMultiplier: [factor, factor, factor],
            },
          ],
        };
      }
      if (parsed.data.widthM || parsed.data.depthM || parsed.data.heightM) {
        return {
          ok: true,
          toolName,
          summary: `Adjust ${target.label} dimensions`,
          commands: [
            {
              type: "resize_object",
              objectId: target.id,
              targetDimsM: {
                w: parsed.data.widthM,
                d: parsed.data.depthM,
                h: parsed.data.heightM,
              },
            },
          ],
        };
      }
      return { ok: false, toolName, error: "Provide scalePercent or target dimensions." };
    }

    case "set_part_color": {
      const parsed = SetPartColorInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid colour hex or object id for set_part_color." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      const partId = resolvePrimaryPartId(target, parsed.data.partId);
      const toneLabel = parsed.data.colorName ?? parsed.data.color;
      return {
        ok: true,
        toolName,
        summary: `Restyle ${target.label} in ${toneLabel}`,
        commands: [
          {
            type: "set_part_color",
            objectId: target.id,
            partId,
            color: parsed.data.color,
          },
        ],
      };
    }

    case "set_part_material": {
      const parsed = SetPartMaterialInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid set_part_material input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      const partId = resolvePrimaryPartId(target, parsed.data.partId);
      const matDef = MATERIALS_BY_ID.get(parsed.data.materialIdOrFamily);
      const matLabel = matDef?.name ?? parsed.data.materialIdOrFamily;
      return {
        ok: true,
        toolName,
        summary: `Finish ${target.label} in ${matLabel}`,
        commands: [
          {
            type: "set_part_material",
            objectId: target.id,
            partId,
            materialIdOrFamily: parsed.data.materialIdOrFamily,
            tint: parsed.data.tint,
          },
        ],
      };
    }

    case "set_surface_material": {
      const parsed = SetSurfaceMaterialInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid set_surface_material input." };
      }
      const surfaceId = parsed.data.surfaceId;
      const surfaceOptions = SURFACE_MATERIALS[surfaceId];
      const currentSurface = doc.room.surfaces[surfaceId];
      let resolvedMatId = parsed.data.materialId;

      if (resolvedMatId) {
        const exists =
          surfaceOptions.some((m) => m.id === resolvedMatId) ||
          MATERIALS_BY_ID.has(resolvedMatId);
        if (!exists) {
          resolvedMatId = surfaceOptions[0]?.id ?? currentSurface?.materialId ?? "mat_plaster_matte";
        }
      } else {
        resolvedMatId = currentSurface?.materialId ?? surfaceOptions[0]?.id ?? "mat_plaster_matte";
      }

      const optName =
        surfaceOptions.find((m) => m.id === resolvedMatId)?.name ??
        MATERIALS_BY_ID.get(resolvedMatId)?.name;
      const detail = parsed.data.colorName ?? optName ?? parsed.data.color ?? "new finish";

      return {
        ok: true,
        toolName,
        summary: `Update ${formatSurfaceName(surfaceId)} to ${detail}`,
        commands: [
          {
            type: "set_surface_material",
            surfaceId,
            materialId: resolvedMatId,
            tint: parsed.data.color,
          },
        ],
      };
    }

    case "set_room_dimensions": {
      const parsed = SetRoomDimensionsInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return {
          ok: false,
          toolName,
          error: "Invalid room dimensions. Width and depth must be 2.2–12 m, ceiling height 2.3–4.8 m.",
        };
      }
      const d = parsed.data;
      if (d.themeId && !VALID_THEME_IDS.has(d.themeId)) {
        return {
          ok: false,
          toolName,
          error: `Unknown theme "${d.themeId}".`,
        };
      }

      const commands: SceneCommand[] = [
        {
          type: "resize_room",
          widthM: d.widthM,
          depthM: d.depthM,
          heightM: d.heightM,
        },
      ];

      const pushSurface = (surfaceId: SurfaceId, matId?: string, tint?: string) => {
        if (!matId && !tint) return;
        const opts = SURFACE_MATERIALS[surfaceId];
        const validMat =
          matId && (opts.some((m) => m.id === matId) || MATERIALS_BY_ID.has(matId))
            ? matId
            : doc.room.surfaces[surfaceId]?.materialId ?? opts[0]?.id ?? "mat_plaster_matte";
        commands.push({
          type: "set_surface_material",
          surfaceId,
          materialId: validMat,
          tint,
        });
      };

      pushSurface("wall", d.wallMaterialId, d.wallColor);
      pushSurface("feature_wall", d.featureWallMaterialId, d.featureWallColor);
      pushSurface("floor", d.floorMaterialId, d.floorColor);
      pushSurface("ceiling", d.ceilingMaterialId, d.ceilingColor);

      if (d.lightingPreset) {
        commands.push({ type: "set_lighting", preset: d.lightingPreset });
      }

      const summary = `Set room to ${d.widthM.toFixed(2)} × ${d.depthM.toFixed(2)} × ${d.heightM.toFixed(2)} m${
        commands.length > 1 ? " and match finishes" : ""
      }`;

      return {
        ok: true,
        toolName,
        summary,
        commands,
        storeAction: d.themeId ? { type: "apply_theme", value: d.themeId } : undefined,
      };
    }

    case "build_custom_object": {
      const parsed = BuildCustomObjectInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return {
          ok: false,
          toolName,
          error: "Invalid custom 3D object specification. Provide label, category, dimsM, and 1–48 parts.",
        };
      }
      const d = parsed.data;
      const customCatalogId = `custom_${d.category.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Date.now().toString(36)}`;
      const normalizedParts: ParametricPart[] = d.parts.map((part) => ({
        ...part,
        position: toVec3Tuple(part.position),
        rotation: toVec3Tuple(part.rotation),
        size: toVec3Tuple(part.size),
      }));
      const spec = {
        parts: normalizedParts,
        sourcePrompt: d.sourcePrompt,
        sizeAssumption: d.sizeAssumption,
        dimsM: d.dimsM,
        category: d.category,
        anchor: d.anchor,
      };

      if (d.mode === "replace") {
        if (!d.targetObjectId) {
          return {
            ok: false,
            toolName,
            error: "targetObjectId is required when build_custom_object mode is 'replace'.",
          };
        }
        const existing = doc.objects[d.targetObjectId];
        if (!existing) {
          return {
            ok: false,
            toolName,
            error: `No object found with id "${d.targetObjectId}" to replace.`,
          };
        }
        return {
          ok: true,
          toolName,
          summary: `Build & swap ${existing.label} → ${d.label} (${Math.round(d.dimsM.w * 100)}×${Math.round(d.dimsM.d * 100)}×${Math.round(d.dimsM.h * 100)} cm)`,
          commands: [
            {
              type: "replace_object",
              objectId: existing.id,
              newCatalogId: customCatalogId,
              preserveMaterials: false,
              label: d.label,
              parametricSpec: spec,
            },
          ],
        };
      }

      const pos = d.position
        ? toVec3Tuple(d.position)
        : d.placement
          ? resolveNamedPlacement(d.placement, doc, d.anchor, d.dimsM)
          : undefined;
      const rotationY =
        d.rotationDeg !== undefined
          ? (d.rotationDeg * Math.PI) / 180
          : d.placement
            ? resolvePlacementRotationY(d.placement, doc)
            : undefined;
      const newObjId = `ai_custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

      return {
        ok: true,
        toolName,
        summary: `Build custom ${d.label} (${Math.round(d.dimsM.w * 100)}×${Math.round(d.dimsM.d * 100)}×${Math.round(d.dimsM.h * 100)} cm)`,
        commands: [
          {
            type: "add_object",
            catalogId: customCatalogId,
            objectId: newObjId,
            label: d.label,
            position: pos,
            rotationY,
            parametricSpec: spec,
          },
        ],
      };
    }

    case "apply_theme": {
      const parsed = ApplyThemeInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid apply_theme input." };
      }
      if (!VALID_THEME_IDS.has(parsed.data.themeId)) {
        return {
          ok: false,
          toolName,
          error: `Unknown theme "${parsed.data.themeId}". Valid themes: ${Array.from(VALID_THEME_IDS).join(", ")}.`,
        };
      }
      const themeObj = GALLERY_PREFERENCE_THEMES.find((t) => t.id === parsed.data.themeId);
      return {
        ok: true,
        toolName,
        summary: `Apply ${themeObj?.name ?? parsed.data.themeId} theme`,
        commands: [],
        storeAction: { type: "apply_theme", value: parsed.data.themeId },
      };
    }

    case "set_lighting": {
      const parsed = SetLightingInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid lighting preset. Use daylight, golden, evening, or night." };
      }
      return {
        ok: true,
        toolName,
        summary: `Switch lighting to ${parsed.data.preset}`,
        commands: [{ type: "set_lighting", preset: parsed.data.preset }],
      };
    }

    case "set_viewpoint": {
      const parsed = SetViewpointInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid viewpoint input." };
      }
      const pack = getRoomPack(doc.room.packId);
      const vp = pack.viewpoints.find((v) => v.id === parsed.data.viewpointId);
      if (!vp) {
        return {
          ok: false,
          toolName,
          error: `Unknown viewpoint "${parsed.data.viewpointId}". Available: ${pack.viewpoints.map((v) => v.id).join(", ")}.`,
        };
      }
      return {
        ok: true,
        toolName,
        summary: `Move camera to ${vp.label}`,
        commands: [],
        storeAction: { type: "set_viewpoint", value: vp.id },
      };
    }

    case "toggle_moving_part": {
      const parsed = ToggleMovingPartInputSchema.safeParse(rawInput);
      if (!parsed.success) {
        return { ok: false, toolName, error: "Invalid toggle_moving_part input." };
      }
      const target = doc.objects[parsed.data.objectId];
      if (!target) {
        return { ok: false, toolName, error: `No object found with id "${parsed.data.objectId}".` };
      }
      return {
        ok: true,
        toolName,
        summary: `Toggle ${parsed.data.partKind} on ${target.label}`,
        commands: [
          {
            type: "toggle_moving_part",
            objectId: target.id,
            partKind: parsed.data.partKind,
            value: parsed.data.value,
          },
        ],
      };
    }

    default:
      return { ok: false, toolName, error: `Unsupported tool "${toolName}".` };
  }
}
