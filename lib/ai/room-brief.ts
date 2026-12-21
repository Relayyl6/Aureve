import { z } from "zod";
import { ALL_HOUSE_TYPES } from "@/lib/scene/floorplan";
import { MATERIALS_BY_ID } from "@/lib/scene/catalog";
import type { SceneDocument } from "@/lib/scene/schema";
import { getPreferenceTheme } from "@/lib/gallery/theme-collections";

export const RoomBriefSurfaceSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(80),
  material: z.string().min(1).max(100),
  tint: z.string().max(24).optional(),
});

export const RoomBriefObjectSchema = z.object({
  label: z.string().min(1).max(100),
  category: z.string().min(1).max(50),
  dimsLabel: z.string().max(40).optional(),
  isBespoke: z.boolean().optional(),
  sourcePrompt: z.string().max(240).optional(),
  finish: z.string().max(80).optional(),
});

export const RoomBriefRequestSchema = z.object({
  houseTypeLabel: z.string().min(1).max(80),
  roomName: z.string().min(1).max(80),
  themeName: z.string().min(1).max(100),
  mode: z.enum(["owner", "renter"]),
  lightingPreset: z.string().min(1).max(40),
  dimsM: z.object({
    widthM: z.number().positive().max(30),
    depthM: z.number().positive().max(30),
    heightM: z.number().positive().max(12),
  }),
  surfaces: z.array(RoomBriefSurfaceSchema).max(10),
  objects: z.array(RoomBriefObjectSchema).max(60),
  preferences: z.array(z.string().max(80)).max(12).optional(),
  notes: z.string().max(1200).optional(),
  snapshotCount: z.number().int().min(0).max(100).optional(),
  captureKind: z.enum(["full-sweep", "single-angle"]).optional(),
  hasCustomArt: z.boolean().optional(),
});

export type RoomBriefRequest = z.infer<typeof RoomBriefRequestSchema>;

export type GeneratedRoomBrief = {
  headline: string;
  narrative: string;
  teamHighlights: string[];
  source: "ai" | "studio-spec";
  captureKind: "full-sweep" | "single-angle";
  snapshotCount: number;
  dimsLabel: string;
  generatedAt: string;
};

const SURFACE_DISPLAY: Record<string, string> = {
  wall: "Main Walls",
  feature_wall: "Feature Wall",
  floor: "Flooring",
  ceiling: "Ceiling",
  skirting: "Skirting",
};

function humanizeMat(materialId: string): string {
  const mat = MATERIALS_BY_ID.get(materialId);
  if (mat) return mat.name;
  return materialId
    .replace(/^(mat|itm)_/i, "")
    .replace(/[_\-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Extracts a compact, strictly factual studio specification payload from a live SceneDocument
 * for both deterministic architectural briefs and Vercel AI SDK narrative generation.
 */
export function extractRoomBriefInputFromDoc(
  doc: SceneDocument,
  extra?: {
    preferences?: readonly string[];
    notes?: string;
    snapshotCount?: number;
    captureKind?: "full-sweep" | "single-angle";
    hasCustomArt?: boolean;
  },
): RoomBriefRequest {
  const houseInfo = ALL_HOUSE_TYPES.find((h) => h.id === doc.houseType);
  const theme = getPreferenceTheme(doc.themeId);

  const surfaces = Object.entries(doc.room.surfaces)
    .slice(0, 8)
    .map(([id, choice]) => ({
      id,
      label: SURFACE_DISPLAY[id] ?? id.replace(/_/g, " "),
      material: humanizeMat(choice.materialId),
      tint: choice.tint ?? choice.customColor,
    }));

  const objects = Object.values(doc.objects)
    .filter((o) => o.visible)
    .slice(0, 50)
    .map((o) => {
      const firstPart = Object.values(o.parts)[0];
      const wCm = Math.round(o.dimsM.w * o.transform.scale[0] * 100);
      const dCm = Math.round(o.dimsM.d * o.transform.scale[2] * 100);
      const hCm = Math.round(o.dimsM.h * o.transform.scale[1] * 100);
      return {
        label: o.label,
        category: o.category,
        dimsLabel: `${wCm} × ${dCm} × ${hCm} cm`,
        isBespoke: Boolean(o.parametricSpec),
        sourcePrompt: o.parametricSpec?.sourcePrompt?.slice(0, 220),
        finish: firstPart ? humanizeMat(firstPart.materialId) : undefined,
      };
    });

  return {
    houseTypeLabel: houseInfo?.name ?? "Residential Layout",
    roomName: doc.room.name,
    themeName: theme.name,
    mode: doc.mode,
    lightingPreset: doc.lighting.preset,
    dimsM: { ...doc.room.dimsM },
    surfaces,
    objects,
    preferences: extra?.preferences ? [...extra.preferences].slice(0, 12) : undefined,
    notes: extra?.notes?.trim() ? extra.notes.trim().slice(0, 1200) : undefined,
    snapshotCount: extra?.snapshotCount ?? 0,
    captureKind: extra?.captureKind ?? "full-sweep",
    hasCustomArt: extra?.hasCustomArt ?? false,
  };
}

/**
 * Deterministic architectural room brief grounded 100% in the real SceneDocument.
 * Used as an honest `studio-spec` fallback when no server AI provider key is configured,
 * and as structured grounding for the Auréve Studio design team.
 */
export function buildDeterministicRoomBrief(
  input: RoomBriefRequest,
): Omit<GeneratedRoomBrief, "generatedAt"> {
  const { widthM, depthM, heightM } = input.dimsM;
  const areaSqm = (widthM * depthM).toFixed(1);
  const dimsLabel = `${widthM.toFixed(2)} × ${depthM.toFixed(2)} × ${heightM.toFixed(2)} m`;
  const captureKind = input.captureKind ?? "full-sweep";
  const snapshotCount = input.snapshotCount ?? 0;

  const wallMat = input.surfaces.find((s) => s.id === "wall")?.material;
  const featureMat = input.surfaces.find((s) => s.id === "feature_wall")?.material;
  const floorMat = input.surfaces.find((s) => s.id === "floor")?.material;
  const ceilingMat = input.surfaces.find((s) => s.id === "ceiling")?.material;

  const surfaceSummaryParts = [
    wallMat ? `${wallMat} walls` : null,
    featureMat ? `${featureMat} feature wall` : null,
    floorMat ? `${floorMat} flooring` : null,
    ceilingMat ? `${ceilingMat} ceiling` : null,
  ].filter(Boolean);

  const bespokePieces = input.objects.filter((o) => o.isBespoke);
  const keyPieces = input.objects
    .filter((o) => !o.isBespoke)
    .slice(0, 5)
    .map((o) => o.label);

  const modeSentence =
    input.mode === "renter"
      ? "Configured in Renter mode with reversible, non-invasive finishes."
      : "Configured in Owner mode allowing full architectural millwork and permanent finishes.";

  const surfaceSentence =
    surfaceSummaryParts.length > 0
      ? `The architectural envelope pairs ${surfaceSummaryParts.join(", ")} under ${input.lightingPreset} lighting.`
      : `Lit with a ${input.lightingPreset} atmosphere.`;

  const bespokeSentence =
    bespokePieces.length > 0
      ? ` Includes ${bespokePieces.length} custom-proportioned studio ${bespokePieces.length === 1 ? "piece" : "pieces"} (${bespokePieces
          .slice(0, 3)
          .map((p) => `${p.label}${p.dimsLabel ? ` ${p.dimsLabel}` : ""}`)
          .join("; ")}).`
      : keyPieces.length > 0
        ? ` Anchored by ${keyPieces.slice(0, 4).join(", ")}.`
        : "";

  const narrative = `A ${dimsLabel} (${areaSqm} m²) ${input.roomName} within a ${input.houseTypeLabel}, styled in the ${input.themeName} direction. ${surfaceSentence}${bespokeSentence} ${modeSentence}`;

  const teamHighlights: string[] = [
    `Envelope: ${input.roomName} · ${dimsLabel} (${areaSqm} m²) · ${input.houseTypeLabel}`,
    surfaceSummaryParts.length > 0
      ? `Surfaces: ${surfaceSummaryParts.join(" · ")}`
      : `Lighting & Mood: ${input.lightingPreset} preset · ${input.themeName}`,
    bespokePieces.length > 0
      ? `Bespoke Custom Pieces (${bespokePieces.length}): ${bespokePieces
          .slice(0, 3)
          .map((p) => `${p.label}${p.dimsLabel ? ` (${p.dimsLabel})` : ""}`)
          .join(", ")}`
      : `Placed Pieces (${input.objects.length}): ${keyPieces.slice(0, 4).join(", ") || "Custom layout"}`,
    `Mode & Capture: ${input.mode === "renter" ? "Renter (reversible)" : "Owner (full architectural)"} · ${
      snapshotCount > 0
        ? `${snapshotCount} ${captureKind === "full-sweep" ? "multi-angle studio views" : "bespoke framed view(s)"}`
        : "3D room state attached"
    }${input.hasCustomArt ? " · Client artwork uploaded" : ""}`,
  ];

  if (input.preferences && input.preferences.length > 0) {
    teamHighlights.push(`Client Priorities: ${input.preferences.join(" · ")}`);
  }
  if (input.notes && input.notes.trim().length > 0) {
    teamHighlights.push(`Client Note: ${input.notes.trim().slice(0, 180)}`);
  }

  return {
    headline: `${input.roomName} · ${input.themeName}`,
    narrative,
    teamHighlights,
    source: "studio-spec",
    captureKind,
    snapshotCount,
    dimsLabel,
  };
}
