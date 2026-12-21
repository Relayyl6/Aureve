import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { enquirySchema } from "@/lib/validators/enquiry";
import { publishItemGuard } from "@/lib/validators/item";
import { themeSchema } from "@/lib/validators/theme";
import { buildCspHeader } from "@/lib/security/headers";
import { POST as postEnquiry } from "@/app/api/enquiries/route";
import { listEnquiries } from "@/lib/db/memory-repo";

function collectRouteFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectRouteFiles(full));
    } else if (entry.name === "route.ts") {
      files.push(full);
    }
  }
  return files;
}

describe("Zod validators & publish guards (DATA-MODEL.md §5, TESTING.md §2)", () => {
  it("enforces enquiry consent literal true and empty honeypot", () => {
    const base = {
      name: "Adaeze",
      email: "adaeze@example.com",
      message: "I would like a consultation for my living room in Abuja.",
      consent: true,
      turnstileToken: "tok_123",
    };
    expect(enquirySchema.safeParse(base).success).toBe(true);
    expect(enquirySchema.safeParse({ ...base, consent: false }).success).toBe(false);
    expect(enquirySchema.safeParse({ ...base, website: "https://spam.example" }).success).toBe(
      false,
    );
  });

  it("rejects theme accent colours failing 3:1 UI contrast on ivory", () => {
    expect(
      themeSchema.safeParse({
        name: "Bad Gold",
        accentHex: "#D9A566",
        lightingPreset: "daylight",
      }).success,
    ).toBe(false);

    expect(
      themeSchema.safeParse({
        name: "Japandi",
        accentHex: "#6B7455",
        lightingPreset: "daylight",
      }).success,
    ).toBe(true);
  });

  it("enforces publishItemGuard requirements", () => {
    expect(
      publishItemGuard.safeParse({
        reversibility: "removable",
        modelAssetId: "ast_001",
        verifiedAt: "2026-12-06T00:00:00Z",
        commercialUseOk: true,
      }).success,
    ).toBe(true);

    expect(
      publishItemGuard.safeParse({
        reversibility: "removable",
        modelAssetId: "ast_001",
        verifiedAt: "2026-12-06T00:00:00Z",
        commercialUseOk: false,
      }).success,
    ).toBe(false);
  });
});

describe("Security headers & admin route enumeration (SECURITY.md §5, §10, TESTING.md §10)", () => {
  it("scopes wasm-unsafe-eval and blob workers strictly to 3D routes", () => {
    const marketingCsp = buildCspHeader({ allowWasm: false });
    const vizCsp = buildCspHeader({ allowWasm: true });

    expect(marketingCsp).not.toContain("wasm-unsafe-eval");
    expect(marketingCsp).toContain("frame-ancestors 'none'");
    expect(vizCsp).toContain("'wasm-unsafe-eval'");
    expect(vizCsp).toContain("worker-src 'self' blob:");
  });

  it("ensures every /api/admin/** route handler calls requireAdmin", () => {
    const adminApiDir = path.join(process.cwd(), "app", "api", "admin");
    const routes = collectRouteFiles(adminApiDir);
    expect(routes.length).toBeGreaterThan(0);

    for (const routeFile of routes) {
      const source = readFileSync(routeFile, "utf8");
      expect(source, `${routeFile} must call requireAdmin`).toContain("requireAdmin(");
    }
  });

  it("inserts enquiry row even when email delivery fails (AGENTS rule 19)", async () => {
    const beforeCount = listEnquiries().length;
    const req = new Request("http://localhost:3000/api/enquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Chinedu",
        email: "chinedu@example.com",
        city: "Abuja",
        message: "Looking to style a three-bedroom apartment living room.",
        consent: true,
        website: "",
        turnstileToken: "test-token",
      }),
    });

    const res = await postEnquiry(req);
    expect(res.status).toBe(201);
    const json = (await res.json()) as { ok: boolean; emailStatus: string };
    expect(json.ok).toBe(true);
    expect(json.emailStatus).toBe("failed");
    expect(listEnquiries().length).toBe(beforeCount + 1);
  });
});
