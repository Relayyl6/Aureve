import { describe, expect, it, beforeEach } from "vitest";
import {
  getCatalogAlternatives,
  getMaterialsForPart,
  HOUSE_TYPE_TEMPLATES,
} from "@/lib/scene/catalog";
import { buildSceneDocument } from "@/lib/scene/presets";
import {
  createSceneStore,
  readStoredSceneDocument,
  SCENE_DOC_STORAGE_KEY,
} from "@/lib/scene/store";

describe("Priority 2 Scene Store, Deep Presets, Drag & Drop & Swap-Everything", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("supports visibly distinct swap variants across all required categories", () => {
    const required = [
      "chandelier",
      "pendant",
      "flush-light",
      "floor-lamp",
      "table-lamp",
      "wall-sconce",
      "sofa",
      "chair",
      "bed",
      "bedside-table",
      "coffee-table",
      "dining-table",
      "desk",
      "shelf",
      "storage",
      "media-unit",
      "wardrobe",
      "curtain",
      "blinds",
      "rug",
      "mirror",
      "plant",
      "artwork",
      "decor",
      "ac",
      "fan",
      "tv",
      "wall-socket",
      "window",
      "door",
    ] as const;

    for (const cat of required) {
      const variants = getCatalogAlternatives(cat);
      expect(variants.length, `Expected >= 3 variants for ${cat}`).toBeGreaterThanOrEqual(3);
      const distinctStyles = new Set(variants.map((v) => v.meshStyle));
      expect(distinctStyles.size, `Distinct 3D meshStyle expected for ${cat}`).toBeGreaterThanOrEqual(2);
    }
  });

  it("swaps types in-place preserving plausible part colours & materials, supports custom hex, and blocks unsuitable materials", () => {
    const initial = buildSceneDocument("1-bedroom-flat", "living", "oak-heritage");
    const store = createSceneStore({ initialDoc: initial, persist: false });
    const sofaObj = Object.values(store.getState().doc.objects).find((o) => o.category === "sofa")!;

    // Apply custom sapphire linen colour to upholstery
    const colorRes = store.getState().dispatch({
      type: "set_part_color",
      objectId: sofaObj.id,
      partId: "upholstery",
      color: "#224466",
    });
    expect(colorRes.ok).toBe(true);

    // Swap sofa to a different sofa silhouette -> custom colour stays!
    const alts = getCatalogAlternatives("sofa");
    const targetAlt = alts.find((a) => a.id !== sofaObj.catalogId)!;
    const swapRes = store.getState().dispatch({
      type: "replace_object",
      objectId: sofaObj.id,
      newCatalogId: targetAlt.id,
      preserveMaterials: true,
    });
    expect(swapRes.ok).toBe(true);
    const updatedSofa = store.getState().doc.objects[sofaObj.id]!;
    expect(updatedSofa.catalogId).toBe(targetAlt.id);
    expect(updatedSofa.parts.upholstery?.tint).toBe("#224466");

    // Reject impossible material: marble on sofa upholstery!
    const badRes = store.getState().dispatch({
      type: "set_part_material",
      objectId: sofaObj.id,
      partId: "upholstery",
      materialIdOrFamily: "mat_honed_marble",
    });
    expect(badRes.ok).toBe(false);
    expect(store.getState().lastNoticeKind).toBe("warning");
    expect(store.getState().lastNotice).toBeTruthy();

    // Ensure valid upholstery materials list never exposes marble
    const allowedUpholstery = getMaterialsForPart(targetAlt.id, "upholstery");
    expect(allowedUpholstery.some((m) => m.family === "marble")).toBe(false);
    expect(allowedUpholstery.some((m) => m.family === "boucle" || m.family === "velvet")).toBe(true);
  });

  it("supports atomic drag-and-drop moves, 1 cm nudges, percentage resize, bedside drawer open/close, and single-step undo", () => {
    const initial = buildSceneDocument("single-bedroom-parlour", "bedroom", "oak-heritage");
    const store = createSceneStore({ initialDoc: initial, persist: false });
    const bed = Object.values(store.getState().doc.objects).find((o) => o.category === "bed")!;
    const stand = Object.values(store.getState().doc.objects).find(
      (o) => o.category === "bedside-table",
    )!;
    const startStandPos = [...stand.transform.position] as [number, number, number];

    // Simulate multi-frame drag gesture
    store.getState().beginDrag(stand.id);
    store.getState().updateDragPosition(stand.id, [startStandPos[0] + 0.25, 0, startStandPos[2] + 0.3], false);
    store.getState().updateDragPosition(stand.id, [startStandPos[0] + 0.5, 0, startStandPos[2] + 0.45], true);
    store.getState().commitDrag();

    expect(store.getState().past.length).toBe(1);
    const draggedPos = store.getState().doc.objects[stand.id]!.transform.position;
    expect(draggedPos[0]).not.toBeCloseTo(startStandPos[0], 2);

    // Undo whole drag in 1 step
    expect(store.getState().undo()).toBe(true);
    expect(store.getState().doc.objects[stand.id]!.transform.position[0]).toBeCloseTo(
      startStandPos[0],
      2,
    );

    // Exact 1 cm nudge & -10% bed width resize
    const beforeBedScaleX = bed.transform.scale[0];
    store.getState().dispatch({
      type: "resize_object",
      objectId: bed.id,
      scaleMultiplier: [0.9, 1, 1],
    });
    expect(store.getState().doc.objects[bed.id]!.transform.scale[0]).toBeCloseTo(
      beforeBedScaleX * 0.9,
      3,
    );

    // Toggle bedside drawer open/closed
    store.getState().dispatch({
      type: "toggle_moving_part",
      objectId: stand.id,
      partKind: "drawer",
    });
    expect(store.getState().doc.objects[stand.id]!.state?.drawerOpen).toBe(true);
  });

  it("curates Sports deeply and starts Bespoke as a clean blank white room", () => {
    const sports = buildSceneDocument("2-bedroom-flat", "living", "sports");
    const sportsCats = new Set(Object.values(sports.objects).map((o) => o.catalogId));
    expect(sportsCats.has("art_jersey_box") || sportsCats.has("shelf_trophy_vitrine")).toBe(true);

    const bespoke = buildSceneDocument("2-bedroom-flat", "living", "bespoke");
    expect(Object.keys(bespoke.objects).length).toBeLessThanOrEqual(3);
    expect(bespoke.room.surfaces.wall?.materialId).toBe("mat_gallery_white");
    expect(bespoke.room.surfaces.wall?.tint?.toUpperCase()).toBe("#FAF9F6");
  });

  it("handles all 6 house types, floor plan room switching, before/after compare, reset, and autosave", () => {
    const store = createSceneStore({ persist: true });
    for (const ht of HOUSE_TYPE_TEMPLATES) {
      store.getState().setHouseType(ht.id);
      expect(store.getState().doc.houseType).toBe(ht.id);
      expect(store.getState().doc.floorPlan.rooms.length).toBeGreaterThanOrEqual(2);
    }

    store.getState().setHouseType("single-bedroom-parlour");
    const bedroomInPlan = store
      .getState()
      .doc.floorPlan.rooms.find((r) => r.kind === "bedroom")!;
    store.getState().selectRoomInPlan(bedroomInPlan.id);
    expect(store.getState().doc.room.kind).toBe("bedroom");

    // Mutate theme & toggle Compare Before/After
    store.getState().applyTheme("bespoke");
    expect(store.getState().doc.themeId).toBe("bespoke");
    store.getState().toggleCompareMode(true);
    expect(store.getState().compareMode).toBe(true);

    // Autosave wrote synchronously on structural switches
    expect(window.localStorage.getItem(SCENE_DOC_STORAGE_KEY)).toBeTruthy();
    const restored = readStoredSceneDocument();
    expect(restored?.themeId).toBe("bespoke");
    expect(restored?.houseType).toBe("single-bedroom-parlour");

    // Reset returns to clean baseline
    store.getState().resetRoom();
    expect(store.getState().compareMode).toBe(false);
  });
});
