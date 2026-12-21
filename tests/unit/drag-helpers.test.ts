import { describe, expect, it } from "vitest";
import {
  computeDragPlacement,
  formatWallDistanceLabel,
  getWallFaceOutRotation,
  resolveDragReleaseTransform,
  snapRotationRad,
} from "@/lib/scene/drag-helpers";
import type { SceneObject } from "@/lib/scene/schema";

const ROOM_DIMS = { widthM: 5.0, depthM: 4.0, heightM: 2.9 };

function makeObj(overrides: Partial<SceneObject> = {}): SceneObject {
  return {
    id: "obj_sofa",
    catalogId: "cat_sofa_modular",
    label: "Velvet Sofa",
    category: "sofa",
    anchor: "floor",
    reversibility: "removable",
    visible: true,
    dimsM: { w: 2.0, d: 0.9, h: 0.82 },
    transform: {
      position: [0, 0, 0],
      rotationY: 0,
      scale: [1, 1, 1],
    },
    parts: {},
    ...overrides,
  };
}

describe("3D drag & snapping helpers", () => {
  it("snaps floor objects to 5 cm grid when freeMove is false", () => {
    const obj = makeObj();
    const res = computeDragPlacement({
      obj,
      rawPos: [0.327, 0, 0.214],
      roomDims: ROOM_DIMS,
      otherObjects: [],
      freeMove: false,
    });
    expect(res.position[0]).toBe(0.35);
    expect(res.position[2]).toBe(0.2);
    expect(res.position[1]).toBe(0);
    expect(res.isValid).toBe(true);
  });

  it("allows free movement off the 5 cm grid when Alt/freeMove is true", () => {
    const obj = makeObj();
    const res = computeDragPlacement({
      obj,
      rawPos: [0.327, 0, 0.214],
      roomDims: ROOM_DIMS,
      otherObjects: [],
      freeMove: true,
    });
    expect(res.position[0]).toBe(0.327);
    expect(res.position[2]).toBe(0.214);
  });

  it("snaps floor object flush to north wall when within 12 cm", () => {
    const obj = makeObj();
    // minZ = -2.0 + 0.45 + 0.03 = -1.52
    const res = computeDragPlacement({
      obj,
      rawPos: [0, 0, -1.44],
      roomDims: ROOM_DIMS,
      otherObjects: [],
      freeMove: false,
    });
    expect(res.snappedWall).toBe("north");
    expect(res.position[2]).toBeCloseTo(-1.52, 2);
    expect(res.wallDistanceLabel).toBe("Flush with wall");
  });

  it("marks position invalid when colliding with another solid floor piece", () => {
    const sofa = makeObj({ id: "sofa_1", transform: { position: [0, 0, 0], rotationY: 0, scale: [1, 1, 1] } });
    const table = makeObj({
      id: "table_1",
      label: "Coffee Table",
      category: "coffee-table",
      dimsM: { w: 1.0, d: 0.6, h: 0.4 },
      transform: { position: [0.2, 0, 0.1], rotationY: 0, scale: [1, 1, 1] },
    });

    const res = computeDragPlacement({
      obj: sofa,
      rawPos: [0.1, 0, 0.1],
      roomDims: ROOM_DIMS,
      otherObjects: [sofa, table],
    });
    expect(res.isValid).toBe(false);
  });

  it("allows placing furniture over a rug without collision", () => {
    const sofa = makeObj({ id: "sofa_1" });
    const rug = makeObj({
      id: "rug_1",
      category: "rug",
      dimsM: { w: 3.0, d: 2.0, h: 0.02 },
      transform: { position: [0, 0.01, 0], rotationY: 0, scale: [1, 1, 1] },
    });

    const res = computeDragPlacement({
      obj: sofa,
      rawPos: [0, 0, 0],
      roomDims: ROOM_DIMS,
      otherObjects: [sofa, rug],
    });
    expect(res.isValid).toBe(true);
  });

  it("marks position invalid when dragged well outside room bounds", () => {
    const sofa = makeObj();
    const res = computeDragPlacement({
      obj: sofa,
      rawPos: [4.2, 0, 0],
      roomDims: ROOM_DIMS,
      otherObjects: [],
    });
    expect(res.isValid).toBe(false);
  });

  it("snaps wall artwork flush to east wall and faces it into the room", () => {
    const art = makeObj({
      id: "art_1",
      category: "artwork",
      anchor: "wall",
      dimsM: { w: 1.2, d: 0.06, h: 0.9 },
      transform: { position: [0, 1.5, -1.9], rotationY: 0, scale: [1, 1, 1] },
    });

    const res = computeDragPlacement({
      obj: art,
      rawPos: [2.4, 1.6, 0.2],
      roomDims: ROOM_DIMS,
      otherObjects: [],
    });
    expect(res.snappedWall).toBe("east");
    expect(res.rotationY).toBeCloseTo(getWallFaceOutRotation("east"), 3);
    expect(res.position[0]).toBeCloseTo(2.455, 2);
    expect(res.isValid).toBe(true);
  });

  it("keeps ceiling fixtures at ceiling height", () => {
    const chandelier = makeObj({
      id: "chan_1",
      category: "chandelier",
      anchor: "ceiling",
      dimsM: { w: 0.9, d: 0.9, h: 0.7 },
      transform: { position: [0, 2.9, 0], rotationY: 0, scale: [1, 1, 1] },
    });

    const res = computeDragPlacement({
      obj: chandelier,
      rawPos: [0.42, 1.0, -0.31],
      roomDims: ROOM_DIMS,
      otherObjects: [],
    });
    expect(res.position[1]).toBe(2.9);
    expect(res.position[0]).toBe(0.4);
    expect(res.position[2]).toBe(-0.3);
  });

  it("snaps rotation to 15° steps unless freeRotate is true", () => {
    const deg22 = (22 * Math.PI) / 180;
    const snapped = snapRotationRad(deg22, false);
    expect((snapped * 180) / Math.PI).toBeCloseTo(15, 0);

    const free = snapRotationRad(deg22, true);
    expect((free * 180) / Math.PI).toBeCloseTo(22, 0);
  });

  it("snaps back to last valid transform on invalid release", () => {
    const res = resolveDragReleaseTransform({
      currentPos: [1.5, 0, 1.2],
      currentRotY: 0.5,
      lastValidPos: [0.2, 0, -0.4],
      lastValidRotY: 0,
      isValid: false,
    });
    expect(res.snappedBack).toBe(true);
    expect(res.position).toEqual([0.2, 0, -0.4]);
    expect(res.rotationY).toBe(0);
  });

  it("formats human-friendly wall distance labels", () => {
    expect(formatWallDistanceLabel(0.02, null)).toBe("Flush with wall");
    expect(formatWallDistanceLabel(0.45, null)).toBe("45 cm from wall");
    expect(formatWallDistanceLabel(1.24, null)).toBe("1.2 m from wall");
  });
});
