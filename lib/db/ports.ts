import type { CatalogueItem, DesignState, Material, ThemePack } from "@/lib/configurator/schema";

export type SnapshotKey = {
  viewpointId: string;
  r2Key: string;
  width?: number;
  height?: number;
};

export type DesignDTO = {
  id: string;
  state: DesignState;
  snapshots: { viewpointId: string; url: string }[];
  roomVersion: number;
  title?: string | null;
};

/**
 * Port interfaces from ARCHITECTURE.md §4.5.
 * Keeping DB and Object Storage behind adapters keeps Cloudflare D1/R2 swappable.
 */
export interface DesignRepo {
  create(state: DesignState, ctx: { ipHash: string; title?: string }): Promise<{
    id: string;
    editToken: string;
  }>;
  update(id: string, editToken: string, state: DesignState): Promise<void>;
  get(id: string): Promise<DesignDTO | null>;
  attachSnapshots(id: string, keys: SnapshotKey[]): Promise<void>;
}

export interface CatalogueRepo {
  manifest(roomId: string): Promise<{
    items: CatalogueItem[];
    materials: Material[];
    themes: ThemePack[];
  }>;
}

export interface MediaStorage {
  presignPut(
    key: string,
    contentType: string,
    bytes: number,
    bucket: "assets" | "sources",
  ): Promise<{ url: string; headers: Record<string, string> }>;
  publicUrl(key: string): string;
  delete(keys: { bucket: "assets" | "sources"; key: string }[]): Promise<void>;
}
