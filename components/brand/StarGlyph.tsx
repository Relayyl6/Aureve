type StarGlyphProps = {
  size?: number;
  className?: string;
};

/**
 * Four-point brand star spark from the Auréve monogram (DESIGN.md §3.4–3.5).
 */
export function StarGlyph({ size = 16, className = "" }: StarGlyphProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M12 2C12.5 8.5 15.5 11.5 22 12C15.5 12.5 12.5 15.5 12 22C11.5 15.5 8.5 12.5 2 12C8.5 11.5 11.5 8.5 12 2Z"
        fill="currentColor"
      />
    </svg>
  );
}
