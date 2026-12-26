export type InquiryContextSwatch = {
  hex: string;
  name: string;
};

export type InquiryContext = {
  kind: "lookbook" | "gallery";
  title: string;
  subtitle?: string;
  badge?: string;
  imageSrc?: string;
  description?: string;
  materials?: string;
  lighting?: string;
  dimensions?: string;
  artist?: string;
  year?: string;
  themeId?: string;
  swatches?: InquiryContextSwatch[];
  sourceUrl?: string;
  capturedAt: string;
};

const STORAGE_KEY = "aureve:inquiry-context";
const CHANGE_EVENT = "aureve:inquiry-context-change";

export function readStoredInquiryContext(): InquiryContext | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<InquiryContext>;
    if (!parsed || typeof parsed.title !== "string" || (parsed.kind !== "lookbook" && parsed.kind !== "gallery")) {
      return null;
    }
    return parsed as InquiryContext;
  } catch {
    return null;
  }
}

export function saveInquiryContext(ctx: InquiryContext | null): void {
  if (typeof window === "undefined") return;
  try {
    if (ctx) {
      const serialized = JSON.stringify(ctx);
      window.sessionStorage.setItem(STORAGE_KEY, serialized);
      window.localStorage.setItem(STORAGE_KEY, serialized);
    } else {
      window.sessionStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(STORAGE_KEY);
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Storage blocked or quota exceeded
  }
}

export function clearInquiryContext(): void {
  saveInquiryContext(null);
}

export function subscribeInquiryContext(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onChange = () => listener();
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
