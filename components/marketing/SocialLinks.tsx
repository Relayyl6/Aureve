import { siteConfig } from "@/lib/site-config";

type SocialEntry = { key: string; label: string; url: string };

/**
 * Renders only non-null social links with `rel="me noopener"` (COMPONENTS.md §4).
 */
export function SocialLinks({
  socials = siteConfig.socials,
  className = "",
}: {
  socials?: Record<string, string | null>;
  className?: string;
}) {
  const entries: SocialEntry[] = Object.entries(socials)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].length > 0)
    .map(([key, url]) => ({
      key,
      label: key.charAt(0).toUpperCase() + key.slice(1),
      url,
    }));

  if (entries.length === 0) return null;

  return (
    <ul className={`flex flex-wrap items-center gap-4 ${className}`} aria-label="Social channels">
      {entries.map((item) => (
        <li key={item.key}>
          <a
            href={item.url}
            target="_blank"
            rel="me noopener noreferrer"
            className="inline-flex min-h-[44px] items-center text-sm underline-offset-4 hover:underline"
          >
            {item.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
