import { NextResponse } from "next/server";
import { AuthError, requireAdmin } from "@/lib/auth/admin";
import { listEnquiries } from "@/lib/db/memory-repo";

export async function GET() {
  try {
    requireAdmin(null);
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 401;
    return NextResponse.json({ error: "Unauthorized" }, { status });
  }

  return NextResponse.json({ enquiries: listEnquiries() }, { headers: { "Cache-Control": "no-store" } });
}
