import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { ReversibilitySchema, type BuildType, type Reversibility } from "@/lib/configurator/schema";

export const EXPECTED_ITEM_COUNT = 1164;
export const EXPECTED_CATEGORY_COUNT = 30;
export const EXPECTED_MATERIAL_COUNT = 141;
export const EXPECTED_MATERIAL_GROUP_COUNT = 10;

const SeedItemRowSchema = z.object({
  no: z.number().int().positive(),
  id: z.string().regex(/^itm_\d{4}$/),
  slug: z.string().min(3),
  category: z.string().min(1),
  item: z.string().min(1),
  rooms: z.array(z.string()),
  roomCodes: z.array(z.string()),
  change: z.string(),
  build: z.string(),
  phase: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  wave: z.enum(["P1", "P2a", "P2b", "P2c", "P3a", "P3b"]),
  slotClass: z.string().min(1),
  reversibility: ReversibilitySchema,
  family: z.string().nullable(),
  budget: z.string().min(1),
  budgetKb: z.number().int().positive(),
  themeTags: z.array(z.string()),
  flags: z.array(z.string()),
  decision: z.enum(["keep", "remove", "later"]).nullable(),
});

const SeedMaterialRowSchema = z.object({
  id: z.string().regex(/^mat_\d{3}$/),
  sourceNo: z.number().int().positive(),
  group: z.string().min(1),
  name: z.string().min(1),
  theme: z.string().min(1),
  bestUsedOn: z.string(),
  kind: z.enum(["pbr", "tint"]),
  roughness: z.number().nullable().optional(),
  metalness: z.number().nullable().optional(),
  baseColour: z.string().nullable().optional(),
  extras: z.record(z.string(), z.unknown()).optional(),
  realSizeM: z.number().nullable().optional(),
});

export type SeedItemRow = z.infer<typeof SeedItemRowSchema>;
export type SeedMaterialRow = z.infer<typeof SeedMaterialRowSchema>;

export type ImportReport = {
  itemCount: number;
  categoryCount: number;
  materialCount: number;
  materialGroupCount: number;
  byWave: Record<string, number>;
  byReversibility: Record<Reversibility, number>;
  byFlag: Record<string, number>;
};

const BUILD_TYPE_MAP: Record<string, BuildType> = {
  "3D model": "3d-model",
  "Soft/cloth": "soft-cloth",
  "Texture/material only": "texture-only",
  "Model + light": "model-light",
  "Flat plane + image": "plane-image",
  "Flat plane + texture": "plane-texture",
};

export function mapBuildType(raw: string): BuildType {
  const mapped = BUILD_TYPE_MAP[raw];
  if (!mapped) {
    throw new Error(`Unknown build type: ${raw}`);
  }
  return mapped;
}

/**
 * Loads and validates the catalogue seed files (DATA-MODEL.md §3).
 * Asserts exact counts (1,164 items, 30 categories, 141 materials, 10 groups).
 */
export function loadAndVerifyCatalogueSeeds(rootDir: string = process.cwd()): {
  items: SeedItemRow[];
  materials: SeedMaterialRow[];
  report: ImportReport;
} {
  const itemsPath = path.join(rootDir, "data", "items.seed.json");
  const materialsPath = path.join(rootDir, "data", "materials.seed.json");

  const rawItems = JSON.parse(readFileSync(itemsPath, "utf8")) as unknown[];
  const rawMaterials = JSON.parse(readFileSync(materialsPath, "utf8")) as unknown[];

  const items = z.array(SeedItemRowSchema).parse(rawItems);
  const materials = z.array(SeedMaterialRowSchema).parse(rawMaterials);

  const categories = new Set(items.map((i) => i.category));
  const materialGroups = new Set(materials.map((m) => m.group));

  if (items.length !== EXPECTED_ITEM_COUNT) {
    throw new Error(`Expected ${EXPECTED_ITEM_COUNT} items, found ${items.length}`);
  }
  if (categories.size !== EXPECTED_CATEGORY_COUNT) {
    throw new Error(`Expected ${EXPECTED_CATEGORY_COUNT} categories, found ${categories.size}`);
  }
  if (materials.length !== EXPECTED_MATERIAL_COUNT) {
    throw new Error(`Expected ${EXPECTED_MATERIAL_COUNT} materials, found ${materials.length}`);
  }
  if (materialGroups.size !== EXPECTED_MATERIAL_GROUP_COUNT) {
    throw new Error(
      `Expected ${EXPECTED_MATERIAL_GROUP_COUNT} material groups, found ${materialGroups.size}`,
    );
  }

  const byWave: Record<string, number> = {};
  const byReversibility: Record<Reversibility, number> = {
    removable: 0,
    "landlord-approval": 0,
    permanent: 0,
  };
  const byFlag: Record<string, number> = {};

  for (const row of items) {
    byWave[row.wave] = (byWave[row.wave] ?? 0) + 1;
    byReversibility[row.reversibility] += 1;
    for (const f of row.flags) {
      byFlag[f] = (byFlag[f] ?? 0) + 1;
    }
  }

  return {
    items,
    materials,
    report: {
      itemCount: items.length,
      categoryCount: categories.size,
      materialCount: materials.length,
      materialGroupCount: materialGroups.size,
      byWave,
      byReversibility,
      byFlag,
    },
  };
}
