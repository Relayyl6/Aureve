"use client";

import type { RoomSnapshot } from "@/lib/design-session";

const DB_NAME = "aureve-studio-vault";
const DB_VERSION = 1;
const STORE_NAME = "snapshots";
const VAULT_KEY = "current-room";
const CHANNEL_NAME = "aureve-studio-vault-sync";

const VALID_CATEGORIES = new Set(["key", "orbit", "overview", "detail", "custom"]);

const EMPTY_VAULT: RoomSnapshot[] = [];

let cachedSnapshots: RoomSnapshot[] = EMPTY_VAULT;
let hydrated = false;
let hydrationInFlight: Promise<RoomSnapshot[]> | null = null;
let mutationVersion = 0;
let channelInitialized = false;
let broadcastChannel: BroadcastChannel | null = null;

const listeners = new Set<() => void>();

function isValidVaultSnapshot(value: unknown): value is RoomSnapshot {
  if (!value || typeof value !== "object") return false;
  const rec = value as Record<string, unknown>;
  if (
    typeof rec.viewpointId !== "string" ||
    typeof rec.label !== "string" ||
    typeof rec.dataUrl !== "string" ||
    typeof rec.capturedAt !== "string"
  ) {
    return false;
  }
  if (
    rec.category !== undefined &&
    (typeof rec.category !== "string" || !VALID_CATEGORIES.has(rec.category))
  ) {
    return false;
  }
  return true;
}

function sanitizeSnapshots(list: unknown): RoomSnapshot[] {
  if (!Array.isArray(list)) return EMPTY_VAULT;
  const valid = list.filter(isValidVaultSnapshot);
  return valid.length > 0 ? valid : EMPTY_VAULT;
}

function notifyListeners() {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // Never allow one failing subscriber to break other listeners.
    }
  }
}

function ensureBroadcastChannel() {
  if (channelInitialized || typeof window === "undefined") return;
  channelInitialized = true;
  if (typeof BroadcastChannel === "undefined") return;
  try {
    broadcastChannel = new BroadcastChannel(CHANNEL_NAME);
    broadcastChannel.onmessage = () => {
      void loadVaultSnapshots();
    };
  } catch {
    broadcastChannel = null;
  }
}

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        try {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        } catch {
          // Ignore upgrade errors; caller falls back to in-memory cache.
        }
      };
      request.onsuccess = () => {
        resolve(request.result);
      };
      request.onerror = () => {
        resolve(null);
      };
      request.onblocked = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

function readFromDb(db: IDBDatabase): Promise<RoomSnapshot[] | null> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(VAULT_KEY);
      req.onsuccess = () => {
        resolve(sanitizeSnapshots(req.result));
      };
      req.onerror = () => {
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

function writeToDb(db: IDBDatabase, list: RoomSnapshot[]): Promise<void> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      if (list.length === 0) {
        store.delete(VAULT_KEY);
      } else {
        store.put(list, VAULT_KEY);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
      tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Reads all persisted 3D room snapshots from IndexedDB and refreshes the
 * module-level reactive cache. Never throws in SSR, jsdom, or private mode.
 */
export async function loadVaultSnapshots(): Promise<RoomSnapshot[]> {
  if (hydrationInFlight) {
    return hydrationInFlight;
  }

  const startVersion = mutationVersion;
  const task = (async (): Promise<RoomSnapshot[]> => {
    const db = await openVaultDb();
    if (!db) {
      hydrated = true;
      return cachedSnapshots;
    }

    try {
      const loaded = await readFromDb(db);
      if (loaded !== null && mutationVersion === startVersion) {
        cachedSnapshots = loaded;
        hydrated = true;
        notifyListeners();
      } else if (!hydrated) {
        hydrated = true;
      }
      return cachedSnapshots;
    } catch {
      hydrated = true;
      return cachedSnapshots;
    } finally {
      try {
        db.close();
      } catch {
        // Ignore close errors.
      }
    }
  })();

  hydrationInFlight = task;
  try {
    return await task;
  } finally {
    if (hydrationInFlight === task) {
      hydrationInFlight = null;
    }
  }
}

/**
 * Persists all captured room views (40+ angles) into IndexedDB and updates
 * the in-memory reactive cache immediately so `/visualise` and `/contact` stay synced.
 */
export async function persistVaultSnapshots(list: RoomSnapshot[]): Promise<void> {
  mutationVersion += 1;
  const clean = sanitizeSnapshots(list);
  cachedSnapshots = clean;
  hydrated = true;
  notifyListeners();

  const db = await openVaultDb();
  if (!db) return;

  try {
    await writeToDb(db, clean);
    try {
      ensureBroadcastChannel();
      broadcastChannel?.postMessage({ type: "vault-updated", version: mutationVersion });
    } catch {
      // Ignore broadcast channel errors.
    }
  } catch {
    // Keep in-memory cache intact even if IndexedDB write fails.
  } finally {
    try {
      db.close();
    } catch {
      // Ignore close errors.
    }
  }
}

/**
 * Synchronous, referentially-stable accessor for React's `useSyncExternalStore`.
 */
export function getCachedVaultSnapshots(): RoomSnapshot[] {
  return cachedSnapshots;
}

/**
 * Subscribes to vault mutations and automatically hydrates from IndexedDB
 * on first client mount (e.g. when navigating from `/visualise` to `/contact`).
 */
export function subscribeVault(cb: () => void): () => void {
  listeners.add(cb);
  if (typeof window !== "undefined") {
    ensureBroadcastChannel();
    if (!hydrated && !hydrationInFlight) {
      void loadVaultSnapshots();
    }
  }
  return () => {
    listeners.delete(cb);
  };
}
