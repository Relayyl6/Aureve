type FlowBackgroundProps = {
  opacity?: number;
  className?: string;
};

/**
 * A1 flowing gold lines background from /brand/pattern-flowing-gold-lines.svg (DESIGN.md §4).
 * Server component rendering static SVG grain cleanly with zero client JS.
 */
export function FlowBackground({ opacity = 0.14, className = "" }: FlowBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
    >
      <img
        src="/brand/pattern-flowing-gold-lines.svg"
        alt=""
        className="h-full w-full object-cover"
        style={{ opacity }}
      />
    </div>
  );
}
