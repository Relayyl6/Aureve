import { readFileSync, statSync } from "node:fs";
import path from "node:path";

const BUDGET_CAPS_KB: Record<string, number> = {
  S40: 40,
  M80: 80,
  M120: 120,
  L250: 250,
  S150: 150,
  T150: 150,
  P150: 150,
  I30: 30,
};

/**
 * Asset pipeline gate v0 (ASSET-PIPELINE.md §7).
 * Validates GLB magic bytes (`glTF`), version 2 header, and budget class ceiling.
 */
function main() {
  const args = process.argv.slice(2);
  const filePath = args[0];
  if (!filePath) {
    console.error("Usage: pnpm asset:validate <path-to.glb> [--class M120]");
    process.exit(1);
  }

  const classFlagIdx = args.indexOf("--class");
  const budgetClass = classFlagIdx >= 0 ? args[classFlagIdx + 1] : undefined;

  const resolved = path.resolve(process.cwd(), filePath);
  const stat = statSync(resolved);
  const buf = readFileSync(resolved);

  if (buf.byteLength < 12 || buf.subarray(0, 4).toString("ascii") !== "glTF") {
    throw new Error(`Invalid GLB magic header in ${filePath}`);
  }
  const version = buf.readUInt32LE(4);
  if (version !== 2) {
    throw new Error(`Expected glTF version 2, found ${version}`);
  }

  if (budgetClass) {
    const capKb = BUDGET_CAPS_KB[budgetClass];
    if (!capKb) {
      throw new Error(`Unknown budget class: ${budgetClass}`);
    }
    const sizeKb = stat.size / 1024;
    if (sizeKb > capKb) {
      throw new Error(`Asset ${filePath} (${sizeKb.toFixed(1)} KB) exceeds ${budgetClass} cap (${capKb} KB)`);
    }
  }

  console.log(`GLB valid: ${filePath} (${(stat.size / 1024).toFixed(1)} KB)`);
}

main();
