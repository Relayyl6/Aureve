import { describe, expect, it } from "vitest";
import { ESLint } from "eslint";
import path from "node:path";

describe("ESLint three.js isolation rule (TESTING.md §5, COMPONENTS.md §8)", () => {
  const eslint = new ESLint({
    cwd: process.cwd(),
  });

  it("blocks importing three outside components/configurator/** and lib/configurator/**", async () => {
    const results = await eslint.lintText('import * as THREE from "three";\nexport const x = THREE;\n', {
      filePath: path.join(process.cwd(), "app", "(marketing)", "fake-check.ts"),
    });
    const errors = results[0]?.messages ?? [];
    expect(errors.some((m) => m.ruleId === "no-restricted-imports")).toBe(true);
  }, 60_000);

  it("allows importing three inside lib/configurator/**", async () => {
    const results = await eslint.lintText('import * as THREE from "three";\nexport const x = THREE;\n', {
      filePath: path.join(process.cwd(), "lib", "configurator", "fake-check.ts"),
    });
    const errors = results[0]?.messages ?? [];
    expect(errors.some((m) => m.ruleId === "no-restricted-imports")).toBe(false);
  }, 60_000);
});
