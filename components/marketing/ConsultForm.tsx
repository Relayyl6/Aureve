"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Expand,
  Image as ImageIcon,
  Sparkles,
  X,
} from "lucide-react";
import { WhatsAppButton } from "@/components/marketing/WhatsAppButton";
import { copy } from "@/lib/copy";
import { siteConfig } from "@/lib/site-config";
import type { DesignState } from "@/lib/configurator/schema";
import {
  CUSTOMER_PREFERENCE_OPTIONS,
  saveBespokeRoomBrief,
  saveFullRoomSnapshots,
  countDesignItems,
  toggleCustomerPreference,
  useActiveDesignState,
  useBespokeRoomBrief,
  useCustomArtUrl,
  useCustomerPreferences,
  useDesignBriefNotes,
  useFullRoomSnapshots,
  type RoomSnapshot,
} from "@/lib/design-session";
import {
  GALLERY_PREFERENCE_THEMES,
  getPreferenceTheme,
} from "@/lib/gallery/theme-collections";
import { PHASE_1_THEMES } from "@/lib/rooms/living-01";
import {
  FINISH_SWATCHES,
  ROOM_SLOT_CATALOG,
  SURFACE_MATERIAL_OPTIONS,
  getRoomPack,
  type SurfaceMaterialOption,
} from "@/lib/rooms/room-registry";
import { getMaterialById } from "@/lib/scene/catalog";
import { readStoredBespokePicks } from "@/lib/scene/diff";
import { ALL_HOUSE_TYPES } from "@/lib/scene/floorplan";
import { SceneDocumentSchema, type SceneDocument } from "@/lib/scene/schema";
import { SCENE_DOC_STORAGE_KEY } from "@/lib/scene/store";
import { useCustomFloorPlanSketch } from "@/lib/floorplan-sketch";
import {
  clearInquiryContext,
  readStoredInquiryContext,
  subscribeInquiryContext,
  type InquiryContext,
} from "@/lib/inquiry-context";

export type AttachedDesignSummary = {
  id: string;
  themeLabel?: string;
};

type ConsultFormProps = {
  design?: AttachedDesignSummary | null;
  whatsappE164?: string | null;
  fromStudio?: boolean;
  initialDirection?: string | null;
  initialArtwork?: string | null;
};

type LightboxItem = {
  id: string;
  label: string;
  caption: string;
  src: string;
};

type HighlightRow = {
  key: string;
  label: string;
  value: string;
  swatchHex?: string;
};


// Module-level curated lookup maps derived from room-registry for human-readable brief summaries
const ITEM_LABEL_BY_ID = new Map<string, string>();
for (const options of Object.values(ROOM_SLOT_CATALOG)) {
  for (const opt of options) {
    if (!ITEM_LABEL_BY_ID.has(opt.itemId)) {
      ITEM_LABEL_BY_ID.set(opt.itemId, opt.label);
    }
  }
}

const SURFACE_OPTION_BY_COMPOSITE = new Map<string, SurfaceMaterialOption>();
const MATERIAL_LABEL_BY_ID = new Map<string, string>();
const FINISH_NAME_BY_HEX = new Map<string, string>();

for (const [surfaceId, options] of Object.entries(SURFACE_MATERIAL_OPTIONS)) {
  for (const opt of options) {
    SURFACE_OPTION_BY_COMPOSITE.set(`${surfaceId}:${opt.materialId}`, opt);
    if (!MATERIAL_LABEL_BY_ID.has(opt.materialId)) {
      MATERIAL_LABEL_BY_ID.set(opt.materialId, opt.label);
    }
    for (const swatch of opt.swatches) {
      const hexKey = swatch.hex.toLowerCase();
      if (!FINISH_NAME_BY_HEX.has(hexKey)) {
        FINISH_NAME_BY_HEX.set(hexKey, swatch.name);
      }
    }
  }
}

for (const swatch of FINISH_SWATCHES) {
  FINISH_NAME_BY_HEX.set(swatch.hex.toLowerCase(), swatch.name);
}

function humanizeId(raw: string): string {
  const cleaned = raw
    .replace(/\s*\[PLACEHOLDER\]\s*/gi, "")
    .replace(/^(mat|itm)_/i, "")
    .replace(/^(shared|k|b|d)_/i, "")
    .trim();
  if (!cleaned) return "";
  return cleaned
    .split(/[_\-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

function resolveBriefTheme(themeId: string): {
  name: string;
  accentHex: string;
  secondaryHex?: string;
  washHex: string;
} {
  const normalized = themeId.trim().toLowerCase();
  const pref = GALLERY_PREFERENCE_THEMES.find((t) => t.id === normalized);
  if (pref) {
    return {
      name: pref.name,
      accentHex: pref.accentHex,
      secondaryHex: pref.secondaryHex,
      washHex: pref.washHex,
    };
  }
  const phase1 = PHASE_1_THEMES.find((t) => t.id === normalized);
  if (phase1) {
    return {
      name: phase1.name,
      accentHex: phase1.accentHex,
      washHex: phase1.washHex,
    };
  }
  const fallback = getPreferenceTheme(themeId);
  return {
    name: fallback.name,
    accentHex: fallback.accentHex,
    secondaryHex: fallback.secondaryHex,
    washHex: fallback.washHex,
  };
}

function describeSurface(
  surfaceId: string,
  choice: { materialId: string; tint?: string } | undefined,
): { text: string; swatchHex?: string } | null {
  if (!choice) return null;
  const opt = SURFACE_OPTION_BY_COMPOSITE.get(`${surfaceId}:${choice.materialId}`);
  const matLabel =
    opt?.label ?? MATERIAL_LABEL_BY_ID.get(choice.materialId) ?? humanizeId(choice.materialId);
  const tintHex = choice.tint;
  const finishName = tintHex
    ? (opt?.swatches.find((s) => s.hex.toLowerCase() === tintHex.toLowerCase())?.name ??
      FINISH_NAME_BY_HEX.get(tintHex.toLowerCase()) ??
      null)
    : null;
  return {
    text: finishName ? `${matLabel} · ${finishName}` : matLabel,
    swatchHex: tintHex,
  };
}

function describeSlot(
  choice: { itemId: string | null; tint?: string } | undefined,
): { text: string; swatchHex?: string } | null {
  if (!choice || !choice.itemId) return null;
  const itemLabel = ITEM_LABEL_BY_ID.get(choice.itemId) ?? humanizeId(choice.itemId);
  const tintHex = choice.tint;
  const finishName = tintHex ? (FINISH_NAME_BY_HEX.get(tintHex.toLowerCase()) ?? null) : null;
  return {
    text: finishName ? `${itemLabel} · ${finishName}` : itemLabel,
    swatchHex: tintHex,
  };
}

function buildDesignHighlights(state: DesignState): HighlightRow[] {
  const rows: HighlightRow[] = [];

  const wall = describeSurface("wall_main", state.surfaces.wall_main);
  if (wall) rows.push({ key: "wall_main", label: "Wall", value: wall.text, swatchHex: wall.swatchHex });

  const feature = describeSurface("wall_feature", state.surfaces.wall_feature);
  if (feature) {
    rows.push({
      key: "wall_feature",
      label: "Feature Wall",
      value: feature.text,
      swatchHex: feature.swatchHex,
    });
  }

  const floor = describeSurface("floor", state.surfaces.floor);
  if (floor) {
    rows.push({ key: "floor", label: "Floor", value: floor.text, swatchHex: floor.swatchHex });
  }

  const primarySlotCandidates: Array<{ id: string; label: string }> = [
    { id: "sofa_main", label: "Main Seating" },
    { id: "bed_main", label: "Bed" },
    { id: "dining_table", label: "Dining Table" },
    { id: "island", label: "Kitchen Island" },
  ];
  for (const candidate of primarySlotCandidates) {
    const desc = describeSlot(state.slots[candidate.id]);
    if (desc) {
      rows.push({
        key: candidate.id,
        label: candidate.label,
        value: desc.text,
        swatchHex: desc.swatchHex,
      });
      break;
    }
  }

  const rug = describeSlot(state.slots.rug);
  if (rug) {
    rows.push({ key: "rug", label: "Rug", value: rug.text, swatchHex: rug.swatchHex });
  } else {
    const secondaryCandidates: Array<{ id: string; label: string }> = [
      { id: "curtain_drape", label: "Drapery" },
      { id: "dining_chairs", label: "Dining Seating" },
      { id: "cabinetry", label: "Cabinetry" },
    ];
    for (const candidate of secondaryCandidates) {
      const desc = describeSlot(state.slots[candidate.id]);
      if (desc) {
        rows.push({
          key: candidate.id,
          label: candidate.label,
          value: desc.text,
          swatchHex: desc.swatchHex,
        });
        break;
      }
    }
  }

  return rows;
}

const SNAPSHOT_CATEGORY_LABELS: Record<NonNullable<RoomSnapshot["category"]>, string> = {
  key: "Key views",
  orbit: "Orbit",
  overview: "Overview",
  detail: "Details",
  custom: "Custom",
};

function classifySnapshotCategory(snap: RoomSnapshot): string {
  if (snap.category) {
    return SNAPSHOT_CATEGORY_LABELS[snap.category];
  }
  const haystack = `${snap.viewpointId} ${snap.label}`.toLowerCase();
  if (haystack.includes("orbit")) return "Orbit";
  if (haystack.includes("detail") || haystack.includes("close") || haystack.includes("focus")) {
    return "Details";
  }
  if (
    haystack.includes("elevated") ||
    haystack.includes("top") ||
    haystack.includes("plan") ||
    haystack.includes("overview")
  ) {
    return "Overview";
  }
  return "Key views";
}

function describeSpatialZone(
  pos: readonly [number, number, number],
  dims: { widthM: number; depthM: number },
  anchor?: string,
): string {
  if (anchor === "ceiling") return "Ceiling (overhead)";
  const nx = pos[0] / Math.max(0.5, dims.widthM / 2);
  const nz = pos[2] / Math.max(0.5, dims.depthM / 2);
  const ns = nz < -0.35 ? "North" : nz > 0.35 ? "South" : "";
  const ew = nx < -0.35 ? "West" : nx > 0.35 ? "East" : "";
  if (ns && ew) return `${ns}-${ew} quadrant`;
  if (ns) return `${ns} wall zone`;
  if (ew) return `${ew} wall zone`;
  return "Room centre";
}

function describeFacingDirection(rotationY: number): string {
  const norm = ((((rotationY * 180) / Math.PI) % 360) + 360) % 360;
  // In Auréve room coordinates: 0° = +Z (South/viewer), 90° = +X (East), 180° = -Z (North/feature wall), 270° = -X (West)
  if (norm < 22.5 || norm >= 337.5) return "Facing South (into room)";
  if (norm < 67.5) return "Angled South-East";
  if (norm < 112.5) return "Facing East";
  if (norm < 157.5) return "Angled North-East";
  if (norm < 202.5) return "Facing North (toward feature wall)";
  if (norm < 247.5) return "Angled North-West";
  if (norm < 292.5) return "Facing West";
  return "Angled South-West";
}

function parseDimsNumbers(label: string | null | undefined): number[] {
  if (!label) return [];
  const matches = label.match(/\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.slice(0, 3).map(Number).filter((n) => Number.isFinite(n));
}

function parseAreaSqmFromLabel(label: string | null | undefined): number | null {
  if (!label) return null;
  const match = label.match(/(\d+(?:\.\d+)?)\s*m(?:²|\^?2)\b/i);
  if (!match) return null;
  const val = Number(match[1]);
  return Number.isFinite(val) ? val : null;
}

function computePolygonMetrics(
  pts: ReadonlyArray<{ xM: number; zM: number }>,
): { wallCount: number; areaSqm: number; wallLengths: number[] } {
  let area2 = 0;
  const wallLengths: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const b = pts[(i + 1) % pts.length]!;
    area2 += a.xM * b.zM - b.xM * a.zM;
    wallLengths.push(Math.hypot(b.xM - a.xM, b.zM - a.zM));
  }
  return {
    wallCount: pts.length,
    areaSqm: Math.abs(area2) / 2,
    wallLengths,
  };
}

function isValidPreviewImageDataUrl(url: string | undefined | null): url is string {
  return (
    typeof url === "string" &&
    url.length >= 24 &&
    url.length <= 450_000 &&
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url)
  );
}

function isValidPackImageDataUrl(url: string | undefined | null): url is string {
  return (
    typeof url === "string" &&
    url.length >= 24 &&
    url.length <= 180_000 &&
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(url)
  );
}

/**
 * Compresses an extra captured studio angle client-side so ALL angles can ship inside the
 * downloadable `.zip` design pack while keeping the JSON request under Vercel's 4.5 MB cap.
 */
async function compressImageForZipPack(dataUrl: string): Promise<string | null> {
  if (typeof document === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxWidth = 640;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.56);
        resolve(isValidPackImageDataUrl(compressed) ? compressed : null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function readLiveSceneDoc(): SceneDocument | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SCENE_DOC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = SceneDocumentSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function selectDiverseEmailPreviews(
  snapshots: RoomSnapshot[],
): Array<{ label: string; dataUrl: string }> {
  if (snapshots.length <= 5) {
    return snapshots.map((s) => ({ label: s.label, dataUrl: s.dataUrl }));
  }
  const picked: RoomSnapshot[] = [];
  const used = new Set<string>();
  const take = (predicate: (s: RoomSnapshot) => boolean) => {
    const found = snapshots.find((s) => !used.has(s.viewpointId) && predicate(s));
    if (found) {
      used.add(found.viewpointId);
      picked.push(found);
    }
  };
  take((s) => s.category === "key" || s.viewpointId.includes("entry"));
  take((s) => s.category === "overview" || s.viewpointId.includes("overview"));
  take((s) => s.category === "orbit");
  take((s) => s.category === "detail");
  take((s) => s.category === "custom");
  for (const s of snapshots) {
    if (picked.length >= 5) break;
    if (!used.has(s.viewpointId)) {
      used.add(s.viewpointId);
      picked.push(s);
    }
  }
  return picked.map((s) => ({ label: s.label, dataUrl: s.dataUrl }));
}

function buildSnapshotCategorySummary(snapshots: RoomSnapshot[]): string {
  if (snapshots.length === 0) return "";
  const counts = new Map<string, number>();
  for (const snap of snapshots) {
    const cat = classifySnapshotCategory(snap);
    counts.set(cat, (counts.get(cat) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([category, count]) => `${count} ${category.toLowerCase()}`)
    .join(" · ");
}

/**
 * Architectural minimalist consultation brief & enquiry form for Auréve Studio.
 * Pairs a left-hand live 3D Studio Design Brief (with 40+ view contact sheet & lightbox)
 * and studio manifesto alongside a right-hand bracket-label enquiry form.
 */
export function ConsultForm({
  design = null,
  whatsappE164,
  fromStudio = false,
  initialDirection = null,
  initialArtwork = null,
}: ConsultFormProps) {
  const activeDesign = useActiveDesignState();
  const snapshots = useFullRoomSnapshots();
  const customArtUrl = useCustomArtUrl();
  const briefNotes = useDesignBriefNotes();
  const selectedPreferences = useCustomerPreferences();
  const roomBrief = useBespokeRoomBrief();
  const floorPlanSketch = useCustomFloorPlanSketch();

  const [storedInquiry, setStoredInquiry] = useState<InquiryContext | null>(null);
  const [urlInquiryDismissed, setUrlInquiryDismissed] = useState(false);

  useEffect(() => {
    const syncInquiry = () => setStoredInquiry(readStoredInquiryContext());
    syncInquiry();
    return subscribeInquiryContext(syncInquiry);
  }, []);

  const urlFallbackInquiry = useMemo<InquiryContext | null>(() => {
    if (urlInquiryDismissed) return null;
    if (initialDirection) {
      const paren = initialDirection.match(/^(.+?)\s*\((.+)\)$/);
      return {
        kind: "lookbook",
        title: paren ? paren[1]!.trim() : initialDirection,
        subtitle: paren ? paren[2]!.trim() : "Lookbook Study",
        badge: "LOOKBOOK STUDY",
        capturedAt: new Date().toISOString(),
      };
    }
    if (initialArtwork) {
      const paren = initialArtwork.match(/^(.+?)\s*\((.+)\)$/);
      return {
        kind: "gallery",
        title: paren ? paren[1]!.trim() : initialArtwork,
        dimensions: paren ? paren[2]!.trim() : undefined,
        badge: "GALLERY ARTWORK",
        capturedAt: new Date().toISOString(),
      };
    }
    return null;
  }, [initialArtwork, initialDirection, urlInquiryDismissed]);

  // Prefer rich stored dossier when its title matches the URL (or when no URL param overrides it)
  const inquiryContext = useMemo<InquiryContext | null>(() => {
    if (storedInquiry) {
      if (urlFallbackInquiry) {
        const storedLower = storedInquiry.title.toLowerCase();
        const urlLower = urlFallbackInquiry.title.toLowerCase();
        if (storedLower.includes(urlLower) || urlLower.includes(storedLower)) {
          return storedInquiry;
        }
        return urlFallbackInquiry;
      }
      return storedInquiry;
    }
    return urlFallbackInquiry;
  }, [storedInquiry, urlFallbackInquiry]);

  const handleClearInquiryContext = () => {
    clearInquiryContext();
    setStoredInquiry(null);
    setUrlInquiryDismissed(true);
  };

  const [liveSceneDoc, setLiveSceneDoc] = useState<SceneDocument | null>(null);
  const [liveBespokePicks, setLiveBespokePicks] = useState<ReturnType<typeof readStoredBespokePicks>>([]);

  useEffect(() => {
    const syncLive = () => {
      setLiveSceneDoc(readLiveSceneDoc());
      setLiveBespokePicks(readStoredBespokePicks());
    };
    syncLive();
    window.addEventListener("storage", syncLive);
    window.addEventListener("aureve:bespoke-targets-change", syncLive);
    window.addEventListener("aureve:design-session-change", syncLive);
    return () => {
      window.removeEventListener("storage", syncLive);
      window.removeEventListener("aureve:bespoke-targets-change", syncLive);
      window.removeEventListener("aureve:design-session-change", syncLive);
    };
  }, []);

  const [draftMessage, setDraftMessage] = useState<string | null>(null);
  const [draftOwnership, setDraftOwnership] = useState<string | null>(null);
  const [draftPropertyType, setDraftPropertyType] = useState<string | null>(null);
  const [briefExpanded, setBriefExpanded] = useState(() =>
    Boolean(fromStudio || initialDirection || initialArtwork),
  );
  const [dossierOpen, setDossierOpen] = useState(false);
  const [showAllSnapshots, setShowAllSnapshots] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "partial" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [savedEnquiryId, setSavedEnquiryId] = useState<string | null>(null);

  const activeRoomPack = useMemo(
    () => (activeDesign ? getRoomPack(activeDesign.roomId) : null),
    [activeDesign],
  );
  const resolvedTheme = useMemo(
    () => (activeDesign ? resolveBriefTheme(activeDesign.themeId) : null),
    [activeDesign],
  );
  const choiceCount = useMemo(() => countDesignItems(activeDesign), [activeDesign]);
  const highlights = useMemo(
    () => (activeDesign ? buildDesignHighlights(activeDesign) : []),
    [activeDesign],
  );

  // Live room dimensions always reflect the client's latest Floor Plan edits or drawn sketch
  const liveDimsDisplay = useMemo(() => {
    if (liveSceneDoc) {
      const { widthM, depthM, heightM } = liveSceneDoc.room.dimsM;
      const area = (widthM * depthM).toFixed(1);
      return `${widthM.toFixed(2)} × ${depthM.toFixed(2)} × ${heightM.toFixed(2)} m (${area} m²)`;
    }
    if (floorPlanSketch) {
      return `${floorPlanSketch.widthM.toFixed(2)} × ${floorPlanSketch.depthM.toFixed(2)} × ${floorPlanSketch.heightM.toFixed(2)} m (${floorPlanSketch.areaSqm.toFixed(1)} m²)`;
    }
    return roomBrief?.dimsLabel ?? null;
  }, [floorPlanSketch, liveSceneDoc, roomBrief?.dimsLabel]);

  const liveHouseTypeLabel = useMemo(() => {
    if (!liveSceneDoc) return null;
    return (
      ALL_HOUSE_TYPES.find((h) => h.id === liveSceneDoc.houseType)?.name ??
      humanizeId(liveSceneDoc.houseType)
    );
  }, [liveSceneDoc]);

  const inferredPropertyType = useMemo(() => {
    const ht = liveSceneDoc?.houseType;
    if (!ht) return "";
    if (ht.includes("duplex") || ht.includes("bungalow") || ht.includes("detached")) return "house";
    return "apartment";
  }, [liveSceneDoc?.houseType]);

  // Auto-populate form message cleanly with every live studio change (dimensions, drawn walls, finishes, edits)
  const autoPopulatedMessage = useMemo(() => {
    if (briefNotes.trim()) return briefNotes;
    if (!liveSceneDoc && !floorPlanSketch && !activeDesign && liveBespokePicks.length === 0) {
      return "";
    }
    const lines: string[] = [];
    const roomTitle = liveSceneDoc?.room.name ?? activeRoomPack?.name ?? "Room";
    const themeTitle = resolvedTheme?.name ?? (liveSceneDoc?.themeId ? humanizeId(liveSceneDoc.themeId) : null);
    lines.push(
      `3D Room Configuration: ${roomTitle}${liveHouseTypeLabel ? ` (${liveHouseTypeLabel})` : ""}${themeTitle ? ` · ${themeTitle}` : ""}`,
    );
    if (liveDimsDisplay) {
      lines.push(`Exact Room Dimensions: ${liveDimsDisplay}`);
    }
    if (floorPlanSketch && floorPlanSketch.walls.length > 0) {
      lines.push(
        `Custom Drawn Layout Walls: ${floorPlanSketch.walls
          .map((w) => `${w.label} ${w.lengthM.toFixed(2)}m`)
          .join(" · ")}`,
      );
    }
    if (liveSceneDoc) {
      const visibleCount = Object.values(liveSceneDoc.objects).filter((o) => o.visible).length;
      lines.push(
        `Lighting & Mode: ${copy.viz.lights[liveSceneDoc.lighting.preset]} · ${
          liveSceneDoc.mode === "renter" ? "Renter" : "Owner"
        } mode · ${visibleCount} placed pieces`,
      );
    }
    if (liveBespokePicks.length > 0) {
      lines.push(
        `Customisations Made: ${liveBespokePicks
          .slice(0, 8)
          .map((p) => `${p.title} (${p.materialSummary})`)
          .join("; ")}`,
      );
    } else if (highlights.length > 0) {
      lines.push(
        `Selected Finishes: ${highlights.map((h) => `${h.label}: ${h.value}`).join("; ")}`,
      );
    }
    return lines.join("\n");
  }, [
    activeDesign,
    activeRoomPack?.name,
    briefNotes,
    floorPlanSketch,
    highlights,
    liveBespokePicks,
    liveDimsDisplay,
    liveHouseTypeLabel,
    liveSceneDoc,
    resolvedTheme?.name,
  ]);

  const messageValue = draftMessage ?? briefNotes;
  const ownershipValue =
    draftOwnership ??
    (liveSceneDoc
      ? liveSceneDoc.mode === "renter"
        ? "rent"
        : "own"
      : activeDesign
        ? activeDesign.mode === "renter"
          ? "rent"
          : "own"
        : "");
  const propertyTypeValue = draftPropertyType ?? inferredPropertyType;

  // Compute live narrative straight from the active 3D SceneDocument whenever the cached brief is stale
  const currentRoomName = liveSceneDoc?.room.name ?? activeRoomPack?.name ?? "";
  const staleRoomMismatch = useMemo(() => {
    if (!roomBrief) return false;
    const combinedText = `${roomBrief.headline} ${roomBrief.narrative}`.toLowerCase();

    // 1. Room name mismatch
    if (currentRoomName && !combinedText.includes(currentRoomName.toLowerCase())) {
      return true;
    }

    // 2. Dimensions mismatch (when both live dims and cached brief dimsLabel are present)
    if (liveDimsDisplay && roomBrief.dimsLabel) {
      const liveNums = parseDimsNumbers(liveDimsDisplay);
      const briefNums = parseDimsNumbers(roomBrief.dimsLabel);
      const compareCount = Math.min(liveNums.length, briefNums.length);
      for (let i = 0; i < compareCount; i++) {
        if (Math.abs(liveNums[i]! - briefNums[i]!) > 0.05) {
          return true;
        }
      }
      const liveArea = parseAreaSqmFromLabel(liveDimsDisplay);
      const briefArea = parseAreaSqmFromLabel(roomBrief.dimsLabel);
      if (liveArea !== null && briefArea !== null && Math.abs(liveArea - briefArea) > 0.5) {
        return true;
      }
    }

    // 3. Theme mismatch (skip generic neutral/bespoke defaults)
    const themeName = resolvedTheme?.name?.trim();
    if (themeName) {
      const lowerTheme = themeName.toLowerCase();
      if (lowerTheme !== "neutral" && lowerTheme !== "bespoke") {
        const themeWords = lowerTheme
          .split(/[^a-z0-9]+/)
          .filter((w) => w.length > 2 && w !== "the" && w !== "and");
        if (themeWords.length > 0 && !themeWords.some((word) => combinedText.includes(word))) {
          return true;
        }
      }
    }

    // 4. Custom polygon / sketch updates newer than the cached brief
    if (liveSceneDoc?.room.customPolygon && liveSceneDoc.room.customPolygon.length >= 3) {
      const { areaSqm } = computePolygonMetrics(liveSceneDoc.room.customPolygon);
      const briefArea = parseAreaSqmFromLabel(roomBrief.dimsLabel);
      if (briefArea !== null && Math.abs(areaSqm - briefArea) > 0.75) {
        return true;
      }
    }
    if (floorPlanSketch?.updatedAt && roomBrief.generatedAt) {
      const sketchMs = Date.parse(floorPlanSketch.updatedAt);
      const briefMs = Date.parse(roomBrief.generatedAt);
      if (Number.isFinite(sketchMs) && Number.isFinite(briefMs) && sketchMs > briefMs) {
        return true;
      }
    }

    return false;
  }, [
    currentRoomName,
    floorPlanSketch?.updatedAt,
    liveDimsDisplay,
    liveSceneDoc?.room.customPolygon,
    resolvedTheme?.name,
    roomBrief,
  ]);

  const activeBriefNarrative = useMemo(() => {
    if (roomBrief && !staleRoomMismatch) return roomBrief.narrative;
    return autoPopulatedMessage || roomBrief?.narrative || null;
  }, [autoPopulatedMessage, roomBrief, staleRoomMismatch]);

  const displayedSnapshots = useMemo(() => {
    const activePackId = liveSceneDoc?.room.packId ?? activeDesign?.roomId;
    if (!activePackId) return snapshots;
    return snapshots.filter((s) => {
      if (s.roomId) return s.roomId === activePackId;
      // Legacy untagged snapshots should be hidden when the cached brief belongs to another room.
      return !staleRoomMismatch;
    });
  }, [activeDesign?.roomId, liveSceneDoc?.room.packId, snapshots, staleRoomMismatch]);

  const snapshotCategorySummary = useMemo(
    () => buildSnapshotCategorySummary(displayedSnapshots),
    [displayedSnapshots],
  );

  const showBriefCard = Boolean(
    inquiryContext ||
      design ||
      activeDesign ||
      liveSceneDoc ||
      floorPlanSketch ||
      displayedSnapshots.length > 0 ||
      customArtUrl ||
      roomBrief,
  );

  const hasStudioSummaryData = Boolean(
    inquiryContext ||
      activeDesign ||
      liveSceneDoc ||
      floorPlanSketch ||
      displayedSnapshots.length > 0 ||
      customArtUrl ||
      roomBrief ||
      selectedPreferences.length > 0 ||
      briefNotes.trim().length > 0,
  );

  // Combine ALL captured 3D room angles + custom drawn layout blueprint + uploaded artwork into lightbox
  const lightboxItems = useMemo<LightboxItem[]>(() => {
    const list: LightboxItem[] = displayedSnapshots.map((snap) => ({
      id: `snap-${snap.viewpointId}`,
      label: snap.label,
      caption: `${liveSceneDoc?.room.name ?? activeRoomPack?.name ?? "3D Studio Room"} · ${snap.label}`,
      src: snap.dataUrl,
    }));
    if (floorPlanSketch?.imageDataUrl) {
      list.push({
        id: "custom-floorplan-sketch",
        label: "Custom Drawn Floor Plan",
        caption: `${floorPlanSketch.roomLabel} · ${floorPlanSketch.widthM.toFixed(2)} × ${floorPlanSketch.depthM.toFixed(2)} m (${floorPlanSketch.areaSqm.toFixed(1)} m²)`,
        src: floorPlanSketch.imageDataUrl,
      });
    }
    if (customArtUrl) {
      list.push({
        id: "custom-art",
        label: "Your uploaded artwork",
        caption: "Client-supplied artwork placed inside the 3D room",
        src: customArtUrl,
      });
    }
    return list;
  }, [activeRoomPack?.name, customArtUrl, displayedSnapshots, floorPlanSketch, liveSceneDoc?.room.name]);

  // Keyboard navigation for the snapshot lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLightboxIndex(null);
      } else if (e.key === "ArrowRight" && lightboxItems.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % lightboxItems.length,
        );
      } else if (e.key === "ArrowLeft" && lightboxItems.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + lightboxItems.length) % lightboxItems.length,
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, lightboxItems.length]);

  function buildComposedMessage(userMessage: string): string {
    const cleanedUser = userMessage.trim();
    if (!hasStudioSummaryData) {
      return cleanedUser.slice(0, 4000);
    }

    const briefLines: string[] = [];
    if (inquiryContext) {
      briefLines.push(
        `Inquired ${inquiryContext.kind === "lookbook" ? "Lookbook Study" : "Gallery Artwork"}: ${inquiryContext.title}${
          inquiryContext.subtitle ? ` (${inquiryContext.subtitle})` : ""
        }`,
      );
      if (inquiryContext.materials) briefLines.push(`Materials: ${inquiryContext.materials}`);
      if (inquiryContext.lighting) briefLines.push(`Lighting: ${inquiryContext.lighting}`);
      if (inquiryContext.dimensions) briefLines.push(`Dimensions: ${inquiryContext.dimensions}`);
      if (inquiryContext.artist) briefLines.push(`Artist: ${inquiryContext.artist}`);
    }
    if (roomBrief && !staleRoomMismatch) {
      briefLines.push(
        `Brief (${roomBrief.source === "ai" ? "AI Room Brief" : "Studio Architectural Brief"}): ${roomBrief.narrative}`,
      );
      if (roomBrief.dimsLabel) {
        briefLines.push(`Room dimensions: ${roomBrief.dimsLabel}`);
      }
      if (roomBrief.teamHighlights.length > 0) {
        briefLines.push(`Team notes: ${roomBrief.teamHighlights.join(" · ")}`);
      }
    } else if (activeBriefNarrative) {
      briefLines.push(`Studio Architectural Brief: ${activeBriefNarrative}`);
    }
    if (activeDesign && activeRoomPack && resolvedTheme) {
      briefLines.push(
        `Room: ${activeRoomPack.name} | Theme: ${resolvedTheme.name} | Mode: ${
          activeDesign.mode === "renter" ? "Renter" : "Owner"
        } | Lighting: ${copy.viz.lights[activeDesign.lighting.preset]} | Choices: ${choiceCount}`,
      );
    }
    if (selectedPreferences.length > 0) {
      briefLines.push(`Preferences: ${selectedPreferences.join(", ")}`);
    }
    if (displayedSnapshots.length > 0) {
      briefLines.push(
        `Attached views: ${displayedSnapshots.length} ${displayedSnapshots.length === 1 ? "room view" : "room views"}${
          snapshotCategorySummary ? ` (${snapshotCategorySummary})` : ""
        }`,
      );
    }
    if (customArtUrl) {
      briefLines.push("Custom artwork uploaded: Yes");
    }
    if (highlights.length > 0) {
      briefLines.push(
        `Key finishes: ${highlights.map((h) => `${h.label}: ${h.value}`).join("; ")}`,
      );
    }
    const trimmedNotes = briefNotes.trim();
    if (trimmedNotes && !cleanedUser.includes(trimmedNotes)) {
      briefLines.push(`Studio notes: ${trimmedNotes}`);
    }

    if (briefLines.length === 0) {
      return cleanedUser.slice(0, 4000);
    }

    const summaryBlock = `[Auréve 3D Studio Brief]\n${briefLines.join("\n")}`;
    if (!cleanedUser) {
      return summaryBlock.slice(0, 4000);
    }
    const maxUserChars = Math.max(10, 4000 - summaryBlock.length - 2);
    return `${cleanedUser.slice(0, maxUserChars)}\n\n${summaryBlock}`.slice(0, 4000);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");
    setSavedEnquiryId(null);

    const formData = new FormData(e.currentTarget);
    const rawMessage = String(formData.get("message") ?? "");
    const composedMessage = buildComposedMessage(rawMessage);

    const liveDoc = readLiveSceneDoc();
    const bespokePicks = readStoredBespokePicks();

    const houseTypeLabel = liveDoc
      ? (ALL_HOUSE_TYPES.find((h) => h.id === liveDoc.houseType)?.name ?? liveDoc.houseType)
      : undefined;
    const liveDimsLabel = liveDoc
      ? `${liveDoc.room.dimsM.widthM.toFixed(2)} × ${liveDoc.room.dimsM.depthM.toFixed(2)} × ${liveDoc.room.dimsM.heightM.toFixed(2)} m (${(liveDoc.room.dimsM.widthM * liveDoc.room.dimsM.depthM).toFixed(1)} m²)`
      : roomBrief?.dimsLabel;
    const liveSurfaces = liveDoc
      ? Object.entries(liveDoc.room.surfaces)
          .slice(0, 8)
          .map(([key, choice]) => {
            if (!choice) return null;
            const mat = getMaterialById(choice.materialId);
            return {
              surface: humanizeId(key),
              material: mat?.name ?? humanizeId(choice.materialId),
              colorHex: choice.customColor ?? choice.tint ?? mat?.defaultHex,
              pattern: choice.pattern ? humanizeId(choice.pattern) : undefined,
            };
          })
          .filter((s): s is NonNullable<typeof s> => s !== null)
      : undefined;
    const liveOpenings = liveDoc
      ? liveDoc.room.openings.slice(0, 12).map((op) => ({
          kind: humanizeId(op.kind),
          wall: humanizeId(op.wall),
          sizeLabel: `${op.widthM.toFixed(2)} × ${op.heightM.toFixed(2)} m`,
        }))
      : undefined;
    const livePlacedElements = liveDoc
      ? Object.values(liveDoc.objects)
          .filter((obj) => obj.visible)
          .slice(0, 45)
          .map((obj) => {
            const finishes = Object.entries(obj.parts)
              .slice(0, 3)
              .map(([partId, ch]) => {
                const mat = getMaterialById(ch.materialId);
                const hex = ch.customColor ?? ch.tint;
                const finishName = hex ? FINISH_NAME_BY_HEX.get(hex.toLowerCase()) : undefined;
                const name = finishName
                  ? `${mat?.name ?? humanizeId(ch.materialId)} (${finishName})`
                  : (mat?.name ?? humanizeId(ch.materialId));
                return `${humanizeId(partId)}: ${name}`;
              })
              .join(", ");
            return {
              label: obj.label,
              category: humanizeId(obj.category),
              zone: describeSpatialZone(obj.transform.position, liveDoc.room.dimsM, obj.anchor),
              facing: describeFacingDirection(obj.transform.rotationY),
              dimsLabel: `${obj.dimsM.w.toFixed(2)} × ${obj.dimsM.d.toFixed(2)} × ${obj.dimsM.h.toFixed(2)} m`,
              finishSummary: finishes.slice(0, 180),
              isCustomAi: Boolean(obj.parametricSpec && obj.parametricSpec.parts.length > 0),
              hasCustomArt: Boolean(obj.customArtUrl),
            };
          })
      : undefined;
    const liveCustomPolygon =
      liveDoc?.room.customPolygon && liveDoc.room.customPolygon.length >= 3
        ? liveDoc.room.customPolygon.slice(0, 24).map((p) => ({
            xM: Math.round(p.xM * 100) / 100,
            zM: Math.round(p.zM * 100) / 100,
          }))
        : undefined;
    const livePolygonMetrics = liveCustomPolygon
      ? computePolygonMetrics(liveCustomPolygon)
      : null;

    const liveChangesMadeList = [
      ...(liveDimsDisplay
        ? [
            {
              item: "Room Dimensions",
              area: liveSceneDoc?.room.name ?? activeRoomPack?.name ?? "Room Envelope",
              detail: liveDimsDisplay,
            },
          ]
        : []),
      ...(livePolygonMetrics
        ? [
            {
              item: "Custom Polygon Footprint",
              area: `${livePolygonMetrics.wallCount} walls (${livePolygonMetrics.areaSqm.toFixed(1)} m²)`,
              detail: livePolygonMetrics.wallLengths
                .map((len, idx) => `W${idx + 1}: ${len.toFixed(2)} m`)
                .join(" · ")
                .slice(0, 180),
            },
          ]
        : []),
      ...(floorPlanSketch && floorPlanSketch.walls.length > 0
        ? [
            {
              item: "Custom Drawn Layout",
              area: `${floorPlanSketch.walls.length} walls (${floorPlanSketch.areaSqm.toFixed(1)} m²)`,
              detail: floorPlanSketch.walls
                .map((w) => `${w.label}: ${w.lengthM.toFixed(2)} m`)
                .join(" · ")
                .slice(0, 180),
            },
          ]
        : []),
      ...bespokePicks.slice(0, 36).map((p) => ({
        item: p.title.slice(0, 100),
        area: (p.zoneLabel || (p.focusKind === "surface" ? "Room surface" : "Furniture")).slice(0, 60),
        detail: (p.materialSummary || "Customised in 3D Studio").slice(0, 180),
      })),
    ].slice(0, 40);
    const liveChangesMade = liveChangesMadeList.length > 0 ? liveChangesMadeList : undefined;
    const liveLightingDetail = liveDoc
      ? (() => {
          const g = liveDoc.lighting.groups;
          const parts: string[] = [copy.viz.lights[liveDoc.lighting.preset]];
          if (g?.daylight) {
            parts.push(
              `Daylight ${g.daylight.on ? `${Math.round(g.daylight.level * 100)}%` : "Off"}`,
            );
          }
          if (g?.ceiling) {
            parts.push(
              `Ceiling ${g.ceiling.on ? `${Math.round(g.ceiling.level * 100)}%` : "Off"}`,
            );
          }
          if (g?.lamps) {
            parts.push(`Lamps ${g.lamps.on ? `${Math.round(g.lamps.level * 100)}%` : "Off"}`);
          }
          return parts.join(" · ");
        })()
      : undefined;
    const captureBreakdown =
      displayedSnapshots.length > 0
        ? {
            totalViews: displayedSnapshots.length,
            categories: snapshotCategorySummary || `${displayedSnapshots.length} studio views`,
            viewLabels: displayedSnapshots.slice(0, 60).map((s) => s.label),
          }
        : undefined;

    const previewImagesPayload = (() => {
      const list =
        displayedSnapshots.length > 0
          ? selectDiverseEmailPreviews(displayedSnapshots).filter((entry) =>
              isValidPreviewImageDataUrl(entry.dataUrl),
            )
          : [];
      if (floorPlanSketch?.imageDataUrl && isValidPreviewImageDataUrl(floorPlanSketch.imageDataUrl)) {
        const sketchEntry = {
          label: `Drawn Layout (${floorPlanSketch.widthM.toFixed(2)} × ${floorPlanSketch.depthM.toFixed(2)} m)`.slice(
            0,
            80,
          ),
          dataUrl: floorPlanSketch.imageDataUrl,
        };
        return [sketchEntry, ...list].slice(0, 5);
      }
      return list.length > 0 ? list : undefined;
    })();

    const customArtworkPayload =
      customArtUrl &&
      customArtUrl.length <= 550_000 &&
      (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(customArtUrl) ||
        /^\/images\//i.test(customArtUrl) ||
        /^https:\/\//i.test(customArtUrl))
        ? { label: "Client Uploaded Artwork", src: customArtUrl }
        : undefined;

    // Bundle all remaining captured 3D views (compressed) so the owner gets a complete downloadable .zip pack
    // while keeping the serverless request payload safely under Vercel's 4.5 MB limit.
    let usedImageBytes =
      (previewImagesPayload ?? []).reduce((sum, img) => sum + img.dataUrl.length, 0) +
      (customArtworkPayload?.src.startsWith("data:") ? customArtworkPayload.src.length : 0);
    const MAX_TOTAL_IMAGE_BYTES = 3_600_000;
    const previewUrlSet = new Set((previewImagesPayload ?? []).map((p) => p.dataUrl));
    const remainingSnapshots = displayedSnapshots
      .filter((s) => !previewUrlSet.has(s.dataUrl))
      .slice(0, 48);

    const packImagesList: Array<{ label: string; dataUrl: string }> = [];
    for (const snap of remainingSnapshots) {
      if (usedImageBytes >= MAX_TOTAL_IMAGE_BYTES) break;
      const compressed = await compressImageForZipPack(snap.dataUrl);
      if (!compressed) continue;
      if (usedImageBytes + compressed.length > MAX_TOTAL_IMAGE_BYTES) break;
      usedImageBytes += compressed.length;
      packImagesList.push({ label: snap.label.slice(0, 80), dataUrl: compressed });
    }

    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? "") || undefined,
      propertyType: String(formData.get("propertyType") ?? "") || undefined,
      ownership: String(formData.get("ownership") ?? "") || undefined,
      city: String(formData.get("city") ?? "") || undefined,
      message: composedMessage,
      designId: design?.id,
      roomBrief:
        roomBrief && !staleRoomMismatch && roomBrief.narrative.trim().length >= 10
          ? {
              headline: roomBrief.headline.trim().slice(0, 160),
              narrative: roomBrief.narrative.trim().slice(0, 1800),
              teamHighlights: roomBrief.teamHighlights
                .map((h) => h.trim().slice(0, 200))
                .filter(Boolean)
                .slice(0, 8),
              source: roomBrief.source,
              dimsLabel: (liveDimsLabel ?? roomBrief.dimsLabel)?.trim().slice(0, 80),
              snapshotCount: displayedSnapshots.length || roomBrief.snapshotCount,
              captureKind: roomBrief.captureKind,
            }
          : activeBriefNarrative && activeBriefNarrative.trim().length >= 10
            ? {
                headline: `${liveDoc?.room.name ?? activeRoomPack?.name ?? "3D Studio Room"}${resolvedTheme ? ` · ${resolvedTheme.name}` : ""}`
                  .trim()
                  .slice(0, 160),
                narrative: activeBriefNarrative.trim().slice(0, 1800),
                teamHighlights: liveBespokePicks
                  .map((p) => `${p.title}: ${p.materialSummary}`.trim().slice(0, 200))
                  .filter(Boolean)
                  .slice(0, 8),
                source: "studio-spec" as const,
                dimsLabel: liveDimsLabel?.trim().slice(0, 80),
                snapshotCount: displayedSnapshots.length,
                captureKind:
                  displayedSnapshots.length > 1
                    ? ("full-sweep" as const)
                    : ("single-angle" as const),
              }
            : undefined,
      studioSpec:
        activeDesign ||
        liveDoc ||
        highlights.length > 0 ||
        selectedPreferences.length > 0 ||
        briefNotes.trim()
          ? {
              roomName: liveDoc?.room.name ?? activeRoomPack?.name,
              houseType: houseTypeLabel,
              dimsLabel: liveDimsLabel?.trim().slice(0, 90),
              customPolygon: liveCustomPolygon,
              themeName: resolvedTheme?.name,
              mode: liveDoc?.mode ?? activeDesign?.mode,
              lightingLabel: activeDesign ? copy.viz.lights[activeDesign.lighting.preset] : undefined,
              lightingDetail: liveLightingDetail,
              choiceCount: choiceCount > 0 ? choiceCount : undefined,
              preferences:
                selectedPreferences.length > 0 ? selectedPreferences.slice(0, 12) : undefined,
              highlights:
                highlights.length > 0
                  ? highlights.slice(0, 16).map((h) => ({
                      label: h.label,
                      value: h.value,
                      swatchHex: h.swatchHex,
                    }))
                  : undefined,
              surfaces: liveSurfaces && liveSurfaces.length > 0 ? liveSurfaces : undefined,
              openings: liveOpenings && liveOpenings.length > 0 ? liveOpenings : undefined,
              placedElements:
                livePlacedElements && livePlacedElements.length > 0 ? livePlacedElements : undefined,
              changesMade: liveChangesMade,
              captureBreakdown,
              studioNotes: briefNotes.trim() ? briefNotes.trim().slice(0, 1200) : undefined,
            }
          : undefined,
      previewImages: previewImagesPayload,
      packImages: packImagesList.length > 0 ? packImagesList : undefined,
      customArtwork: customArtworkPayload,
      inquiryContext: inquiryContext
        ? {
            kind: inquiryContext.kind,
            title: inquiryContext.title.slice(0, 140),
            subtitle: inquiryContext.subtitle?.slice(0, 160),
            badge: inquiryContext.badge?.slice(0, 80),
            imageSrc:
              inquiryContext.imageSrc && /^(\/|https:\/\/)/i.test(inquiryContext.imageSrc)
                ? inquiryContext.imageSrc.slice(0, 1000)
                : undefined,
            description: inquiryContext.description?.slice(0, 600),
            materials: inquiryContext.materials?.slice(0, 260),
            lighting: inquiryContext.lighting?.slice(0, 260),
            dimensions: inquiryContext.dimensions?.slice(0, 100),
            artist: inquiryContext.artist?.slice(0, 120),
            year: inquiryContext.year?.slice(0, 20),
            themeId: inquiryContext.themeId?.slice(0, 60),
            swatches: inquiryContext.swatches?.slice(0, 6).map((s) => ({
              hex: s.hex.slice(0, 16),
              name: s.name.slice(0, 60),
            })),
            sourceUrl: inquiryContext.sourceUrl?.slice(0, 240),
          }
        : undefined,
      consent: formData.get("consent") === "on",
      website: String(formData.get("website") ?? ""),
      turnstileToken: "pending-turnstile-widget",
    };

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = (await res.json().catch(() => null)) as {
        error?: string;
        id?: string;
        emailStatus?: "sent" | "failed";
      } | null;
      if (!res.ok) {
        throw new Error(body?.error ?? copy.contact.error);
      }
      if (body?.id) {
        setSavedEnquiryId(body.id);
      }
      if (body?.emailStatus === "failed") {
        setStatus("partial");
      } else {
        setStatus("success");
      }
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : copy.contact.error);
    }
  }

  const activeLightboxItem =
    lightboxIndex !== null ? lightboxItems[lightboxIndex] ?? null : null;

  return (
    <>
      <div className="grid w-full max-w-full gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        {/* LEFT COLUMN: Collapsible Attached 3D Studio Brief (always sticky on desktop; sticky when collapsed on mobile) */}
        <div
          className={`min-w-0 space-y-5 lg:sticky lg:top-[84px] lg:z-20 lg:col-span-5 lg:self-start ${
            !briefExpanded ? "sticky top-[68px] z-20 sm:top-[78px]" : ""
          }`}
        >
          {showBriefCard ? (
            <section
              aria-label="Your Studio Design Brief"
              data-lenis-prevent
              className={`glass-surface overscroll-contain w-full max-w-full rounded-2xl border border-[#DFD7CB] backdrop-blur-xl transition-shadow lg:max-h-[calc(100dvh-108px)] lg:overflow-y-auto [[data-appearance=burgundy]_&]:border-[#C89B54]/24 [[data-appearance=burgundy]_&]:bg-[#260A14]/88 ${
                !briefExpanded
                  ? "overflow-hidden bg-white/94 shadow-[0_14px_34px_-14px_rgba(24,10,15,0.16)] [[data-appearance=burgundy]_&]:shadow-[0_16px_38px_-14px_rgba(0,0,0,0.62)]"
                  : "bg-white/85 shadow-[0_8px_30px_-14px_rgba(24,10,15,0.08)] [[data-appearance=burgundy]_&]:shadow-[0_14px_36px_-14px_rgba(0,0,0,0.5)]"
              }`}
            >
              {/* Collapsible Dropdown Trigger Header */}
              <button
                type="button"
                aria-expanded={briefExpanded}
                onClick={() => setBriefExpanded((prev) => !prev)}
                className="flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-[#FAF8F4] sm:px-6 [[data-appearance=burgundy]_&]:hover:bg-[#330E1B]/80"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-micro text-[10px] tracking-[0.2em] text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                      YOUR STUDIO DESIGN BRIEF
                    </span>
                    {inquiryContext ? (
                      <span className="rounded-full border border-[#C89B54]/45 bg-[#FAF5EB] px-2.5 py-0.5 text-[10px] font-medium text-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#C89B54]/40 [[data-appearance=burgundy]_&]:bg-[#35101D] [[data-appearance=burgundy]_&]:text-[#E8C98F]">
                        {inquiryContext.kind === "lookbook" ? "Study Inquiry" : "Artwork Inquiry"}
                      </span>
                    ) : null}
                    {displayedSnapshots.length > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#DFD5C6] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-medium text-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#C89B54]/30 [[data-appearance=burgundy]_&]:bg-[#35101D] [[data-appearance=burgundy]_&]:text-[#E8C98F]">
                        <Camera size={10} aria-hidden="true" />
                        <span>
                          {displayedSnapshots.length}{" "}
                          {displayedSnapshots.length === 1 ? "view" : "views"}
                        </span>
                      </span>
                    ) : fromStudio ? (
                      <span className="rounded-full border border-[#DFD5C6] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-medium text-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#C89B54]/30 [[data-appearance=burgundy]_&]:bg-[#35101D] [[data-appearance=burgundy]_&]:text-[#E8C98F]">
                        From 3D Studio
                      </span>
                    ) : null}
                  </div>

                  {inquiryContext && !(activeDesign && activeRoomPack && resolvedTheme) ? (
                    <h2 className="font-display min-w-0 flex-1 line-clamp-2 text-base leading-snug text-[#180A0F] sm:truncate sm:text-xl [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                      {inquiryContext.title}
                    </h2>
                  ) : activeDesign && activeRoomPack && resolvedTheme ? (
                    <div className="flex items-center gap-2">
                      <span className="flex shrink-0 items-center" aria-hidden="true">
                        <span
                          className="h-3 w-3 rounded-full border border-[#180A0F]/20 [[data-appearance=burgundy]_&]:border-white/30"
                          style={{ backgroundColor: resolvedTheme.accentHex }}
                        />
                        {resolvedTheme.secondaryHex ? (
                          <span
                            className="-ml-1 h-3 w-3 rounded-full border border-[#180A0F]/20 [[data-appearance=burgundy]_&]:border-white/30"
                            style={{ backgroundColor: resolvedTheme.secondaryHex }}
                          />
                        ) : null}
                        <span
                          className="-ml-1 h-3 w-3 rounded-full border border-[#180A0F]/20 [[data-appearance=burgundy]_&]:border-white/30"
                          style={{ backgroundColor: resolvedTheme.washHex }}
                        />
                      </span>
                      <h2 className="font-display min-w-0 flex-1 line-clamp-2 text-base leading-snug text-[#180A0F] sm:truncate sm:text-xl [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                        {activeRoomPack.name} · {resolvedTheme.name}
                      </h2>
                      {design?.id ? (
                        <span className="sr-only">{design.id}</span>
                      ) : null}
                    </div>
                  ) : design ? (
                    <h2 className="font-display truncate text-lg text-[#180A0F] sm:text-xl [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                      {design.themeLabel ?? "Abuja Living Room"} · {design.id}
                    </h2>
                  ) : (
                    <h2 className="font-display truncate text-lg text-[#180A0F] sm:text-xl [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                      3D Studio Room Brief
                    </h2>
                  )}
                </div>

                <span
                  aria-hidden="true"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFD7CB] bg-[#FAF9F6] text-[#180A0F] [[data-appearance=burgundy]_&]:border-[#C89B54]/30 [[data-appearance=burgundy]_&]:bg-[#1A060C] [[data-appearance=burgundy]_&]:text-[#FAF9F6]"
                >
                  {briefExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </span>
              </button>

              {/* Streamlined Editorial Brief Body — zero nested-box clutter, full dossier on demand */}
              {briefExpanded ? (
                <div className="space-y-4 border-t border-[#EAE3D8] px-4 pt-4 pb-5 sm:px-6 [[data-appearance=burgundy]_&]:border-[#C89B54]/18">
                  {/* 0. Attached Lookbook Study / Gallery Artwork Inquiry Context */}
                  {inquiryContext ? (
                    <div className="overflow-hidden rounded-xl border border-[#DFD5C6] bg-[#FAF7F1] [[data-appearance=burgundy]_&]:border-[#C89B54]/28 [[data-appearance=burgundy]_&]:bg-[#1A060C]">
                      {inquiryContext.imageSrc ? (
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#180A0F]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={inquiryContext.imageSrc}
                            alt={inquiryContext.title}
                            className="h-full w-full object-cover"
                          />
                          {inquiryContext.badge ? (
                            <span className="absolute bottom-2 left-2.5 rounded-full bg-[#180A0F]/80 px-2.5 py-0.5 font-mono text-[9.5px] tracking-[0.14em] uppercase text-[#FAF9F6] backdrop-blur-sm">
                              {inquiryContext.badge}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                      <div className="space-y-2.5 p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                              {inquiryContext.kind === "lookbook"
                                ? "Inquired Lookbook Study"
                                : "Inquired Gallery Artwork"}
                            </p>
                            <h3 className="font-display mt-0.5 text-lg leading-snug text-[#180A0F] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                              {inquiryContext.title}
                            </h3>
                            {inquiryContext.subtitle ? (
                              <p className="text-[11.5px] text-[#6E5C62] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/68">
                                {inquiryContext.subtitle}
                              </p>
                            ) : null}
                          </div>
                          <button
                            type="button"
                            onClick={handleClearInquiryContext}
                            className="shrink-0 cursor-pointer font-mono text-[9.5px] tracking-[0.14em] uppercase text-[#6E5C62] underline underline-offset-2 hover:text-[#4A0E1E] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/58 [[data-appearance=burgundy]_&]:hover:text-[#E3C27A]"
                          >
                            Remove
                          </button>
                        </div>

                        {inquiryContext.description ? (
                          <p className="text-[12px] leading-relaxed text-[#2C1A20] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/82">
                            {inquiryContext.description}
                          </p>
                        ) : null}

                        {inquiryContext.swatches && inquiryContext.swatches.length > 0 ? (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {inquiryContext.swatches.map((sw) => (
                              <span
                                key={sw.name}
                                className="inline-flex items-center gap-1.5 text-[10.5px] text-[#4A353B] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/75"
                              >
                                <span
                                  aria-hidden="true"
                                  className="h-3 w-3 rounded-full border border-[#180A0F]/20 [[data-appearance=burgundy]_&]:border-white/25"
                                  style={{ backgroundColor: sw.hex }}
                                />
                                <span>{sw.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {inquiryContext.materials ||
                        inquiryContext.lighting ||
                        inquiryContext.dimensions ||
                        inquiryContext.artist ? (
                          <dl className="space-y-1 border-t border-[#EAE2D6] pt-2.5 text-[11px] [[data-appearance=burgundy]_&]:border-[#C89B54]/18">
                            {inquiryContext.materials ? (
                              <div>
                                <dt className="inline font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                  Materials:{" "}
                                </dt>
                                <dd className="inline text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/75">
                                  {inquiryContext.materials}
                                </dd>
                              </div>
                            ) : null}
                            {inquiryContext.lighting ? (
                              <div>
                                <dt className="inline font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                  Lighting:{" "}
                                </dt>
                                <dd className="inline text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/75">
                                  {inquiryContext.lighting}
                                </dd>
                              </div>
                            ) : null}
                            {inquiryContext.artist ? (
                              <div>
                                <dt className="inline font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                  Artist:{" "}
                                </dt>
                                <dd className="inline text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/75">
                                  {inquiryContext.artist}
                                  {inquiryContext.year ? ` (${inquiryContext.year})` : ""}
                                </dd>
                              </div>
                            ) : null}
                            {inquiryContext.dimensions ? (
                              <div>
                                <dt className="inline font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                  Dimensions:{" "}
                                </dt>
                                <dd className="inline text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/75">
                                  {inquiryContext.dimensions}
                                </dd>
                              </div>
                            ) : null}
                          </dl>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {/* 1. Primary Hero Capture + Compact Angle Strip */}
                  {displayedSnapshots[0] ? (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(0)}
                        className="group relative block w-full cursor-pointer overflow-hidden rounded-xl border border-[#E2D9CC] bg-[#180A0F] text-left [[data-appearance=burgundy]_&]:border-[#C89B54]/24"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={displayedSnapshots[0].dataUrl}
                          alt={`Bespoke room capture — ${displayedSnapshots[0].label}`}
                          className="aspect-[16/9] w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                        />
                        <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-[#180A0F]/85 via-[#180A0F]/35 to-transparent px-3 py-2 font-mono text-[10px] tracking-[0.12em] uppercase text-[#FAF9F6]">
                          <span className="truncate">
                            {displayedSnapshots[0].label}
                            {displayedSnapshots.length > 1
                              ? ` · ${displayedSnapshots.length} views`
                              : ""}
                          </span>
                          <Expand size={12} aria-hidden="true" className="shrink-0 opacity-85" />
                        </span>
                      </button>

                      {displayedSnapshots.length > 1 ? (
                        <div className="grid grid-cols-4 gap-1.5">
                          {(showAllSnapshots
                            ? displayedSnapshots.slice(1)
                            : displayedSnapshots.slice(1, 5)
                          ).map((snap, idx) => (
                            <button
                              key={`${snap.viewpointId}-${idx + 1}`}
                              type="button"
                              onClick={() => setLightboxIndex(idx + 1)}
                              aria-label={`Inspect ${snap.label} (${idx + 2} of ${displayedSnapshots.length})`}
                              className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-md border border-[#E2D9CC] bg-[#180A0F] [[data-appearance=burgundy]_&]:border-[#C89B54]/22"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={snap.dataUrl}
                                alt={`${activeRoomPack?.name ?? "Studio room"} — ${snap.label}`}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </button>
                          ))}
                        </div>
                      ) : null}

                      <div className="flex items-center justify-between gap-2">
                        {displayedSnapshots.length > 5 ? (
                          <button
                            type="button"
                            onClick={() => setShowAllSnapshots((prev) => !prev)}
                            className="cursor-pointer font-mono text-[10px] tracking-[0.14em] uppercase text-[#7A5E35] hover:underline [[data-appearance=burgundy]_&]:text-[#E3C27A]"
                          >
                            {showAllSnapshots
                              ? "Show fewer angles"
                              : `+ View all ${displayedSnapshots.length} captured angles`}
                          </button>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            saveBespokeRoomBrief(null);
                            void saveFullRoomSnapshots([]);
                          }}
                          className="cursor-pointer font-mono text-[9.5px] tracking-[0.14em] uppercase text-[#6E5C62] transition-colors hover:text-[#4A0E1E] hover:underline [[data-appearance=burgundy]_&]:text-[#FAF9F6]/55 [[data-appearance=burgundy]_&]:hover:text-[#E3C27A]"
                        >
                          Clear views
                        </button>
                      </div>
                    </div>
                  ) : null}

                  {/* 2. Single Hairline Spec Summary Strip (always reflects LIVE room dimensions!) + Edit in 3D */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#EAE3D8] py-2.5 [[data-appearance=burgundy]_&]:border-[#C89B54]/18">
                    <p className="font-mono text-[10.5px] tracking-[0.06em] text-[#5E4D52] tabular-nums [[data-appearance=burgundy]_&]:text-[#FAF9F6]/72">
                      {[
                        liveDimsDisplay,
                        liveSceneDoc
                          ? liveSceneDoc.mode === "renter"
                            ? "Renter"
                            : "Owner"
                          : activeDesign
                            ? activeDesign.mode === "renter"
                              ? "Renter"
                              : "Owner"
                            : null,
                        liveSceneDoc
                          ? copy.viz.lights[liveSceneDoc.lighting.preset]
                          : activeDesign
                            ? copy.viz.lights[activeDesign.lighting.preset]
                            : null,
                        choiceCount > 0 ? `${choiceCount} choices` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {activeDesign ? (
                      <Link
                        href={`/visualise#theme=${encodeURIComponent(activeDesign.themeId)}&room=${encodeURIComponent(activeDesign.roomId)}`}
                        className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#4A0E1E] underline underline-offset-4 hover:opacity-75 [[data-appearance=burgundy]_&]:text-[#E3C27A]"
                      >
                        Edit in 3D ↗
                      </Link>
                    ) : null}
                  </div>

                  {/* Attached Custom Drawn Floor Plan Blueprint Preview (if drawn in Floor Plan studio) */}
                  {floorPlanSketch?.imageDataUrl ? (
                    <div className="flex items-center justify-between gap-3 rounded-lg border border-[#EAE3D8] bg-[#FAF7F1] p-2.5 [[data-appearance=burgundy]_&]:border-[#C89B54]/22 [[data-appearance=burgundy]_&]:bg-[#1A060C]">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={floorPlanSketch.imageDataUrl}
                          alt="Client drawn room layout blueprint"
                          className="h-12 w-16 shrink-0 rounded border border-[#DFD5C6] object-cover [[data-appearance=burgundy]_&]:border-[#C89B54]/28"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#180A0F] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                            Drawn Floor Plan · {floorPlanSketch.widthM.toFixed(2)} × {floorPlanSketch.depthM.toFixed(2)} m
                          </p>
                          <p className="truncate text-[10.5px] text-[#6E5C62] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/62">
                            {floorPlanSketch.walls.length} walls · {floorPlanSketch.areaSqm.toFixed(1)} m² · attached to email
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLightboxIndex(displayedSnapshots.length)}
                        className="shrink-0 cursor-pointer font-mono text-[10px] tracking-[0.12em] uppercase text-[#4A0E1E] underline underline-offset-4 [[data-appearance=burgundy]_&]:text-[#E3C27A]"
                      >
                        Inspect
                      </button>
                    </div>
                  ) : null}

                  {/* 3. Live Configuration Narrative + Full Expandable Dossier (all live details stay cleanly in this dropdown!) */}
                  {activeBriefNarrative ? (
                    <p
                      className={`text-[12.5px] leading-[1.62] whitespace-pre-line text-[#2C1A20] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/88 ${
                        dossierOpen ? "" : "line-clamp-4"
                      }`}
                    >
                      {activeBriefNarrative}
                    </p>
                  ) : null}

                  {(liveBespokePicks.length > 0) ||
                  (roomBrief && !staleRoomMismatch && roomBrief.teamHighlights.length > 0) ||
                  highlights.length > 0 ||
                  selectedPreferences.length > 0 ||
                  customArtUrl ? (
                    <div>
                      <button
                        type="button"
                        aria-expanded={dossierOpen}
                        onClick={() => setDossierOpen((prev) => !prev)}
                        className="flex w-full cursor-pointer items-center justify-between py-1 font-mono text-[10px] tracking-[0.16em] uppercase text-[#7A5E35] transition-colors hover:text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#E3C27A] [[data-appearance=burgundy]_&]:hover:text-[#FAF9F6]"
                      >
                        <span>
                          {dossierOpen
                            ? "Hide full architectural dossier"
                            : "View full dossier (finishes, changes & artwork)"}
                        </span>
                        <span>{dossierOpen ? "−" : "+"}</span>
                      </button>

                      {dossierOpen ? (
                        <div className="mt-3 space-y-4 border-t border-[#EAE3D8] pt-3.5 [[data-appearance=burgundy]_&]:border-[#C89B54]/18">
                          {liveBespokePicks.length > 0 ? (
                            <div className="space-y-1.5">
                              <p className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                                Customisations Made ({liveBespokePicks.length})
                              </p>
                              <ul className="space-y-1.5 text-[11.5px] leading-snug text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/78">
                                {liveBespokePicks.map((pick) => (
                                  <li key={pick.id} className="flex items-start gap-2">
                                    <span
                                      aria-hidden="true"
                                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C89B54]"
                                      style={pick.swatchHex ? { backgroundColor: pick.swatchHex } : undefined}
                                    />
                                    <span>
                                      <strong className="font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                        {pick.title}
                                      </strong>{" "}
                                      · {pick.materialSummary}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : null}

                          {roomBrief && !staleRoomMismatch && roomBrief.teamHighlights.length > 0 ? (
                            <ul className="space-y-1.5 text-[11.5px] leading-snug text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/75">
                              {roomBrief.teamHighlights.slice(0, 6).map((line, i) => (
                                <li key={i} className="flex items-start gap-2">
                                  <span
                                    aria-hidden="true"
                                    className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#C89B54]"
                                  />
                                  <span>{line}</span>
                                </li>
                              ))}
                            </ul>
                          ) : null}

                          {customArtUrl ? (
                            <div className="flex items-center justify-between gap-3 border-t border-[#EAE3D8] pt-3 [[data-appearance=burgundy]_&]:border-[#C89B54]/16">
                              <div className="flex min-w-0 items-center gap-2.5">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={customArtUrl}
                                  alt="Your uploaded artwork"
                                  className="h-11 w-11 shrink-0 rounded-md border border-[#DFD5C6] object-cover [[data-appearance=burgundy]_&]:border-[#C89B54]/30"
                                />
                                <div className="min-w-0">
                                  <p className="flex items-center gap-1.5 text-xs font-medium text-[#180A0F] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                    <ImageIcon size={12} aria-hidden="true" className="text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]" />
                                    <span>Attached wall artwork</span>
                                  </p>
                                  <p className="truncate text-[11px] text-[#6E5C62] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/62">
                                    Included with your studio email
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setLightboxIndex(
                                    displayedSnapshots.length +
                                      (floorPlanSketch?.imageDataUrl ? 1 : 0),
                                  )
                                }
                                className="shrink-0 cursor-pointer font-mono text-[10px] tracking-[0.12em] uppercase text-[#4A0E1E] underline underline-offset-4 [[data-appearance=burgundy]_&]:text-[#E3C27A]"
                              >
                                Inspect
                              </button>
                            </div>
                          ) : null}

                          {highlights.length > 0 ? (
                            <dl className="divide-y divide-[#EAE2D6] border-t border-[#EAE2D6] [[data-appearance=burgundy]_&]:divide-[#C89B54]/14 [[data-appearance=burgundy]_&]:border-[#C89B54]/14">
                              {highlights.map((item) => (
                                <div
                                  key={item.key}
                                  className="flex items-center justify-between gap-3 py-2 text-xs"
                                >
                                  <dt className="flex items-center gap-2 text-[#6E5C62] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/62">
                                    {item.swatchHex ? (
                                      <span
                                        aria-hidden="true"
                                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#180A0F]/20 [[data-appearance=burgundy]_&]:border-white/30"
                                        style={{ backgroundColor: item.swatchHex }}
                                      />
                                    ) : null}
                                    <span>{item.label}</span>
                                  </dt>
                                  <dd className="truncate text-right font-medium text-[#180A0F] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                    {item.value}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          ) : null}

                          {selectedPreferences.length > 0 ? (
                            <p className="border-t border-[#EAE2D6] pt-2.5 text-[11px] text-[#5E4D52] [[data-appearance=burgundy]_&]:border-[#C89B54]/14 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/70">
                              <strong className="font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                Preferences:{" "}
                              </strong>
                              {selectedPreferences.join(" · ")}
                            </p>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <p className="border-t border-[#EAE3D8] pt-2.5 font-mono text-[9.5px] tracking-[0.12em] uppercase text-[#6E5C62] [[data-appearance=burgundy]_&]:border-[#C89B54]/14 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/52">
                    Attached automatically as a downloadable .zip design pack · views, finishes &amp; brief
                  </p>
                </div>
              ) : null}
            </section>
          ) : null}

          {siteConfig.address || siteConfig.email || whatsappE164 ? (
            <div className="space-y-3 pt-1">
              {siteConfig.address ? (
                <p className="text-xs text-[#3B2A30] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/78">
                  {siteConfig.address}
                </p>
              ) : null}
              {siteConfig.email ? (
                <p className="text-xs">
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="font-medium text-[#4A0E1E] underline underline-offset-4 [[data-appearance=burgundy]_&]:text-[#E3C27A]"
                  >
                    {siteConfig.email}
                  </a>
                </p>
              ) : null}
              <WhatsAppButton e164={whatsappE164} variant="light" />
            </div>
          ) : null}
        </div>

        {/* RIGHT COLUMN: Minimalist Swiss/Architectural Bracket-Label Consultation Form */}
        <form onSubmit={handleSubmit} className="min-w-0 space-y-8 sm:space-y-9 lg:col-span-7">
          {/* Honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>

          {/* [ YOUR NAME ] — direct inline bracket input */}
          <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
            <input
              required
              minLength={2}
              name="name"
              type="text"
              autoComplete="name"
              aria-label="Your name"
              placeholder="[ YOUR NAME ]"
              className="underline-field font-display w-full bg-transparent py-3 text-2xl tracking-[-0.01em] text-[#180A0F] outline-none placeholder:font-display placeholder:text-[#180A0F] placeholder:opacity-95 sm:text-[28px] [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:placeholder:text-[#FAF9F6]/82"
            />
          </div>

          {/* [ YOUR EMAIL ] — direct inline bracket input */}
          <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
            <input
              required
              name="email"
              type="email"
              autoComplete="email"
              aria-label="Your email"
              placeholder="[ YOUR EMAIL ]"
              className="underline-field font-display w-full bg-transparent py-3 text-2xl tracking-[-0.01em] text-[#180A0F] outline-none placeholder:font-display placeholder:text-[#180A0F] placeholder:opacity-95 sm:text-[28px] [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:placeholder:text-[#FAF9F6]/82"
            />
          </div>

          {/* [ PHONE / WHATSAPP ] & [ CITY ] */}
          <div className="grid gap-8 sm:grid-cols-2">
            <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                aria-label="Phone or WhatsApp number"
                placeholder="[ PHONE / WHATSAPP ]"
                className="underline-field font-display w-full bg-transparent py-3 text-xl tracking-[-0.01em] text-[#180A0F] outline-none placeholder:font-display placeholder:text-[#180A0F] placeholder:opacity-95 sm:text-2xl [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:placeholder:text-[#FAF9F6]/82"
              />
            </div>

            <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
              <input
                name="city"
                type="text"
                aria-label="City"
                placeholder="[ CITY · ABUJA ]"
                className="underline-field font-display w-full bg-transparent py-3 text-xl tracking-[-0.01em] text-[#180A0F] outline-none placeholder:font-display placeholder:text-[#180A0F] placeholder:opacity-95 sm:text-2xl [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:placeholder:text-[#FAF9F6]/82"
              />
            </div>
          </div>

          {/* [ PROPERTY TYPE ] & [ OWN OR RENT ] */}
          <div className="grid gap-8 sm:grid-cols-2">
            <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
              <select
                name="propertyType"
                value={propertyTypeValue}
                onChange={(e) => setDraftPropertyType(e.target.value)}
                aria-label="Property type"
                className="underline-field font-display w-full cursor-pointer bg-transparent py-3 text-xl tracking-[-0.01em] text-[#180A0F] outline-none sm:text-2xl [[data-appearance=burgundy]_&]:text-[#FAF9F6] [&>option]:bg-[#FAF9F6] [&>option]:text-[#180A0F] [[data-appearance=burgundy]_&>option]:bg-[#1B070E] [[data-appearance=burgundy]_&>option]:text-[#FAF9F6]"
              >
                <option value="">[ PROPERTY TYPE ]</option>
                <option value="apartment">Apartment</option>
                <option value="house">House</option>
                <option value="villa">Villa</option>
                <option value="office">Office</option>
                <option value="shop">Shop / Commercial</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
              <select
                name="ownership"
                value={ownershipValue}
                onChange={(e) => setDraftOwnership(e.target.value)}
                aria-label="Own or rent"
                className="underline-field font-display w-full cursor-pointer bg-transparent py-3 text-xl tracking-[-0.01em] text-[#180A0F] outline-none sm:text-2xl [[data-appearance=burgundy]_&]:text-[#FAF9F6] [&>option]:bg-[#FAF9F6] [&>option]:text-[#180A0F] [[data-appearance=burgundy]_&>option]:bg-[#1B070E] [[data-appearance=burgundy]_&>option]:text-[#FAF9F6]"
              >
                <option value="">[ OWN OR RENT ]</option>
                <option value="own">I own</option>
                <option value="rent">I rent</option>
                <option value="unsure">Not sure yet</option>
              </select>
            </div>
          </div>

          {/* [ CUSTOMER PREFERENCES ] */}
          <div className="space-y-3 pt-1" role="group" aria-labelledby="preferences-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span
                id="preferences-heading"
                className="font-display block text-lg tracking-[-0.01em] text-[#180A0F] uppercase sm:text-xl [[data-appearance=burgundy]_&]:text-[#FAF9F6]"
              >
                [ CUSTOMER PREFERENCES ]
              </span>
              {selectedPreferences.length > 0 ? (
                <span className="text-[11px] font-medium tracking-[0.14em] text-[#4A0E1E] uppercase [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                  {selectedPreferences.length} selected
                </span>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-2">
              {CUSTOMER_PREFERENCE_OPTIONS.map((option) => {
                const isSelected = selectedPreferences.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleCustomerPreference(option)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A0E1E] ${
                      isSelected
                        ? "border-[#180A0F] bg-[#180A0F] text-[#FAF9F6] [[data-appearance=burgundy]_&]:border-[#E3C27A] [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B]"
                        : "border-[#D5CBBF] bg-white/75 text-[#3B2A30] hover:border-[#4A0E1E] hover:text-[#180A0F] [[data-appearance=burgundy]_&]:border-[#C89B54]/28 [[data-appearance=burgundy]_&]:bg-[#260A14]/75 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/85 [[data-appearance=burgundy]_&]:hover:border-[#E3C27A]/70 [[data-appearance=burgundy]_&]:hover:text-[#FAF9F6]"
                    }`}
                  >
                    {isSelected ? <Check size={12} aria-hidden="true" /> : null}
                    <span>{option}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* [ MESSAGE ] — direct inline bracket textarea */}
          <div className="border-b-2 border-[#180A0F] transition-colors focus-within:border-[#4A0E1E] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:focus-within:border-[#E3C27A]">
            <textarea
              required={!roomBrief}
              minLength={roomBrief ? undefined : 10}
              name="message"
              rows={4}
              aria-label="Message and studio notes"
              value={messageValue}
              onChange={(e) => setDraftMessage(e.target.value)}
              placeholder={
                roomBrief
                  ? "[ OPTIONAL PERSONAL NOTES OR TIMELINE ]"
                  : "[ MESSAGE & STUDIO NOTES ]"
              }
              className="underline-field font-display w-full resize-y bg-transparent py-3 text-2xl tracking-[-0.01em] text-[#180A0F] outline-none placeholder:font-display placeholder:text-[#180A0F] placeholder:opacity-95 sm:text-[26px] [[data-appearance=burgundy]_&]:text-[#FAF9F6] [[data-appearance=burgundy]_&]:placeholder:text-[#FAF9F6]/82"
            />
          </div>

          {/* Privacy Consent Checkbox */}
          <label className="flex items-start gap-3 text-xs leading-relaxed text-[#5E4D52] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/72">
            <input
              required
              type="checkbox"
              name="consent"
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#4A0E1E] [[data-appearance=burgundy]_&]:accent-[#E3C27A]"
            />
            <span>{copy.contact.consentPlaceholder}</span>
          </label>

          {/* Status Feedback */}
          {status === "success" ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-lg border border-[#2F6B4F]/25 bg-[#2F6B4F]/10 p-4 text-sm text-[#2F6B4F] [[data-appearance=burgundy]_&]:border-[#52B788]/35 [[data-appearance=burgundy]_&]:bg-[#1B4332]/45 [[data-appearance=burgundy]_&]:text-[#B7E4C7]"
            >
              {copy.contact.success}
              {savedEnquiryId ? ` (Ref: ${savedEnquiryId})` : ""}
            </p>
          ) : null}
          {status === "partial" ? (
            <div
              role="alert"
              className="space-y-3 rounded-lg border border-[#C89B54]/45 bg-[#FAF4E8] p-4 text-sm text-[#3E2A14] [[data-appearance=burgundy]_&]:border-[#E3C27A]/40 [[data-appearance=burgundy]_&]:bg-[#3D2411]/55 [[data-appearance=burgundy]_&]:text-[#F8E5B8]"
            >
              <p className="font-medium">
                We saved your consultation request
                {savedEnquiryId ? ` (Ref: ${savedEnquiryId})` : ""}, but our email notification
                could not be delivered automatically right now.
              </p>
              <p className="text-xs leading-relaxed opacity-90">
                Please tap WhatsApp below to reach the studio immediately, or submit again in a
                moment.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <WhatsAppButton e164={whatsappE164} variant="light" />
                {siteConfig.email ? (
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="text-xs font-medium underline underline-offset-4"
                  >
                    Email {siteConfig.email}
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}
          {status === "error" ? (
            <p
              role="alert"
              className="rounded-lg border border-[#9B1C2E]/25 bg-[#9B1C2E]/10 p-4 text-sm text-[#9B1C2E] [[data-appearance=burgundy]_&]:border-[#F28482]/40 [[data-appearance=burgundy]_&]:bg-[#590D22]/55 [[data-appearance=burgundy]_&]:text-[#FFD6DA]"
            >
              {errorMsg || copy.contact.error}
            </p>
          ) : null}

          {/* Architectural Submit CTA */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={status === "submitting"}
              className="btn-aureve inline-flex cursor-pointer items-center justify-center rounded-sm bg-[#180A0F] px-12 py-4 text-xs font-medium tracking-[0.22em] text-[#FAF9F6] uppercase transition-all hover:bg-[#4A0E1E] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A0E1E] [[data-appearance=burgundy]_&]:border [[data-appearance=burgundy]_&]:border-[#E3C27A]/60 [[data-appearance=burgundy]_&]:bg-[#E8C98F] [[data-appearance=burgundy]_&]:text-[#16050B] [[data-appearance=burgundy]_&]:hover:bg-[#FAF9F6]"
            >
              {status === "submitting" ? "SENDING…" : "SUBMIT"}
            </button>
          </div>
        </form>
      </div>

      {/* Full-Resolution Multi-Angle Room Snapshot & Artwork Lightbox Modal */}
      {activeLightboxItem ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Inspecting ${activeLightboxItem.label}`}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#140509]/88 p-4 backdrop-blur-md sm:p-8"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#C89B54]/40 bg-[#1B080E] text-[#FAF9F6] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#C89B54]/20 px-5 py-3.5">
              <div>
                <p className="font-micro text-[10px] tracking-[0.2em] text-[#E3C27A]">
                  {lightboxIndex !== null
                    ? `${lightboxIndex + 1} / ${lightboxItems.length} · ${activeLightboxItem.label}`
                    : activeLightboxItem.label}
                </p>
                <p className="font-display mt-0.5 text-lg text-[#FAF9F6]">
                  {activeLightboxItem.caption}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close image preview"
                className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#C89B54]/35 text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="relative bg-black/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activeLightboxItem.src}
                alt={activeLightboxItem.caption}
                className="max-h-[72dvh] w-full object-contain"
              />

              {lightboxItems.length > 1 ? (
                <>
                  <button
                    type="button"
                    aria-label="Previous angle"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? 0
                          : (prev - 1 + lightboxItems.length) % lightboxItems.length,
                      )
                    }
                    className="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#C89B54]/40 bg-[#140509]/75 text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next angle"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null ? 0 : (prev + 1) % lightboxItems.length,
                      )
                    }
                    className="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[#C89B54]/40 bg-[#140509]/75 text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-[#FAF9F6]/80">
              <span>
                {lightboxIndex !== null
                  ? `View ${lightboxIndex + 1} of ${lightboxItems.length}`
                  : "Room view"}
              </span>
              <div className="flex items-center gap-3">
                {lightboxItems.length > 1 ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((prev) =>
                          prev === null
                            ? 0
                            : (prev - 1 + lightboxItems.length) % lightboxItems.length,
                        )
                      }
                      className="cursor-pointer rounded-full border border-[#C89B54]/30 px-3 py-1 text-[11px] text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                    >
                      Prev ←
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxIndex((prev) =>
                          prev === null ? 0 : (prev + 1) % lightboxItems.length,
                        )
                      }
                      className="cursor-pointer rounded-full border border-[#C89B54]/30 px-3 py-1 text-[11px] text-[#FAF9F6] transition-colors hover:bg-[#4A0E1E]"
                    >
                      Next →
                    </button>
                  </div>
                ) : null}
                <span className="text-[11px] text-[#E3C27A]">Press Esc to close</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
