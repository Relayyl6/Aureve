import type { CatalogueItem, DesignState, Material, RoomPack } from "./schema";

export type BomLine = {
  zone: "Surfaces" | "Furniture & Seating" | "Soft Furnishings" | "Lighting" | "Décor";
  targetId: string;
  targetLabel: string;
  itemName?: string;
  sourceNo?: number;
  variantLabel?: string;
  parts: { partLabel: string; materialName: string; tint?: string }[];
  reversibility: "removable" | "landlord-approval" | "permanent";
};

function inferZone(category: string): BomLine["zone"] {
  const lower = category.toLowerCase();
  if (lower.includes("lighting")) return "Lighting";
  if (
    lower.includes("window") ||
    lower.includes("rug") ||
    lower.includes("cushion") ||
    lower.includes("bedding") ||
    lower.includes("throw")
  ) {
    return "Soft Furnishings";
  }
  if (
    lower.includes("art") ||
    lower.includes("sculpture") ||
    lower.includes("vase") ||
    lower.includes("plant") ||
    lower.includes("scent") ||
    lower.includes("books") ||
    lower.includes("mirror") ||
    lower.includes("decor")
  ) {
    return "Décor";
  }
  return "Furniture & Seating";
}

/**
 * Converts a DesignState into a stable, zone-grouped Bill of Materials.
 * No prices are included unless supplied in Phase 3 (TESTING.md §2, ADMIN.md §4.2).
 */
export function buildBom(
  state: DesignState,
  room: RoomPack,
  itemsById: ReadonlyMap<string, CatalogueItem>,
  materialsById: ReadonlyMap<string, Material>,
): BomLine[] {
  const lines: BomLine[] = [];

  for (const surface of room.surfaces) {
    const choice = state.surfaces[surface.id];
    if (!choice) continue;
    const mat = materialsById.get(choice.materialId);
    lines.push({
      zone: "Surfaces",
      targetId: surface.id,
      targetLabel: surface.label,
      sourceNo: mat?.sourceNo,
      parts: [
        {
          partLabel: "Finish",
          materialName: mat?.name ?? choice.materialId,
          tint: choice.tint,
        },
      ],
      reversibility: mat?.reversibility ?? surface.reversibility,
    });
  }

  for (const slot of room.slots) {
    const choice = state.slots[slot.id];
    if (!choice?.itemId) continue;
    const item = itemsById.get(choice.itemId);
    const variant = item?.variants.find((v) => v.id === choice.variantId);
    const partDefs = new Map(item?.parts.map((p) => [p.id, p]) ?? []);

    const parts = Object.entries(choice.parts ?? {}).map(([partId, partChoice]) => {
      const mat = materialsById.get(partChoice.materialId);
      return {
        partLabel: partDefs.get(partId)?.label ?? partId,
        materialName: mat?.name ?? partChoice.materialId,
        tint: partChoice.tint,
      };
    });

    lines.push({
      zone: item ? inferZone(item.category) : "Furniture & Seating",
      targetId: slot.id,
      targetLabel: slot.label,
      itemName: item?.name ?? choice.itemId,
      sourceNo: item?.sourceNo,
      variantLabel: variant?.label,
      parts,
      reversibility: item?.reversibility ?? "removable",
    });
  }

  return lines;
}

export const BOM_ZONE_ORDER: readonly BomLine["zone"][] = [
  "Surfaces",
  "Furniture & Seating",
  "Soft Furnishings",
  "Lighting",
  "Décor",
] as const;

/**
 * Groups BOM lines in stable architectural specification order.
 */
export function groupBomByZone(lines: readonly BomLine[]): Record<BomLine["zone"], BomLine[]> {
  const grouped: Record<BomLine["zone"], BomLine[]> = {
    Surfaces: [],
    "Furniture & Seating": [],
    "Soft Furnishings": [],
    Lighting: [],
    Décor: [],
  };

  for (const line of lines) {
    grouped[line.zone].push(line);
  }

  return grouped;
}
