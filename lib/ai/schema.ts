import { z } from "zod";
import { hexColor, LightingPresetSchema } from "@/lib/configurator/schema";
import { HouseTypeIdSchema } from "@/lib/scene/schema";
import { validateImageReferenceSrc } from "./attachments";

const AiVec3Schema = z.array(z.number()).min(3).max(3);

export const AiParametricPartSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  shape: z.enum(["box", "rounded-box", "cylinder", "sphere", "cone", "torus", "plane"]),
  position: AiVec3Schema.describe("Local position [x, y, z] relative to object origin in metres"),
  rotation: AiVec3Schema.default([0, 0, 0]).describe("Local Euler rotation [x, y, z] in radians"),
  size: z.array(z.number().positive()).min(3).max(3).describe("Part dimensions [w, h, d] in metres"),
  materialFamily: z.string().min(1).default("matte"),
  color: hexColor,
  roughness: z.number().min(0).max(1).default(0.6),
  metalness: z.number().min(0).max(1).default(0.05),
});

export const MAX_AI_MESSAGES = 36;
export const MAX_AI_PAYLOAD_BYTES = 3_500_000;
export const MAX_AI_OUTPUT_TOKENS = 8192;

export const AiAttachmentIntentSchema = z.enum(["room_style", "swap_piece", "custom_piece"]);
export type AiAttachmentIntent = z.infer<typeof AiAttachmentIntentSchema>;

export const AiAttachmentSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(["upload", "url"]),
  src: z
    .string()
    .min(1)
    .refine((val) => validateImageReferenceSrc(val).ok, {
      message: "Attachment must be a valid https:// image URL or JPEG/PNG/WebP upload.",
    }),
  intent: AiAttachmentIntentSchema.default("room_style"),
  label: z.string().max(80).optional(),
});

export type AiAttachment = z.infer<typeof AiAttachmentSchema>;

export const SceneSummaryObjectSchema = z.object({
  id: z.string().min(1).max(80),
  label: z.string().min(1).max(120),
  category: z.string().min(1).max(48),
  catalogId: z.string().min(1).max(80),
  anchor: z.enum(["floor", "wall", "ceiling", "tabletop", "window"]).optional(),
  position: AiVec3Schema.optional(),
  dimsM: z
    .object({
      w: z.number().positive(),
      d: z.number().positive(),
      h: z.number().positive(),
    })
    .optional(),
  rotationDeg: z.number().optional(),
  partIds: z.array(z.string().min(1).max(48)).max(12).optional(),
});

export const SceneSummaryOpeningSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.string().min(1).max(32),
  wall: z.string().min(1).max(16),
  offsetM: z.number(),
  widthM: z.number().positive(),
});

export const SceneSummarySchema = z.object({
  roomId: z.string().min(1).max(64),
  roomName: z.string().min(1).max(80),
  roomKind: z.string().min(1).max(40).optional(),
  houseType: HouseTypeIdSchema.optional(),
  themeId: z.string().min(1).max(64),
  mode: z.enum(["owner", "renter"]).default("owner"),
  lightingPreset: LightingPresetSchema.optional(),
  roomDimsM: z
    .object({
      widthM: z.number().min(1.5).max(15),
      depthM: z.number().min(1.5).max(15),
      heightM: z.number().min(2).max(6),
    })
    .optional(),
  customPolygon: z
    .array(
      z.object({
        xM: z.number(),
        zM: z.number(),
      }),
    )
    .min(3)
    .max(24)
    .optional(),
  openings: z.array(SceneSummaryOpeningSchema).max(16).optional(),
  selectedObjectId: z.string().max(80).nullable().optional(),
  objects: z.array(SceneSummaryObjectSchema).max(80),
});

export type SceneSummary = z.infer<typeof SceneSummarySchema>;
export type SceneSummaryObject = z.infer<typeof SceneSummaryObjectSchema>;

const RawMessageSchema = z
  .object({
    id: z.string().max(128).optional(),
    role: z.enum(["user", "assistant", "system"]),
    parts: z.array(z.unknown()).max(40).optional(),
    content: z.string().max(8000).optional(),
  })
  .passthrough();

export const AiDesignRequestSchema = z.object({
  messages: z.array(RawMessageSchema).min(1).max(MAX_AI_MESSAGES),
  sceneSummary: SceneSummarySchema,
  attachments: z.array(AiAttachmentSchema).max(2).optional(),
  swapTargetObjectId: z.string().max(80).nullable().optional(),
});

export type AiDesignRequest = z.infer<typeof AiDesignRequestSchema>;

// ==================== TOOL INPUT SCHEMAS ====================

export const SearchCatalogInputSchema = z.object({
  query: z.string().min(1).max(120).describe("Keywords such as 'green velvet sofa', 'brass chandelier', 'oak dining table', 'plant'"),
  category: z.string().max(48).optional().describe("Optional category slug such as 'sofa', 'chair', 'chandelier', 'rug', 'plant'"),
  limit: z.number().int().min(1).max(12).default(6),
});

export const NamedPlacementSchema = z.enum([
  "center",
  "north_wall",
  "south_wall",
  "east_wall",
  "west_wall",
  "window_wall",
  "back_left_corner",
  "back_right_corner",
  "front_left_corner",
  "front_right_corner",
]);

export type NamedPlacement = z.infer<typeof NamedPlacementSchema>;

export const AddObjectInputSchema = z.object({
  catalogId: z.string().min(1).max(80).describe("Exact catalog id from search_catalog"),
  label: z.string().max(100).optional().describe("Optional human-friendly label"),
  placement: NamedPlacementSchema.optional().describe("Optional named location in the room (never reuse the same placement for multiple objects in one turn — use explicit position instead)"),
  position: AiVec3Schema.optional().describe("Explicit [x, y, z] metres (preferred for multi-piece vignettes so items never overlap)"),
  rotationDeg: z
    .number()
    .min(-360)
    .max(360)
    .optional()
    .describe("Yaw angle in degrees (0 faces +Z south, 90 faces +X east, -90 faces -X west, 180 faces -Z north). Angle chairs/sofas to face into the room."),
  color: hexColor.optional().describe("Optional hex colour tint for the primary part"),
  materialIdOrFamily: z.string().max(64).optional().describe("Optional material id or family like 'velvet', 'boucle', 'oak', 'marble'"),
});

export const RemoveObjectInputSchema = z.object({
  objectId: z.string().min(1).max(80).describe("Exact object id from the current room objects list"),
});

export const ReplaceObjectInputSchema = z.object({
  objectId: z.string().min(1).max(80).describe("Existing object id to replace"),
  newCatalogId: z.string().min(1).max(80).describe("Exact new catalog id from search_catalog"),
  preserveMaterials: z.boolean().default(true),
  color: hexColor.optional().describe("Optional new hex colour for the primary part"),
  materialIdOrFamily: z.string().max(64).optional().describe("Optional new material id or family"),
});

export const MoveObjectInputSchema = z.object({
  objectId: z.string().min(1).max(80),
  delta: z
    .array(z.number().min(-8).max(8))
    .min(3)
    .max(3)
    .optional()
    .describe("Relative [dx, dy, dz] movement in metres"),
  position: z
    .array(z.number().min(-8).max(8))
    .min(3)
    .max(3)
    .optional()
    .describe("Absolute [x, y, z] position in metres"),
  placement: NamedPlacementSchema.optional().describe("Named location such as 'window_wall' or 'back_right_corner'"),
});

export const RotateObjectInputSchema = z.object({
  objectId: z.string().min(1).max(80),
  deltaDeg: z.number().min(-360).max(360).optional().describe("Relative rotation in degrees (positive = counter-clockwise)"),
  angleDeg: z.number().min(-360).max(360).optional().describe("Absolute yaw angle in degrees"),
});

export const ResizeObjectInputSchema = z.object({
  objectId: z.string().min(1).max(80),
  scalePercent: z
    .number()
    .min(50)
    .max(180)
    .optional()
    .describe("Uniform scale percentage relative to current size, e.g. 90 for 10% smaller or 115 for 15% larger"),
  widthM: z.number().min(0.15).max(5).optional(),
  depthM: z.number().min(0.15).max(5).optional(),
  heightM: z.number().min(0.15).max(4).optional(),
});

export const SetPartColorInputSchema = z.object({
  objectId: z.string().min(1).max(80),
  partId: z.string().max(48).optional().describe("Part id (defaults to primary part if omitted)"),
  color: hexColor.describe("Hex colour like '#2E4B3B'"),
  colorName: z.string().max(48).optional().describe("Human-friendly colour name for the plan summary"),
});

export const SetPartMaterialInputSchema = z.object({
  objectId: z.string().min(1).max(80),
  partId: z.string().max(48).optional().describe("Part id (defaults to primary part if omitted)"),
  materialIdOrFamily: z.string().min(1).max(64).describe("Material id or material family (e.g. 'velvet', 'boucle', 'linen', 'leather', 'wood', 'marble', 'brass')"),
  tint: hexColor.optional(),
});

export const SetSurfaceMaterialInputSchema = z.object({
  surfaceId: z.enum(["wall", "feature_wall", "floor", "ceiling"]),
  materialId: z.string().max(64).optional().describe("Optional surface material id from SURFACE_MATERIALS"),
  color: hexColor.optional().describe("Optional hex colour tint for the surface"),
  colorName: z.string().max(48).optional().describe("Optional colour name for summary"),
});

export const ApplyThemeInputSchema = z.object({
  themeId: z.string().min(1).max(64).describe("Valid Auréve theme id such as 'japandi', 'contemporary-luxury', 'oak-heritage', 'sports', 'anime', 'bespoke'"),
});

export const SetLightingInputSchema = z.object({
  preset: LightingPresetSchema.describe("'daylight', 'golden', 'evening', or 'night'"),
});

export const SetViewpointInputSchema = z.object({
  viewpointId: z.string().min(1).max(48).describe("Camera viewpoint id such as 'entry', 'seating', 'window', 'media', 'corner'"),
});

export const ToggleMovingPartInputSchema = z.object({
  objectId: z.string().min(1).max(80),
  partKind: z.enum(["drawer", "door", "curtain", "light", "fan"]),
  value: z.union([z.boolean(), z.number().min(0).max(1)]).optional(),
});

export const SetRoomDimensionsInputSchema = z.object({
  widthM: z.number().min(2.2).max(12).describe("Exact room width in metres (e.g. 5.40)"),
  depthM: z.number().min(2.2).max(12).describe("Exact room depth in metres (e.g. 4.20)"),
  heightM: z.number().min(2.3).max(4.8).describe("Exact ceiling height in metres (e.g. 3.00)"),
  wallMaterialId: z.string().max(64).optional(),
  wallColor: hexColor.optional(),
  featureWallMaterialId: z.string().max(64).optional(),
  featureWallColor: hexColor.optional(),
  floorMaterialId: z.string().max(64).optional(),
  floorColor: hexColor.optional(),
  ceilingMaterialId: z.string().max(64).optional(),
  ceilingColor: hexColor.optional(),
  lightingPreset: LightingPresetSchema.optional(),
  themeId: z.string().max(64).optional(),
});

export const BuildCustomObjectInputSchema = z.object({
  mode: z.enum(["add", "replace"]).default("add"),
  targetObjectId: z
    .string()
    .max(80)
    .optional()
    .describe("Required when mode is 'replace' — existing objectId to swap in place"),
  label: z.string().min(1).max(100),
  category: z.string().min(1).max(48),
  anchor: z.enum(["floor", "wall", "ceiling", "tabletop", "window"]).default("floor"),
  dimsM: z.object({
    w: z.number().min(0.12).max(5),
    d: z.number().min(0.12).max(5),
    h: z.number().min(0.1).max(4),
  }),
  placement: NamedPlacementSchema.optional(),
  position: AiVec3Schema.optional(),
  rotationDeg: z
    .number()
    .min(-360)
    .max(360)
    .optional()
    .describe("Yaw angle in degrees (0 faces +Z south, 90 faces +X east, -90 faces -X west, 180 faces -Z north)"),
  parts: z
    .array(AiParametricPartSchema)
    .min(1)
    .max(48)
    .describe("Multi-part beveled 3D geometry primitives (minimum 6 architectural parts for lifelike furniture realism)"),
  sourcePrompt: z.string().max(400).optional(),
  sizeAssumption: z.string().max(200).optional(),
});

export const CLIENT_ROOM_TOOL_NAMES = [
  "add_object",
  "remove_object",
  "replace_object",
  "move_object",
  "rotate_object",
  "resize_object",
  "set_part_color",
  "set_part_material",
  "set_surface_material",
  "set_room_dimensions",
  "build_custom_object",
  "apply_theme",
  "set_lighting",
  "set_viewpoint",
  "toggle_moving_part",
] as const;

export type ClientRoomToolName = (typeof CLIENT_ROOM_TOOL_NAMES)[number];
