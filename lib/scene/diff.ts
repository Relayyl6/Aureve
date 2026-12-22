import type { MaterialChoice, SceneDocument, SceneObject } from "@/lib/scene/schema";
import { setBespokeEditCount } from "@/lib/design-session";

const BESPOKE_TARGETS_KEY = "aureve:bespoke-targets";
const BESPOKE_EVENT = "aureve:bespoke-targets-change";
const EMPTY_BESPOKE: string[] = [];

let cachedRaw: string | null = null;
let cachedList: string[] = EMPTY_BESPOKE;

export function readStoredBespokeTargetIds(): string[] {
  if (typeof window === "undefined") return EMPTY_BESPOKE;
  try {
    const raw = window.localStorage.getItem(BESPOKE_TARGETS_KEY);
    if (!raw) return EMPTY_BESPOKE;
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

export { BESPOKE_EVENT };

function surfaceChanged(
  cur: MaterialChoice | undefined,
  base: MaterialChoice | undefined,
): boolean {
  if (!cur && !base) return false;
  if (!cur || !base) return true;
  return (
    cur.materialId !== base.materialId ||
    (cur.tint ?? "") !== (base.tint ?? "") ||
    (cur.customColor ?? "") !== (base.customColor ?? "") ||
    (cur.pattern ?? "") !== (base.pattern ?? "")
  );
}

function partsChanged(cur: SceneObject["parts"], base: SceneObject["parts"]): boolean {
  const curKeys = Object.keys(cur);
  const baseKeys = Object.keys(base);
  if (curKeys.length !== baseKeys.length) return true;
  for (const k of curKeys) {
    const c = cur[k];
    const b = base[k];
    if (!c || !b) return true;
    if (
      c.materialId !== b.materialId ||
      (c.tint ?? "") !== (b.tint ?? "") ||
      (c.customColor ?? "") !== (b.customColor ?? "")
    ) {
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
    (cur?.lightOn ?? true) !== (base?.lightOn ?? true)
  );
}

function objectChanged(cur: SceneObject, base: SceneObject | undefined): boolean {
  if (!base) return cur.visible;
  if (cur.visible !== base.visible) return true;
  if (cur.catalogId !== base.catalogId) return true;
  if ((cur.customArtUrl ?? "") !== (base.customArtUrl ?? "")) return true;
  if (stateChanged(cur.state, base.state)) return true;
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
    Math.abs(cur.transform.rotationY - base.transform.rotationY) > 0.05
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

  for (const [sKey, sChoice] of Object.entries(doc.room.surfaces) as Array<
    [keyof SceneDocument["room"]["surfaces"], MaterialChoice]
  >) {
    if (surfaceChanged(sChoice, baselineDoc.room.surfaces[sKey])) {
      changed.push(sKey);
    }
  }

  for (const obj of Object.values(doc.objects)) {
    const baseObj = baselineDoc.objects[obj.id];
    if (objectChanged(obj, baseObj)) {
      changed.push(obj.id);
    }
  }

  return changed;
}
