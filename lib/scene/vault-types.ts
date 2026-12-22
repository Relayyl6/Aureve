import type { CatalogCategory } from "@/lib/scene/catalog";
import type { ObjectAnchor, ParametricPart } from "@/lib/scene/schema";

export type VaultParametricSpec = {
  parts: ParametricPart[];
  sourcePrompt?: string;
  sizeAssumption?: string;
  dimsM: { w: number; d: number; h: number };
  category: string;
  anchor: ObjectAnchor;
};

/**
 * Lightweight client-safe shape of a hidden SQLite catalogue vault piece.
 * Actual 130+ item rows reside strictly on the server in SQLite (`catalogue_vault_items`)
 * and are hydrated only on debounced search or direct `?vaultItem=` deep-link.
 */
export type VaultCatalogItem = {
  id: string;
  name: string;
  themeId: string;
  themeLabel: string;
  category: CatalogCategory;
  anchor: ObjectAnchor;
  dimsM: { w: number; d: number; h: number };
  shortDesc: string;
  previewHex: string;
  tags: string[];
  parametricSpec: VaultParametricSpec;
};
