import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clearAiMemory, listAiMemory, recordAiMemory } from "@/lib/db/ai-memory-db";
import { attachUserIdCookie, readUserIdFromRequest } from "@/lib/db/user-session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CreateMemorySchema = z.object({
  designId: z.string().max(80).optional(),
  roomName: z.string().max(80).optional(),
  themeName: z.string().max(80).optional(),
  role: z.enum(["user", "assistant", "action"]),
  summary: z.string().min(1).max(500),
  actions: z.array(z.string().max(140)).max(16).optional(),
});

export async function GET(request: NextRequest) {
  const { userId, isNew } = readUserIdFromRequest(request);
  const designId = request.nextUrl.searchParams.get("designId") ?? undefined;
  const limitRaw = Number.parseInt(request.nextUrl.searchParams.get("limit") ?? "30", 10);
  const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(80, limitRaw)) : 30;

  const entries = listAiMemory(userId, { designId, limit });
  const response = NextResponse.json({
    entries,
    total: entries.length,
  });
  if (isNew) attachUserIdCookie(response, userId);
  return response;
}

export async function POST(request: NextRequest) {
  const { userId, isNew } = readUserIdFromRequest(request);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = CreateMemorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid memory entry.", issues: parsed.error.issues.slice(0, 4) },
      { status: 400 },
    );
  }

  const entry = recordAiMemory(userId, parsed.data);
  const response = NextResponse.json({ entry }, { status: 201 });
  if (isNew) attachUserIdCookie(response, userId);
  return response;
}

export async function DELETE(request: NextRequest) {
  const { userId, isNew } = readUserIdFromRequest(request);
  const designId = request.nextUrl.searchParams.get("designId") ?? undefined;
  const deleted = clearAiMemory(userId, designId);
  const response = NextResponse.json({ deleted });
  if (isNew) attachUserIdCookie(response, userId);
  return response;
}
