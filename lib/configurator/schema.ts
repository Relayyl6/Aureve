import { z } from "zod";

export const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/);

export const ReversibilitySchema = z.enum(["removable", "landlord-approval", "permanent"]);
export type Reversibility = z.infer<typeof ReversibilitySchema>;

export const LightingPresetSchema = z.enum(["daylight", "golden", "evening", "night"]);
export type LightingPreset = z.infer<typeof LightingPresetSchema>;

export const BuildTypeSchema = z.enum([
  "3d-model",
  "soft-cloth",
  "texture-only",
  "model-light",
  "plane-image",
  "plane-texture",
]);
export type BuildType = z.infer<typeof BuildTypeSchema>;

export const DesignStateSchema = z.object({
  v: z.literal(1),
  roomId: z.string().min(1),
  roomVersion: z.number().int().positive(),
  themeId: z.string().min(1),
  mode: z.enum(["owner", "renter"]),
  lifestyle: z
    .object({
      interestIds: z.array(z.string()).max(4),
      freeText: z.string().max(280).optional(),
    })
    .optional(),
  surfaces: z.record(
    z.string(),
    z.object({
      materialId: z.string().min(1),
      tint: hexColor.optional(),
      uvScaleM: z.number().positive().optional(),
    }),
  ),
  slots: z.record(
    z.string(),
    z.object({
      itemId: z.string().nullable(),
      variantId: z.string().optional(),
      parts: z
        .record(
          z.string(),
          z.object({
            materialId: z.string().min(1),
            tint: hexColor.optional(),
          }),
        )
        .optional(),
      layoutPreset: z.string().optional(),
    }),
  ),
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
  meta: z
    .object({
      createdWith: z.string(),
      notes: z.string().max(500).optional(),
    })
    .optional(),
});

export type DesignState = z.infer<typeof DesignStateSchema>;

export const RoomPackSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  name: z.string(),
  shell: z.object({ glb: z.string(), bytes: z.number() }),
  panorama: z.object({
    webp: z.string(),
    avif: z.string().optional(),
    bytes: z.number(),
  }),
  lightGroups: z.array(
    z.object({
      id: z.enum(["daylight", "ceiling", "lamps"]),
      lightmap: z.string(),
      bytes: z.number(),
      defaultColour: hexColor,
      defaultIntensity: z.number(),
    }),
  ),
  presets: z.array(
    z.object({
      id: LightingPresetSchema,
      weights: z.record(z.string(), z.object({ intensity: z.number(), colour: hexColor })),
      envMap: z.string().optional(),
    }),
  ),
  surfaces: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      mesh: z.string(),
      allowedGroups: z.array(z.string()),
      reversibility: ReversibilitySchema,
      uvScaleM: z.number(),
    }),
  ),
  slots: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      anchor: z.string(),
      categories: z.array(z.string()),
      footprintM: z.object({ w: z.number(), d: z.number(), h: z.number() }),
      layoutPresets: z.array(z.string()).optional(),
      contactShadow: z.string().optional(),
    }),
  ),
  viewpoints: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      node: z.string(),
      fovPortrait: z.number(),
      fovLandscape: z.number(),
    }),
  ),
  hotspots: z.array(
    z.object({
      id: z.string(),
      target: z.enum(["slot", "surface"]),
      ref: z.string(),
      node: z.string(),
    }),
  ),
});

export type RoomPack = z.infer<typeof RoomPackSchema>;

export const CatalogueItemSchema = z.object({
  id: z.string(),
  sourceNo: z.number().int(),
  category: z.string(),
  name: z.string(),
  family: z.string().optional(),
  slotCategories: z.array(z.string()),
  rooms: z.array(z.string()),
  buildType: BuildTypeSchema,
  phase: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  reversibility: ReversibilitySchema,
  dimsM: z.object({ w: z.number(), d: z.number(), h: z.number() }),
  glb: z.string().nullable(),
  bytes: z.number(),
  variants: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      parts: z.record(z.string(), z.string()),
    }),
  ),
  parts: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      allowedMaterialGroups: z.array(z.string()),
    }),
  ),
  themeFit: z.array(z.string()),
  status: z.enum(["draft", "published", "hidden"]),
  assetId: z.string().nullable(),
});

export type CatalogueItem = z.infer<typeof CatalogueItemSchema>;

export const MaterialSchema = z.object({
  id: z.string(),
  sourceNo: z.number().int(),
  group: z.string(),
  name: z.string(),
  bestUsedOn: z.array(z.string()),
  themeFit: z.array(z.string()),
  baseColour: hexColor.optional(),
  maps: z.object({
    albedo: z.string().optional(),
    normal: z.string().optional(),
    orm: z.string().optional(),
  }),
  realSizeM: z.number().optional(),
  physical: z.object({
    roughness: z.number(),
    metalness: z.number(),
    sheen: z.number().optional(),
    clearcoat: z.number().optional(),
  }),
  reversibility: ReversibilitySchema,
  status: z.enum(["draft", "published", "hidden"]),
  assetId: z.string().nullable(),
});

export type Material = z.infer<typeof MaterialSchema>;

export const ThemePackSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  accentHex: hexColor,
  washHex: hexColor,
  lightingPreset: LightingPresetSchema,
  status: z.enum(["draft", "published", "hidden"]),
});

export type ThemePack = z.infer<typeof ThemePackSchema>;
