import type { VaultCatalogItem } from "@/lib/scene/vault-types";

const itemCache = new Map<string, VaultCatalogItem>();

export type VaultSearchResponse = {
  items: VaultCatalogItem[];
  totalInVault: number;
  storage: "sqlite" | "memory";
};

export async function searchVaultItemsClient(
  params: {
    q?: string;
    themeId?: string;
    category?: string;
    limit?: number;
  },
  signal?: AbortSignal,
): Promise<VaultSearchResponse> {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.themeId) qs.set("theme", params.themeId);
  if (params.category) qs.set("category", params.category);
  if (params.limit) qs.set("limit", String(params.limit));

  const res = await fetch(`/api/catalogue/search?${qs.toString()}`, {
    method: "GET",
    signal,
  });
  if (!res.ok) {
    return { items: [], totalInVault: 0, storage: "sqlite" };
  }
  const data = (await res.json()) as Partial<VaultSearchResponse>;
  const items = Array.isArray(data.items) ? data.items : [];
  for (const item of items) {
    itemCache.set(item.id, item);
  }
  return {
    items,
    totalInVault: Number(data.totalInVault ?? items.length),
    storage: data.storage === "memory" ? "memory" : "sqlite",
  };
}

export async function fetchVaultItemClient(
  id: string,
  signal?: AbortSignal,
): Promise<VaultCatalogItem | null> {
  const cached = itemCache.get(id);
  if (cached) return cached;

  const res = await fetch(
    `/api/catalogue/search?id=${encodeURIComponent(id)}`,
    { method: "GET", signal },
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { item?: VaultCatalogItem };
  if (data.item) {
    itemCache.set(data.item.id, data.item);
    return data.item;
  }
  return null;
}
