import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

type SqliteStatement = {
  run: (...params: unknown[]) => { changes?: number | bigint };
  all: (...params: unknown[]) => Array<Record<string, unknown>>;
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
};

type SqliteDatabaseLike = {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
};

export type AiMemoryRole = "user" | "assistant" | "action";

export type AiMemoryEntry = {
  id: string;
  userId: string;
  designId?: string | null;
  roomName?: string | null;
  themeName?: string | null;
  role: AiMemoryRole;
  summary: string;
  actions?: string[];
  createdAtMs: number;
};

export type NewAiMemoryEntry = {
  designId?: string | null;
  roomName?: string | null;
  themeName?: string | null;
  role: AiMemoryRole;
  summary: string;
  actions?: string[];
};

const MAX_MEMORY_PER_USER = 120;
const DB_PATH = path.join(process.cwd(), "data", "aureve-studio.db");

let dbInstance: SqliteDatabaseLike | null = null;
let dbInitAttempted = false;
const memoryFallback = new Map<string, AiMemoryEntry[]>();

const DDL = `
  CREATE TABLE IF NOT EXISTS ai_memory_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    design_id TEXT,
    room_name TEXT,
    theme_name TEXT,
    role TEXT NOT NULL,
    summary TEXT NOT NULL,
    actions_json TEXT,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_ai_memory_uid_time
    ON ai_memory_events (user_id, created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_ai_memory_uid_design_time
    ON ai_memory_events (user_id, design_id, created_at DESC);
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

function rowToEntry(row: Record<string, unknown>): AiMemoryEntry | null {
  try {
    const roleRaw = String(row.role ?? "action");
    const role: AiMemoryRole =
      roleRaw === "user" || roleRaw === "assistant" ? roleRaw : "action";
    let actions: string[] | undefined;
    if (typeof row.actions_json === "string" && row.actions_json.length > 0) {
      const parsed: unknown = JSON.parse(row.actions_json);
      if (Array.isArray(parsed)) {
        actions = parsed.filter((x): x is string => typeof x === "string").slice(0, 20);
      }
    }
    return {
      id: String(row.id),
      userId: String(row.user_id),
      designId: typeof row.design_id === "string" ? row.design_id : null,
      roomName: typeof row.room_name === "string" ? row.room_name : null,
      themeName: typeof row.theme_name === "string" ? row.theme_name : null,
      role,
      summary: String(row.summary ?? ""),
      actions,
      createdAtMs: Number(row.created_at ?? Date.now()),
    };
  } catch {
    return null;
  }
}

/**
 * Lists recent AI memories for a user across ALL sessions and designs (optionally filtered to one design).
 * Returns entries ordered newest-first.
 */
export function listAiMemory(
  userId: string,
  opts?: { designId?: string; limit?: number },
): AiMemoryEntry[] {
  const limit = Math.max(1, Math.min(80, opts?.limit ?? 24));
  const designId = opts?.designId?.trim() || undefined;
  const db = getDb();
  if (!db) {
    const all = memoryFallback.get(userId) ?? [];
    const filtered = designId ? all.filter((e) => e.designId === designId) : all;
    return filtered
      .slice()
      .sort((a, b) => b.createdAtMs - a.createdAtMs)
      .slice(0, limit);
  }

  try {
    const rows = designId
      ? db
          .prepare(
            `SELECT * FROM ai_memory_events
             WHERE user_id = ? AND design_id = ?
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .all(userId, designId, limit)
      : db
          .prepare(
            `SELECT * FROM ai_memory_events
             WHERE user_id = ?
             ORDER BY created_at DESC
             LIMIT ?`,
          )
          .all(userId, limit);

    return rows.map(rowToEntry).filter((x): x is AiMemoryEntry => x !== null);
  } catch {
    return [];
  }
}

/**
 * Persists a single AI interaction or applied action turn into SQLite (`data/aureve-studio.db`)
 * so the assistant recalls everything it built across closed panels, reloads, and other designs.
 */
export function recordAiMemory(userId: string, input: NewAiMemoryEntry): AiMemoryEntry {
  const cleanSummary = input.summary.trim().slice(0, 500);
  const cleanActions = input.actions
    ? input.actions.map((a) => a.trim().slice(0, 140)).filter(Boolean).slice(0, 16)
    : undefined;
  const entry: AiMemoryEntry = {
    id: `mem_${randomUUID().replace(/-/g, "").slice(0, 18)}`,
    userId,
    designId: input.designId?.trim().slice(0, 80) || null,
    roomName: input.roomName?.trim().slice(0, 80) || null,
    themeName: input.themeName?.trim().slice(0, 80) || null,
    role: input.role,
    summary: cleanSummary,
    actions: cleanActions && cleanActions.length > 0 ? cleanActions : undefined,
    createdAtMs: Date.now(),
  };

  const db = getDb();
  if (!db) {
    const current = memoryFallback.get(userId) ?? [];
    const next = [entry, ...current].slice(0, MAX_MEMORY_PER_USER);
    memoryFallback.set(userId, next);
    return entry;
  }

  try {
    db.prepare(
      `INSERT INTO ai_memory_events
       (id, user_id, design_id, room_name, theme_name, role, summary, actions_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      entry.id,
      entry.userId,
      entry.designId,
      entry.roomName,
      entry.themeName,
      entry.role,
      entry.summary,
      entry.actions ? JSON.stringify(entry.actions) : null,
      entry.createdAtMs,
    );

    // Prune oldest records per user beyond MAX_MEMORY_PER_USER
    db.prepare(
      `DELETE FROM ai_memory_events
       WHERE user_id = ? AND id NOT IN (
         SELECT id FROM ai_memory_events
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?
       )`,
    ).run(userId, userId, MAX_MEMORY_PER_USER);
  } catch {
    // Non-fatal: keep memoryFallback warm for current process
    const current = memoryFallback.get(userId) ?? [];
    memoryFallback.set(userId, [entry, ...current].slice(0, MAX_MEMORY_PER_USER));
  }

  return entry;
}

/**
 * Clears AI memory for a user (either all sessions/designs or scoped to one designId).
 */
export function clearAiMemory(userId: string, designId?: string): number {
  const cleanDesignId = designId?.trim() || undefined;
  const db = getDb();
  if (!db) {
    const current = memoryFallback.get(userId) ?? [];
    if (!cleanDesignId) {
      memoryFallback.delete(userId);
      return current.length;
    }
    const kept = current.filter((e) => e.designId !== cleanDesignId);
    memoryFallback.set(userId, kept);
    return current.length - kept.length;
  }

  try {
    const res = cleanDesignId
      ? db
          .prepare(`DELETE FROM ai_memory_events WHERE user_id = ? AND design_id = ?`)
          .run(userId, cleanDesignId)
      : db.prepare(`DELETE FROM ai_memory_events WHERE user_id = ?`).run(userId);
    return Number(res.changes ?? 0);
  } catch {
    return 0;
  }
}

/**
 * Formats recent SQLite AI memory entries chronologically (oldest -> newest) for system prompt context.
 */
export function formatAiMemoryForPrompt(entries: readonly AiMemoryEntry[]): string {
  if (entries.length === 0) return "";
  const chronological = [...entries].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const lines = chronological.slice(-20).map((e) => {
    const scope = [e.roomName, e.themeName].filter(Boolean).join(" · ") || "Studio";
    const actionText =
      e.actions && e.actions.length > 0 ? ` [Applied: ${e.actions.slice(0, 6).join("; ")}]` : "";
    const tag = e.role === "user" ? "Visitor asked" : e.role === "action" ? "AI built/changed" : "AI noted";
    return `- (${scope}) ${tag}: ${e.summary}${actionText}`;
  });
  return [
    "PERSISTENT STUDIO MEMORY (saved in SQLite across prior sessions & designs for this visitor):",
    "Use this memory naturally to stay consistent with prior preferences, builds, and decisions (do NOT claim amnesia; reference past choices accurately if asked).",
    ...lines,
  ].join("\n");
}
