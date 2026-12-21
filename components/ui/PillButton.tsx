import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type PillButtonProps = {
  children: ReactNode;
  href?: string;
  variant?: "primary" | "secondary-light" | "secondary-dark" | "gold";
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

const VARIANT_CLASS: Record<NonNullable<PillButtonProps["variant"]>, string> = {
  primary: "btn-aureve-primary",
  "secondary-light": "btn-aureve-secondary-light",
  "secondary-dark": "btn-aureve-secondary-dark",
  gold: "btn-aureve-gold",
};

export function PillButton({
  children,
  href,
  variant = "primary",
  className = "",
  ...rest
}: PillButtonProps) {
  const base =
    "btn-aureve inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium tracking-[0.04em] select-none";
  const variantClass = VARIANT_CLASS[variant];

  if (href) {
    return (
      <Link href={href} className={`${base} ${variantClass} ${className}`}>
        {children}
      </Link>
    );
  }

  return (
    <button type="button" className={`${base} ${variantClass} ${className}`} {...rest}>
      {children}
    </button>
  );
}
