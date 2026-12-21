import { describe, expect, it } from "vitest";
import { colors, contrastRatio, themeAccents } from "@/lib/design-tokens";

describe("Design tokens & WCAG contrast matrix (DESIGN.md §3.1, THEMES.md §2)", () => {
  it("verifies ink and burgundy on ivory pass AAA (>= 7:1)", () => {
    expect(contrastRatio(colors.ink, colors.ivory50)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(colors.burgundy800, colors.ivory50)).toBeGreaterThanOrEqual(14);
    expect(contrastRatio(colors.burgundy800, colors.white)).toBeGreaterThanOrEqual(15);
  });

  it("verifies gold text rules: gold-300/400 pass on burgundy, gold-400 fails on ivory, gold-700 passes AA on ivory", () => {
    expect(contrastRatio(colors.gold300, colors.burgundy800)).toBeGreaterThanOrEqual(8.5);
    expect(contrastRatio(colors.gold400, colors.burgundy800)).toBeGreaterThanOrEqual(6);
    expect(contrastRatio(colors.gold400, colors.ivory50)).toBeLessThan(3.0);
    expect(contrastRatio(colors.gold700, colors.ivory50)).toBeGreaterThanOrEqual(4.5);
  });

  it("verifies purple-700 passes AAA on white", () => {
    expect(contrastRatio(colors.purple700, colors.white)).toBeGreaterThanOrEqual(9.5);
  });

  it("verifies every Phase 1 theme accent passes >= 3:1 UI contrast on ivory", () => {
    for (const [id, theme] of Object.entries(themeAccents)) {
      const ratio = contrastRatio(theme.accent, colors.ivory50);
      expect(ratio, `Theme ${id} accent contrast`).toBeGreaterThanOrEqual(3.0);
    }
  });
});
