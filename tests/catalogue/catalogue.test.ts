import { describe, expect, it } from "vitest";
import { loadAndVerifyCatalogueSeeds } from "@/lib/db/import-library";

describe("Catalogue seed verification (TESTING.md §3)", () => {
  it("matches exact workbook counts: 1,164 items, 30 categories, 141 materials, 10 groups", () => {
    const { items, materials, report } = loadAndVerifyCatalogueSeeds(process.cwd());

    expect(report.itemCount).toBe(1164);
    expect(report.categoryCount).toBe(30);
    expect(report.materialCount).toBe(141);
    expect(report.materialGroupCount).toBe(10);

    // Proposed wave distribution (ITEM-LIBRARY.md §2)
    expect(report.byWave).toEqual({
      P1: 61,
      P2a: 190,
      P2b: 59,
      P2c: 634,
      P3a: 56,
      P3b: 164,
    });

    // Proposed reversibility distribution (ITEM-LIBRARY.md §2)
    expect(report.byReversibility).toEqual({
      removable: 846,
      "landlord-approval": 162,
      permanent: 156,
    });

    // Phase 1 check: 61 rows -> 37 R / 15 L / 9 P (ROOM-SPEC-LIVING-01.md §6)
    const p1 = items.filter((i) => i.wave === "P1");
    expect(p1).toHaveLength(61);
    expect(p1.filter((i) => i.reversibility === "removable")).toHaveLength(37);
    expect(p1.filter((i) => i.reversibility === "landlord-approval")).toHaveLength(15);
    expect(p1.filter((i) => i.reversibility === "permanent")).toHaveLength(9);

    // Every item has a non-empty slug and sourceNo
    for (const row of items) {
      expect(row.slug).toContain("/");
      expect(row.no).toBeGreaterThan(0);
    }
    expect(materials).toHaveLength(141);
  });
});
