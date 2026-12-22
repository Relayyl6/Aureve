import { describe, expect, it } from "vitest";
import {
  getCatalogueVaultItemById,
  searchCatalogueVault,
} from "@/lib/db/catalogue-vault-db";
import { SCENE_CATALOG } from "@/lib/scene/catalog";

describe("SQLite Archive Catalogue Vault (100+ theme-adaptive pieces)", () => {
  it("seeds at least 120 detailed, multi-part furniture pieces kept separate from initial SCENE_CATALOG", () => {
    const initialCount = SCENE_CATALOG.length;
    const res = searchCatalogueVault({ q: "", limit: 48 });

    expect(res.totalInVault).toBeGreaterThanOrEqual(120);
    expect(SCENE_CATALOG.length).toBe(initialCount);
    expect(SCENE_CATALOG.some((entry) => entry.id.startsWith("vault_"))).toBe(false);
    expect(res.items.length).toBeGreaterThan(0);

    for (const item of res.items) {
      expect(item.id.startsWith("vault_")).toBe(true);
      expect(item.parametricSpec.parts.length).toBeGreaterThanOrEqual(5);
      expect(item.dimsM.w).toBeGreaterThan(0);
      expect(item.dimsM.d).toBeGreaterThan(0);
      expect(item.dimsM.h).toBeGreaterThan(0);
    }
  });

  it("prioritizes the active theme and filters accurately by category & keywords", () => {
    const res = searchCatalogueVault({
      q: "credenza",
      themeId: "contemporary-luxury",
      category: "media-unit",
      limit: 10,
    });

    expect(res.items.length).toBe(10);
    expect(res.items[0]?.themeId).toBe("contemporary-luxury");
    expect(res.items[0]?.category).toBe("media-unit");

    const single = getCatalogueVaultItemById(res.items[0]!.id);
    expect(single?.name).toBe(res.items[0]!.name);
    expect(single?.parametricSpec.parts.length).toBeGreaterThanOrEqual(10);
  });
});
