import { NextResponse } from "next/server";
import { z } from "zod";
import { DesignStateSchema } from "@/lib/configurator/schema";
import { listUserSavedDesigns, upsertUserSavedDesign } from "@/lib/db/user-designs-db";
import { attachUserIdCookie, readUserIdFromRequest } from "@/lib/db/user-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_THUMBNAIL_CHARS = 160_000; // ~120 KB data URL cap so Design Line stays ultra-fast on Airtel

const SaveUserDesignSchema = z.object({
  id: z.string().trim().min(2).max(64),
  title: z.string().trim().min(1).max(140),
  themeId: z.string().trim().min(1).max(60),
  themeName: z.string().trim().min(1).max(100),
  mode: z.enum(["owner", "renter"]),
  updatedAt: z.string().trim().min(1).max(40),
  itemCount: z.number().int().min(0).max(500),
  accentHex: z.string().trim().min(4).max(20),
  washHex: z.string().trim().min(4).max(20),
  state: DesignStateSchema,
  thumbnailUrl: z.string().max(MAX_THUMBNAIL_CHARS).nullable().optional(),
  snapshotCount: z.number().int().min(0).max(100).optional(),
  notes: z.string().max(1200).optional(),
  preferences: z.array(z.string().max(80)).max(12).optional(),
  roomBrief: z
    .object({
      headline: z.string().max(160),
      narrative: z.string().max(1800),
      teamHighlights: z.array(z.string().max(220)).max(8),
      source: z.enum(["ai", "studio-spec"]),
      captureKind: z.enum(["full-sweep", "single-angle"]),
      snapshotCount: z.number().int().min(0).max(100),
      dimsLabel: z.string().max(80),
      generatedAt: z.string().max(60),
    })
    .nullable()
    .optional(),
});

/**
 * GET /api/user-designs
 * Returns the authenticated/anonymous user's saved designs from SQLite (compact payload for low-bandwidth networks).
 */
export async function GET(request: Request) {
  const { userId, isNew } = readUserIdFromRequest(request);
  const designs = listUserSavedDesigns(userId);
  const res = NextResponse.json(
    { ok: true, designs },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
  if (isNew) {
    attachUserIdCookie(res, userId);
  }
  return res;
}

/**
 * POST /api/user-designs
 * Persists a saved design scoped strictly to the visitor's HttpOnly user cookie.
 */
export async function POST(request: Request) {
  const { userId, isNew } = readUserIdFromRequest(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = SaveUserDesignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid saved design payload.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const safeThumb =
    d.thumbnailUrl &&
    (d.thumbnailUrl.startsWith("data:image/") || d.thumbnailUrl.startsWith("/images/"))
      ? d.thumbnailUrl
      : null;

  upsertUserSavedDesign({
    id: d.id,
    userId,
    title: d.title,
    themeId: d.themeId,
    themeName: d.themeName,
    mode: d.mode,
    updatedAt: d.updatedAt,
    itemCount: d.itemCount,
    accentHex: d.accentHex,
    washHex: d.washHex,
    state: d.state,
    thumbnailUrl: safeThumb,
    snapshotCount: d.snapshotCount ?? (safeThumb ? 1 : 0),
    notes: d.notes,
    preferences: d.preferences,
    roomBrief: d.roomBrief ?? null,
    createdAtMs: Date.now(),
  });

  const res = NextResponse.json({ ok: true, id: d.id }, { status: 201 });
  if (isNew) {
    attachUserIdCookie(res, userId);
  }
  return res;
}
