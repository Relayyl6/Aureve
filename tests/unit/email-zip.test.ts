import { describe, expect, it } from "vitest";
import { buildZipArchive, sanitizeZipName } from "@/lib/email/zip";
import {
  buildDesignPackArchive,
  buildOwnerEmailHtml,
  renderAiDossierHtml,
  type ConsultationEmailPayload,
} from "@/lib/email/resend";
import { enquirySchema } from "@/lib/validators/enquiry";

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const TINY_PNG_DATA_URL_2 =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

describe("PKZIP design pack archive writer", () => {
  it("sanitizes filenames cleanly across platforms", () => {
    expect(sanitizeZipName("Auréve / Study 04: North Wall!")).toBe("Aureve-Study-04-North-Wall");
    expect(sanitizeZipName("///...---")).toBe("file");
  });

  it("emits valid PKZIP STORE signatures, entry counts, and exact payload bytes", () => {
    const fileA = Buffer.from("hello auréve", "utf8");
    const fileB = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const zip = buildZipArchive(
      [
        { name: "00-brief.txt", data: fileA },
        { name: "images/01-hero.png", data: fileB },
      ],
      new Date("2026-12-26T12:00:00Z"),
    );

    // Local file header signature
    expect(zip.readUInt32LE(0)).toBe(0x04034b50);
    // EOCD is the final 22 bytes (no archive comment)
    const eocdOffset = zip.length - 22;
    expect(zip.readUInt32LE(eocdOffset)).toBe(0x06054b50);
    expect(zip.readUInt16LE(eocdOffset + 8)).toBe(2);
    expect(zip.readUInt16LE(eocdOffset + 10)).toBe(2);
    const centralOffset = zip.readUInt32LE(eocdOffset + 16);
    expect(zip.readUInt32LE(centralOffset)).toBe(0x02014b50);
    // Verify embedded payload bytes appear intact
    expect(zip.includes(fileA)).toBe(true);
    expect(zip.includes(fileB)).toBe(true);
  });
});

describe("Owner consultation email readability & ZIP bundle", () => {
  const samplePayload: ConsultationEmailPayload = {
    enquiryId: "01JKXYZ123456789ABCD",
    name: "Adaeze Nwosu",
    email: "adaeze@example.com",
    phone: "08031234567",
    city: "Bwari, Abuja-FCT",
    propertyType: "house",
    ownership: "own",
    message: "Please help refine the fluted oak wall and reading corner.",
    inquiryContext: {
      kind: "lookbook",
      title: "Shibuya Collector Study",
      subtitle: "Japandi / Wabi-Sabi",
      materials: "Hinoki oak, limewash plaster, blackened steel",
      lighting: "3000K recessed grazing + paper lantern glow",
      swatches: [
        { hex: "#B68A57", name: "Warm Hinoki" },
        { hex: "#F4F1EA", name: "Alabaster Plaster" },
        { hex: "#202226", name: "Blackened Steel" },
      ],
    },
    aiDossier: {
      source: "ai",
      text: [
        "DESIGN DIRECTION & ENVELOPE",
        "- Space: Single Bedroom Parlour in Bwari, Abuja-FCT",
        "- Dimensions: 5.00 × 4.00 × 2.90 m (20.0 m²)",
        "",
        "CLIENT CHANGES & CUSTOMISATIONS",
        "- Feature Wall: Fluted Smoked Oak (#C2A178)",
      ].join("\n"),
    },
    studioSpec: {
      roomName: "Single Bedroom",
      dimsLabel: "5.00 × 4.00 × 2.90 m (20.0 m²)",
      themeName: "Japandi / Wabi-Sabi",
      mode: "owner",
      lightingLabel: "Daylight",
      customPolygon: [
        { xM: -2.5, zM: -2 },
        { xM: 2.5, zM: -2 },
        { xM: 2.5, zM: 2 },
        { xM: -2.5, zM: 2 },
      ],
      surfaces: [{ surface: "Feature Wall", material: "Fluted Smoked Oak", colorHex: "#C2A178" }],
      openings: [{ kind: "Window", wall: "East", sizeLabel: "2.48 × 2.34 m" }],
      placedElements: [
        {
          label: "Low Oak Bed",
          category: "Bed",
          zone: "North wall zone",
          facing: "Facing South (into room)",
          dimsLabel: "2.00 × 1.80 × 0.95 m",
          finishSummary: "Oak veneer",
        },
      ],
      changesMade: [{ item: "Room Dimensions", area: "Single Bedroom", detail: "5.00 × 4.00 m" }],
      captureBreakdown: {
        totalViews: 2,
        categories: "1 key views · 1 orbit",
        viewLabels: ["Entry View", "Orbit 45°"],
      },
    },
    previewImages: [{ label: "Entry View", dataUrl: TINY_PNG_DATA_URL }],
    packImages: [
      { label: "Entry View", dataUrl: TINY_PNG_DATA_URL }, // duplicate should be deduped
      { label: "Orbit 45°", dataUrl: TINY_PNG_DATA_URL_2 },
    ],
  };

  it("deduplicates images and bundles brief, spec JSON, and images inside .zip", () => {
    const pack = buildDesignPackArchive(samplePayload, "AURÉVE BRIEF");
    expect(pack.filename).toBe("aureve-design-pack-01JKXYZ123456789ABCD.zip");
    expect(pack.imageCount).toBe(2);
    expect(pack.imageFilenames[0]).toMatch(/^images\/01-Entry-View\.png$/);
    expect(pack.imageFilenames[1]).toMatch(/^images\/02-Orbit-45\.png$/);
    expect(pack.buffer.readUInt32LE(0)).toBe(0x04034b50);
    expect(pack.buffer.includes(Buffer.from("00-architectural-brief.txt"))).toBe(true);
    expect(pack.buffer.includes(Buffer.from("00-studio-spec.json"))).toBe(true);
  });

  it("renders scannable bulleted dossier HTML without dark wall-of-text or inline-flex swatch bugs", () => {
    const dossierHtml = renderAiDossierHtml(samplePayload.aiDossier!);
    expect(dossierHtml).toContain("<h4");
    expect(dossierHtml).toContain("<ul");
    expect(dossierHtml).toContain("Space:</strong>");
    expect(dossierHtml).not.toContain("background:#260A14");

    const html = buildOwnerEmailHtml(
      samplePayload,
      [{ cid: "aureve-room-view-0@aureve.studio", label: "Entry View" }],
      { filename: "aureve-design-pack-01JKXYZ123456789ABCD.zip", sizeBytes: 42_000, imageCount: 2 },
    );
    expect(html).not.toContain("display:inline-flex");
    expect(html).toContain("margin-right:6px;vertical-align:middle;");
    expect(html).toContain("https://wa.me/2348031234567");
    expect(html).toContain("DOWNLOADABLE DESIGN PACK (.ZIP ATTACHED)");
    expect(html).toContain("aureve-design-pack-01JKXYZ123456789ABCD.zip");
    expect(html).toContain("Low Oak Bed");
    expect(html).toContain("Fluted Smoked Oak");
    expect(html).toContain("CUSTOM POLYGON FOOTPRINT");
  });

  it("splits fallback prose paragraphs into scannable bullet items", () => {
    const proseHtml = renderAiDossierHtml({
      source: "ai",
      text: "The envelope measures 5.00 by 4.00 metres. Warm oak flooring grounds the palette. Daylight enters from the East wall.",
    });
    expect((proseHtml.match(/<li /g) ?? []).length).toBe(3);
  });

  it("accepts optional packImages on enquirySchema while enforcing data URL bounds", () => {
    const valid = enquirySchema.safeParse({
      name: "Adaeze",
      email: "adaeze@example.com",
      message: "Please review my room layout and full ZIP design pack.",
      consent: true,
      turnstileToken: "tok_123",
      packImages: [{ label: "Orbit 90°", dataUrl: TINY_PNG_DATA_URL }],
    });
    expect(valid.success).toBe(true);

    const invalid = enquirySchema.safeParse({
      name: "Adaeze",
      email: "adaeze@example.com",
      message: "Please review my room layout and full ZIP design pack.",
      consent: true,
      turnstileToken: "tok_123",
      packImages: [{ label: "Bad", dataUrl: "https://evil.example/a.png" }],
    });
    expect(invalid.success).toBe(false);
  });
});
