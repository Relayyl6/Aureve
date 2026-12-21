import { describe, expect, it } from "vitest";
import {
  buildDeterministicRoomBrief,
  extractRoomBriefInputFromDoc,
} from "@/lib/ai/room-brief";
import { POST as postRoomBrief } from "@/app/api/ai/room-brief/route";
import { buildSceneDocument } from "@/lib/scene/presets";
import { enquirySchema } from "@/lib/validators/enquiry";

describe("Bespoke room brief extraction, deterministic fallback & API route", () => {
  it("extracts factual dimensions, surfaces, and bespoke parametric pieces from a SceneDocument", () => {
    const doc = buildSceneDocument("single-bedroom-parlour", "living", "oak");
    doc.objects["custom_cred_1"] = {
      id: "custom_cred_1",
      catalogId: "bespoke_piece",
      label: "Fluted Travertine Media Credenza",
      category: "storage",
      anchor: "floor",
      transform: { position: [0, 0, -1.6], rotationY: 0, scale: [1, 1, 1] },
      dimsM: { w: 2.1, d: 0.45, h: 0.58 },
      parts: {
        body: { materialId: "mat_oak", tint: "#D9CFC1" },
      },
      visible: true,
      reversibility: "removable",
      parametricSpec: {
        parts: [
          {
            id: "plinth",
            label: "Credenza body",
            shape: "rounded-box",
            position: [0, 0.29, 0],
            rotation: [0, 0, 0],
            size: [2.1, 0.58, 0.45],
            materialFamily: "stone",
            color: "#D9CFC1",
            roughness: 0.55,
            metalness: 0.05,
          },
        ],
        sourcePrompt: "Low fluted travertine media credenza with brass reveal",
      },
    };

    const input = extractRoomBriefInputFromDoc(doc, {
      preferences: ["Modern luxury", "Warm wood tones"],
      notes: "Need hidden cable routing behind the credenza.",
      snapshotCount: 44,
      captureKind: "full-sweep",
      hasCustomArt: true,
    });

    expect(input.roomName).toBe(doc.room.name);
    expect(input.dimsM.widthM).toBe(doc.room.dimsM.widthM);
    expect(input.surfaces.length).toBeGreaterThan(0);
    const bespoke = input.objects.find((o) => o.isBespoke);
    expect(bespoke).toBeDefined();
    expect(bespoke?.label).toBe("Fluted Travertine Media Credenza");
    expect(bespoke?.dimsLabel).toBe("210 × 45 × 58 cm");

    const brief = buildDeterministicRoomBrief(input);
    expect(brief.source).toBe("studio-spec");
    expect(brief.narrative).toContain(doc.room.name);
    expect(brief.narrative).toContain("Fluted Travertine Media Credenza");
    expect(brief.teamHighlights.some((h) => h.includes("44 multi-angle studio views"))).toBe(true);
    expect(brief.teamHighlights.some((h) => h.includes("Client artwork uploaded"))).toBe(true);
    expect(brief.teamHighlights.some((h) => h.includes("hidden cable routing"))).toBe(true);
  });

  it("validates request body and returns a grounded room brief from POST /api/ai/room-brief", async () => {
    const badReq = new Request("http://localhost:3010/api/ai/room-brief", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roomName: "" }),
    });
    const badRes = await postRoomBrief(badReq);
    expect(badRes.status).toBe(400);

    const doc = buildSceneDocument("1-bedroom-flat", "bedroom", "warm-minimal");
    const payload = extractRoomBriefInputFromDoc(doc, {
      snapshotCount: 1,
      captureKind: "single-angle",
    });
    const okReq = new Request("http://localhost:3010/api/ai/room-brief", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const okRes = await postRoomBrief(okReq);
    expect(okRes.status).toBe(200);
    const json = (await okRes.json()) as {
      ok: boolean;
      brief: { narrative: string; source: "ai" | "studio-spec"; dimsLabel: string };
    };
    expect(json.ok).toBe(true);
    expect(json.brief.narrative.length).toBeGreaterThan(30);
    expect(["ai", "studio-spec"]).toContain(json.brief.source);
    expect(json.brief.dimsLabel).toContain("m");
  });

  it("accepts optional roomBrief on enquirySchema while remaining strict", () => {
    const parsed = enquirySchema.safeParse({
      name: "Amara Okafor",
      email: "amara@example.com",
      city: "Abuja",
      message: "Please review my captured room layout and finishes.",
      consent: true,
      turnstileToken: "pending-turnstile-widget",
      roomBrief: {
        headline: "Primary Bedroom · Warm Minimalist",
        narrative:
          "A 4.40 × 4.10 m bedroom configured in Owner mode with warm limewash walls and oak flooring.",
        teamHighlights: ["Dimensions: 4.40 × 4.10 × 2.90 m", "1 captured 3D view attached"],
        source: "studio-spec",
        dimsLabel: "4.40 × 4.10 × 2.90 m",
        snapshotCount: 1,
        captureKind: "single-angle",
      },
    });
    expect(parsed.success).toBe(true);

    const rejected = enquirySchema.safeParse({
      name: "Amara Okafor",
      email: "amara@example.com",
      message: "Please review my captured room layout and finishes.",
      consent: true,
      turnstileToken: "pending-turnstile-widget",
      roomBrief: {
        headline: "Test",
        narrative: "Valid narrative length here for checking strictness.",
        source: "studio-spec",
        unexpectedField: true,
      },
    });
    expect(rejected.success).toBe(false);
  });
});
