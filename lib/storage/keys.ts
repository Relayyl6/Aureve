/**
 * Immutable content-hashed R2 object key builders (ASSET-PIPELINE.md §2, SECURITY.md §3.2).
 */
function sanitiseSegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function assertHash8(hash8: string): string {
  if (!/^[a-f0-9]{8}$/i.test(hash8)) {
    throw new Error(`Expected 8-char hex hash, got: ${hash8}`);
  }
  return hash8.toLowerCase();
}

export const r2Keys = {
  roomShell(roomId: string, version: number, hash8: string): string {
    return `rooms/${sanitiseSegment(roomId)}/v${version}/shell-${assertHash8(hash8)}.glb`;
  },
  roomLightmap(
    roomId: string,
    version: number,
    group: "daylight" | "ceiling" | "lamps",
    hash8: string,
  ): string {
    return `rooms/${sanitiseSegment(roomId)}/v${version}/lm-${group}-${assertHash8(hash8)}.ktx2`;
  },
  roomPanorama(roomId: string, version: number, hash8: string, ext: "avif" | "webp"): string {
    return `rooms/${sanitiseSegment(roomId)}/v${version}/panorama-${assertHash8(hash8)}.${ext}`;
  },
  itemModel(itemId: string, hash8: string): string {
    return `items/${sanitiseSegment(itemId)}/${assertHash8(hash8)}.glb`;
  },
  materialMap(
    materialId: string,
    channel: "albedo" | "normal" | "orm",
    hash8: string,
  ): string {
    return `materials/${sanitiseSegment(materialId)}/${channel}-${assertHash8(hash8)}.ktx2`;
  },
  designSnapshot(designId: string, viewpointId: string, hash8: string): string {
    return `designs/${designId}/${sanitiseSegment(viewpointId)}-${assertHash8(hash8)}.webp`;
  },
  sourceItem(itemId: string, originalName: string): string {
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
    return `items/${sanitiseSegment(itemId)}/source/${safeName}`;
  },
  licenceEvidence(assetId: string): string {
    return `licences/${sanitiseSegment(assetId)}.pdf`;
  },
} as const;
