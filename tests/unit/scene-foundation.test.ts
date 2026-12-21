import { describe, expect, it } from "vitest";
import { createDefaultDesignStateForRoom } from "@/lib/rooms/room-registry";
import {
  migrateDesignStateToSceneDocument,
  projectSceneDocumentToDesignState,
  SceneDocumentSchema,
} from "@/lib/scene/schema";
import {
  checkMaterialPlausibility,
  getCatalogAlternatives,
  HOUSE_TYPE_TEMPLATES,
  SCENE_CATALOG,
} from "@/lib/scene/catalog";
import { executeCommand, executeCommandBatch } from "@/lib/scene/commands";
import { runSpatialFitCheck } from "@/lib/scene/spatial";
import {
  easeFocusedCardGlide,
  easeSoftStartGentleSettle,
  GALLERY_MOTION,
} from "@/lib/motion/gallery-motion";

describe("Priority 0 Foundation — SceneDocument, Catalog, Material Plausibility, Spatial & Commands", () => {
  it("migrates v1 DesignState to valid v2 SceneDocument and projects back losslessly", () => {
    const v1 = createDefaultDesignStateForRoom("living-01", "sports");
    const doc = migrateDesignStateToSceneDocument(v1, { houseType: "2-bedroom-flat" });

    expect(SceneDocumentSchema.safeParse(doc).success).toBe(true);
    expect(doc.v).toBe(2);
    expect(doc.houseType).toBe("2-bedroom-flat");
    expect(doc.themeId).toBe("sports");
    expect(doc.objects.obj_sofa_main?.category).toBe("sofa");

    const projected = projectSceneDocumentToDesignState(doc);
    expect(projected.v).toBe(1);
    expect(projected.roomId).toBe("living-01");
    expect(projected.themeId).toBe("sports");
    expect(projected.slots.sofa_main?.itemId).toBeTruthy();
  });

  it("provides visibly distinct swappable alternatives for every core category and all 6 house types", () => {
    const coreCategories = [
      "chandelier",
      "sofa",
      "chair",
      "bed",
      "bedside-table",
      "coffee-table",
      "dining-table",
      "desk",
      "shelf",
      "media-unit",
      "wardrobe",
      "curtain",
      "blinds",
      "rug",
      "mirror",
      "plant",
      "artwork",
      "ac",
      "fan",
      "tv",
      "wall-socket",
      "floor",
      "wall",
      "ceiling",
      "window",
      "door",
    ] as const;

    for (const cat of coreCategories) {
      const alts = getCatalogAlternatives(cat);
      expect(alts.length, `Expected >= 2 swappable variants for ${cat}`).toBeGreaterThanOrEqual(2);
    }

    const houseIds = HOUSE_TYPE_TEMPLATES.map((h) => h.id);
    expect(houseIds).toEqual(
      expect.arrayContaining([
        "self-contain",
        "single-bedroom-parlour",
        "1-bedroom-flat",
        "2-bedroom-flat",
        "3-bedroom-flat",
        "duplex",
      ]),
    );
    expect(SCENE_CATALOG.length).toBeGreaterThanOrEqual(45);
  });

  it("enforces physical material plausibility and suggests closest believable alternatives", () => {
    const sofa = SCENE_CATALOG.find((i) => i.id === "itm_0002")!;
    const upholstery = sofa.parts.find((p) => p.id === "upholstery")!;

    // Suitable material: bouclé or leather on sofa upholstery
    const good = checkMaterialPlausibility(upholstery, "mat_leather");
    expect(good.plausible).toBe(true);

    // Unsuitable material: glass cushions / glass upholstery
    const glassCushion = checkMaterialPlausibility(upholstery, "glass");
    expect(glassCushion.plausible).toBe(false);
    if (!glassCushion.plausible) {
      expect(glassCushion.reason.toLowerCase()).toContain("glass");
      expect(glassCushion.closestMaterialId).toBe("mat_silk_glass_grey");
    }

    // Unsuitable material: marble curtain
    const curtain = SCENE_CATALOG.find((i) => i.id === "itm_0385")!;
    const fabricPart = curtain.parts.find((p) => p.id === "fabric")!;
    const marbleCurtain = checkMaterialPlausibility(fabricPart, "marble");
    expect(marbleCurtain.plausible).toBe(false);
    if (!marbleCurtain.plausible) {
      expect(marbleCurtain.reason.toLowerCase()).toContain("marble");
      expect(marbleCurtain.closestLabel).toContain("marble-print");
    }
  });

  it("executes swap-in-place, exact 1 cm move, 10% narrower resize, drawer toggle, and parametric AI add", () => {
    const base = migrateDesignStateToSceneDocument(
      createDefaultDesignStateForRoom("living-01", "neutral"),
    );

    // Recolour sofa upholstery, then swap sofa type and verify custom colour survives
    const colored = executeCommand(base, {
      type: "set_part_color",
      objectId: "obj_sofa_main",
      partId: "upholstery",
      color: "#7A1E2E",
    });
    expect(colored.ok).toBe(true);

    const swapped = executeCommand(colored.nextDoc, {
      type: "replace_object",
      objectId: "obj_sofa_main",
      newCatalogId: "itm_sofa_modular",
      preserveMaterials: true,
    });
    expect(swapped.ok).toBe(true);
    expect(swapped.nextDoc.objects.obj_sofa_main?.catalogId).toBe("itm_sofa_modular");
    expect(swapped.nextDoc.objects.obj_sofa_main?.parts.upholstery?.tint).toBe("#7A1E2E");

    // Exact 1 cm window nudge
    const startOffset = swapped.nextDoc.room.openings[1]!.offsetM;
    const nudgedWin = executeCommand(swapped.nextDoc, {
      type: "move_opening",
      openingId: swapped.nextDoc.room.openings[1]!.id,
      deltaM: 0.01,
    });
    expect(nudgedWin.ok).toBe(true);
    expect(nudgedWin.nextDoc.room.openings[1]!.offsetM).toBeCloseTo(startOffset + 0.01, 3);

    // 10% narrower resize
    const narrower = executeCommand(nudgedWin.nextDoc, {
      type: "resize_object",
      objectId: "obj_sofa_main",
      scaleMultiplier: [0.9, 1, 1],
    });
    expect(narrower.ok).toBe(true);
    expect(narrower.nextDoc.objects.obj_sofa_main?.transform.scale[0]).toBeCloseTo(0.9, 3);

    // Bedside stand drawer open & close
    const drawerOpened = executeCommand(narrower.nextDoc, {
      type: "toggle_moving_part",
      objectId: "obj_side_a",
      partKind: "drawer",
      value: true,
    });
    expect(drawerOpened.ok).toBe(true);
    expect(drawerOpened.nextDoc.objects.obj_side_a?.state?.drawerOpen).toBe(true);

    // Parametric AI-constructed object (e.g. custom gaming mouse on desk)
    const addedMouse = executeCommand(drawerOpened.nextDoc, {
      type: "add_object",
      catalogId: "custom_gaming_mouse",
      label: "Wireless Gaming Mouse",
      position: [0.2, 0.75, -0.4],
      parametricSpec: {
        category: "decor",
        anchor: "tabletop",
        dimsM: { w: 0.07, d: 0.12, h: 0.04 },
        sourcePrompt: "black ergonomic wireless gaming mouse",
        sizeAssumption: "12 cm × 7 cm standard mouse footprint",
        parts: [
          {
            id: "shell",
            label: "Mouse Body",
            shape: "rounded-box",
            position: [0, 0.02, 0],
            rotation: [0, 0, 0],
            size: [0.07, 0.04, 0.12],
            materialFamily: "matte-polymer",
            color: "#1B1C20",
            roughness: 0.4,
            metalness: 0.1,
          },
        ],
      },
    });
    expect(addedMouse.ok).toBe(true);
    expect(Object.values(addedMouse.nextDoc.objects).some((o) => o.label === "Wireless Gaming Mouse")).toBe(true);
  });

  it("handles atomic multi-step batches and gently flags spatial issues without crashing", () => {
    const base = migrateDesignStateToSceneDocument(
      createDefaultDesignStateForRoom("living-01", "neutral"),
    );

    const batch = executeCommandBatch(base, [
      { type: "set_house_type", houseType: "single-bedroom-parlour" },
      { type: "apply_theme", themeId: "sports" },
      // Place coffee table right inside the door swing zone to verify fit-check warning
      { type: "move_object", objectId: "obj_coffee_table", position: [-2.0, 0, -1.75], snap: false },
    ]);

    expect(batch.ok).toBe(true);
    expect(batch.nextDoc.houseType).toBe("single-bedroom-parlour");
    expect(batch.nextDoc.themeId).toBe("sports");

    const warnings = runSpatialFitCheck(batch.nextDoc);
    expect(warnings.some((w) => w.code === "DOOR_BLOCKED")).toBe(true);
  });

  it("centralizes gallery motion timings with smooth bounded easing curves", () => {
    expect(GALLERY_MOTION.focusEnterDurationSec).toBeGreaterThanOrEqual(0.9);
    expect(GALLERY_MOTION.focusClampSingleCard).toBe(true);
    expect(easeSoftStartGentleSettle(0)).toBe(0);
    expect(easeSoftStartGentleSettle(1)).toBe(1);
    expect(easeFocusedCardGlide(0)).toBeCloseTo(0, 5);
    expect(easeFocusedCardGlide(1)).toBeCloseTo(1, 5);
  });
});
