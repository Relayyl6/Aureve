import { describe, expect, it } from "vitest";
import { executeCommand } from "@/lib/scene/commands";
import { buildSceneDocument } from "@/lib/scene/presets";
import { createSceneStore } from "@/lib/scene/store";

describe("Coupled floor plan wall propagation & custom room dimensions", () => {
  it("shifts east-attached Primary Bedroom when Living Room widens in Sync Attached (expand) mode", () => {
    const doc = buildSceneDocument("1-bedroom-flat", "living", "luxury", "fp_1bed_standard");
    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 6.0,
      wallMode: "expand",
    });

    expect(res.ok).toBe(true);
    const living = res.nextDoc.floorPlan.rooms.find((r) => r.id === "living-01")!;
    const bedroom = res.nextDoc.floorPlan.rooms.find((r) => r.id === "bedroom-01")!;
    expect(living.widthM).toBe(6.0);
    // Primary Bedroom shifts cleanly east so shared wall is airtight (no overlap!)
    expect(bedroom.xM).toBe(6.0);
  });

  it("widens aligned attached Dining Nook when Primary Bedroom widens in Sync Attached mode", () => {
    const store = createSceneStore({
      initialDoc: buildSceneDocument("1-bedroom-flat", "living", "luxury", "fp_1bed_standard"),
      persist: false,
    });
    store.getState().selectRoomInPlan("bedroom-01");
    const beforeDining = store.getState().doc.floorPlan.rooms.find((r) => r.id === "dining-01")!;
    expect(beforeDining.widthM).toBe(5.8);

    const res = store.getState().dispatch({
      type: "resize_room",
      widthM: 5.2,
      wallMode: "expand",
    });
    expect(res.ok).toBe(true);

    const bedroom = store.getState().doc.floorPlan.rooms.find((r) => r.id === "bedroom-01")!;
    const dining = store.getState().doc.floorPlan.rooms.find((r) => r.id === "dining-01")!;
    expect(bedroom.widthM).toBe(5.2);
    // Dining Nook beneath shares the east wall -> grows by +0.8 m to stay flush
    expect(dining.widthM).toBe(6.6);
    expect(bedroom.xM + bedroom.widthM).toBeCloseTo(dining.xM + dining.widthM, 3);
  });

  it("deepens adjacent Living Room and shifts Kitchen & Dining Nook south when Primary Bedroom deepens", () => {
    const store = createSceneStore({
      initialDoc: buildSceneDocument("1-bedroom-flat", "living", "luxury", "fp_1bed_standard"),
      persist: false,
    });
    store.getState().selectRoomInPlan("bedroom-01");

    const res = store.getState().dispatch({
      type: "resize_room",
      depthM: 4.8,
      wallMode: "expand",
    });
    expect(res.ok).toBe(true);

    const living = store.getState().doc.floorPlan.rooms.find((r) => r.id === "living-01")!;
    const bedroom = store.getState().doc.floorPlan.rooms.find((r) => r.id === "bedroom-01")!;
    const kitchen = store.getState().doc.floorPlan.rooms.find((r) => r.id === "kitchen-01")!;
    const dining = store.getState().doc.floorPlan.rooms.find((r) => r.id === "dining-01")!;

    expect(bedroom.depthM).toBe(4.8);
    expect(living.depthM).toBe(4.8);
    expect(kitchen.zM).toBe(4.8);
    expect(dining.zM).toBe(4.8);
  });

  it("moves shared interior wall between Primary Bedroom and Living Room in Shift Shared Wall (partition) mode", () => {
    const store = createSceneStore({
      initialDoc: buildSceneDocument("1-bedroom-flat", "living", "luxury", "fp_1bed_standard"),
      persist: false,
    });
    store.getState().selectRoomInPlan("bedroom-01");

    const res = store.getState().dispatch({
      type: "resize_room",
      widthM: 5.0,
      wallMode: "partition",
    });
    expect(res.ok).toBe(true);

    const living = store.getState().doc.floorPlan.rooms.find((r) => r.id === "living-01")!;
    const bedroom = store.getState().doc.floorPlan.rooms.find((r) => r.id === "bedroom-01")!;

    // Total top-row width stays 9.8 m; shared partition shifts west by 0.6 m
    expect(bedroom.widthM).toBe(5.0);
    expect(bedroom.xM).toBe(4.8);
    expect(living.widthM).toBe(4.8);
    expect(living.xM + living.widthM).toBeCloseTo(bedroom.xM, 3);

    // Switching back to Living Room carries the coupled 4.8 m width into the 3D scene
    store.getState().selectRoomInPlan("living-01");
    expect(store.getState().doc.room.dimsM.widthM).toBe(4.8);
  });

  it("supports custom exact ceiling heights and syncs them across all rooms on the floor", () => {
    const doc = buildSceneDocument("1-bedroom-flat", "living", "luxury", "fp_1bed_standard");
    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 11.45,
      depthM: 5.35,
      heightM: 3.65,
      wallMode: "expand",
    });

    expect(res.ok).toBe(true);
    expect(res.nextDoc.room.dimsM).toEqual({ widthM: 11.45, depthM: 5.35, heightM: 3.65 });
    for (const r of res.nextDoc.floorPlan.rooms) {
      expect(r.heightM).toBe(3.65);
    }
  });
});
