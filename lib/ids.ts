import { randomBytes, createHash, timingSafeEqual } from "node:crypto";

const CROCKFORD_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/**
 * Generates an unguessable 20-character Crockford base32 ID (100 bits of entropy)
 * using Node's CSPRNG (DATA-MODEL.md, SECURITY.md §3.1).
 */
export function generateDesignId(): string {
  const bytes = randomBytes(13); // 104 bits -> take 20 x 5-bit chunks = 100 bits
  let bits = 0;
  let value = 0;
  let out = "";
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5 && out.length < 20) {
      bits -= 5;
      out += CROCKFORD_ALPHABET[(value >>> bits) & 0x1f];
    }
  }
  return out;
}

/**
 * Generates a high-entropy edit token (≥ 128 bits) and its SHA-256 hash.
 * Only the hash is persisted; the raw token is returned once to the creator.
 */
export function generateEditToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString("base64url");
  return { token, hash: hashToken(token) };
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Constant-time comparison between a raw token and a stored SHA-256 hex hash. */
export function verifyTokenHash(rawToken: string, expectedHashHex: string): boolean {
  const actualHex = hashToken(rawToken);
  const actualBuf = Buffer.from(actualHex, "hex");
  const expectedBuf = Buffer.from(expectedHashHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

/** Generates a daily-salted IP hash without storing raw IP addresses. */
export function hashIpAddress(ip: string, salt: string): string {
  return createHash("sha256").update(`${ip}:${salt}`).digest("hex");
}
