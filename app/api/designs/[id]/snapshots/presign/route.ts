import { NextResponse } from "next/server";
import { z } from "zod";
import { getDesignSnapshotCount, verifyDesignEditToken } from "@/lib/db/memory-repo";
import { LIVING_01_ROOM_PACK } from "@/lib/rooms/living-01";
import { r2Keys } from "@/lib/storage/keys";
import { generateDesignId } from "@/lib/ids";

const MAX_SNAPSHOT_BYTES = 400 * 1024;
const MAX_SNAPSHOTS_PER_DESIGN = 6;

const presignRequestSchema = z
  .object({
    viewpointId: z.string().min(1),
    contentType: z.enum(["image/webp", "image/png"]),
    bytes: z.number().int().positive().max(MAX_SNAPSHOT_BYTES),
  })
  .strict();

/**
 * Snapshot presign endpoint (SECURITY.md §3.2).
 * Enforces edit token auth, MIME allowlist, 400 KB limit, 6-per-design cap, and server-generated R2 key.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const editToken = request.headers.get("x-edit-token") ?? "";
  const authCheck = verifyDesignEditToken(id, editToken);
  if (authCheck === "not_found") {
    return NextResponse.json({ error: "Design not found." }, { status: 404 });
  }
  if (authCheck === "forbidden") {
    return NextResponse.json({ error: "Invalid edit token." }, { status: 403 });
  }

  if (getDesignSnapshotCount(id) >= MAX_SNAPSHOTS_PER_DESIGN) {
    return NextResponse.json({ error: "Snapshot limit reached for this design." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = presignRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid snapshot metadata.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const validViewpoint = LIVING_01_ROOM_PACK.viewpoints.some(
    (v) => v.id === parsed.data.viewpointId,
  );
  if (!validViewpoint) {
    return NextResponse.json({ error: "Unknown viewpointId." }, { status: 400 });
  }

  const hash8 = generateDesignId().slice(0, 8).toLowerCase().replace(/[^a-f0-9]/g, "0");
  const key = r2Keys.designSnapshot(id, parsed.data.viewpointId, hash8);

  return NextResponse.json({
    key,
    expiresInSeconds: 600,
    maxBytes: MAX_SNAPSHOT_BYTES,
  });
}
