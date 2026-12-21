"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  removeSavedDesign,
  replaceSavedDesigns,
  useSavedDesigns,
  type SavedDesignSummary,
} from "@/lib/design-session";

const FETCH_TIMEOUT_MS = 5000;
const MAX_THUMBNAIL_CHARS = 150_000;

function pickCompactThumbnail(design: SavedDesignSummary): string | null {
  const raw = design.snapshots?.[0]?.dataUrl;
  if (typeof raw !== "string" || raw.length === 0) return null;
  if (raw.length <= MAX_THUMBNAIL_CHARS) return raw;
  return null;
}

/**
 * Non-blocking fire-and-forget sync of a saved design to the per-user SQLite DB.
 * Uses a compact single thumbnail and a short timeout so slow mobile networks never stall the UI.
 */
export async function syncSavedDesignToDb(design: SavedDesignSummary): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch("/api/user-designs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      signal: controller.signal,
      body: JSON.stringify({
        id: design.id,
        title: design.title,
        themeId: design.themeId,
        themeName: design.themeName,
        mode: design.mode,
        updatedAt: design.updatedAt,
        itemCount: design.itemCount,
        accentHex: design.accentHex,
        washHex: design.washHex,
        state: design.state,
        thumbnailUrl: pickCompactThumbnail(design),
        snapshotCount: design.snapshotCount ?? design.snapshots?.length ?? 0,
        notes: design.notes,
        preferences: design.preferences,
        roomBrief: design.roomBrief ?? null,
      }),
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Optimistically removes a design from local cache right away, then deletes it from
 * the per-user SQLite database scoped to the caller's HttpOnly session cookie.
 */
export async function deleteUserDesign(designId: string): Promise<boolean> {
  removeSavedDesign(designId);
  if (typeof window === "undefined") return true;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`/api/user-designs/${encodeURIComponent(designId)}`, {
      method: "DELETE",
      credentials: "same-origin",
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Network-resilient per-user Design Line hook:
 * - Shows a crisp architectural skeleton during initial DB hydration
 * - Merges DB rows with any unsynced local designs (and quietly backfills them)
 * - Times out cleanly after 5s so flaky mobile data (e.g., Airtel) never leaves the page stuck
 */
export function useUserSavedDesigns() {
  const localDesigns = useSavedDesigns();
  const [dbReady, setDbReady] = useState(false);
  const [syncing, setSyncing] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const localRef = useRef(localDesigns);

  useEffect(() => {
    localRef.current = localDesigns;
  }, [localDesigns]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    async function hydrateFromDb() {
      try {
        const res = await fetch("/api/user-designs", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("fetch_failed");
        const data = (await res.json()) as {
          ok?: boolean;
          designs?: SavedDesignSummary[];
        };
        if (cancelled) return;

        const remote = Array.isArray(data.designs) ? data.designs : [];
        const remoteIds = new Set(remote.map((d) => d.id));
        const localOnly = localRef.current.filter((d) => !remoteIds.has(d.id));

        // Keep DB as source of truth while merging any locally-created unsynced rooms
        const merged = [...localOnly, ...remote];
        if (merged.length > 0 || remote.length > 0) {
          replaceSavedDesigns(merged);
        }

        // Silently backfill unsynced local designs into the user's DB (max 6, non-blocking)
        for (const pending of localOnly.slice(0, 6)) {
          void syncSavedDesignToDb(pending);
        }
      } catch {
        // Offline or slow network: seamlessly keep whatever is in local cache
      } finally {
        window.clearTimeout(timer);
        if (!cancelled) {
          setSyncing(false);
          setDbReady(true);
        }
      }
    }

    void hydrateFromDb();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  const handleDeleteDesign = useCallback(async (id: string) => {
    setDeletingId(id);
    try {
      await deleteUserDesign(id);
    } finally {
      setDeletingId((prev) => (prev === id ? null : prev));
    }
  }, []);

  return {
    designs: localDesigns,
    loading: !dbReady,
    syncing,
    deletingId,
    deleteDesign: handleDeleteDesign,
  };
}
