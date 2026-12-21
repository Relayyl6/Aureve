import { describe, expect, it } from "vitest";
import { loadAndVerifyCatalogueSeeds } from "@/lib/db/import-library";
import { LIVING_01_ROOM_PACK } from "@/lib/rooms/living-01";

describe("Asset & room pack budget gates (TESTING.md §4, ITEM-LIBRARY.md §5)", () => {
  it("verifies Phase 1 item delivery budgets fit within the 10 MB total streamed room budget", () => {
    const { items } = loadAndVerifyCatalogueSeeds(process.cwd());
    const p1Items = items.filter((i) => i.wave === "P1");
    const itemsBudgetKb = p1Items.reduce((sum, i) => sum + i.budgetKb, 0);

    // Per ITEM-LIBRARY.md §5: 61 P1 rows sum to <= 6,600 KB; shell (450) + 3 lightmaps (900) + panorama (250) + decoders (300) <= 10,240 KB
    expect(itemsBudgetKb).toBeLessThanOrEqual(6600);
    const totalRoomKb = itemsBudgetKb + 450 + 900 + 250 + 300;
    expect(totalRoomKb).toBeLessThanOrEqual(10 * 1024);
  });

  it("verifies living-01 RoomPack manifest has all 5 viewpoints and 3 light groups", () => {
    expect(LIVING_01_ROOM_PACK.viewpoints.map((v) => v.id)).toEqual([
      "entry",
      "seating",
      "window",
      "media",
      "corner",
    ]);
    expect(LIVING_01_ROOM_PACK.lightGroups.map((g) => g.id)).toEqual([
      "daylight",
      "ceiling",
      "lamps",
    ]);
    expect(LIVING_01_ROOM_PACK.presets.map((p) => p.id)).toEqual([
      "daylight",
      "golden",
      "evening",
      "night",
    ]);
  });
});
