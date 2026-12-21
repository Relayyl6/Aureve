import { NextResponse } from "next/server";
import { LIVING_01_ROOM_PACK, PHASE_1_THEMES } from "@/lib/rooms/living-01";
import { P0_GREYBOX_ITEMS, P0_GREYBOX_MATERIALS } from "@/lib/db/catalogue-data";

/**
 * Cacheable published catalogue manifest for a room (ARCHITECTURE.md §3, §10).
 * Filters strictly to published rows and excludes internal/licence metadata (DATA-MODEL.md §6).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = searchParams.get("room") ?? "living-01";

  if (roomId !== LIVING_01_ROOM_PACK.id) {
    return NextResponse.json({ error: "Room not found." }, { status: 404 });
  }

  return NextResponse.json(
    {
      room: LIVING_01_ROOM_PACK,
      themes: PHASE_1_THEMES.filter((t) => t.status === "published"),
      items: P0_GREYBOX_ITEMS.filter((i) => i.status === "published").map(
        ({ id, name, category, slotCategories, reversibility, dimsM, glb, bytes, variants, parts, themeFit }) => ({
          id,
          name,
          category,
          slotCategories,
          reversibility,
          dimsM,
          glb,
          bytes,
          variants,
          parts,
          themeFit,
        }),
      ),
      materials: P0_GREYBOX_MATERIALS.filter((m) => m.status === "published").map(
        ({ id, group, name, bestUsedOn, themeFit, baseColour, maps, realSizeM, physical, reversibility }) => ({
          id,
          group,
          name,
          bestUsedOn,
          themeFit,
          baseColour,
          maps,
          realSizeM,
          physical,
          reversibility,
        }),
      ),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
}
