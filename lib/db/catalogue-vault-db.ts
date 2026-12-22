import fs from "node:fs";
import path from "node:path";
import type { CatalogCategory } from "@/lib/scene/catalog";
import type { ObjectAnchor } from "@/lib/scene/schema";
import { buildCatalogueVaultSeedItems } from "@/lib/scene/vault-seed";
import type { VaultCatalogItem, VaultParametricSpec } from "@/lib/scene/vault-types";

const DB_PATH = path.join(process.cwd(), "data", "aureve-studio.db");

type SqliteStatementLike = {
  run: (...args: unknown[]) => unknown;
  get: (...args: unknown[]) => Record<string, unknown> | undefined;
  all: (...args: unknown[]) => Array<Record<string, unknown>>;
};

type SqliteDatabaseLike = {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatementLike;
};

const DDL = `
  CREATE TABLE IF NOT EXISTS catalogue_vault_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    theme_id TEXT NOT NULL,
    theme_label TEXT NOT NULL,
    category TEXT NOT NULL,
    anchor TEXT NOT NULL,
    dims_json TEXT NOT NULL,
    short_desc TEXT NOT NULL,
    preview_hex TEXT NOT NULL,
    tags_text TEXT NOT NULL,
    parametric_spec_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_catalogue_vault_theme_cat
    ON catalogue_vault_items (theme_id, category);
`;

const memoryVault: VaultCatalogItem[] = buildCatalogueVaultSeedItems();
let dbInstance: SqliteDatabaseLike | null = null;
let seededThisProcess = false;

function ensureSeeded(db: SqliteDatabaseLike) {
  if (seededThisProcess) return;
  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM catalogue_vault_items").get();
  const count = Number(countRow?.cnt ?? 0);
  if (count >= memoryVault.length) {
    seededThisProcess = true;
    return;
  }

  const upsert = db.prepare(`
    INSERT INTO catalogue_vault_items (
      id, name, theme_id, theme_label, category, anchor, dims_json,
      short_desc, preview_hex, tags_text, parametric_spec_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      theme_id = excluded.theme_id,
      theme_label = excluded.theme_label,
      category = excluded.category,
      anchor = excluded.anchor,
      dims_json = excluded.dims_json,
      short_desc = excluded.short_desc,
      preview_hex = excluded.preview_hex,
      tags_text = excluded.tags_text,
      parametric_spec_json = excluded.parametric_spec_json,
      updated_at = excluded.updated_at
  `);

  const now = Date.now();
  db.exec("BEGIN");
  try {
    for (const item of memoryVault) {
      upsert.run(
        item.id,
        item.name,
        item.themeId,
        item.themeLabel,
        item.category,
        item.anchor,
        JSON.stringify(item.dimsM),
        item.shortDesc,
        item.previewHex,
        item.tags.join(" "),
        JSON.stringify(item.parametricSpec),
        now,
      );
    }
    db.exec("COMMIT");
    seededThisProcess = true;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

function getDb(): SqliteDatabaseLike | null {
  if (process.env.AUREVE_DB_MEMORY_ONLY === "1") return null;
  if (dbInstance) {
    ensureSeeded(dbInstance);
    return dbInstance;
  }
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    const req = eval("require") as (id: string) => {
      DatabaseSync: new (filePath: string) => SqliteDatabaseLike;
    };
    const { DatabaseSync } = req("node:sqlite");
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 3000;");
    db.exec(DDL);
    dbInstance = db;
    ensureSeeded(db);
    return db;
  } catch {
    dbInstance = null;
    return null;
  }
}

function rowToVaultItem(row: Record<string, unknown>): VaultCatalogItem | null {
  try {
    const dimsM = JSON.parse(String(row.dims_json ?? "{}")) as {
      w: number;
      d: number;
      h: number;
    };
    const parametricSpec = JSON.parse(
      String(row.parametric_spec_json ?? "{}"),
    ) as VaultParametricSpec;
    const tagsRaw = String(row.tags_text ?? "");
    return {
      id: String(row.id),
      name: String(row.name),
      themeId: String(row.theme_id),
      themeLabel: String(row.theme_label),
      category: String(row.category) as CatalogCategory,
      anchor: String(row.anchor) as ObjectAnchor,
      dimsM,
      shortDesc: String(row.short_desc),
      previewHex: String(row.preview_hex),
      tags: tagsRaw ? tagsRaw.split(/\s+/).filter(Boolean) : [],
      parametricSpec,
    };
  } catch {
    return null;
  }
}

export type VaultSearchParams = {
  q?: string;
  themeId?: string;
  category?: string;
  limit?: number;
};

/**
 * Searches the hidden 130-piece SQLite catalogue vault on demand.
 * Never exposed on initial bundle loads; invoked only by debounced search or AI discovery.
 */
export function searchCatalogueVault(params: VaultSearchParams): {
  items: VaultCatalogItem[];
  totalInVault: number;
  storage: "sqlite" | "memory";
} {
  const q = (params.q ?? "").trim().toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const category = params.category?.trim().toLowerCase();
  const themeId = params.themeId?.trim().toLowerCase();
  const limit = Math.max(1, Math.min(48, params.limit ?? 18));

  const db = getDb();
  if (db) {
    const whereClauses: string[] = [];
    const args: unknown[] = [];

    if (category) {
      whereClauses.push("LOWER(category) = ?");
      args.push(category);
    }
    for (const tok of tokens.slice(0, 6)) {
      const pattern = `%${tok}%`;
      whereClauses.push(
        "(LOWER(name) LIKE ? OR LOWER(short_desc) LIKE ? OR LOWER(tags_text) LIKE ? OR LOWER(theme_label) LIKE ? OR LOWER(category) LIKE ?)",
      );
      args.push(pattern, pattern, pattern, pattern, pattern);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
    const countRow = db
      .prepare("SELECT COUNT(*) AS cnt FROM catalogue_vault_items")
      .get();
    const rows = db
      .prepare(
        `SELECT * FROM catalogue_vault_items ${whereSql}
         ORDER BY CASE WHEN LOWER(theme_id) = ? THEN 0 ELSE 1 END, name ASC
         LIMIT ?`,
      )
      .all(...args, themeId ?? "", limit);

    const parsed = rows
      .map(rowToVaultItem)
      .filter((item): item is VaultCatalogItem => item !== null);

    return {
      items: parsed,
      totalInVault: Number(countRow?.cnt ?? memoryVault.length),
      storage: "sqlite",
    };
  }

  const filtered = memoryVault
    .filter((item) => {
      if (category && item.category.toLowerCase() !== category) return false;
      if (tokens.length === 0) return true;
      const haystack = `${item.name} ${item.shortDesc} ${item.tags.join(" ")} ${item.themeLabel} ${item.category}`.toLowerCase();
      return tokens.every((tok) => haystack.includes(tok));
    })
    .sort((a, b) => {
      const aMatch = themeId && a.themeId.toLowerCase() === themeId ? 0 : 1;
      const bMatch = themeId && b.themeId.toLowerCase() === themeId ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.name.localeCompare(b.name);
    })
    .slice(0, limit);

  return {
    items: filtered,
    totalInVault: memoryVault.length,
    storage: "memory",
  };
}

export function getCatalogueVaultItemById(id: string): VaultCatalogItem | null {
  const cleanId = id.trim();
  if (!cleanId) return null;

  const db = getDb();
  if (db) {
    const row = db
      .prepare("SELECT * FROM catalogue_vault_items WHERE id = ? LIMIT 1")
      .get(cleanId);
    return row ? rowToVaultItem(row) : null;
  }

  return memoryVault.find((item) => item.id === cleanId) ?? null;
}
