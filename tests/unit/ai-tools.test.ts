import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/ai/design/route";
import { AiDesignRequestSchema, MAX_AI_MESSAGES } from "@/lib/ai/schema";
import {
  buildSceneSummary,
  mapAiToolCallToAction,
  resolveNamedPlacement,
  searchCatalogForAi,
} from "@/lib/ai/tool-mapper";
import { SCENE_CATALOG } from "@/lib/scene/catalog";
import { executeCommand } from "@/lib/scene/commands";
import { buildSceneDocument } from "@/lib/scene/presets";

const baseDoc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
const sampleObject = Object.values(baseDoc.objects)[0]!;
const sofaObject =
  Object.values(baseDoc.objects).find((o) => o.category === "sofa") ?? sampleObject;
const sampleChandelier =
  SCENE_CATALOG.find((c) => c.category === "chandelier") ?? SCENE_CATALOG[0]!;
const sampleSofa =
  SCENE_CATALOG.find((c) => c.category === "sofa" && c.id !== sofaObject.catalogId) ??
  SCENE_CATALOG.find((c) => c.category === "sofa")!;

describe("AI Design Assistant schemas & request validation", () => {
  it("accepts a valid chat request with scene summary", () => {
    const res = AiDesignRequestSchema.safeParse({
      messages: [{ role: "user", parts: [{ type: "text", text: "Make it warmer" }] }],
      sceneSummary: buildSceneSummary(baseDoc, sofaObject.id),
    });
    expect(res.success).toBe(true);
  });

  it("rejects empty messages array", () => {
    const res = AiDesignRequestSchema.safeParse({
      messages: [],
      sceneSummary: buildSceneSummary(baseDoc, null),
    });
    expect(res.success).toBe(false);
  });

  it("rejects messages exceeding MAX_AI_MESSAGES cap", () => {
    const messages = Array.from({ length: MAX_AI_MESSAGES + 1 }, () => ({
      role: "user",
      content: "hi",
    }));
    const res = AiDesignRequestSchema.safeParse({
      messages,
      sceneSummary: buildSceneSummary(baseDoc, null),
    });
    expect(res.success).toBe(false);
  });

  it("rejects invalid sceneSummary room dimensions", () => {
    const summary = buildSceneSummary(baseDoc, null);
    const res = AiDesignRequestSchema.safeParse({
      messages: [{ role: "user", content: "resize" }],
      sceneSummary: { ...summary, roomDimsM: { widthM: 99, depthM: 4, heightM: 3 } },
    });
    expect(res.success).toBe(false);
  });

  it("rejects unknown houseType in sceneSummary", () => {
    const summary = buildSceneSummary(baseDoc, null);
    const res = AiDesignRequestSchema.safeParse({
      messages: [{ role: "user", content: "hi" }],
      sceneSummary: { ...summary, houseType: "mansion-100" },
    });
    expect(res.success).toBe(false);
  });

  it("rejects messages with invalid role", () => {
    const res = AiDesignRequestSchema.safeParse({
      messages: [{ role: "hacker", content: "drop table" }],
      sceneSummary: buildSceneSummary(baseDoc, null),
    });
    expect(res.success).toBe(false);
  });
});

describe("AI catalogue search & named placement helpers", () => {
  it("finds sofas using natural synonym 'couch'", () => {
    const hits = searchCatalogForAi("velvet couch");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((h) => h.category === "sofa")).toBe(true);
  });

  it("finds chandeliers and returns valid part metadata", () => {
    const hits = searchCatalogForAi("brass chandelier", "chandelier", 4);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.length).toBeLessThanOrEqual(4);
    expect(hits[0]!.parts.length).toBeGreaterThan(0);
  });

  it("resolves named placements inside room bounds", () => {
    const pos = resolveNamedPlacement("back_left_corner", baseDoc, "floor", {
      w: 0.8,
      d: 0.8,
      h: 0.9,
    });
    expect(pos[0]).toBeLessThan(0);
    expect(pos[2]).toBeLessThan(0);
    expect(pos[1]).toBe(0);
  });

  it("resolves window_wall placement along the room window wall", () => {
    const pos = resolveNamedPlacement("window_wall", baseDoc, "floor", {
      w: 0.9,
      d: 0.8,
      h: 0.85,
    });
    expect(Math.abs(pos[0]) <= baseDoc.room.dimsM.widthM / 2).toBe(true);
    expect(Math.abs(pos[2]) <= baseDoc.room.dimsM.depthM / 2).toBe(true);
  });
});

describe("AI tool-to-SceneCommand mapper", () => {
  it("maps add_object with optional colour & placement", () => {
    const res = mapAiToolCallToAction(
      "add_object",
      { catalogId: sampleChandelier.id, placement: "center", color: "#C89B54" },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]?.type).toBe("add_object");
    expect(res.commands[1]?.type).toBe("set_part_color");
    expect(res.summary).toContain(sampleChandelier.name);
  });

  it("rejects add_object with unknown catalog id", () => {
    const res = mapAiToolCallToAction(
      "add_object",
      { catalogId: "nonexistent_cat_999" },
      baseDoc,
    );
    expect(res.ok).toBe(false);
  });

  it("rejects add_object with invalid hex colour", () => {
    const res = mapAiToolCallToAction(
      "add_object",
      { catalogId: sampleChandelier.id, color: "not-a-hex" },
      baseDoc,
    );
    expect(res.ok).toBe(false);
  });

  it("maps remove_object for an existing object", () => {
    const res = mapAiToolCallToAction("remove_object", { objectId: sofaObject.id }, baseDoc);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands).toEqual([{ type: "remove_object", objectId: sofaObject.id }]);
  });

  it("rejects remove_object for unknown object id", () => {
    const res = mapAiToolCallToAction("remove_object", { objectId: "missing_id" }, baseDoc);
    expect(res.ok).toBe(false);
  });

  it("maps replace_object with optional material and colour", () => {
    const res = mapAiToolCallToAction(
      "replace_object",
      {
        objectId: sofaObject.id,
        newCatalogId: sampleSofa.id,
        materialIdOrFamily: "velvet",
        color: "#1E4D3B",
      },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands.map((c) => c.type)).toEqual(["replace_object", "set_part_material"]);
  });

  it("rejects replace_object with unknown catalog id", () => {
    const res = mapAiToolCallToAction(
      "replace_object",
      { objectId: sofaObject.id, newCatalogId: "fake_sofa_123" },
      baseDoc,
    );
    expect(res.ok).toBe(false);
  });

  it("maps move_object with relative delta", () => {
    const res = mapAiToolCallToAction(
      "move_object",
      { objectId: sofaObject.id, delta: [0.25, 0, -0.1] },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]).toMatchObject({
      type: "move_object",
      objectId: sofaObject.id,
      delta: [0.25, 0, -0.1],
    });
  });

  it("maps move_object with named placement", () => {
    const res = mapAiToolCallToAction(
      "move_object",
      { objectId: sofaObject.id, placement: "north_wall" },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]?.type).toBe("move_object");
  });

  it("rejects move_object with neither delta, position, nor placement", () => {
    const res = mapAiToolCallToAction("move_object", { objectId: sofaObject.id }, baseDoc);
    expect(res.ok).toBe(false);
  });

  it("maps rotate_object in degrees to radians", () => {
    const res = mapAiToolCallToAction(
      "rotate_object",
      { objectId: sofaObject.id, deltaDeg: 90 },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]).toMatchObject({
      type: "rotate_object",
      objectId: sofaObject.id,
      deltaRad: Math.PI / 2,
    });
  });

  it("maps resize_object scalePercent to scaleMultiplier", () => {
    const res = mapAiToolCallToAction(
      "resize_object",
      { objectId: sofaObject.id, scalePercent: 90 },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]).toMatchObject({
      type: "resize_object",
      scaleMultiplier: [0.9, 0.9, 0.9],
    });
  });

  it("maps set_part_color defaulting to primary part when partId is omitted", () => {
    const res = mapAiToolCallToAction(
      "set_part_color",
      { objectId: sofaObject.id, color: "#2F4F3E", colorName: "Forest Green" },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]?.type).toBe("set_part_color");
    expect(res.summary).toContain("Forest Green");
  });

  it("rejects set_part_color with malformed hex", () => {
    const res = mapAiToolCallToAction(
      "set_part_color",
      { objectId: sofaObject.id, color: "emerald" },
      baseDoc,
    );
    expect(res.ok).toBe(false);
  });

  it("maps set_part_material", () => {
    const res = mapAiToolCallToAction(
      "set_part_material",
      { objectId: sofaObject.id, materialIdOrFamily: "boucle", tint: "#EDE5D8" },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]?.type).toBe("set_part_material");
  });

  it("maps set_surface_material for feature_wall with custom tint", () => {
    const res = mapAiToolCallToAction(
      "set_surface_material",
      { surfaceId: "feature_wall", color: "#1C4D52", colorName: "Deep Teal" },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]).toMatchObject({
      type: "set_surface_material",
      surfaceId: "feature_wall",
      tint: "#1C4D52",
    });
    expect(res.summary).toContain("Deep Teal");
  });

  it("maps apply_theme for valid Auréve themes and rejects unknown themes", () => {
    const good = mapAiToolCallToAction("apply_theme", { themeId: "japandi" }, baseDoc);
    expect(good.ok).toBe(true);
    if (good.ok) {
      expect(good.storeAction).toEqual({ type: "apply_theme", value: "japandi" });
    }

    const bad = mapAiToolCallToAction("apply_theme", { themeId: "cyberpunk-99" }, baseDoc);
    expect(bad.ok).toBe(false);
  });

  it("maps set_lighting and rejects invalid lighting presets", () => {
    const good = mapAiToolCallToAction("set_lighting", { preset: "evening" }, baseDoc);
    expect(good.ok).toBe(true);
    const bad = mapAiToolCallToAction("set_lighting", { preset: "neon-rave" }, baseDoc);
    expect(bad.ok).toBe(false);
  });

  it("maps set_viewpoint for valid viewpoints and rejects unknown viewpoints", () => {
    const good = mapAiToolCallToAction("set_viewpoint", { viewpointId: "entry" }, baseDoc);
    expect(good.ok).toBe(true);
    const bad = mapAiToolCallToAction("set_viewpoint", { viewpointId: "rooftop" }, baseDoc);
    expect(bad.ok).toBe(false);
  });

  it("maps toggle_moving_part", () => {
    const res = mapAiToolCallToAction(
      "toggle_moving_part",
      { objectId: sampleObject.id, partKind: "drawer", value: true },
      baseDoc,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.commands[0]).toMatchObject({
      type: "toggle_moving_part",
      objectId: sampleObject.id,
      partKind: "drawer",
      value: true,
    });
  });

  it("rejects unknown tool names", () => {
    const res = mapAiToolCallToAction("hack_room", {}, baseDoc);
    expect(res.ok).toBe(false);
  });
});

describe("POST /api/ai/design route handler", () => {
  const envBackup: Record<string, string | undefined> = {};
  const keys = [
    "AI_PROVIDER",
    "AI_MODEL",
    "GOOGLE_GENERATIVE_AI_API_KEY",
    "OPENAI_API_KEY",
    "ANTHROPIC_API_KEY",
  ];

  beforeEach(() => {
    for (const k of keys) {
      envBackup[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    for (const k of keys) {
      if (envBackup[k] === undefined) delete process.env[k];
      else process.env[k] = envBackup[k];
    }
  });

  it("returns 503 ai_not_configured when no provider API key is configured", async () => {
    const req = new Request("http://localhost:3010/api/ai/design", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.10" },
      body: JSON.stringify({
        messages: [{ role: "user", parts: [{ type: "text", text: "Make it cosy" }] }],
        sceneSummary: buildSceneSummary(baseDoc, null),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
    const data = (await res.json()) as { error?: string };
    expect(data.error).toBe("ai_not_configured");
  });

  it("returns 400 when request body fails Zod validation", async () => {
    const req = new Request("http://localhost:3010/api/ai/design", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.11" },
      body: JSON.stringify({ messages: [] }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 400 when payload exceeds byte cap", async () => {
    const hugeText = "a".repeat(70_000);
    const req = new Request("http://localhost:3010/api/ai/design", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.12" },
      body: JSON.stringify({
        messages: [{ role: "user", content: hugeText }],
        sceneSummary: buildSceneSummary(baseDoc, null),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

describe("AI workspace spatial awareness & collision-free composition", () => {
  it("exposes object dimsM, rotationDeg, and room openings in buildSceneSummary", () => {
    const summary = buildSceneSummary(baseDoc, sofaObject.id);
    expect(summary.openings && summary.openings.length).toBeGreaterThan(0);
    const sofaSummary = summary.objects.find((o) => o.id === sofaObject.id);
    expect(sofaSummary?.dimsM?.w).toBeGreaterThan(0);
    expect(sofaSummary?.dimsM?.d).toBeGreaterThan(0);
    expect(typeof sofaSummary?.rotationDeg).toBe("number");
  });

  it("maps explicit rotationDeg and inward corner yaw on add_object", () => {
    const chair = SCENE_CATALOG.find((c) => c.category === "chair")!;
    const explicit = mapAiToolCallToAction(
      "add_object",
      { catalogId: chair.id, position: [1.5, 0, -1.1], rotationDeg: -45 },
      baseDoc,
    );
    expect(explicit.ok).toBe(true);
    if (explicit.ok) {
      const cmd = explicit.commands[0];
      expect(cmd?.type).toBe("add_object");
      if (cmd?.type === "add_object") {
        expect(cmd.rotationY).toBeCloseTo(-Math.PI / 4, 4);
      }
    }

    const corner = mapAiToolCallToAction(
      "add_object",
      { catalogId: chair.id, placement: "back_right_corner" },
      baseDoc,
    );
    expect(corner.ok).toBe(true);
    if (corner.ok && corner.commands[0]?.type === "add_object") {
      expect(corner.commands[0].rotationY).toBeCloseTo(-Math.PI / 4, 4);
    }
  });

  it("separates floor items added to the exact same position so they never intersect", () => {
    const lamp = SCENE_CATALOG.find((c) => c.id === "floor_lamp_alabaster_column") ??
      SCENE_CATALOG.find((c) => c.category === "floor-lamp")!;
    const pouf = SCENE_CATALOG.find((c) => c.category === "footrest")!;
    const targetPos: [number, number, number] = [2.1, 0, 0.2];

    const r1 = executeCommand(baseDoc, {
      type: "add_object",
      catalogId: lamp.id,
      objectId: "test_lamp_1",
      position: targetPos,
    });
    expect(r1.ok).toBe(true);

    const r2 = executeCommand(r1.nextDoc, {
      type: "add_object",
      catalogId: pouf.id,
      objectId: "test_pouf_1",
      position: targetPos,
    });
    expect(r2.ok).toBe(true);

    const placedLamp = r2.nextDoc.objects["test_lamp_1"]!;
    const placedPouf = r2.nextDoc.objects["test_pouf_1"]!;
    const dist = Math.hypot(
      placedLamp.transform.position[0] - placedPouf.transform.position[0],
      placedLamp.transform.position[2] - placedPouf.transform.position[2],
    );
    expect(dist).toBeGreaterThanOrEqual(0.45);
  });
});
