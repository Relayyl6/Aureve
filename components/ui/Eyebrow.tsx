import type { ReactNode } from "react";

type EyebrowProps = {
  children: ReactNode;
  surface?: "light" | "dark";
  className?: string;
};

export function Eyebrow({ children, surface = "light", className = "" }: EyebrowProps) {
  const color = surface === "dark" ? "text-[var(--gold-300)]" : "text-[var(--ink-muted)]";
  return <p className={`font-micro ${color} ${className}`}>{children}</p>;
}
