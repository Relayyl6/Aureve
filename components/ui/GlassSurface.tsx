import type { HTMLAttributes, ReactNode } from "react";

export type GlassSurfaceVariant = "default" | "strong" | "stage";
export type GlassSurfaceRounded = "pill" | "card" | "panel" | "sheet";
export type GlassSurfaceElement =
  | "div"
  | "section"
  | "nav"
  | "aside"
  | "header"
  | "article"
  | "span";

export type GlassSurfaceProps = {
  as?: GlassSurfaceElement;
  variant?: GlassSurfaceVariant;
  interactive?: boolean;
  rounded?: GlassSurfaceRounded;
  tone?: "auto" | "light" | "dark";
  className?: string;
  children?: ReactNode;
} & Omit<HTMLAttributes<HTMLElement>, "className" | "children">;

const VARIANT_CLASSES: Record<GlassSurfaceVariant, string> = {
  default: "glass-surface",
  strong: "glass-surface-strong",
  stage: "glass-surface-stage",
};

const ROUNDED_CLASSES: Record<GlassSurfaceRounded, string> = {
  pill: "rounded-full",
  card: "rounded-[24px]",
  panel: "rounded-2xl",
  sheet: "rounded-[28px]",
};

/**
 * Shared reflective frosted glass surface (warm alabaster in Ivory mode ↔ smoked plum-burgundy in Burgundy night).
 * Pure CSS classes from globals.css keep bundle weight minimal across Server and Client components.
 */
export function GlassSurface({
  as = "div",
  variant = "default",
  interactive = false,
  rounded = "card",
  tone = "auto",
  className = "",
  children,
  ...rest
}: GlassSurfaceProps) {
  const Component = as;
  const classes = [
    VARIANT_CLASSES[variant],
    interactive ? "glass-surface-interactive" : "",
    ROUNDED_CLASSES[rounded],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Component
      data-glass-tone={tone === "auto" ? undefined : tone}
      className={classes}
      {...rest}
    >
      {children}
    </Component>
  );
}
