import { PHASE_1_THEMES } from "@/lib/rooms/living-01";
import {
  FINISH_SWATCHES,
  ROOM_SLOT_CATALOG,
  ROOM_TABS,
  SURFACE_MATERIAL_OPTIONS,
  type RoomId,
} from "@/lib/rooms/room-registry";

export type SearchCategory = "Rooms" | "Themes" | "Items" | "Materials" | "Pages";
export type SearchFilter = "All" | SearchCategory;

export type SearchEntry = {
  id: string;
  category: SearchCategory;
  label: string;
  subtitle: string;
  keywords: string;
  href: string;
  roomId?: RoomId;
  themeId?: string;
  slotId?: string;
  swatchHex?: string;
  secondaryHex?: string;
};

export type SearchSection = {
  category: SearchCategory;
  heading: string;
  entries: SearchEntry[];
};

export const SEARCH_FILTERS: readonly SearchFilter[] = [
  "All",
  "Rooms",
  "Themes",
  "Items",
  "Materials",
  "Pages",
] as const;

export const SEARCH_SECTION_HEADINGS: Record<SearchCategory, string> = {
  Rooms: "ROOMS",
  Themes: "THEMES",
  Items: "FURNITURE & ITEMS",
  Materials: "MATERIALS",
  Pages: "PAGES",
};

export const QUICK_SUGGESTIONS: readonly string[] = [
  "Japandi",
  "Kitchen",
  "Travertine",
  "Bouclé",
  "Velvet",
  "Pendant",
] as const;

const SURFACE_LABELS: Record<string, string> = {
  wall_main: "Walls",
  wall_feature: "Feature wall",
  floor: "Flooring",
  ceiling: "Ceiling",
  skirting: "Skirting",
};

const STATIC_PAGES: SearchEntry[] = [
  {
    id: "pg_home",
    category: "Pages",
    label: "Home",
    subtitle: "Gallery of Rooms · Auréve Studio",
    keywords: "home gallery showcase studio collections start",
    href: "/",
  },
  {
    id: "pg_visualise",
    category: "Pages",
    label: "Visualise",
    subtitle: "3D Room Visualiser · Four Abuja spaces",
    keywords: "visualise 3d configurator studio room customiser",
    href: "/visualise",
  },
  {
    id: "pg_designs",
    category: "Pages",
    label: "Design Line",
    subtitle: "Saved rooms & side-by-side compare",
    keywords: "design line saved designs clothesline compare bookmarks",
    href: "/designs",
  },
  {
    id: "pg_contact",
    category: "Pages",
    label: "Contact",
    subtitle: "Book a design consultation in Abuja",
    keywords: "contact consultation book studio whatsapp enquiry",
    href: "/contact",
  },
];

function buildCatalogIndex(): SearchEntry[] {
  const roomEntries: SearchEntry[] = ROOM_TABS.map((tab) => ({
    id: `rm_${tab.id}`,
    category: "Rooms",
    label: tab.label,
    subtitle: `${tab.pack.name} · ${tab.dimensionsLabel}`,
    keywords: `${tab.label} ${tab.shortLabel} ${tab.pack.name} ${tab.dimensionsLabel} room space`,
    href: `/visualise#theme=neutral&room=${tab.id}`,
    roomId: tab.id,
  }));

  const themeEntries: SearchEntry[] = PHASE_1_THEMES.map((theme) => ({
    id: `thm_${theme.id}`,
    category: "Themes",
    label: theme.name,
    subtitle: theme.tagline,
    keywords: `${theme.name} ${theme.tagline} ${theme.lightingPreset} theme style mood`,
    href: `/visualise#theme=${theme.id}&room=living-01`,
    themeId: theme.id,
    swatchHex: theme.accentHex,
    secondaryHex: theme.washHex,
  }));

  // Map each slotId to the rooms that contain it so furniture entries stay deduplicated
  const slotMeta = new Map<
    string,
    { primaryRoomId: RoomId; roomLabels: string[]; slotLabel: string }
  >();
  for (const tab of ROOM_TABS) {
    for (const slot of tab.pack.slots) {
      const existing = slotMeta.get(slot.id);
      if (existing) {
        if (!existing.roomLabels.includes(tab.shortLabel)) {
          existing.roomLabels.push(tab.shortLabel);
        }
      } else {
        slotMeta.set(slot.id, {
          primaryRoomId: tab.id,
          roomLabels: [tab.shortLabel],
          slotLabel: slot.label,
        });
      }
    }
  }

  const itemEntries: SearchEntry[] = [];
  for (const [slotId, options] of Object.entries(ROOM_SLOT_CATALOG)) {
    const meta = slotMeta.get(slotId);
    const primaryRoomId: RoomId = meta?.primaryRoomId ?? "living-01";
    const roomContext = meta
      ? meta.roomLabels.length === 1
        ? (ROOM_TABS.find((t) => t.id === primaryRoomId)?.label ?? meta.roomLabels[0]!)
        : meta.roomLabels.join(" · ")
      : "Living Room";
    const slotLabel = meta?.slotLabel ?? slotId.replace(/_/g, " ");

    for (const opt of options) {
      itemEntries.push({
        id: `itm_${slotId}_${opt.itemId}`,
        category: "Items",
        label: opt.label,
        subtitle: `${roomContext} · ${slotLabel}`,
        keywords: `${opt.label} ${opt.description} ${slotLabel} ${roomContext} furniture item`,
        href: `/visualise#theme=neutral&room=${primaryRoomId}&focus=${slotId}`,
        roomId: primaryRoomId,
        slotId,
        swatchHex: opt.defaultTint,
      });
    }
  }

  const materialEntries: SearchEntry[] = [];
  const seenSurfaceMaterials = new Set<string>();
  for (const [surfaceId, options] of Object.entries(SURFACE_MATERIAL_OPTIONS)) {
    const surfaceLabel = SURFACE_LABELS[surfaceId] ?? surfaceId;
    for (const opt of options) {
      const dedupeKey = `${opt.materialId}:${opt.label}`;
      if (seenSurfaceMaterials.has(dedupeKey)) continue;
      seenSurfaceMaterials.add(dedupeKey);

      const swatchPreview = opt.swatches
        .slice(0, 3)
        .map((s) => s.name)
        .join(", ");
      materialEntries.push({
        id: `mat_${surfaceId}_${opt.materialId}_${opt.label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`,
        category: "Materials",
        label: opt.label,
        subtitle: `${surfaceLabel} · ${swatchPreview}`,
        keywords: `${opt.label} ${surfaceLabel} ${opt.swatches.map((s) => s.name).join(" ")} surface material finish`,
        href: `/visualise#theme=neutral&room=living-01&focus=${surfaceId}`,
        slotId: surfaceId,
        swatchHex: opt.swatches[0]?.hex,
        secondaryHex: opt.swatches[1]?.hex,
      });
    }
  }

  for (const swatch of FINISH_SWATCHES) {
    const slug = swatch.name.toLowerCase().replace(/[^a-z0-9]+/g, "_");
    materialEntries.push({
      id: `fin_${slug}`,
      category: "Materials",
      label: swatch.name,
      subtitle: "Curated finish swatch",
      keywords: `${swatch.name} finish swatch colour material palette`,
      href: "/visualise#theme=neutral&room=living-01",
      swatchHex: swatch.hex,
    });
  }

  return [...roomEntries, ...themeEntries, ...itemEntries, ...materialEntries, ...STATIC_PAGES];
}

export const CATALOG_SEARCH_INDEX: readonly SearchEntry[] = buildCatalogIndex();

const SECTION_ORDER: readonly SearchCategory[] = [
  "Rooms",
  "Themes",
  "Items",
  "Materials",
  "Pages",
] as const;

const CURATED_ALL_LIMITS: Record<SearchCategory, number> = {
  Rooms: 4,
  Themes: 4,
  Items: 4,
  Materials: 4,
  Pages: 4,
};

function scoreEntry(entry: SearchEntry, tokens: string[], fullQuery: string): number {
  const labelLower = entry.label.toLowerCase();
  const subtitleLower = entry.subtitle.toLowerCase();
  const keywordsLower = entry.keywords.toLowerCase();

  for (const token of tokens) {
    if (
      !labelLower.includes(token) &&
      !subtitleLower.includes(token) &&
      !keywordsLower.includes(token)
    ) {
      return -1;
    }
  }

  if (labelLower === fullQuery) return 100;
  if (labelLower.startsWith(fullQuery)) return 80;
  if (labelLower.includes(fullQuery)) return 60;
  if (subtitleLower.includes(fullQuery)) return 40;
  return 20;
}

export function queryCatalogSections(query: string, filter: SearchFilter): SearchSection[] {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized ? normalized.split(/\s+/).filter(Boolean) : [];
  const categories = filter === "All" ? SECTION_ORDER : [filter];

  const sections: SearchSection[] = [];

  for (const category of categories) {
    const pool = CATALOG_SEARCH_INDEX.filter((entry) => entry.category === category);

    let matched: SearchEntry[];
    if (tokens.length === 0) {
      matched = filter === "All" ? pool.slice(0, CURATED_ALL_LIMITS[category]) : pool;
    } else {
      matched = pool
        .map((entry) => ({ entry, score: scoreEntry(entry, tokens, normalized) }))
        .filter((row) => row.score >= 0)
        .sort((a, b) => b.score - a.score)
        .map((row) => row.entry);

      const perSectionCap = filter === "All" ? 6 : 40;
      matched = matched.slice(0, perSectionCap);
    }

    if (matched.length > 0) {
      sections.push({
        category,
        heading: SEARCH_SECTION_HEADINGS[category],
        entries: matched,
      });
    }
  }

  return sections;
}

export function resolveEntryHref(
  entry: SearchEntry,
  activeThemeId: string,
  activeRoomId: RoomId,
): string {
  if (entry.category === "Pages") {
    return entry.href;
  }
  if (entry.category === "Rooms") {
    const roomId = entry.roomId ?? activeRoomId;
    return `/visualise#theme=${encodeURIComponent(activeThemeId)}&room=${encodeURIComponent(roomId)}`;
  }
  if (entry.category === "Themes") {
    const themeId = entry.themeId ?? activeThemeId;
    return `/visualise#theme=${encodeURIComponent(themeId)}&room=${encodeURIComponent(activeRoomId)}`;
  }
  if (entry.category === "Items") {
    const roomId = entry.roomId ?? activeRoomId;
    const focusPart = entry.slotId ? `&focus=${encodeURIComponent(entry.slotId)}` : "";
    return `/visualise#theme=${encodeURIComponent(activeThemeId)}&room=${encodeURIComponent(roomId)}${focusPart}`;
  }
  // Materials
  const focusPart = entry.slotId ? `&focus=${encodeURIComponent(entry.slotId)}` : "";
  return `/visualise#theme=${encodeURIComponent(activeThemeId)}&room=${encodeURIComponent(activeRoomId)}${focusPart}`;
}
