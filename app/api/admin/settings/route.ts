import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/admin";
import { updateSiteSettings } from "@/lib/db/memory-repo";
import { settingsUpdateSchema } from "@/lib/validators/settings";

export async function PATCH(request: Request) {
  let admin;
  try {
    admin = requireAdmin(null);
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid settings.", issues: parsed.error.issues }, { status: 400 });
  }

  const updated = updateSiteSettings(parsed.data, admin.email);
  return NextResponse.json({ settings: updated });
}
