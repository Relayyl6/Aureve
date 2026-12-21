import { describe, expect, it } from "vitest";
import { validateDesignState, MAX_DESIGN_BYTES } from "@/lib/configurator/validate";
import { buildBom } from "@/lib/configurator/bom";
import { selectDeviceTier, stepDownTier } from "@/lib/configurator/tier";
import { computeRealWorldRepeat, hexToLinearRgb } from "@/lib/configurator/materials";
import { clampFov, clampPitch, getCameraMoveDurationMs, getViewpointFov } from "@/lib/configurator/camera";
import { LIVING_01_ROOM_PACK, DEFAULT_NEUTRAL_DESIGN_STATE } from "@/lib/rooms/living-01";
import type { CatalogueItem, Material } from "@/lib/configurator/schema";

const TEST_MATERIALS = new Map<string, Material>([
  [
    "mat_097",
    {
      id: "mat_097",
      sourceNo: 97,
      group: "Paint and wall finish looks",
      name: "Matte emulsion",
      bestUsedOn: ["walls", "ceilings"],
      themeFit: ["Any"],
      maps: {},
      physical: { roughness: 0.7, metalness: 0 },
      reversibility: "landlord-approval",
      status: "published",
      assetId: null,
    },
  ],
  [
    "mat_001",
    {
      id: "mat_001",
      sourceNo: 1,
      group: "Wood finishes",
      name: "Light oak",
      bestUsedOn: ["flooring", "furniture"],
      themeFit: ["Japandi / Wabi-Sabi"],
      maps: {},
      realSizeM: 1.0,
      physical: { roughness: 0.55, metalness: 0 },
      reversibility: "permanent",
      status: "published",
      assetId: "ast_wood_001",
    },
  ],
]);

const TEST_ITEMS = new Map<string, CatalogueItem>([
  [
    "itm_0002",
    {
      id: "itm_0002",
      sourceNo: 2,
      category: "Sofas & Seating",
      name: "Three-seater sofa",
      family: "fam-sofa",
      slotCategories: ["seating-primary"],
      rooms: ["LR"],
      buildType: "3d-model",
      phase: 1,
      reversibility: "removable",
      dimsM: { w: 2.2, d: 0.95, h: 0.85 },
      glb: "items/itm_0002/abcd1234.glb",
      bytes: 180_000,
      variants: [{ id: "var_default", label: "Warm ivory linen", parts: {} }],
      parts: [{ id: "legs", label: "Legs", allowedMaterialGroups: ["Wood finishes", "Metal finishes"] }],
      themeFit: [],
      status: "published",
      assetId: "ast_sofa_002",
    },
  ],
  [
    "itm_0494",
    {
      id: "itm_0494",
      sourceNo: 494,
      category: "Sofas & Seating",
      name: "Built-in seating",
      slotCategories: ["seating-primary"],
      rooms: ["LR"],
      buildType: "3d-model",
      phase: 1,
      reversibility: "permanent",
      dimsM: { w: 2.0, d: 0.8, h: 0.8 },
      glb: "items/itm_0494/abcd1234.glb",
      bytes: 120_000,
      variants: [],
      parts: [],
      themeFit: [],
      status: "published",
      assetId: "ast_perm_494",
    },
  ],
]);

describe("DesignState validator (ARCHITECTURE.md §4.1, TESTING.md §2)", () => {
  const ctx = {
    room: LIVING_01_ROOM_PACK,
    itemsById: TEST_ITEMS,
    materialsById: TEST_MATERIALS,
  };

  it("accepts a valid owner DesignState", () => {
    const valid = {
      ...DEFAULT_NEUTRAL_DESIGN_STATE,
      slots: { sofa_main: { itemId: "itm_0002" } },
    };
    const res = validateDesignState(valid, ctx);
    expect(res.ok).toBe(true);
  });

  it("rejects permanent surfaces and permanent items in renter mode", () => {
    const renterWithPermanent = {
      ...DEFAULT_NEUTRAL_DESIGN_STATE,
      mode: "renter" as const,
      slots: { sofa_main: { itemId: "itm_0494" } },
    };
    const res = validateDesignState(renterWithPermanent, ctx);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      const codes = res.issues.map((i) => i.code);
      expect(codes).toContain("RENTER_PERMANENT_FORBIDDEN");
    }
  });

  it("rejects payloads exceeding 16 KB", () => {
    const oversized = {
      ...DEFAULT_NEUTRAL_DESIGN_STATE,
      slots: { sofa_main: { itemId: "itm_0002" } },
      meta: { createdWith: "x".repeat(MAX_DESIGN_BYTES + 100) },
    };
    const res = validateDesignState(oversized, ctx);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.issues[0]?.code).toBe("PAYLOAD_TOO_LARGE");
    }
  });
});

describe("BOM, Tiers, Materials, Camera (TESTING.md §2)", () => {
  it("builds zone-grouped BOM without prices", () => {
    const bom = buildBom(
      { ...DEFAULT_NEUTRAL_DESIGN_STATE, slots: { sofa_main: { itemId: "itm_0002" } } },
      LIVING_01_ROOM_PACK,
      TEST_ITEMS,
      TEST_MATERIALS,
    );
    expect(bom.some((l) => l.zone === "Surfaces" && l.targetId === "wall_main")).toBe(true);
    expect(bom.some((l) => l.itemName === "Three-seater sofa" && l.sourceNo === 2)).toBe(true);
  });

  it("selects device tier properly and steps down on low FPS", () => {
    expect(selectDeviceTier({ webgl2: false })).toBe("T3");
    expect(selectDeviceTier({ webgl2: true, saveData: true })).toBe("T2");
    expect(selectDeviceTier({ webgl2: true, deviceMemoryGb: 8, hardwareConcurrency: 8 })).toBe("T1");
    expect(stepDownTier("T1", 18)).toBe("T2");
    expect(stepDownTier("T2", 18)).toBe("T3");
  });

  it("computes real-world repeat and linear RGB correctly", () => {
    expect(computeRealWorldRepeat(3.0, 0.6)).toBeCloseTo(5.0);
    const [r, g, b] = hexToLinearRgb("#FFFFFF");
    expect(r).toBeCloseTo(1);
    expect(g).toBeCloseTo(1);
    expect(b).toBeCloseTo(1);
  });

  it("clamps camera pitch/FOV and cuts on reduced motion", () => {
    expect(clampPitch(60)).toBe(40);
    expect(clampFov(90)).toBe(75);
    expect(getViewpointFov(0.6)).toBe(65);
    expect(getViewpointFov(1.6)).toBe(55);
    expect(getCameraMoveDurationMs(true)).toBe(0);
    expect(getCameraMoveDurationMs(false)).toBe(800);
  });
});
