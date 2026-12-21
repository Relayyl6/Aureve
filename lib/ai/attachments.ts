export const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024; // 5 MB raw file cap
export const MAX_DATA_URL_CHARS = 2_400_000; // ~1.8 MB base64 image cap
export const MAX_COMPRESSED_EDGE_PX = 1024;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i;

function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true;
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  const a = Number(ipv4[1]);
  const b = Number(ipv4[2]);
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

/**
 * Validates that an image reference is either:
 * - A safe base64 JPEG/PNG/WebP data URL under the size limit, OR
 * - A public HTTPS URL (blocking localhost/private IPs and non-HTTPS schemes).
 */
export function validateImageReferenceSrc(
  rawSrc: string,
): { ok: true; normalized: string; kind: "upload" | "url" } | { ok: false; reason: string } {
  const trimmed = rawSrc.trim();
  if (!trimmed) {
    return { ok: false, reason: "Image link or file cannot be empty." };
  }

  if (trimmed.startsWith("data:")) {
    if (trimmed.length > MAX_DATA_URL_CHARS) {
      return { ok: false, reason: "Attached image is too large. Please choose a smaller photo." };
    }
    if (!DATA_IMAGE_RE.test(trimmed)) {
      return { ok: false, reason: "Only JPEG, PNG, and WebP images are supported." };
    }
    return { ok: true, normalized: trimmed, kind: "upload" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: "Enter a valid https:// image link." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, reason: "Image links must use https://." };
  }

  if (isPrivateOrLoopbackHost(parsed.hostname)) {
    return { ok: false, reason: "Local or private network links cannot be fetched." };
  }

  return { ok: true, normalized: parsed.toString(), kind: "url" };
}

export type CompressedImageResult = {
  dataUrl: string;
  width: number;
  height: number;
  label: string;
};

/**
 * Browser-side upload helper: validates MIME & file size, re-encodes through an
 * offscreen canvas (stripping all EXIF/GPS metadata), and caps the longest edge to 1024px.
 */
export async function compressAndStripImageFile(file: File): Promise<CompressedImageResult> {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    throw new Error("Please choose a JPG, PNG, or WebP photo.");
  }
  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new Error("Photo is over 5 MB. Choose a slightly smaller image.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that image file."));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_COMPRESSED_EDGE_PX / Math.max(1, img.naturalWidth, img.naturalHeight),
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas image processing is unavailable in this browser.");
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
    const check = validateImageReferenceSrc(dataUrl);
    if (!check.ok) {
      throw new Error(check.reason);
    }

    return {
      dataUrl: check.normalized,
      width,
      height,
      label: file.name.slice(0, 60) || "Reference photo",
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
