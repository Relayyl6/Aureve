export const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024; // 5 MB raw file cap
export const MAX_DATA_URL_CHARS = 2_400_000; // ~1.8 MB base64 image cap
export const MAX_COMPRESSED_EDGE_PX = 1024;

export const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const DATA_IMAGE_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/i;

function isPrivateOrReservedIpv4(a: number, b: number, c: number, d: number): boolean {
  if (
    a < 0 || a > 255 ||
    b < 0 || b > 255 ||
    c < 0 || c > 255 ||
    d < 0 || d > 255
  ) {
    return true;
  }
  if (a === 0 || a === 10 || a === 127) return true; // unspecified, RFC1918, loopback
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true; // IETF / TEST-NET-1
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 198 && (b === 18 || b === 19)) return true; // benchmark
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast & reserved/broadcast
  return false;
}

function isNonCanonicalNumericIpv4(host: string): boolean {
  // Single integer IP (e.g. 2130706433) or hex integer (e.g. 0x7f000001) or octal (0177)
  if (/^0x[0-9a-f]+$/i.test(host)) return true;
  if (/^\d+$/.test(host)) return true;
  // Dotted numeric with fewer than 4 parts (e.g. 127.1, 127.0.1) or hex/octal octets
  if (/^[0-9a-fx]+(\.[0-9a-fx]+){1,3}$/i.test(host)) {
    const parts = host.split(".");
    if (parts.length !== 4) return true;
    for (const part of parts) {
      if (/^0x/i.test(part)) return true;
      if (part.length > 1 && part.startsWith("0")) return true;
    }
  }
  return false;
}

function expandIpv6Groups(raw: string): number[] | null {
  // Strip IPv6 zone id (e.g. fe80::1%eth0)
  const host = raw.split("%")[0]!.toLowerCase();
  // Convert trailing dotted-quad IPv4 (e.g. ::ffff:127.0.0.1) to 2 hex groups
  let normalized = host;
  const v4Tail = host.match(/^(.*:)(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (v4Tail) {
    const a = Number(v4Tail[2]);
    const b = Number(v4Tail[3]);
    const c = Number(v4Tail[4]);
    const d = Number(v4Tail[5]);
    if (a > 255 || b > 255 || c > 255 || d > 255) return null;
    const g1 = ((a << 8) | b).toString(16);
    const g2 = ((c << 8) | d).toString(16);
    normalized = `${v4Tail[1]}${g1}:${g2}`;
  }

  const halves = normalized.split("::");
  if (halves.length > 2) return null;

  const parseGroups = (seg: string): number[] | null => {
    if (!seg) return [];
    const tokens = seg.split(":");
    const out: number[] = [];
    for (const tok of tokens) {
      if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
      out.push(Number.parseInt(tok, 16));
    }
    return out;
  };

  const left = parseGroups(halves[0] ?? "");
  if (!left) return null;
  if (halves.length === 1) {
    return left.length === 8 ? left : null;
  }

  const right = parseGroups(halves[1] ?? "");
  if (!right) return null;
  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;
  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isPrivateOrReservedIpv6(host: string): boolean {
  const groups = expandIpv6Groups(host);
  if (!groups) return true; // Malformed IPv6 literal — fail closed

  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups as [
    number, number, number, number, number, number, number, number,
  ];
  const allZeroPrefix5 = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0;

  // :: (unspecified) and ::1 (loopback)
  if (allZeroPrefix5 && g5 === 0 && g6 === 0 && (g7 === 0 || g7 === 1)) return true;
  // ::/96 IPv4-compatible
  if (allZeroPrefix5 && g5 === 0) return true;
  // ::ffff:0:0/96 IPv4-mapped (inspect embedded IPv4)
  if (allZeroPrefix5 && g5 === 0xffff) {
    const a = (g6 >> 8) & 0xff;
    const b = g6 & 0xff;
    const c = (g7 >> 8) & 0xff;
    const d = g7 & 0xff;
    return isPrivateOrReservedIpv4(a, b, c, d);
  }
  // 64:ff9b::/96 and 64:ff9b:1::/48 (NAT64)
  if (g0 === 0x0064 && g1 === 0xff9b && ((g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) || g2 === 1)) {
    return true;
  }
  // fc00::/7 (Unique Local Addresses: fc00..fdff)
  if ((g0 & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local: fe80..febf)
  if ((g0 & 0xffc0) === 0xfe80) return true;
  // fec0::/10 (Deprecated site-local)
  if ((g0 & 0xffc0) === 0xfec0) return true;
  // ff00::/8 (Multicast)
  if ((g0 & 0xff00) === 0xff00) return true;
  // 2001:db8::/32 (Documentation) and 2001:0000::/32 (Teredo)
  if (g0 === 0x2001 && (g1 === 0x0db8 || g1 === 0x0000)) return true;
  // 2002::/16 (6to4 — inspect embedded IPv4)
  if (g0 === 0x2002) {
    const a = (g1 >> 8) & 0xff;
    const b = g1 & 0xff;
    const c = (g2 >> 8) & 0xff;
    const d = g2 & 0xff;
    return isPrivateOrReservedIpv4(a, b, c, d);
  }
  return false;
}

export function isPrivateOrLoopbackHost(hostname: string): boolean {
  const host = hostname.toLowerCase().trim().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host === "0.0.0.0" ||
    host === "::" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return true;
  }

  if (host.includes(":")) {
    return isPrivateOrReservedIpv6(host);
  }

  if (isNonCanonicalNumericIpv4(host)) {
    return true;
  }

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4) return false;
  return isPrivateOrReservedIpv4(
    Number(ipv4[1]),
    Number(ipv4[2]),
    Number(ipv4[3]),
    Number(ipv4[4]),
  );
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

  if (parsed.username || parsed.password) {
    return { ok: false, reason: "Image links cannot include embedded credentials." };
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
