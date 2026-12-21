import type { ReactNode } from "react";

type ArchFrameProps = {
  children: ReactNode;
  doubleHairline?: boolean;
  surface?: "light" | "dark";
  className?: string;
};

/**
 * Stadium-top arch window frame — the brand's signature architectural motif (DESIGN.md §3.4).
 */
export function ArchFrame({
  children,
  doubleHairline = true,
  surface = "dark",
  className = "",
}: ArchFrameProps) {
  const borderColor =
    surface === "dark"
      ? "border-[color-mix(in_srgb,var(--gold-400)_70%,transparent)]"
      : "border-[rgb(74_14_30_/_0.22)]";

  return (
    <div
      className={`relative arch-window border ${borderColor} p-[3px] ${className}`}
    >
      <div
        className={`arch-window overflow-hidden ${
          doubleHairline ? `border ${borderColor}` : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}
