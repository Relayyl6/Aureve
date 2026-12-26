import { z } from "zod";
import {
  DesignStateSchema,
  LightingPresetSchema,
  ReversibilitySchema,
  hexColor,
  type DesignState,
  type LightingPreset,
} from "@/lib/configurator/schema";

/**
 * House types matching real residential living arrangements in Abuja and globally.
 */
export const HouseTypeIdSchema = z.enum([
  "self-contain",
  "single-bedroom-parlour",
  "1-bedroom-flat",
  "2-bedroom-flat",
  "3-bedroom-flat",
  "duplex",
]);
export type HouseTypeId = z.infer<typeof HouseTypeIdSchema>;

export const RoomKindSchema = z.enum([
  "living",
  "parlour",
  "bedroom",
  "kitchen",
  "dining",
  "studio",
  "office",
  "bathroom",
]);
export type RoomKind = z.infer<typeof RoomKindSchema>;

export const ObjectAnchorSchema = z.enum([
  "floor",
  "wall",
  "ceiling",
  "tabletop",
  "window",
]);
export type ObjectAnchor = z.infer<typeof ObjectAnchorSchema>;

export const WallSideSchema = z.enum(["north", "south", "east", "west"]);
export type WallSide = z.infer<typeof WallSideSchema>;

export const OpeningSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["door", "window", "archway"]),
  wall: WallSideSchema,
  /** Distance from wall center along the wall axis in metres */
  offsetM: z.number(),
  widthM: z.number().positive(),
  heightM: z.number().positive(),
  sillHeightM: z.number().min(0),
  /** Swing clearance into the room in metres (for hinged doors) */
  swingDepthM: z.number().min(0).default(0),
  variantId: z.string().optional(),
  frameColor: hexColor.optional(),
});
export type RoomOpening = z.infer<typeof OpeningSchema>;

export const MaterialChoiceSchema = z.object({
  materialId: z.string().min(1),
  tint: hexColor.optional(),
  customColor: hexColor.optional(),
  pattern: z.string().optional(),
  grainDirection: z.enum(["horizontal", "vertical"]).optional(),
  uvScaleM: z.number().positive().optional(),
  /** Optional AI-generated custom material descriptor (validated for plausibility) */
  customMaterial: z
    .object({
      name: z.string().min(1).max(80),
      family: z.string().min(1),
      roughness: z.number().min(0).max(1),
      metalness: z.number().min(0).max(1),
      sheen: z.number().min(0).max(1).optional(),
      opacity: z.number().min(0.1).max(1).optional(),
      sourceImageUrl: z.string().optional(),
    })
    .optional(),
});
export type MaterialChoice = z.infer<typeof MaterialChoiceSchema>;

/**
 * Parametric primitive node used by AI-constructed custom objects (e.g. a gaming desk,
 * monitor, headphones, and mouse composed from validated parametric parts).
 */
export const ParametricPartSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  shape: z.enum(["box", "rounded-box", "cylinder", "sphere", "cone", "torus", "plane"]),
  /** Local position relative to object origin in metres */
  position: z.tuple([z.number(), z.number(), z.number()]),
  /** Local Euler rotation [x, y, z] in radians */
  rotation: z.tuple([z.number(), z.number(), z.number()]).default([0, 0, 0]),
  /** Dimensions [w, h, d] in metres */
  size: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  materialFamily: z.string().min(1).default("matte"),
  color: hexColor,
  roughness: z.number().min(0).max(1).default(0.6),
  metalness: z.number().min(0).max(1).default(0.05),
});
export type ParametricPart = z.infer<typeof ParametricPartSchema>;

export const SceneObjectSchema = z.object({
  /** Stable unique object ID across saves, undo/redo, and AI references */
  id: z.string().min(1),
  /** Optional legacy RoomPack slot ID for seamless 1:1 bridge with v1 scenes */
  slotId: z.string().optional(),
  /** Reference into lib/scene/catalog.ts */
  catalogId: z.string().min(1),
  /** Human-readable display label (e.g., "Curved Bouclé Sofa") */
  label: z.string().min(1),
  /** Swappable category (e.g., "sofa", "chandelier", "ac", "bedside-table") */
  category: z.string().min(1),
  anchor: ObjectAnchorSchema,
  /** World transform in metres & radians */
  transform: z.object({
    position: z.tuple([z.number(), z.number(), z.number()]),
    rotationY: z.number(),
    scale: z.tuple([z.number().positive(), z.number().positive(), z.number().positive()]),
  }),
  /** Real-world bounding dimensions at scale [1,1,1] in metres */
  dimsM: z.object({
    w: z.number().positive(),
    d: z.number().positive(),
    h: z.number().positive(),
  }),
  /** Per-part material & colour overrides (e.g. upholstery vs legs, tabletop vs base) */
  parts: z.record(z.string(), MaterialChoiceSchema),
  /** Interactive physical state (bedside drawers open/close, curtains open/closed, light on/off) */
  state: z
    .object({
      drawerOpen: z.boolean().optional(),
      doorOpen: z.boolean().optional(),
      curtainOpen: z.number().min(0).max(1).optional(),
      lightOn: z.boolean().optional(),
      fanSpinning: z.boolean().optional(),
    })
    .optional(),
  /** Hide/show without deleting the object's customisations */
  visible: z.boolean().default(true),
  /** Optional custom uploaded artwork image URL (for artwork/frame objects) */
  customArtUrl: z.string().optional(),
  /** Optional parametric construction for AI-created objects */
  parametricSpec: z
    .object({
      parts: z.array(ParametricPartSchema).min(1).max(48),
      sourcePrompt: z.string().max(400).optional(),
      sizeAssumption: z.string().max(200).optional(),
      externalGlbUrl: z.string().optional(),
    })
    .optional(),
  reversibility: ReversibilitySchema.default("removable"),
});
export type SceneObject = z.infer<typeof SceneObjectSchema>;

export const FloorPlanRoomSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  kind: RoomKindSchema,
  /** Position & size on the 2D floor plan in metres */
  xM: z.number(),
  zM: z.number(),
  widthM: z.number().positive(),
  depthM: z.number().positive(),
  heightM: z.number().positive().default(2.9),
  /** Maps to an active 3D scene pack ID (`living-01`, `bedroom-01`, `kitchen-01`, `dining-01`) */
  roomPackId: z.string().min(1),
});
export type FloorPlanRoom = z.infer<typeof FloorPlanRoomSchema>;

export const FloorPlanSchema = z.object({
  templateId: z.string().min(1),
  houseType: HouseTypeIdSchema,
  label: z.string().min(1),
  rooms: z.array(FloorPlanRoomSchema).min(1),
  activeRoomId: z.string().min(1),
});
export type FloorPlan = z.infer<typeof FloorPlanSchema>;

/**
 * Unified SceneDocument (v2) — Single Source of Truth for:
 * 3D Visualiser, 2D Floor Plan, Command Layer, AI Assistant, Item List, Save/Autosave & Share.
 */
export const SceneDocumentSchema = z.object({
  v: z.literal(2),
  id: z.string().min(1),
  houseType: HouseTypeIdSchema,
  floorPlan: FloorPlanSchema,
  room: z.object({
    id: z.string().min(1),
    packId: z.string().min(1),
    packVersion: z.number().int().positive(),
    name: z.string().min(1),
    kind: RoomKindSchema,
    dimsM: z.object({
      widthM: z.number().positive(),
      depthM: z.number().positive(),
      heightM: z.number().positive(),
    }),
    /** Optional centered custom room footprint polygon (metres) from Draw Layout canvas */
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
    openings: z.array(OpeningSchema),
    surfaces: z.record(z.string(), MaterialChoiceSchema),
  }),
  objects: z.record(z.string(), SceneObjectSchema),
  themeId: z.string().min(1),
  mode: z.enum(["owner", "renter"]),
  lighting: z.object({
    preset: LightingPresetSchema,
    groups: z
      .record(
        z.string(),
        z.object({
          on: z.boolean(),
          level: z.number().min(0).max(1),
        }),
      )
      .optional(),
  }),
  camera: z.object({
    viewpointId: z.string().min(1),
    yaw: z.number(),
    pitch: z.number(),
  }),
  lifestyle: z
    .object({
      interestIds: z.array(z.string()).max(4),
      freeText: z.string().max(280).optional(),
    })
    .optional(),
  meta: z
    .object({
      createdWith: z.string(),
      updatedAtIso: z.string().optional(),
      notes: z.string().max(1000).optional(),
      baselineThemeId: z.string().optional(),
    })
    .optional(),
});
export type SceneDocument = z.infer<typeof SceneDocumentSchema>;

/** Versioned envelope accepting both legacy v1 DesignState and v2 SceneDocument */
export const AnySceneSaveSchema = z.union([DesignStateSchema, SceneDocumentSchema]);
export type AnySceneSave = z.infer<typeof AnySceneSaveSchema>;

export const DEFAULT_ROOM_DIMS_BY_PACK: Record<
  string,
  { widthM: number; depthM: number; heightM: number; kind: RoomKind; name: string }
> = {
  "living-01": { widthM: 5.4, depthM: 4.2, heightM: 2.9, kind: "living", name: "Abuja Living Room" },
  "kitchen-01": { widthM: 4.6, depthM: 3.8, heightM: 2.9, kind: "kitchen", name: "Modern Kitchen" },
  "bedroom-01": { widthM: 4.2, depthM: 3.6, heightM: 2.9, kind: "bedroom", name: "Single Bedroom" },
  "dining-01": { widthM: 5.6, depthM: 4.4, heightM: 3.0, kind: "dining", name: "Dining Studio" },
};

export const DEFAULT_OPENINGS_BY_PACK: Record<string, RoomOpening[]> = {
  "living-01": [
    {
      id: "opening_door_main",
      kind: "door",
      wall: "north",
      offsetM: -2.02,
      widthM: 0.9,
      heightM: 2.1,
      sillHeightM: 0,
      swingDepthM: 0.9,
    },
    {
      id: "opening_window_east",
      kind: "window",
      wall: "east",
      offsetM: 0.02,
      widthM: 3.0,
      heightM: 2.38,
      sillHeightM: 0.06,
      swingDepthM: 0,
    },
    {
      id: "opening_window_west",
      kind: "window",
      wall: "west",
      offsetM: -1.3,
      widthM: 1.2,
      heightM: 1.4,
      sillHeightM: 0.95,
      swingDepthM: 0,
    },
  ],
  "bedroom-01": [
    {
      id: "opening_door_bed",
      kind: "door",
      wall: "east",
      offsetM: 1.35,
      widthM: 0.85,
      heightM: 2.1,
      sillHeightM: 0,
      swingDepthM: 0.85,
    },
    {
      id: "opening_window_bed",
      kind: "window",
      wall: "west",
      offsetM: 0.1,
      widthM: 1.5,
      heightM: 1.8,
      sillHeightM: 0.45,
      swingDepthM: 0,
    },
  ],
  "kitchen-01": [
    {
      id: "opening_door_kitchen",
      kind: "door",
      wall: "west",
      offsetM: 1.2,
      widthM: 0.9,
      heightM: 2.1,
      sillHeightM: 0,
      swingDepthM: 0.9,
    },
    {
      id: "opening_window_kitchen",
      kind: "window",
      wall: "east",
      offsetM: 0,
      widthM: 1.8,
      heightM: 1.3,
      sillHeightM: 1.05,
      swingDepthM: 0,
    },
  ],
  "dining-01": [
    {
      id: "opening_door_dining",
      kind: "door",
      wall: "east",
      offsetM: 1.48,
      widthM: 0.9,
      heightM: 2.1,
      sillHeightM: 0,
      swingDepthM: 0.9,
    },
    {
      id: "opening_window_dining",
      kind: "window",
      wall: "west",
      offsetM: 0,
      widthM: 2.4,
      heightM: 2.2,
      sillHeightM: 0.15,
      swingDepthM: 0,
    },
  ],
};

/**
 * Default world anchors & bounding dimensions for canonical Living/Bedroom/Kitchen/Dining slots
 * so v1 DesignState migrates cleanly into spatial v2 SceneDocument objects.
 */
export const DEFAULT_SLOT_TRANSFORMS: Record<
  string,
  {
    position: [number, number, number];
    rotationY: number;
    dimsM: { w: number; d: number; h: number };
    anchor: ObjectAnchor;
    category: string;
    label: string;
  }
> = {
  sofa_main: {
    position: [-1.96, 0, 0.35],
    rotationY: Math.PI / 2,
    dimsM: { w: 2.25, d: 0.96, h: 0.84 },
    anchor: "floor",
    category: "sofa",
    label: "Sofa",
  },
  chair_a: {
    position: [0.95, 0, 0.85],
    rotationY: -2.4,
    dimsM: { w: 0.82, d: 0.8, h: 0.8 },
    anchor: "floor",
    category: "chair",
    label: "Accent Chair",
  },
  chair_b: {
    position: [1.1, 0, -0.75],
    rotationY: -0.9,
    dimsM: { w: 0.78, d: 0.76, h: 0.82 },
    anchor: "floor",
    category: "chair",
    label: "Occasional Chair",
  },
  footrest: {
    position: [0.68, 0, -0.35],
    rotationY: 0,
    dimsM: { w: 0.62, d: 0.62, h: 0.42 },
    anchor: "floor",
    category: "footrest",
    label: "Ottoman Pouf",
  },
  coffee_table: {
    position: [-0.52, 0, 0.32],
    rotationY: 0,
    dimsM: { w: 1.24, d: 0.68, h: 0.38 },
    anchor: "floor",
    category: "coffee-table",
    label: "Coffee Table",
  },
  side_a: {
    position: [-2.05, 0, -1.08],
    rotationY: 0,
    dimsM: { w: 0.46, d: 0.46, h: 0.54 },
    anchor: "floor",
    category: "bedside-table",
    label: "Side Table",
  },
  media_unit: {
    position: [0.42, 0, -1.85],
    rotationY: 0,
    dimsM: { w: 1.86, d: 0.47, h: 0.42 },
    anchor: "floor",
    category: "media-unit",
    label: "Media Unit",
  },
  tv: {
    position: [0.42, 1.35, -2.04],
    rotationY: 0,
    dimsM: { w: 1.26, d: 0.05, h: 0.73 },
    anchor: "wall",
    category: "tv",
    label: "Wall TV",
  },
  bookshelf: {
    position: [-1.02, 0, -1.9],
    rotationY: 0,
    dimsM: { w: 0.84, d: 0.34, h: 1.98 },
    anchor: "floor",
    category: "shelf",
    label: "Bookshelf",
  },
  ac: {
    position: [2.59, 2.66, 0.02],
    rotationY: -Math.PI / 2,
    dimsM: { w: 0.92, d: 0.2, h: 0.24 },
    anchor: "wall",
    category: "ac",
    label: "Split AC Unit",
  },
  fan: {
    position: [0.15, 2.74, -0.15],
    rotationY: 0,
    dimsM: { w: 1.22, d: 1.22, h: 0.34 },
    anchor: "ceiling",
    category: "fan",
    label: "Ceiling Fan",
  },
  wall_socket: {
    position: [1.32, 0.38, -2.08],
    rotationY: 0,
    dimsM: { w: 0.15, d: 0.02, h: 0.09 },
    anchor: "wall",
    category: "wall-socket",
    label: "Wall Socket",
  },
  pendant: {
    position: [-0.45, 2.9, 0.2],
    rotationY: 0,
    dimsM: { w: 0.85, d: 0.85, h: 0.75 },
    anchor: "ceiling",
    category: "chandelier",
    label: "Chandelier / Pendant",
  },
  lamp_table: {
    position: [-2.05, 0.54, -1.08],
    rotationY: 0,
    dimsM: { w: 0.34, d: 0.34, h: 0.56 },
    anchor: "tabletop",
    category: "table-lamp",
    label: "Table Lamp",
  },
  lamp_floor: {
    position: [-1.98, 0, 1.66],
    rotationY: 2.38,
    dimsM: { w: 0.45, d: 0.75, h: 1.88 },
    anchor: "floor",
    category: "floor-lamp",
    label: "Floor Lamp",
  },
  curtain_drape: {
    position: [2.51, 0, 0.02],
    rotationY: -Math.PI / 2,
    dimsM: { w: 3.1, d: 0.18, h: 2.46 },
    anchor: "window",
    category: "curtain",
    label: "Curtains / Blinds",
  },
  rug: {
    position: [-0.32, 0.01, 0.28],
    rotationY: 0,
    dimsM: { w: 3.0, d: 2.1, h: 0.02 },
    anchor: "floor",
    category: "rug",
    label: "Area Rug",
  },
  art_main: {
    position: [-2.66, 1.66, 0.35],
    rotationY: Math.PI / 2,
    dimsM: { w: 1.38, d: 0.04, h: 0.94 },
    anchor: "wall",
    category: "artwork",
    label: "Wall Artwork",
  },
  mirror: {
    position: [1.68, 1.56, -2.06],
    rotationY: 0,
    dimsM: { w: 0.78, d: 0.04, h: 0.78 },
    anchor: "wall",
    category: "mirror",
    label: "Wall Mirror",
  },
  plant_a: {
    position: [2.06, 0, -1.58],
    rotationY: 0,
    dimsM: { w: 0.52, d: 0.52, h: 1.72 },
    anchor: "floor",
    category: "plant",
    label: "Indoor Plant",
  },
  bed_main: {
    position: [-0.35, 0, -0.92],
    rotationY: 0,
    dimsM: { w: 1.72, d: 2.14, h: 1.24 },
    anchor: "floor",
    category: "bed",
    label: "Bed Frame",
  },
  nightstands: {
    position: [0.88, 0, -1.68],
    rotationY: 0,
    dimsM: { w: 0.54, d: 0.44, h: 0.54 },
    anchor: "floor",
    category: "bedside-table",
    label: "Bedside Stand",
  },
  wardrobe_main: {
    position: [1.76, 0, -0.55],
    rotationY: -Math.PI / 2,
    dimsM: { w: 1.65, d: 0.58, h: 2.4 },
    anchor: "floor",
    category: "wardrobe",
    label: "Wardrobe",
  },
  dining_table: {
    position: [0, 0, 0],
    rotationY: 0,
    dimsM: { w: 2.2, d: 1.05, h: 0.76 },
    anchor: "floor",
    category: "dining-table",
    label: "Dining Table",
  },
  kitchen_island: {
    position: [0.1, 0, 0.25],
    rotationY: 0,
    dimsM: { w: 2.1, d: 0.92, h: 0.9 },
    anchor: "floor",
    category: "kitchen-island",
    label: "Kitchen Island",
  },
};

/**
 * Lossless migration from legacy v1 DesignState to unified v2 SceneDocument.
 */
export function migrateDesignStateToSceneDocument(
  v1: DesignState,
  options?: { id?: string; houseType?: HouseTypeId; defaultMaterialId?: string },
): SceneDocument {
  const packMeta = DEFAULT_ROOM_DIMS_BY_PACK[v1.roomId] ?? DEFAULT_ROOM_DIMS_BY_PACK["living-01"]!;
  const houseType: HouseTypeId = options?.houseType ?? "single-bedroom-parlour";
  const surfaces: Record<string, MaterialChoice> = {};
  for (const [surfaceId, choice] of Object.entries(v1.surfaces)) {
    surfaces[surfaceId] = {
      materialId: choice.materialId,
      tint: choice.tint,
      uvScaleM: choice.uvScaleM,
    };
  }

  const objects: Record<string, SceneObject> = {};
  for (const [slotId, slot] of Object.entries(v1.slots)) {
    const defaults = DEFAULT_SLOT_TRANSFORMS[slotId];
    const parts: Record<string, MaterialChoice> = {};
    if (slot.parts) {
      for (const [partId, p] of Object.entries(slot.parts)) {
        parts[partId] = { materialId: p.materialId, tint: p.tint };
      }
    }
    if (slot.variantId && /^#[0-9a-fA-F]{6}$/.test(slot.variantId) && !parts.primary) {
      const fallbackMaterialId =
        options?.defaultMaterialId ??
        Object.values(parts)[0]?.materialId ??
        surfaces.wall?.materialId ??
        surfaces.wall_main?.materialId ??
        Object.values(surfaces)[0]?.materialId;
      if (fallbackMaterialId) {
        parts.primary = { materialId: fallbackMaterialId, tint: slot.variantId };
      }
    }
    objects[`obj_${slotId}`] = {
      id: `obj_${slotId}`,
      slotId,
      catalogId: slot.itemId ?? `itm_${slotId}_default`,
      label: defaults?.label ?? slotId.replace(/[_-]+/g, " "),
      category: defaults?.category ?? "decor",
      anchor: defaults?.anchor ?? "floor",
      transform: {
        position: defaults ? [...defaults.position] : [0, 0, 0],
        rotationY: defaults?.rotationY ?? 0,
        scale: [1, 1, 1],
      },
      dimsM: defaults ? { ...defaults.dimsM } : { w: 0.6, d: 0.6, h: 0.6 },
      parts,
      state:
        defaults?.category === "bedside-table"
          ? { drawerOpen: false }
          : defaults?.category === "curtain"
            ? { curtainOpen: 0.3 }
            : undefined,
      visible: slot.itemId !== null,
      reversibility: "removable",
    };
  }

  return {
    v: 2,
    id: options?.id ?? `scene_${v1.roomId}_${v1.themeId}`,
    houseType,
    floorPlan: {
      templateId: `fp_${houseType}`,
      houseType,
      label:
        houseType === "single-bedroom-parlour"
          ? "Single Bedroom with Parlour"
          : houseType.replace(/-/g, " "),
      activeRoomId: v1.roomId,
      rooms: [
        {
          id: v1.roomId,
          label: packMeta.name,
          kind: packMeta.kind,
          xM: 0,
          zM: 0,
          widthM: packMeta.widthM,
          depthM: packMeta.depthM,
          heightM: packMeta.heightM,
          roomPackId: v1.roomId,
        },
      ],
    },
    room: {
      id: v1.roomId,
      packId: v1.roomId,
      packVersion: v1.roomVersion,
      name: packMeta.name,
      kind: packMeta.kind,
      dimsM: {
        widthM: packMeta.widthM,
        depthM: packMeta.depthM,
        heightM: packMeta.heightM,
      },
      openings: (DEFAULT_OPENINGS_BY_PACK[v1.roomId] ?? []).map((o) => ({ ...o })),
      surfaces,
    },
    objects,
    themeId: v1.themeId,
    mode: v1.mode,
    lighting: {
      preset: v1.lighting.preset as LightingPreset,
      groups: v1.lighting.groups ? { ...v1.lighting.groups } : undefined,
    },
    camera: { ...v1.camera },
    lifestyle: v1.lifestyle ? { ...v1.lifestyle } : undefined,
    meta: {
      createdWith: v1.meta?.createdWith ?? "aureve-studio-v2",
      notes: v1.meta?.notes,
      baselineThemeId: v1.themeId,
    },
  };
}

/**
 * Projects a v2 SceneDocument back into a v1 DesignState for full backward compatibility
 * with existing room renderers, BOM builders, and `/api/designs` validators.
 */
export function projectSceneDocumentToDesignState(doc: SceneDocument): DesignState {
  const surfaces: DesignState["surfaces"] = {};
  for (const [surfaceId, choice] of Object.entries(doc.room.surfaces)) {
    surfaces[surfaceId] = {
      materialId: choice.materialId,
      tint: choice.customColor ?? choice.tint,
      uvScaleM: choice.uvScaleM,
    };
  }

  const slots: DesignState["slots"] = {};
  for (const obj of Object.values(doc.objects)) {
    if (!obj.slotId) continue;
    const primaryColor = obj.parts.primary?.customColor ?? obj.parts.primary?.tint;
    const parts: Record<string, { materialId: string; tint?: string }> = {};
    for (const [partId, p] of Object.entries(obj.parts)) {
      parts[partId] = {
        materialId: p.materialId,
        tint: p.customColor ?? p.tint,
      };
    }
    slots[obj.slotId] = {
      itemId: obj.visible ? obj.catalogId : null,
      variantId: primaryColor,
      parts: Object.keys(parts).length > 0 ? parts : undefined,
    };
  }

  return {
    v: 1,
    roomId: doc.room.packId,
    roomVersion: doc.room.packVersion,
    themeId: doc.themeId,
    mode: doc.mode,
    lifestyle: doc.lifestyle,
    surfaces,
    slots,
    lighting: {
      preset: doc.lighting.preset,
      groups: doc.lighting.groups,
    },
    camera: { ...doc.camera },
    meta: doc.meta
      ? {
          createdWith: doc.meta.createdWith,
          notes: doc.meta.notes?.slice(0, 500),
        }
      : undefined,
  };
}
