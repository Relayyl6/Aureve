import { NextResponse } from "next/server";
import { queryLookbookPage } from "@/lib/lookbook/server-catalog";

export const runtime = "nodejs";

/**
 * Serves paginated, curated interior stock photography slices for the Lookbook infinite marquee.
 * Keeps all 145+ curated stock photo URLs cleanly on the server rather than bloating client JS bundles.
 */
export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const rawOffset = Number(searchParams.get("offset") ?? "0");
  const rawLimit = Number(searchParams.get("limit") ?? "18");

  const offset = Number.isFinite(rawOffset) ? rawOffset : 0;
  const limit = Number.isFinite(rawLimit) ? rawLimit : 18;

  const page = queryLookbookPage(offset, limit);

  return NextResponse.json(page, {
    headers: {
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
