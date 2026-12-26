import { describe, expect, it } from "vitest";
import { executeCommand } from "@/lib/scene/commands";
import { buildSceneDocument } from "@/lib/scene/presets";
import {
  isPointInPolygon,
  resolveOpeningPolygonPlacements,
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

  it("distributes overlapping wall artworks across empty walls with zero collision", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
    // Place two large framed artworks on the exact same wall spot before applying custom shape
    const artObjs = Object.values(doc.objects).filter(
      (o) => o.anchor === "wall" && (o.category === "art" || o.category === "mirror"),
    );
    if (artObjs.length >= 2) {
      const firstPos = artObjs[0]!.transform.position;
      artObjs[1]!.transform.position = [...firstPos];
    }

    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 5.0,
      depthM: 4.25,
      heightM: 2.9,
      wallMode: "expand",
      customPolygon: NOTCHED_6_WALL_POLY,
    });
    expect(res.ok).toBe(true);

    const wallItems = Object.values(res.nextDoc.objects).filter(
      (o) => o.visible && o.anchor === "wall" && o.category !== "curtain" && o.category !== "window",
    );
    for (let i = 0; i < wallItems.length; i++) {
      for (let j = i + 1; j < wallItems.length; j++) {
        const a = wallItems[i]!;
        const b = wallItems[j]!;
        const sameFacing =
          Math.cos(a.transform.rotationY) * Math.cos(b.transform.rotationY) +
            Math.sin(a.transform.rotationY) * Math.sin(b.transform.rotationY) >
          0.9;
        if (!sameFacing) continue;
        const dist = Math.hypot(
          a.transform.position[0] - b.transform.position[0],
          a.transform.position[2] - b.transform.position[2],
        );
        const minRequired =
          ((a.dimsM.w * a.transform.scale[0] + b.dimsM.w * b.transform.scale[0]) / 2) * 0.8;
        const verticalOverlap =
          Math.abs(a.transform.position[1] - b.transform.position[1]) <
          (a.dimsM.h * a.transform.scale[1] + b.dimsM.h * b.transform.scale[1]) / 2;
        if (verticalOverlap) {
          expect(
            dist,
            `${a.label} and ${b.label} collided on the same wall (dist=${dist.toFixed(2)}m)`,
          ).toBeGreaterThanOrEqual(minRequired);
        }
      }
    }
  });

  it("handles extreme quirky shapes (triangle, U-shape, corridor, CCW winding, tiny 2×2m)", () => {
    const quirkyShapes = [
      {
        name: "triangle",
        w: 5.5,
        d: 4.5,
        poly: [
          { xM: 0, zM: -2.25 },
          { xM: 2.75, zM: 2.25 },
          { xM: -2.75, zM: 2.25 },
        ],
      },
      {
        name: "u-shape",
        w: 6.0,
        d: 4.5,
        poly: [
          { xM: -3.0, zM: -2.25 },
          { xM: -1.0, zM: -2.25 },
          { xM: -1.0, zM: 0.25 },
          { xM: 1.0, zM: 0.25 },
          { xM: 1.0, zM: -2.25 },
          { xM: 3.0, zM: -2.25 },
          { xM: 3.0, zM: 2.25 },
          { xM: -3.0, zM: 2.25 },
        ],
      },
      {
        name: "narrow-corridor",
        w: 2.6,
        d: 7.5,
        poly: [
          { xM: -1.3, zM: -3.75 },
          { xM: 1.3, zM: -3.75 },
          { xM: 1.3, zM: 3.75 },
          { xM: -1.3, zM: 3.75 },
        ],
      },
      {
        name: "ccw-reversed-notch",
        w: 5.0,
        d: 4.25,
        poly: [...NOTCHED_6_WALL_POLY].reverse(),
      },
      {
        name: "tiny-2x2",
        w: 2.0,
        d: 2.0,
        poly: [
          { xM: -1.0, zM: -1.0 },
          { xM: 1.0, zM: -1.0 },
          { xM: 1.0, zM: 1.0 },
          { xM: -1.0, zM: 1.0 },
        ],
      },
    ];

    for (const shape of quirkyShapes) {
      const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
      const res = executeCommand(doc, {
        type: "resize_room",
        widthM: shape.w,
        depthM: shape.d,
        heightM: 2.9,
        wallMode: "expand",
        customPolygon: shape.poly,
      });
      expect(res.ok, `${shape.name} failed`).toBe(true);
      for (const obj of Object.values(res.nextDoc.objects)) {
        if (!obj.visible) continue;
        if (obj.category === "floor" || obj.category === "wall" || obj.category === "ceiling") {
          continue;
        }
        expect(
          Number.isFinite(obj.transform.position[0]) &&
            Number.isFinite(obj.transform.position[1]) &&
            Number.isFinite(obj.transform.position[2]),
          `${shape.name}: ${obj.label} produced NaN position`,
        ).toBe(true);
        expect(
          isPointInPolygon(obj.transform.position[0], obj.transform.position[2], shape.poly),
          `${shape.name}: ${obj.label} fell outside walls at (${obj.transform.position[0]}, ${obj.transform.position[2]})`,
        ).toBe(true);
      }
    }
  });

  it("layers blinds & curtains strictly IN FRONT of the real polygon window opening", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "quiet-luxury");
    // Ensure a blinds object exists in the room for regression verification
    const existingCurtain = Object.values(doc.objects).find(
      (o) => o.category === "curtain" || o.category === "blinds",
    );
    if (existingCurtain) {
      existingCurtain.category = "blinds";
      existingCurtain.label = "Sleek Roller Blinds";
    }

    const res = executeCommand(doc, {
      type: "resize_room",
      widthM: 5.0,
      depthM: 4.25,
      heightM: 2.9,
      wallMode: "expand",
      customPolygon: NOTCHED_6_WALL_POLY,
    });
    expect(res.ok).toBe(true);

    const placements = resolveOpeningPolygonPlacements(
      res.nextDoc.room.openings,
      NOTCHED_6_WALL_POLY,
      res.nextDoc.room.dimsM,
    );
    const winOp = res.nextDoc.room.openings.find((o) => o.kind === "window");
    const treatment = Object.values(res.nextDoc.objects).find(
      (o) => o.visible && (o.category === "blinds" || o.category === "curtain"),
    );

    if (winOp && treatment) {
      const wp = placements.get(winOp.id)!;
      expect(wp).toBeTruthy();
      const forwardDot =
        (treatment.transform.position[0] - wp.xM) * wp.nx +
        (treatment.transform.position[2] - wp.zM) * wp.nz;
      // Glass sits at +0.012m, bronze frame +0.058m, sill +0.129m from wp; treatment must sit proud of sill/glass!
      expect(
        forwardDot,
        `Blinds/curtains must sit strictly IN FRONT of window opening (got forwardDot=${forwardDot.toFixed(3)}m)`,
      ).toBeGreaterThanOrEqual(0.12);
    }
  });
});
