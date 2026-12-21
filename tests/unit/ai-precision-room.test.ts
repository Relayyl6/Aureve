import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/ai/design/route";
import { validateImageReferenceSrc } from "@/lib/ai/attachments";
import { AiDesignRequestSchema } from "@/lib/ai/schema";
import { buildSceneSummary, mapAiToolCallToAction } from "@/lib/ai/tool-mapper";
import { SCENE_CATALOG } from "@/lib/scene/catalog";
import { executeCommandBatch } from "@/lib/scene/commands";
import { buildSceneDocument } from "@/lib/scene/presets";
import { createSceneStore } from "@/lib/scene/store";

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("Reference image attachment security & validation", () => {
  it("accepts public HTTPS image URLs and safe base64 JPEG/PNG/WebP data URLs", () => {
    expect(validateImageReferenceSrc("https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1080").ok).toBe(true);
    expect(validateImageReferenceSrc(TINY_PNG_DATA_URL).ok).toBe(true);
    expect(validateImageReferenceSrc("data:image/jpeg;base64,/9j/4AAQSkZJRg==").ok).toBe(true);
    expect(validateImageReferenceSrc("data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=").ok).toBe(true);
  });

  it("blocks insecure schemes, SVG data URLs, localhost, and private RFC1918 / metadata IPs", () => {
    const blocked = [
      "http://example.com/room.jpg",
      "javascript:alert(1)",
      "file:///C:/Windows/win.ini",
      "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      "https://localhost/room.png",
      "https://127.0.0.1/room.png",
      "https://192.168.1.20/room.jpg",
      "https://10.0.0.5/room.jpg",
      "https://172.16.0.1/room.jpg",
      "https://169.254.169.254/latest/meta-data/",
      "not-a-url",
      "",
    ];
    for (const url of blocked) {
      expect(validateImageReferenceSrc(url).ok, `Expected blocked: ${url}`).toBe(false);
    }
  });

  it("rejects more than 2 attachments or SSRF URLs in AiDesignRequestSchema", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
    const summary = buildSceneSummary(doc, null);

    const tooMany = AiDesignRequestSchema.safeParse({
      messages: [{ role: "user", content: "Match these" }],
      sceneSummary: summary,
      attachments: [
        { id: "a1", kind: "upload", src: TINY_PNG_DATA_URL, intent: "room_style" },
        { id: "a2", kind: "upload", src: TINY_PNG_DATA_URL, intent: "room_style" },
        { id: "a3", kind: "upload", src: TINY_PNG_DATA_URL, intent: "room_style" },
      ],
    });
    expect(tooMany.success).toBe(false);

    const ssrf = AiDesignRequestSchema.safeParse({
      messages: [{ role: "user", content: "Match this" }],
      sceneSummary: summary,
      attachments: [
        { id: "a1", kind: "url", src: "https://127.0.0.1/internal.png", intent: "room_style" },
      ],
    });
    expect(ssrf.success).toBe(false);
  });
});

describe("Precision room dimension & style generation from reference images", () => {
  it("resizes the room to exact centimetre dimensions, syncs the 2D floor plan, matches finishes, and reflows wall/ceiling/floor pieces", () => {
    const initialDoc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
    const store = createSceneStore({ initialDoc, persist: false });

    const mapped = mapAiToolCallToAction(
      "set_room_dimensions",
      {
        widthM: 6.45,
        depthM: 4.85,
        heightM: 3.15,
        wallColor: "#EFE9DF",
        featureWallMaterialId: "mat_fluted_oak",
        featureWallColor: "#B79468",
        floorMaterialId: "mat_oak_light",
        floorColor: "#C8A984",
        ceilingColor: "#FAF7F2",
        lightingPreset: "daylight",
      },
      store.getState().doc,
    );

    expect(mapped.ok).toBe(true);
    if (!mapped.ok) return;

    const batchRes = store.getState().dispatchBatch(mapped.commands);
    expect(batchRes.ok).toBe(true);

    const updated = store.getState().doc;
    // Exact millimetre/centimetre precision in both 3D room envelope & synced 2D floor plan
    expect(updated.room.dimsM).toEqual({ widthM: 6.45, depthM: 4.85, heightM: 3.15 });
    const planRoom = updated.floorPlan.rooms.find((r) => r.id === updated.room.id);
    expect(planRoom?.widthM).toBe(6.45);
    expect(planRoom?.depthM).toBe(4.85);
    expect(planRoom?.heightM).toBe(3.15);

    // Finishes & lighting matched cleanly
    expect(updated.room.surfaces.wall?.tint).toBe("#EFE9DF");
    expect(updated.room.surfaces.feature_wall?.tint).toBe("#B79468");
    expect(updated.room.surfaces.floor?.tint).toBe("#C8A984");
    expect(updated.lighting.preset).toBe("daylight");

    // Ceiling fixtures sit at the exact new 3.15 m height, wall objects stay flush to new walls
    for (const obj of Object.values(updated.objects)) {
      if (obj.anchor === "ceiling") {
        expect(obj.transform.position[1]).toBe(3.15);
      }
      expect(Math.abs(obj.transform.position[0])).toBeLessThanOrEqual(6.45 / 2);
      expect(Math.abs(obj.transform.position[2])).toBeLessThanOrEqual(4.85 / 2);
    }

    // Single undo reverts exact room dimensions + finishes atomically
    expect(store.getState().undo()).toBe(true);
    expect(store.getState().doc.room.dimsM).toEqual(initialDoc.room.dimsM);
  });

  it("cleanly shrinks room to compact studio proportions (3.35 × 2.95 × 2.65 m) and clamps every object & opening inside", () => {
    const initialDoc = buildSceneDocument("single-bedroom-parlour", "living", "oak-heritage");
    const mapped = mapAiToolCallToAction(
      "set_room_dimensions",
      { widthM: 3.35, depthM: 2.95, heightM: 2.65, lightingPreset: "golden" },
      initialDoc,
    );
    expect(mapped.ok).toBe(true);
    if (!mapped.ok) return;

    const res = executeCommandBatch(initialDoc, mapped.commands);
    expect(res.ok).toBe(true);
    expect(res.nextDoc.room.dimsM).toEqual({ widthM: 3.35, depthM: 2.95, heightM: 2.65 });

    for (const obj of Object.values(res.nextDoc.objects)) {
      expect(Math.abs(obj.transform.position[0])).toBeLessThanOrEqual(3.35 / 2 + 0.01);
      expect(Math.abs(obj.transform.position[2])).toBeLessThanOrEqual(2.95 / 2 + 0.01);
    }
    for (const op of res.nextDoc.room.openings) {
      const span = op.wall === "north" || op.wall === "south" ? 3.35 : 2.95;
      expect(Math.abs(op.offsetM)).toBeLessThanOrEqual(Math.max(0, span / 2 - op.widthM / 2) + 0.01);
    }
  });

  it("rejects out-of-range room dimensions cleanly", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
    expect(
      mapAiToolCallToAction("set_room_dimensions", { widthM: 1.1, depthM: 4, heightM: 2.9 }, doc).ok,
    ).toBe(false);
    expect(
      mapAiToolCallToAction("set_room_dimensions", { widthM: 5, depthM: 4, heightM: 8.5 }, doc).ok,
    ).toBe(false);
  });
});

describe("Swap Type & bespoke multi-part 3D object builder precision", () => {
  it("swaps an existing chair/stool IN PLACE into a custom multi-part 3D piece with exact dimensions and reverts in 1 undo", () => {
    const initialDoc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
    const store = createSceneStore({ initialDoc, persist: false });
    const chair =
      Object.values(initialDoc.objects).find((o) => o.category === "chair") ??
      Object.values(initialDoc.objects)[0]!;
    const origPos = [...chair.transform.position];
    const origRot = chair.transform.rotationY;
    const origCatalogId = chair.catalogId;

    const mapped = mapAiToolCallToAction(
      "build_custom_object",
      {
        mode: "replace",
        targetObjectId: chair.id,
        label: "Sculptural Cognac Saddle Bar Stool",
        category: "chair",
        anchor: "floor",
        dimsM: { w: 0.48, d: 0.48, h: 0.9 },
        sourcePrompt: "Curved cognac saddle leather stool with slim brushed brass legs",
        sizeAssumption: "Standard island counter height 90 cm",
        parts: [
          { id: "seat", label: "Saddle Seat", shape: "rounded-box", position: [0, 0.66, 0], size: [0.46, 0.08, 0.42], color: "#8C4A27", roughness: 0.48, metalness: 0.05 },
          { id: "back", label: "Curved Backrest", shape: "rounded-box", position: [0, 0.8, -0.18], size: [0.44, 0.18, 0.06], color: "#8C4A27", roughness: 0.48, metalness: 0.05 },
          { id: "leg_fl", label: "Front Left Leg", shape: "cylinder", position: [-0.17, 0.33, 0.16], size: [0.025, 0.66, 0.025], color: "#C5A059", roughness: 0.25, metalness: 0.85 },
          { id: "leg_fr", label: "Front Right Leg", shape: "cylinder", position: [0.17, 0.33, 0.16], size: [0.025, 0.66, 0.025], color: "#C5A059", roughness: 0.25, metalness: 0.85 },
          { id: "leg_bl", label: "Back Left Leg", shape: "cylinder", position: [-0.17, 0.33, -0.16], size: [0.025, 0.66, 0.025], color: "#C5A059", roughness: 0.25, metalness: 0.85 },
          { id: "leg_br", label: "Back Right Leg", shape: "cylinder", position: [0.17, 0.33, -0.16], size: [0.025, 0.66, 0.025], color: "#C5A059", roughness: 0.25, metalness: 0.85 },
        ],
      },
      store.getState().doc,
    );

    expect(mapped.ok).toBe(true);
    if (!mapped.ok) return;

    const batchRes = store.getState().dispatchBatch(mapped.commands);
    expect(batchRes.ok).toBe(true);

    const swapped = store.getState().doc.objects[chair.id]!;
    expect(swapped.label).toBe("Sculptural Cognac Saddle Bar Stool");
    expect(swapped.dimsM).toEqual({ w: 0.48, d: 0.48, h: 0.9 });
    expect(swapped.parametricSpec?.parts.length).toBe(6);
    expect(swapped.transform.rotationY).toBe(origRot);
    // Still near its original floor location
    expect(Math.hypot(swapped.transform.position[0] - origPos[0]!, swapped.transform.position[2] - origPos[2]!)).toBeLessThan(0.35);

    // Swapping from custom parametric piece back to a standard catalogue chair clears parametricSpec
    const catChair = SCENE_CATALOG.find((c) => c.category === "chair")!;
    const backRes = store.getState().dispatch({
      type: "replace_object",
      objectId: chair.id,
      newCatalogId: catChair.id,
      preserveMaterials: true,
    });
    expect(backRes.ok).toBe(true);
    expect(store.getState().doc.objects[chair.id]?.parametricSpec).toBeUndefined();

    // Undo twice restores original chair identically
    store.getState().undo();
    expect(store.getState().doc.objects[chair.id]?.parametricSpec?.parts.length).toBe(6);
    store.getState().undo();
    expect(store.getState().doc.objects[chair.id]?.catalogId).toBe(origCatalogId);
    expect(store.getState().doc.objects[chair.id]?.parametricSpec).toBeUndefined();
  });

  it("adds a brand new custom parametric gaming desk with peripherals and rejects missing replace targetObjectId", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "anime");
    const good = mapAiToolCallToAction(
      "build_custom_object",
      {
        mode: "add",
        label: "Minimalist Oak Gaming Desk Setup",
        category: "desk",
        anchor: "floor",
        dimsM: { w: 1.6, d: 0.75, h: 0.76 },
        placement: "window_wall",
        parts: [
          { id: "top", label: "Oak Desk Top", shape: "rounded-box", position: [0, 0.74, 0], size: [1.6, 0.04, 0.75], color: "#A98258", roughness: 0.52, metalness: 0.04 },
          { id: "monitor", label: "Ultrawide Monitor", shape: "box", position: [0, 1.05, -0.22], size: [0.82, 0.36, 0.04], color: "#15171C", roughness: 0.2, metalness: 0.4 },
          { id: "headphones", label: "Headphone Stand", shape: "cylinder", position: [0.58, 0.9, -0.1], size: [0.06, 0.28, 0.06], color: "#2A2C33", roughness: 0.35, metalness: 0.6 },
        ],
      },
      doc,
    );
    expect(good.ok).toBe(true);

    const missingTarget = mapAiToolCallToAction(
      "build_custom_object",
      {
        mode: "replace",
        label: "Broken Replace",
        category: "chair",
        anchor: "floor",
        dimsM: { w: 0.5, d: 0.5, h: 0.8 },
        parts: [{ id: "p1", label: "Body", shape: "box", position: [0, 0.4, 0], size: [0.5, 0.8, 0.5], color: "#333333" }],
      },
      doc,
    );
    expect(missingTarget.ok).toBe(false);
  });
});

describe("POST /api/ai/design with image attachments & Swap Type scope", () => {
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

  it("validates multimodal photo upload + swapTargetObjectId cleanly before returning 503 when unconfigured", async () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
    const firstObj = Object.values(doc.objects)[0]!;

    const req = new Request("http://localhost:3010/api/ai/design", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "10.0.1.1" },
      body: JSON.stringify({
        messages: [{ role: "user", parts: [{ type: "text", text: "Match this reference photo exactly" }] }],
        sceneSummary: buildSceneSummary(doc, firstObj.id),
        swapTargetObjectId: firstObj.id,
        attachments: [
          {
            id: "att_1",
            kind: "upload",
            src: TINY_PNG_DATA_URL,
            intent: "swap_piece",
            label: "reference-chair.png",
          },
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(503);
    const json = (await res.json()) as { error?: string };
    expect(json.error).toBe("ai_not_configured");
  });

  it("rejects SSRF localhost image URL attachment with 400 validation_failed", async () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "sports");
    const req = new Request("http://localhost:3010/api/ai/design", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "10.0.1.2" },
      body: JSON.stringify({
        messages: [{ role: "user", parts: [{ type: "text", text: "Style from link" }] }],
        sceneSummary: buildSceneSummary(doc, null),
        attachments: [
          {
            id: "att_ssrf",
            kind: "url",
            src: "https://127.0.0.1/secret.jpg",
            intent: "room_style",
          },
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});
