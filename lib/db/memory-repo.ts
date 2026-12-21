import type { DesignState } from "@/lib/configurator/schema";
import type { DesignDTO, DesignRepo, SnapshotKey } from "@/lib/db/ports";
import { generateDesignId, generateEditToken, verifyTokenHash } from "@/lib/ids";

export type StoredDesignRecord = {
  id: string;
  state: DesignState;
  editTokenHash: string;
  ipHash: string;
  title?: string;
  snapshots: SnapshotKey[];
  createdAt: string;
  updatedAt: string;
};

export type StoredEnquiryRecord = {
  id: string;
  designId?: string;
  name: string;
  email: string;
  phone?: string;
  propertyType?: string;
  ownership?: string;
  city?: string;
  message: string;
  consentAt: string;
  emailStatus: "pending" | "sent" | "failed";
  status: "new" | "contacted" | "booked" | "proposal" | "won" | "closed";
  ipHash: string;
  createdAt: string;
};

export type SiteSettingsState = {
  acceptDesigns: boolean;
  ownerName: string | null;
  contactEmail: string | null;
  phoneDisplay: string | null;
  whatsappE164: string | null;
  address: string | null;
};

export type AuditRecord = {
  id: string;
  actorEmail: string;
  action: string;
  entityId?: string;
  createdAt: string;
};

const designsStore = new Map<string, StoredDesignRecord>();
const enquiriesStore: StoredEnquiryRecord[] = [];
const auditStore: AuditRecord[] = [];
const settingsStore: SiteSettingsState = {
  acceptDesigns: true,
  ownerName: null,
  contactEmail: null,
  phoneDisplay: null,
  whatsappE164: null,
  address: null,
};

/**
 * In-process dev/spike adapter implementing DesignRepo and enquiry-first persistence.
 * Replaced by the Cloudflare D1 Drizzle adapter when Worker bindings are provisioned.
 */
export const devDesignRepo: DesignRepo = {
  async create(state, ctx) {
    const id = generateDesignId();
    const { token, hash } = generateEditToken();
    const now = new Date().toISOString();
    designsStore.set(id, {
      id,
      state,
      editTokenHash: hash,
      ipHash: ctx.ipHash,
      title: ctx.title,
      snapshots: [],
      createdAt: now,
      updatedAt: now,
    });
    return { id, editToken: token };
  },

  async update(id, editToken, state) {
    const rec = designsStore.get(id);
    if (!rec) throw new Error("NOT_FOUND");
    if (!verifyTokenHash(editToken, rec.editTokenHash)) {
      throw new Error("FORBIDDEN");
    }
    rec.state = state;
    rec.updatedAt = new Date().toISOString();
  },

  async get(id): Promise<DesignDTO | null> {
    const rec = designsStore.get(id);
    if (!rec) return null;
    return {
      id: rec.id,
      state: rec.state,
      roomVersion: rec.state.roomVersion,
      title: rec.title ?? null,
      snapshots: rec.snapshots.map((s) => ({
        viewpointId: s.viewpointId,
        url: s.r2Key,
      })),
    };
  },

  async attachSnapshots(id, keys) {
    const rec = designsStore.get(id);
    if (!rec) throw new Error("NOT_FOUND");
    rec.snapshots.push(...keys);
  },
};

export function verifyDesignEditToken(id: string, rawToken: string): "ok" | "not_found" | "forbidden" {
  const rec = designsStore.get(id);
  if (!rec) return "not_found";
  if (!rawToken || !verifyTokenHash(rawToken, rec.editTokenHash)) return "forbidden";
  return "ok";
}

export function getDesignSnapshotCount(id: string): number {
  return designsStore.get(id)?.snapshots.length ?? 0;
}

export function insertEnquiryFirst(record: Omit<StoredEnquiryRecord, "id" | "emailStatus" | "status" | "createdAt">) {
  const created: StoredEnquiryRecord = {
    ...record,
    id: generateDesignId(),
    emailStatus: "pending",
    status: "new",
    createdAt: new Date().toISOString(),
  };
  enquiriesStore.unshift(created);
  return created;
}

export function updateEnquiryEmailStatus(id: string, emailStatus: "sent" | "failed") {
  const found = enquiriesStore.find((e) => e.id === id);
  if (found) found.emailStatus = emailStatus;
}

export function listEnquiries() {
  return [...enquiriesStore];
}

export function listDesignsForAdmin() {
  return [...designsStore.values()].map((d) => ({
    id: d.id,
    roomId: d.state.roomId,
    themeId: d.state.themeId,
    mode: d.state.mode,
    createdAt: d.createdAt,
  }));
}

export function getSiteSettings(): SiteSettingsState {
  return { ...settingsStore };
}

export function updateSiteSettings(patch: Partial<SiteSettingsState>, actorEmail: string) {
  Object.assign(settingsStore, patch);
  auditStore.unshift({
    id: generateDesignId(),
    actorEmail,
    action: "settings.update",
    createdAt: new Date().toISOString(),
  });
  return { ...settingsStore };
}
