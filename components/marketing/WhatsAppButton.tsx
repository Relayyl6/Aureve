import { buildWhatsAppUrl, type WhatsAppOptions } from "@/lib/whatsapp";
import { siteConfig } from "@/lib/site-config";

type WhatsAppButtonProps = {
  e164?: string | null;
  options?: WhatsAppOptions;
  label?: string;
  variant?: "dark" | "light";
  className?: string;
};

/**
 * Renders a WhatsApp CTA only when a valid E.164 number is configured.
 * Returns null otherwise (CONTENT.md §2, TESTING.md §5).
 */
export function WhatsAppButton({
  e164 = siteConfig.whatsappE164,
  options,
  label = "Message us on WhatsApp",
  variant = "light",
  className = "",
}: WhatsAppButtonProps) {
  const url = buildWhatsAppUrl(e164, options);
  if (!url) return null;

  const styles =
    variant === "dark"
      ? "bg-[var(--gold-400)] text-[var(--burgundy-950)] hover:bg-[var(--gold-300)]"
      : "border border-[rgb(74_14_30_/_0.35)] text-[var(--burgundy-800)] hover:bg-[var(--ivory-100)]";

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-6 py-3 text-sm font-medium transition-colors ${styles} ${className}`}
    >
      {label}
    </a>
  );
}
