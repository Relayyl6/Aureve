/**
 * Design system tokens mirroring DESIGN.md §3 and brand/brand-tokens.json.
 * Hex values are [SUGGESTED] until client brand guide approval (OPEN-QUESTIONS Q5).
 */
export const colors = {
  burgundy950: "#2A000A",
  burgundy800: "#4A0E1E",
  burgundy700: "#58222D",
  burgundy600: "#7A1F36",
  gold400: "#D9A566",
  gold300: "#E3C27A",
  gold700: "#8A6A2A",
  purple700: "#5B2A86",
  purple500: "#7B4BA8",
  ivory50: "#FAF7F2",
  ivory100: "#F2ECE2",
  white: "#FFFFFF",
  stage: "#E9E5DF",
  stageDark: "#1B1A19",
  ink: "#2B1A1F",
  inkMuted: "#6B5A5F",
  success: "#2F6B4F",
  error: "#9B1C2E",
} as const;

export const themeAccents = {
  japandi: { accent: "#6B7455", wash: "#EFEBE0" },
  "contemporary-luxury": { accent: "#7A1F36", wash: "#F1E6E8" },
  "lifestyle-music": { accent: "#9A6A12", wash: "#F2EAD9" },
  "lifestyle-travel": { accent: "#8A4B2D", wash: "#F2E7DD" },
  "lifestyle-film": { accent: "#1B2A49", wash: "#E6E8EE" },
  "lifestyle-art": { accent: "#5B2A86", wash: "#EDE7F2" },
  neutral: { accent: "#8A6A2A", wash: "#F2ECE2" },
} as const;

export const spacingScale = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128] as const;

export const radii = {
  arch: "999px 999px 0 0",
  sm: "4px",
  md: "8px",
  pill: "9999px",
} as const;

function srgbChannelToLinear(channel255: number): number {
  const s = channel255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Parses `#RRGGBB` into [r, g, b] 0..255. */
export function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid hex colour: ${hex}`);
  }
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

/** WCAG 2.2 relative luminance for an sRGB hex colour. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

/** WCAG 2.2 contrast ratio between two hex colours (1..21). */
export function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}
