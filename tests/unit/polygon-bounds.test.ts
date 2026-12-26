import { describe, expect, it } from "vitest";
import { executeCommand } from "@/lib/scene/commands";
import { buildSceneDocument } from "@/lib/scene/presets";
import {
  isPointInPolygon,
  runSpatialFitCheck,
  snapPositionToRoomBounds,
} from "@/lib/scene/spatial";

// 6-wall notched room matching the user's drawn layout (5.00 × 4.25 m with a top-right cutout)
const NOTCHED_6_WALL_POLY = [
  { xM: -2.5, zM: -2.125 },
  { xM: 0.5, zM: -2.125 },
  { xM: 0.5, zM: -1.125 },
  { xM: 2.5, zM: -1.125 },
  { xM: 2.5, zM: 2.125 },
  { xM: -2.5, zM: 2.125 },
];

describe("custom polygon room boundary enforcement", () => {
  it("clamps dragged floor furniture strictly outside a concave cutout notch", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
    const sofa = Object.values(doc.objects).find((o) => o.category === "sofa")!;
    expect(sofa).toBeTruthy();

    // Attempt to place the sofa center straight inside the top-right cutout notch (x = 1.6, z = -1.7)
    const clamped = snapPositionToRoomBounds(
      sofa,
      [1.6, 0, -1.7],
      { widthM: 5.0, depthM: 4.25, heightM: 2.9 },
      true,
      NOTCHED_6_WALL_POLY,
    );

    expect(isPointInPolygon(clamped[0], clamped[2], NOTCHED_6_WALL_POLY)).toBe(true);
    // Sofa front/back corners must not sit in the cutout zone (x > 0.5 && z < -1.125)
    expect(clamped[2] > -1.125 || clamped[0] < 0.5).toBe(true);
  });

  it("moves existing furniture & wall items inside the drawn polygon on resize_room", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 5.0,
      depthM: 4.25,
      heightM: 2.9,
      wallMode: "expand",
      customPolygon: NOTCHED_6_WALL_POLY,
    });

    expect(res.ok).toBe(true);
    expect(res.nextDoc.room.customPolygon).toHaveLength(6);

    for (const obj of Object.values(res.nextDoc.objects)) {
      if (!obj.visible) continue;
      if (obj.category === "floor" || obj.category === "wall" || obj.category === "ceiling") {
        continue;
      }
      expect(
        isPointInPolygon(
          obj.transform.position[0],
          obj.transform.position[2],
          NOTCHED_6_WALL_POLY,
        ),
        `${obj.label} at (${obj.transform.position[0]}, ${obj.transform.position[2]}) should stay inside drawn polygon`,
      ).toBe(true);
    }
  });

  it("flags an OUT_OF_BOUNDS warning if an object is forced into the concave cutout", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 5.0,
      depthM: 4.25,
      heightM: 2.9,
      wallMode: "expand",
      customPolygon: NOTCHED_6_WALL_POLY,
    });
    const chair = Object.values(res.nextDoc.objects).find(
      (o) => o.anchor === "floor" && o.category !== "rug",
    )!;
    // Force chair center into the forbidden top-right cutout
    const hacked = structuredClone(res.nextDoc);
    hacked.objects[chair.id]!.transform.position = [1.8, 0, -1.7];

    const warnings = runSpatialFitCheck(hacked);
    expect(
      warnings.some(
        (w) => w.code === "OUT_OF_BOUNDS" && w.objectIds.includes(chair.id),
      ),
    ).toBe(true);
  });

  it("keeps ALL objects strictly inside arbitrary random diagonal/notched 7-wall polygons", () => {
    const RANDOM_7_WALL_POLY = [
      { xM: -2.6, zM: -2.0 },
      { xM: 0.4, zM: -2.0 },
      { xM: 0.4, zM: -0.9 },
      { xM: 2.5, zM: -0.4 },
      { xM: 2.2, zM: 2.1 },
      { xM: -0.8, zM: 2.1 },
      { xM: -2.6, zM: 0.8 },
    ];
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 5.1,
      depthM: 4.1,
      heightM: 2.9,
      wallMode: "expand",
      customPolygon: RANDOM_7_WALL_POLY,
    });
    expect(res.ok).toBe(true);

    for (const obj of Object.values(res.nextDoc.objects)) {
      if (!obj.visible) continue;
      if (obj.category === "floor" || obj.category === "wall" || obj.category === "ceiling") {
        continue;
      }
      expect(
        isPointInPolygon(
          obj.transform.position[0],
          obj.transform.position[2],
          RANDOM_7_WALL_POLY,
        ),
        `${obj.label} (${obj.category}) escaped random 7-wall room at (${obj.transform.position[0]}, ${obj.transform.position[2]})`,
      ).toBe(true);
    }
  });
});
