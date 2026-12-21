import { describe, expect, it } from "vitest";
import { GET as getDesigns, POST as postDesign } from "@/app/api/user-designs/route";
import { DELETE as deleteDesign } from "@/app/api/user-designs/[id]/route";
import { DEFAULT_NEUTRAL_DESIGN_STATE } from "@/lib/rooms/living-01";

function extractCookie(res: Response): string {
  const setCookie = res.headers.get("set-cookie") ?? "";
  return setCookie.split(";")[0] ?? "";
}

describe("Per-user saved designs SQLite DB & strict user-scoped delete", () => {
  it("isolates saved designs per user cookie and allows only the owning user to delete", async () => {
    const id = `des_test_${Date.now().toString(36)}`;

    // 1. User A saves a design -> gets HttpOnly aureve_uid cookie
    const createReq = new Request("http://localhost:3010/api/user-designs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        title: "Parlour · Oak & Heritage",
        themeId: "oak-heritage",
        themeName: "Oak & Heritage",
        mode: "owner",
        updatedAt: "16 Dec",
        itemCount: 18,
        accentHex: "#8C5E3C",
        washHex: "#EFE9DF",
        state: DEFAULT_NEUTRAL_DESIGN_STATE,
        snapshotCount: 4,
      }),
    });
    const createRes = await postDesign(createReq);
    expect(createRes.status).toBe(201);
    const userACookie = extractCookie(createRes);
    expect(userACookie).toContain("aureve_uid=usr_");

    // 2. User A lists their designs -> sees the saved room
    const listARes = await getDesigns(
      new Request("http://localhost:3010/api/user-designs", {
        headers: { cookie: userACookie },
      }),
    );
    expect(listARes.status).toBe(200);
    const listAJson = (await listARes.json()) as {
      ok: boolean;
      designs: Array<{ id: string; title: string }>;
    };
    expect(listAJson.designs.some((d) => d.id === id)).toBe(true);

    // 3. User B (different cookie) cannot see or delete User A's design
    const listBRes = await getDesigns(new Request("http://localhost:3010/api/user-designs"));
    const userBCookie = extractCookie(listBRes);
    const listBJson = (await listBRes.json()) as { designs: Array<{ id: string }> };
    expect(listBJson.designs.some((d) => d.id === id)).toBe(false);

    const delBRes = await deleteDesign(
      new Request(`http://localhost:3010/api/user-designs/${id}`, {
        method: "DELETE",
        headers: { cookie: userBCookie },
      }),
      { params: Promise.resolve({ id }) },
    );
    const delBJson = (await delBRes.json()) as { deleted: boolean };
    expect(delBJson.deleted).toBe(false);

    // 4. User A deletes their own design -> succeeds & disappears from list
    const delARes = await deleteDesign(
      new Request(`http://localhost:3010/api/user-designs/${id}`, {
        method: "DELETE",
        headers: { cookie: userACookie },
      }),
      { params: Promise.resolve({ id }) },
    );
    const delAJson = (await delARes.json()) as { ok: boolean; deleted: boolean };
    expect(delAJson.ok).toBe(true);
    expect(delAJson.deleted).toBe(true);

    const listAfterRes = await getDesigns(
      new Request("http://localhost:3010/api/user-designs", {
        headers: { cookie: userACookie },
      }),
    );
    const listAfterJson = (await listAfterRes.json()) as { designs: Array<{ id: string }> };
    expect(listAfterJson.designs.some((d) => d.id === id)).toBe(false);
  });
});
