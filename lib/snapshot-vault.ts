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
let reloadPending = false;
let mutationVersion = 0;
let queue: Promise<void> = Promise.resolve();
let channelInitialized = false;
let broadcastChannel: BroadcastChannel | null = null;

const listeners = new Set<() => void>();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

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
      if (hydrationInFlight) {
        reloadPending = true;
        return;
      }
      void loadVaultSnapshots();
    };
  } catch {
    broadcastChannel = null;
  }
}

function postVaultUpdate(version: number) {
  try {
    ensureBroadcastChannel();
    broadcastChannel?.postMessage({ type: "vault-updated", version });
  } catch {
    // Ignore broadcast channel errors.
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

function writeToDb(db: IDBDatabase, list: RoomSnapshot[]): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      if (list.length === 0) {
        store.delete(VAULT_KEY);
      } else {
        store.put(list, VAULT_KEY);
      }
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Reads all persisted 3D room snapshots from IndexedDB and refreshes the
 * module-level reactive cache. Serialized through the module write queue.
 */
export async function loadVaultSnapshots(): Promise<RoomSnapshot[]> {
  if (hydrationInFlight) {
    return hydrationInFlight;
  }

  const startVersion = mutationVersion;
  const task = enqueue(async (): Promise<RoomSnapshot[]> => {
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
  });

  hydrationInFlight = task;
  try {
    return await task;
  } finally {
    if (hydrationInFlight === task) {
      hydrationInFlight = null;
    }
    if (reloadPending) {
      reloadPending = false;
      void loadVaultSnapshots();
    }
  }
}

/**
 * Persists all captured room views (40+ angles) into IndexedDB and updates
 * the in-memory reactive cache immediately. Returns false and rolls back cache
 * if the IndexedDB write fails and no newer mutation superseded it.
 */
export async function persistVaultSnapshots(list: RoomSnapshot[]): Promise<boolean> {
  const prevSnapshots = cachedSnapshots;
  const prevHydrated = hydrated;
  const opVersion = ++mutationVersion;
  const clean = sanitizeSnapshots(list);
  cachedSnapshots = clean;
  hydrated = true;
  notifyListeners();

  return enqueue(async (): Promise<boolean> => {
    const db = await openVaultDb();
    if (!db) return true;

    let ok = false;
    try {
      ok = await writeToDb(db, clean);
      if (ok) {
        postVaultUpdate(opVersion);
      } else if (mutationVersion === opVersion) {
        cachedSnapshots = prevSnapshots;
        hydrated = prevHydrated;
        notifyListeners();
      }
    } catch {
      if (mutationVersion === opVersion) {
        cachedSnapshots = prevSnapshots;
        hydrated = prevHydrated;
        notifyListeners();
      }
    } finally {
      try {
        db.close();
      } catch {
        // Ignore close errors.
      }
    }
    return ok;
  });
}

function mutateVaultQueued(
  transform: (base: RoomSnapshot[]) => RoomSnapshot[],
  fallbackList: RoomSnapshot[] = EMPTY_VAULT,
): Promise<{ snapshots: RoomSnapshot[]; ok: boolean }> {
  return enqueue(async () => {
    const prevSnapshots = cachedSnapshots;
    const prevHydrated = hydrated;
    const opVersion = ++mutationVersion;
    const db = await openVaultDb();
    let base = cachedSnapshots;

    if (db) {
      try {
        const loaded = await readFromDb(db);
        if (loaded !== null) {
          base = loaded;
        }
      } catch {
        // Keep in-memory base on read error
      }
    }

    if (base.length === 0 && !prevHydrated && fallbackList.length > 0) {
      base = sanitizeSnapshots(fallbackList);
    }

    const next = sanitizeSnapshots(transform(base));
    cachedSnapshots = next;
    hydrated = true;
    notifyListeners();

    if (!db) return { snapshots: next, ok: true };

    let ok = false;
    try {
      ok = await writeToDb(db, next);
      if (ok) {
        postVaultUpdate(opVersion);
      } else if (mutationVersion === opVersion) {
        cachedSnapshots = prevSnapshots;
        hydrated = prevHydrated;
        notifyListeners();
      }
    } catch {
      if (mutationVersion === opVersion) {
        cachedSnapshots = prevSnapshots;
        hydrated = prevHydrated;
        notifyListeners();
      }
    } finally {
      try {
        db.close();
      } catch {
        // Ignore close errors.
      }
    }
    return { snapshots: ok ? next : cachedSnapshots, ok };
  });
}

/**
 * Atomically appends or replaces a single snapshot inside the serialized queue.
 */
export function appendVaultSnapshot(
  snap: RoomSnapshot,
  fallbackList: RoomSnapshot[] = EMPTY_VAULT,
): Promise<{ snapshots: RoomSnapshot[]; ok: boolean }> {
  if (!isValidVaultSnapshot(snap)) {
    return Promise.resolve({ snapshots: cachedSnapshots, ok: false });
  }
  return mutateVaultQueued(
    (base) => [...base.filter((e) => e.viewpointId !== snap.viewpointId), snap],
    fallbackList,
  );
}

/**
 * Atomically removes a single snapshot by viewpointId inside the serialized queue.
 */
export function removeVaultSnapshot(
  viewpointId: string,
  fallbackList: RoomSnapshot[] = EMPTY_VAULT,
): Promise<{ snapshots: RoomSnapshot[]; ok: boolean }> {
  return mutateVaultQueued(
    (base) => base.filter((e) => e.viewpointId !== viewpointId),
    fallbackList,
  );
}

/**
 * Reports whether the vault has completed at least one hydration or mutation.
 */
export function isVaultHydrated(): boolean {
  return hydrated;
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
