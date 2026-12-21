import { describe, expect, it } from "vitest";
import { executeCommand, findSupportedChildIds } from "@/lib/scene/commands";
import { buildSceneDocument } from "@/lib/scene/presets";

describe("Universal parent-child tabletop coupling across tables, consoles & countertops", () => {
  it("moves, rotates, resizes, hides, and swaps coffee table together with books resting on top", () => {
    // Anime theme places Art Books & Candle directly on top of Round Oak Coffee Table
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "anime");
    const table = doc.objects.obj_coffee_table!;
    const decor = doc.objects.obj_decor_main!;
    expect(table).toBeDefined();
    expect(decor).toBeDefined();

    // Verify detection
    const children = findSupportedChildIds(doc, table);
    expect(children).toContain(decor.id);

    // 1. Move table by [+0.3, 0, +0.2] -> books MUST follow by exact delta
    const prevDecorPos = [...decor.transform.position];
    const moved = executeCommand(doc, {
      type: "move_object",
      objectId: table.id,
      delta: [0.3, 0, 0.2],
      snap: false,
    });
    expect(moved.ok).toBe(true);
    const movedTable = moved.nextDoc.objects[table.id]!;
    const movedDecor = moved.nextDoc.objects[decor.id]!;
    const dx = movedTable.transform.position[0] - table.transform.position[0];
    const dz = movedTable.transform.position[2] - table.transform.position[2];
    expect(movedDecor.transform.position[0]).toBeCloseTo(prevDecorPos[0]! + dx, 3);
    expect(movedDecor.transform.position[1]).toBeCloseTo(prevDecorPos[1]!, 3);
    expect(movedDecor.transform.position[2]).toBeCloseTo(prevDecorPos[2]! + dz, 3);

    // 2. Offset books 15 cm off-center on the table, then rotate table 90° -> books MUST orbit around table pivot
    const offsetRes = executeCommand(moved.nextDoc, {
      type: "move_object",
      objectId: decor.id,
      delta: [0.15, 0, 0],
      snap: false,
    });
    const beforeRotTable = offsetRes.nextDoc.objects[table.id]!;
    const beforeRotDecor = offsetRes.nextDoc.objects[decor.id]!;
    const rotated = executeCommand(offsetRes.nextDoc, {
      type: "rotate_object",
      objectId: table.id,
      deltaRad: Math.PI / 2,
    });
    expect(rotated.ok).toBe(true);
    const afterRotDecor = rotated.nextDoc.objects[decor.id]!;
    // After +90 deg Y-rotation, local (+0.15, 0) moves to (0, -0.15)
    expect(afterRotDecor.transform.position[0]).toBeCloseTo(beforeRotTable.transform.position[0], 2);
    expect(afterRotDecor.transform.position[2]).toBeCloseTo(beforeRotTable.transform.position[2] - 0.15, 2);
    expect(afterRotDecor.transform.rotationY).toBeCloseTo(beforeRotDecor.transform.rotationY + Math.PI / 2, 3);

    // 3. Resize table taller by +20% -> books MUST rise cleanly to the new tabletop height
    const resized = executeCommand(rotated.nextDoc, {
      type: "resize_object",
      objectId: table.id,
      scaleMultiplier: [1, 1.2, 1],
    });
    const resizedTable = resized.nextDoc.objects[table.id]!;
    const resizedDecor = resized.nextDoc.objects[decor.id]!;
    const expectedTopY = resizedTable.transform.position[1] + resizedTable.dimsM.h * resizedTable.transform.scale[1];
    expect(resizedDecor.transform.position[1]).toBeCloseTo(expectedTopY, 3);

    // 4. Hiding the table hides resting items so books never float in mid-air
    const hidden = executeCommand(resized.nextDoc, {
      type: "toggle_visibility",
      objectId: table.id,
      visible: false,
    });
    expect(hidden.nextDoc.objects[table.id]!.visible).toBe(false);
    expect(hidden.nextDoc.objects[decor.id]!.visible).toBe(false);
  });

  it("couples items resting on kitchen countertops / islands and media consoles", () => {
    const kitchenDoc = buildSceneDocument("1-bedroom-flat", "kitchen", "oak-heritage");
    const island = Object.values(kitchenDoc.objects).find(
      (o) => o.category === "kitchen-island" || o.id.includes("island") || o.id.includes("counter"),
    );
    expect(island).toBeDefined();

    // Place a tabletop appliance/bowl directly on top of the kitchen surface
    const surfaceTopY = island!.transform.position[1] + island!.dimsM.h * island!.transform.scale[1];
    const added = executeCommand(kitchenDoc, {
      type: "add_object",
      catalogId: "itm_decor_vessels",
      objectId: "counter_vessel_1",
      position: [island!.transform.position[0], surfaceTopY, island!.transform.position[2]],
    });
    expect(added.ok).toBe(true);

    // Move the kitchen counter/island -> resting vessel follows by exact delta
    const beforeIsland = added.nextDoc.objects[island!.id]!;
    const beforeVessel = added.nextDoc.objects["counter_vessel_1"]!;
    const moved = executeCommand(added.nextDoc, {
      type: "move_object",
      objectId: island!.id,
      delta: [0.2, 0, -0.15],
      snap: false,
    });
    const movedIsland = moved.nextDoc.objects[island!.id]!;
    const movedVessel = moved.nextDoc.objects["counter_vessel_1"]!;
    const dx = movedIsland.transform.position[0] - beforeIsland.transform.position[0];
    const dz = movedIsland.transform.position[2] - beforeIsland.transform.position[2];
    expect(Math.abs(dx)).toBeGreaterThan(0.05);
    expect(movedVessel.transform.position[0]).toBeCloseTo(beforeVessel.transform.position[0] + dx, 3);
    expect(movedVessel.transform.position[2]).toBeCloseTo(beforeVessel.transform.position[2] + dz, 3);
  });
});
