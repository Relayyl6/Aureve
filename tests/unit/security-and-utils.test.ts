import { describe, expect, it } from "vitest";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import { requireAdmin, AuthError } from "@/lib/auth/admin";
import { generateDesignId, generateEditToken, verifyTokenHash } from "@/lib/ids";
import { buildHomeJsonLd } from "@/lib/seo/jsonld";
import { r2Keys } from "@/lib/storage/keys";

describe("WhatsApp URL builder (TESTING.md §2)", () => {
  it("returns null when number is null or empty", () => {
    expect(buildWhatsAppUrl(null)).toBeNull();
    expect(buildWhatsAppUrl("")).toBeNull();
  });

  it("builds a properly encoded wa.me URL preserving unicode accents and newlines", () => {
    const url = buildWhatsAppUrl("+234 800 123 4567", {
      designUrl: "https://aureve.example/d/0123456789ABCDEFGHJK",
      themeName: "Japandi & Wabi-Sabi",
      roomName: "Living Room",
    });
    expect(url).toContain("https://wa.me/2348001234567?text=");
    expect(url).toContain(encodeURIComponent("Auréve"));
    expect(url).toContain(encodeURIComponent("&"));
  });
});

describe("Admin auth guard (SECURITY.md §2)", () => {
  it("fails closed when allowlist is empty or session missing", () => {
    expect(() => requireAdmin(null, { ADMIN_ALLOWLIST: "owner@aureve.ng" })).toThrow(AuthError);
    expect(() => requireAdmin({ email: "owner@aureve.ng" }, { ADMIN_ALLOWLIST: "" })).toThrow(
      AuthError,
    );
  });

  it("matches allowlisted emails case-insensitively and rejects unverified emails", () => {
    const id = requireAdmin(
      { email: "OWNER@Aureve.ng", emailVerified: true },
      { ADMIN_ALLOWLIST: "owner@aureve.ng" },
    );
    expect(id).toEqual({ email: "owner@aureve.ng", role: "owner" });

    expect(() =>
      requireAdmin(
        { email: "owner@aureve.ng", emailVerified: false },
        { ADMIN_ALLOWLIST: "owner@aureve.ng" },
      ),
    ).toThrow(AuthError);
  });
});

describe("Unguessable IDs & edit tokens (DATA-MODEL.md, SECURITY.md §3.1)", () => {
  it("generates 20-char Crockford base32 IDs and verifiable SHA-256 edit tokens", () => {
    const id = generateDesignId();
    expect(id).toMatch(/^[0-9A-HJKMNP-TV-Z]{20}$/);

    const { token, hash } = generateEditToken();
    expect(verifyTokenHash(token, hash)).toBe(true);
    expect(verifyTokenHash(`${token}x`, hash)).toBe(false);
  });
});

describe("JSON-LD & R2 Keys (SEO.md §4, ASSET-PIPELINE.md §2)", () => {
  it("omits null contact fields from Home JSON-LD and keeps alternateName", () => {
    const [org, website] = buildHomeJsonLd();
    expect(org?.name).toBe("Auréve Studio");
    expect(org?.alternateName).toContain("Aureve Studio");
    expect(org?.telephone).toBeUndefined();
    expect(org?.email).toBeUndefined();
    expect(org?.sameAs).toBeUndefined();
    expect(website?.["@type"]).toBe("WebSite");
  });

  it("builds immutable content-hashed R2 keys", () => {
    expect(r2Keys.roomShell("living-01", 1, "A1B2C3D4")).toBe(
      "rooms/living-01/v1/shell-a1b2c3d4.glb",
    );
    expect(r2Keys.itemModel("itm_0002", "deadbeef")).toBe("items/itm_0002/deadbeef.glb");
  });
});
