import type { MaterialChoice, SceneDocument, SceneObject } from "@/lib/scene/schema";
import { getMaterialById } from "@/lib/scene/catalog";
import { setBespokeEditCount } from "@/lib/design-session";

export type StoredBespokePick = {
  id: string;
  focusKind: "surface" | "object";
  focusTargetId: string;
  title: string;
  materialSummary: string;
  swatchHex?: string;
  zoneLabel: string;
};

const BESPOKE_TARGETS_KEY = "aureve:bespoke-targets";
const BESPOKE_PICKS_KEY = "aureve:bespoke-picks";
const BESPOKE_EVENT = "aureve:bespoke-targets-change";
const EMPTY_BESPOKE: string[] = [];
const EMPTY_PICKS: StoredBespokePick[] = [];

let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY_BESPOKE;
let cachedPicksRaw: string | null = null;
let cachedPicks: StoredBespokePick[] = EMPTY_PICKS;

export function readStoredBespokeTargetIds(): string[] {
  if (typeof window === "undefined") return EMPTY_BESPOKE;
  try {
    const raw = window.localStorage.getItem(BESPOKE_TARGETS_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedList = EMPTY_BESPOKE;
      return EMPTY_BESPOKE;
    }
    if (raw === cachedRaw) return cachedList;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_BESPOKE;
    cachedRaw = raw;
    cachedList = parsed.filter((v): v is string => typeof v === "string");
    return cachedList;
  } catch {
    return EMPTY_BESPOKE;
  }
}

export function readStoredBespokePicks(): StoredBespokePick[] {
  if (typeof window === "undefined") return EMPTY_PICKS;
  try {
    const raw = window.localStorage.getItem(BESPOKE_PICKS_KEY);
    if (!raw) {
      cachedPicksRaw = null;
      cachedPicks = EMPTY_PICKS;
      return EMPTY_PICKS;
    }
    if (raw === cachedPicksRaw) return cachedPicks;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY_PICKS;
    cachedPicksRaw = raw;
    cachedPicks = parsed.filter(
      (v): v is StoredBespokePick =>
        Boolean(v) &&
        typeof v === "object" &&
        typeof (v as StoredBespokePick).id === "string" &&
        typeof (v as StoredBespokePick).title === "string",
    );
    return cachedPicks;
  } catch {
    return EMPTY_PICKS;
  }
}

export function saveActiveBespokeTargets(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const unique = Array.from(new Set(ids));
    const serialized = JSON.stringify(unique);
    if (serialized === cachedRaw) return;
    if (unique.length === 0) window.localStorage.removeItem(BESPOKE_TARGETS_KEY);
    else window.localStorage.setItem(BESPOKE_TARGETS_KEY, serialized);
    cachedRaw = unique.length === 0 ? null : serialized;
    cachedList = unique.length === 0 ? EMPTY_BESPOKE : unique;
    setBespokeEditCount(unique.length);
    window.dispatchEvent(new Event(BESPOKE_EVENT));
  } catch {
    // Storage blocked
  }
}

export function saveActiveBespokePicks(picks: StoredBespokePick[]): void {
  if (typeof window === "undefined") return;
  try {
    const ids = Array.from(new Set(picks.map((p) => p.id)));
    const serializedPicks = JSON.stringify(picks);
    const serializedIds = JSON.stringify(ids);
    if (serializedPicks === cachedPicksRaw && serializedIds === cachedRaw) return;
    if (picks.length === 0) {
      window.localStorage.removeItem(BESPOKE_PICKS_KEY);
      window.localStorage.removeItem(BESPOKE_TARGETS_KEY);
      cachedPicksRaw = null;
      cachedPicks = EMPTY_PICKS;
      cachedRaw = null;
      cachedList = EMPTY_BESPOKE;
    } else {
      window.localStorage.setItem(BESPOKE_PICKS_KEY, serializedPicks);
      window.localStorage.setItem(BESPOKE_TARGETS_KEY, serializedIds);
      cachedPicksRaw = serializedPicks;
      cachedPicks = picks;
      cachedRaw = serializedIds;
      cachedList = ids;
    }
    setBespokeEditCount(picks.length);
    window.dispatchEvent(new Event(BESPOKE_EVENT));
  } catch {
    // Storage blocked
  }
}

export { BESPOKE_EVENT };

function canonicalSurfaceKey(key: string): string {
  return key === "wall_main" ? "wall" : key === "wall_feature" ? "feature_wall" : key;
}

function customMaterialChanged(
  cur: MaterialChoice["customMaterial"],
  base: MaterialChoice["customMaterial"],
): boolean {
  if (!cur && !base) return false;
  if (!cur || !base) return true;
  return (
    cur.name !== base.name ||
    cur.family !== base.family ||
    Math.abs(cur.roughness - base.roughness) > 0.01 ||
    Math.abs(cur.metalness - base.metalness) > 0.01 ||
    Math.abs((cur.sheen ?? 0) - (base.sheen ?? 0)) > 0.01 ||
    Math.abs((cur.opacity ?? 1) - (base.opacity ?? 1)) > 0.01 ||
    (cur.sourceImageUrl ?? "") !== (base.sourceImageUrl ?? "")
  );
}

function materialChoiceChanged(
  cur: MaterialChoice | undefined,
  base: MaterialChoice | undefined,
): boolean {
  if (!cur && !base) return false;
  if (!cur || !base) return true;
  const uvChanged =
    (cur.uvScaleM === undefined) !== (base.uvScaleM === undefined) ||
    (cur.uvScaleM !== undefined &&
      base.uvScaleM !== undefined &&
      Math.abs(cur.uvScaleM - base.uvScaleM) > 0.01);
  return (
    cur.materialId !== base.materialId ||
    (cur.tint ?? "") !== (base.tint ?? "") ||
    (cur.customColor ?? "") !== (base.customColor ?? "") ||
    (cur.pattern ?? "") !== (base.pattern ?? "") ||
    (cur.grainDirection ?? "") !== (base.grainDirection ?? "") ||
    uvChanged ||
    customMaterialChanged(cur.customMaterial, base.customMaterial)
  );
}

function surfaceChanged(
  cur: MaterialChoice | undefined,
  base: MaterialChoice | undefined,
): boolean {
  return materialChoiceChanged(cur, base);
}

function partsChanged(cur: SceneObject["parts"], base: SceneObject["parts"]): boolean {
  const curKeys = Object.keys(cur);
  const baseKeys = Object.keys(base);
  if (curKeys.length !== baseKeys.length) return true;
  for (const k of curKeys) {
    if (materialChoiceChanged(cur[k], base[k])) {
      return true;
    }
  }
  return false;
}

function stateChanged(cur: SceneObject["state"], base: SceneObject["state"]): boolean {
  return (
    (cur?.drawerOpen ?? false) !== (base?.drawerOpen ?? false) ||
    (cur?.doorOpen ?? false) !== (base?.doorOpen ?? false) ||
    Math.abs((cur?.curtainOpen ?? 0) - (base?.curtainOpen ?? 0)) > 0.05 ||
    (cur?.lightOn ?? true) !== (base?.lightOn ?? true) ||
    (cur?.fanSpinning ?? false) !== (base?.fanSpinning ?? false)
  );
}

function parametricSpecChanged(
  cur: SceneObject["parametricSpec"],
  base: SceneObject["parametricSpec"],
): boolean {
  if (!cur && !base) return false;
  if (!cur || !base) return true;
  if (
    (cur.sourcePrompt ?? "") !== (base.sourcePrompt ?? "") ||
    (cur.sizeAssumption ?? "") !== (base.sizeAssumption ?? "") ||
    (cur.externalGlbUrl ?? "") !== (base.externalGlbUrl ?? "") ||
    cur.parts.length !== base.parts.length
  ) {
    return true;
  }
  for (let i = 0; i < cur.parts.length; i += 1) {
    const cp = cur.parts[i]!;
    const bp = base.parts[i]!;
    if (
      cp.id !== bp.id ||
      cp.label !== bp.label ||
      cp.shape !== bp.shape ||
      cp.materialFamily !== bp.materialFamily ||
      cp.color !== bp.color ||
      Math.abs(cp.roughness - bp.roughness) > 0.01 ||
      Math.abs(cp.metalness - bp.metalness) > 0.01 ||
      Math.abs(cp.position[0] - bp.position[0]) > 0.005 ||
      Math.abs(cp.position[1] - bp.position[1]) > 0.005 ||
      Math.abs(cp.position[2] - bp.position[2]) > 0.005 ||
      Math.abs(cp.rotation[0] - bp.rotation[0]) > 0.01 ||
      Math.abs(cp.rotation[1] - bp.rotation[1]) > 0.01 ||
      Math.abs(cp.rotation[2] - bp.rotation[2]) > 0.01 ||
      Math.abs(cp.size[0] - bp.size[0]) > 0.005 ||
      Math.abs(cp.size[1] - bp.size[1]) > 0.005 ||
      Math.abs(cp.size[2] - bp.size[2]) > 0.005
    ) {
      return true;
    }
  }
  return false;
}

function objectChanged(cur: SceneObject, base: SceneObject | undefined): boolean {
  if (!base) return cur.visible;
  if (cur.visible !== base.visible) return true;
  if (cur.catalogId !== base.catalogId) return true;
  if ((cur.customArtUrl ?? "") !== (base.customArtUrl ?? "")) return true;
  if (stateChanged(cur.state, base.state)) return true;
  if (parametricSpecChanged(cur.parametricSpec, base.parametricSpec)) return true;
  if (
    Math.abs(cur.dimsM.w - base.dimsM.w) > 0.02 ||
    Math.abs(cur.dimsM.d - base.dimsM.d) > 0.02 ||
    Math.abs(cur.dimsM.h - base.dimsM.h) > 0.02
  ) {
    return true;
  }
  if (
    Math.abs(cur.transform.position[0] - base.transform.position[0]) > 0.05 ||
    Math.abs(cur.transform.position[1] - base.transform.position[1]) > 0.05 ||
    Math.abs(cur.transform.position[2] - base.transform.position[2]) > 0.05 ||
    Math.abs(cur.transform.rotationY - base.transform.rotationY) > 0.05 ||
    Math.abs(cur.transform.scale[0] - base.transform.scale[0]) > 0.01 ||
    Math.abs(cur.transform.scale[1] - base.transform.scale[1]) > 0.01 ||
    Math.abs(cur.transform.scale[2] - base.transform.scale[2]) > 0.01
  ) {
    return true;
  }
  return partsChanged(cur.parts, base.parts);
}

/**
 * Computes strictly the IDs of surfaces and furniture/decor pieces that the user
 * intentionally added, swapped, resized, moved, opened, or restyled relative to
 * the room's starting template baseline.
 */
export function computeBespokeTargetIds(
  doc: SceneDocument,
  baselineDoc: SceneDocument | null | undefined,
): string[] {
  if (!baselineDoc) return [];

  const changed: string[] = [];
  const seenSurfaces = new Set<string>();

  for (const [sKey, sChoice] of Object.entries(doc.room.surfaces) as Array<
    [keyof SceneDocument["room"]["surfaces"], MaterialChoice]
  >) {
    if (!surfaceChanged(sChoice, baselineDoc.room.surfaces[sKey])) continue;
    const canonical = canonicalSurfaceKey(String(sKey));
    if (seenSurfaces.has(canonical)) continue;
    seenSurfaces.add(canonical);
    changed.push(String(sKey));
  }

  for (const obj of Object.values(doc.objects)) {
    const baseObj = baselineDoc.objects[obj.id];
    if (!objectChanged(obj, baseObj) || !obj.visible) continue;
    changed.push(obj.id);
  }

  return changed;
}

function surfaceDisplayTitle(key: string): string {
  switch (key) {
    case "floor":
      return "Flooring";
    case "wall":
    case "wall_main":
      return "Main Walls";
    case "feature_wall":
    case "wall_feature":
      return "Feature Wall";
    case "ceiling":
      return "Ceiling";
    default:
      return key.replace(/_/g, " ");
  }
}

function categoryZoneLabel(category: string): string {
  const c = category.toLowerCase();
  if (c === "sofa" || c === "chair" || c === "footrest") return "Seating & Lounge";
  if (
    c === "chandelier" ||
    c === "pendant" ||
    c === "flush-light" ||
    c === "floor-lamp" ||
    c === "table-lamp" ||
    c === "wall-sconce"
  ) {
    return "Lighting & Atmosphere";
  }
  if (
    c === "coffee-table" ||
    c === "dining-table" ||
    c === "desk" ||
    c === "shelf" ||
    c === "storage" ||
    c === "media-unit" ||
    c === "wardrobe" ||
    c === "kitchen-island" ||
    c === "cabinetry" ||
    c === "bed" ||
    c === "bedside-table"
  ) {
    return "Tables & Storage";
  }
  return "Textiles, Art & Fixtures";
}

/**
 * Computes rich summaries for every surface or furniture piece the user intentionally
 * added, swapped, resized, moved, opened, or restyled relative to the baseline room,
 * so the "My design" drawer outside /visualise displays the exact same custom picks
 * counted in the header badge.
 */
export function computeBespokePicks(
  doc: SceneDocument,
  baselineDoc: SceneDocument | null | undefined,
): StoredBespokePick[] {
  if (!baselineDoc) return [];

  const picks: StoredBespokePick[] = [];
  const seenSurfaces = new Set<string>();

  for (const [sKey, sChoice] of Object.entries(doc.room.surfaces) as Array<
    [keyof SceneDocument["room"]["surfaces"], MaterialChoice]
  >) {
    if (!surfaceChanged(sChoice, baselineDoc.room.surfaces[sKey])) continue;
    const canonical = canonicalSurfaceKey(String(sKey));
    if (seenSurfaces.has(canonical)) continue;
    seenSurfaces.add(canonical);
    const matDef = getMaterialById(sChoice.materialId);
    const hex = sChoice.customColor ?? sChoice.tint ?? matDef?.defaultHex;
    picks.push({
      id: sKey,
      focusKind: "surface",
      focusTargetId: canonical,
      title: surfaceDisplayTitle(sKey),
      materialSummary: matDef?.name ?? sChoice.materialId,
      swatchHex: hex,
      zoneLabel: "Architectural Shell",
    });
  }

  for (const obj of Object.values(doc.objects)) {
    const baseObj = baselineDoc.objects[obj.id];
    if (!objectChanged(obj, baseObj) || !obj.visible) continue;
    const partEntries = Object.values(obj.parts);
    const firstPart = partEntries[0];
    const matNames = Array.from(
      new Set(
        partEntries
          .map((p) => getMaterialById(p.materialId)?.name ?? p.materialId)
          .filter(Boolean),
      ),
    );
    picks.push({
      id: obj.id,
      focusKind: "object",
      focusTargetId: obj.slotId ?? obj.id,
      title: obj.label,
      materialSummary: matNames.join(" · ") || "Studio finish",
      swatchHex: firstPart?.customColor ?? firstPart?.tint,
      zoneLabel: categoryZoneLabel(obj.category),
    });
  }

  return picks;
}
