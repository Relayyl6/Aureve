import fs from "node:fs";
import path from "node:path";
import type { BespokeRoomBrief, SavedDesignSummary } from "@/lib/design-session";
import type { DesignState } from "@/lib/configurator/schema";

type SqliteStatement = {
  run: (...params: unknown[]) => { changes?: number | bigint };
  all: (...params: unknown[]) => Array<Record<string, unknown>>;
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
};

type SqliteDatabaseLike = {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
};

export type PersistedUserDesign = {
  id: string;
  userId: string;
  title: string;
  themeId: string;
  themeName: string;
  mode: "owner" | "renter";
  updatedAt: string;
  itemCount: number;
  accentHex: string;
  washHex: string;
  state: DesignState;
  thumbnailUrl?: string | null;
  snapshotCount: number;
  notes?: string;
  preferences?: string[];
  roomBrief?: BespokeRoomBrief | null;
  createdAtMs: number;
};

const MAX_DESIGNS_PER_USER = 30;
const DB_PATH = path.join(process.cwd(), "data", "aureve-studio.db");

let dbInstance: SqliteDatabaseLike | null = null;
let dbInitAttempted = false;
const memoryFallback = new Map<string, PersistedUserDesign[]>();

const DDL = `
  CREATE TABLE IF NOT EXISTS user_saved_designs (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    theme_id TEXT NOT NULL,
    theme_name TEXT NOT NULL,
    mode TEXT NOT NULL,
    updated_label TEXT NOT NULL,
    item_count INTEGER NOT NULL DEFAULT 0,
    accent_hex TEXT NOT NULL,
    wash_hex TEXT NOT NULL,
    state_json TEXT NOT NULL,
    thumbnail_url TEXT,
    snapshot_count INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    preferences_json TEXT,
    room_brief_json TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_user_saved_designs_uid
    ON user_saved_designs (user_id, created_at DESC);
`;

function getDb(): SqliteDatabaseLike | null {
  if (dbInitAttempted) return dbInstance;
  dbInitAttempted = true;
  if (process.env.AUREVE_DB_MEMORY_ONLY === "1") {
    return null;
  }
  try {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    // Load Node 24 built-in node:sqlite dynamically so edge/browser bundlers never choke
    const req = eval("require") as (id: string) => {
      DatabaseSync: new (filePath: string) => SqliteDatabaseLike;
    };
    const { DatabaseSync } = req("node:sqlite");
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 3000;");
    db.exec(DDL);
    dbInstance = db;
    return db;
  } catch {
    dbInstance = null;
    return null;
  }
}

function rowToSummary(row: Record<string, unknown>): SavedDesignSummary | null {
  try {
    const state = JSON.parse(String(row.state_json ?? "{}")) as DesignState;
    const preferences =
      typeof row.preferences_json === "string" && row.preferences_json.length > 0
        ? (JSON.parse(row.preferences_json) as string[])
        : undefined;
    const roomBrief =
      typeof row.room_brief_json === "string" && row.room_brief_json.length > 0
        ? (JSON.parse(row.room_brief_json) as BespokeRoomBrief)
        : undefined;
    const thumb = typeof row.thumbnail_url === "string" && row.thumbnail_url.length > 0 ? row.thumbnail_url : null;
    const snapCount = Number(row.snapshot_count ?? 0);

    return {
      id: String(row.id),
      title: String(row.title),
      themeId: String(row.theme_id),
      themeName: String(row.theme_name),
      mode: row.mode === "renter" ? "renter" : "owner",
      updatedAt: String(row.updated_label),
      itemCount: Number(row.item_count ?? 0),
      accentHex: String(row.accent_hex),
      washHex: String(row.wash_hex),
      state,
      snapshots: thumb
        ? [
            {
              viewpointId: "cover",
              label: snapCount > 1 ? `${snapCount} views` : "3D capture",
              category: "key",
              dataUrl: thumb,
              capturedAt: new Date(Number(row.created_at ?? Date.now())).toISOString(),
            },
          ]
        : undefined,
      snapshotCount: snapCount > 0 ? snapCount : undefined,
      notes: typeof row.notes === "string" && row.notes.length > 0 ? row.notes : undefined,
      preferences,
      roomBrief,
    };
  } catch {
    return null;
  }
}

export function listUserSavedDesigns(userId: string): SavedDesignSummary[] {
  const db = getDb();
  if (!db) {
    const list = memoryFallback.get(userId) ?? [];
    return list
      .slice()
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .map((item) => ({
        id: item.id,
        title: item.title,
        themeId: item.themeId,
        themeName: item.themeName,
        mode: item.mode,
        updatedAt: item.updatedAt,
        itemCount: item.itemCount,
        accentHex: item.accentHex,
        washHex: item.washHex,
        state: item.state,
        snapshots: item.thumbnailUrl
          ? [
              {
                viewpointId: "cover",
                label: item.snapshotCount > 1 ? `${item.snapshotCount} views` : "3D capture",
                category: "key",
                dataUrl: item.thumbnailUrl,
                capturedAt: new Date(item.createdAtMs).toISOString(),
              },
            ]
          : undefined,
        snapshotCount: item.snapshotCount > 0 ? item.snapshotCount : undefined,
        notes: item.notes,
        preferences: item.preferences,
        roomBrief: item.roomBrief ?? undefined,
      }));
  }

  const rows = db
    .prepare(
      `SELECT id, title, theme_id, theme_name, mode, updated_label, item_count, accent_hex, wash_hex,
              state_json, thumbnail_url, snapshot_count, notes, preferences_json, room_brief_json, created_at
       FROM user_saved_designs
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ?`,
    )
    .all(userId, MAX_DESIGNS_PER_USER);

  const summaries: SavedDesignSummary[] = [];
  for (const row of rows) {
    const mapped = rowToSummary(row);
    if (mapped) summaries.push(mapped);
  }
  return summaries;
}

export function upsertUserSavedDesign(record: PersistedUserDesign): void {
  const db = getDb();
  if (!db) {
    const existing = memoryFallback.get(record.userId) ?? [];
    const next = [record, ...existing.filter((d) => d.id !== record.id)].slice(0, MAX_DESIGNS_PER_USER);
    memoryFallback.set(record.userId, next);
    return;
  }

  db.prepare(
    `INSERT INTO user_saved_designs (
       id, user_id, title, theme_id, theme_name, mode, updated_label, item_count,
       accent_hex, wash_hex, state_json, thumbnail_url, snapshot_count, notes,
       preferences_json, room_brief_json, created_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title,
       theme_id = excluded.theme_id,
       theme_name = excluded.theme_name,
       mode = excluded.mode,
       updated_label = excluded.updated_label,
       item_count = excluded.item_count,
       accent_hex = excluded.accent_hex,
       wash_hex = excluded.wash_hex,
       state_json = excluded.state_json,
       thumbnail_url = excluded.thumbnail_url,
       snapshot_count = excluded.snapshot_count,
       notes = excluded.notes,
       preferences_json = excluded.preferences_json,
       room_brief_json = excluded.room_brief_json,
       created_at = excluded.created_at
     WHERE user_saved_designs.user_id = excluded.user_id`,
  ).run(
    record.id,
    record.userId,
    record.title,
    record.themeId,
    record.themeName,
    record.mode,
    record.updatedAt,
    record.itemCount,
    record.accentHex,
    record.washHex,
    JSON.stringify(record.state),
    record.thumbnailUrl ?? null,
    record.snapshotCount,
    record.notes ?? null,
    record.preferences && record.preferences.length > 0 ? JSON.stringify(record.preferences) : null,
    record.roomBrief ? JSON.stringify(record.roomBrief) : null,
    record.createdAtMs,
  );

  // Keep per-user table lean (max 30 saved designs per visitor)
  db.prepare(
    `DELETE FROM user_saved_designs
     WHERE user_id = ?
       AND id NOT IN (
         SELECT id FROM user_saved_designs
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?
       )`,
  ).run(record.userId, record.userId, MAX_DESIGNS_PER_USER);
}

export function deleteUserSavedDesign(userId: string, designId: string): boolean {
  const db = getDb();
  if (!db) {
    const existing = memoryFallback.get(userId) ?? [];
    const filtered = existing.filter((d) => d.id !== designId);
    memoryFallback.set(userId, filtered);
    return filtered.length !== existing.length;
  }

  const res = db
    .prepare(`DELETE FROM user_saved_designs WHERE id = ? AND user_id = ?`)
    .run(designId, userId);
  return Number(res.changes ?? 0) > 0;
}
