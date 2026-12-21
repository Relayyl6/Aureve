import { copy } from "./copy";
import { siteConfig } from "./site-config";

export type WhatsAppOptions = {
  designUrl?: string;
  themeName?: string;
  roomName?: string;
  message?: string;
};

const MAX_MESSAGE_LENGTH = 900;

/**
 * Builds a `https://wa.me/<digits>?text=...` URL from an E.164 phone number.
 * Returns null if `e164` is null/empty or contains no digits (CONTENT.md §2, TESTING.md §2).
 */
export function buildWhatsAppUrl(
  e164: string | null = siteConfig.whatsappE164,
  opts: WhatsAppOptions = {},
): string | null {
  if (!e164) return null;
  const digits = e164.replace(/\D/g, "");
  if (!digits) return null;

  const parts: string[] = [];
  if (opts.message) {
    parts.push(opts.message.trim());
  } else if (opts.designUrl) {
    parts.push(`${copy.contact.whatsappPrefill} ${opts.designUrl}`);
    if (opts.themeName) {
      parts.push(`Theme: ${opts.themeName}`);
    }
    if (opts.roomName) {
      parts.push(`Room: ${opts.roomName}`);
    }
  } else {
    parts.push("Hello Auréve, I'd like to book a design consultation.");
  }

  let text = parts.join("\n");
  if (text.length > MAX_MESSAGE_LENGTH) {
    text = `${text.slice(0, MAX_MESSAGE_LENGTH - 1)}…`;
  }

  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
