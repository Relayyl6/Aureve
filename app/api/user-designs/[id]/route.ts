import { NextResponse } from "next/server";
import { deleteUserSavedDesign } from "@/lib/db/user-designs-db";
import { attachUserIdCookie, readUserIdFromRequest } from "@/lib/db/user-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * DELETE /api/user-designs/[id]
 * Deletes a saved design strictly scoped to the caller's per-user session cookie.
 */
export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { userId, isNew } = readUserIdFromRequest(request);
  const { id } = await context.params;
  const trimmed = id?.trim() ?? "";
  if (!trimmed || trimmed.length > 64) {
    return NextResponse.json({ error: "Invalid design id." }, { status: 400 });
  }

  const deleted = deleteUserSavedDesign(userId, trimmed);
  const res = NextResponse.json(
    { ok: true, deleted, id: trimmed },
    { status: 200 },
  );
  if (isNew) {
    attachUserIdCookie(res, userId);
  }
  return res;
}
