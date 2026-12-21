import { StarGlyph } from "@/components/brand/StarGlyph";

export function GoldRule({
  surface = "light",
  className = "",
}: {
  surface?: "light" | "dark";
  className?: string;
}) {
  const lineClass =
    surface === "dark"
      ? "bg-[color-mix(in_srgb,var(--gold-400)_55%,transparent)]"
      : "bg-[rgb(74_14_30_/_0.2)]";
  const starClass = surface === "dark" ? "text-[var(--gold-300)]" : "text-[var(--gold-700)]";

  return (
    <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
      <span className={`h-px flex-1 ${lineClass}`} />
      <StarGlyph size={14} className={starClass} />
      <span className={`h-px flex-1 ${lineClass}`} />
    </div>
  );
}
