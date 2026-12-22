import { NextResponse } from "next/server";
import {
  getCatalogueVaultItemById,
  searchCatalogueVault,
} from "@/lib/db/catalogue-vault-db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();

  if (id) {
    const item = getCatalogueVaultItemById(id);
    if (!item) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ item });
  }

  const q = searchParams.get("q") ?? "";
  const themeId = searchParams.get("theme") ?? undefined;
  const category = searchParams.get("category") ?? undefined;
  const rawLimit = Number(searchParams.get("limit") ?? 18);
  const limit = Number.isFinite(rawLimit) ? rawLimit : 18;

  const result = searchCatalogueVault({
    q,
    themeId,
    category,
    limit,
  });

  return NextResponse.json({
    items: result.items,
    totalInVault: result.totalInVault,
    storage: result.storage,
  });
}
