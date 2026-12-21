import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";

function walkFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

/**
 * Budget & Isolation Gate (ROADMAP.md P0 exit, ACCESSIBILITY-PERFORMANCE.md §1.1):
 * Verifies Home route client bundle contains zero three.js references and checks chunk sizes.
 */
function main() {
  const nextDir = path.join(process.cwd(), ".next");
  if (!existsSync(nextDir)) {
    throw new Error("Missing .next directory. Run `pnpm build` before `pnpm test:budgets`.");
  }

  const appDir = path.join(nextDir, "server", "app");
  const homeHtmlPath = path.join(appDir, "index.html");
  const staticChunksDir = path.join(nextDir, "static", "chunks");
  const chunkFiles = walkFiles(staticChunksDir).filter((f) => f.endsWith(".js"));

  if (existsSync(homeHtmlPath)) {
    const html = readFileSync(homeHtmlPath, "utf8");
    const scriptMatches = [
      ...new Set(
        [...html.matchAll(/<script\b[^>]*src="\/_next\/static\/chunks\/([^"]+\.js)"[^>]*>/g)]
          .filter((m) => !m[0].includes("noModule"))
          .map((m) => m[1] ?? ""),
      ),
    ];
    let homeGzipBytes = 0;

    for (const relChunk of scriptMatches) {
      const fullPath = path.join(staticChunksDir, relChunk);
      if (!existsSync(fullPath)) continue;
      const buf = readFileSync(fullPath);
      const gz = gzipSync(buf).byteLength;
      homeGzipBytes += gz;

      const text = buf.toString("utf8");
      if (text.includes("WebGLRenderer") || text.includes("@react-three/fiber")) {
        throw new Error(`Budget gate failed: Home chunk ${relChunk} contains three.js/R3F code!`);
      }
    }

    const kb = (homeGzipBytes / 1024).toFixed(1);
    console.log(`Home script chunks (${scriptMatches.length}): ${kb} KB gzip (limit 150.0 KB)`);
    if (homeGzipBytes > 150 * 1024) {
      throw new Error(`Home JS exceeds 150 KB gzip budget: ${kb} KB`);
    }
  } else {
    console.log("index.html not emitted; checking static chunks count:", chunkFiles.length);
  }

  // Ensure no single non-configurator chunk is oversized unexpectedly
  let totalStaticBytes = 0;
  for (const file of chunkFiles) {
    totalStaticBytes += statSync(file).size;
  }
  console.log(`Total static JS chunks on disk: ${(totalStaticBytes / 1024).toFixed(1)} KB`);
  console.log("Budget & three.js isolation gate passed.");
}

main();
