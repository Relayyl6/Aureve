import { parseHex } from "@/lib/design-tokens";

/**
 * Computes UV repeat factor for a surface dimension (metres) and a material's real-world repeat size (metres).
 * Example: a 3.0 m surface with a 0.6 m tile repeats 5 times (TESTING.md §2).
 */
export function computeRealWorldRepeat(surfaceSpanM: number, realSizeM: number): number {
  if (surfaceSpanM <= 0 || realSizeM <= 0) return 1;
  return surfaceSpanM / realSizeM;
}

/** Converts an sRGB channel (0..1) to linear space for physically based rendering shaders. */
export function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** Converts a `#RRGGBB` colour to linear RGB [0..1] tuple. */
export function hexToLinearRgb(hex: string): [number, number, number] {
  const [r, g, b] = parseHex(hex);
  return [srgbToLinear(r / 255), srgbToLinear(g / 255), srgbToLinear(b / 255)];
}
