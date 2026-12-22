import { generateText } from "ai";
import { NextResponse } from "next/server";
import { resolveAiModelChain } from "@/lib/ai/provider";
import {
  buildDeterministicRoomBrief,
  RoomBriefRequestSchema,
  type GeneratedRoomBrief,
} from "@/lib/ai/room-brief";

export const runtime = "nodejs";
export const maxDuration = 30;

const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateBuckets.get(ip);
  if (!entry || now >= entry.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "127.0.0.1";
}

/**
 * Generates a refined architectural room description for the Auréve Studio Abuja team
 * from the client's live 3D SceneDocument and bespoke capture package.
 *
 * Uses the Vercel AI SDK (`generateText`) when a server provider key is configured, and
 * honestly falls back to `source: "studio-spec"` structured grounding when no key is set.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "rate_limited", message: "Too many brief requests. Please pause briefly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = RoomBriefRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_payload", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const input = parsed.data;
  const fallback = buildDeterministicRoomBrief(input);
  const generatedAt = new Date().toISOString();

  const modelChain = resolveAiModelChain();
  if (modelChain.length === 0) {
    const response: GeneratedRoomBrief = {
      ...fallback,
      source: "studio-spec",
      generatedAt,
    };
    return NextResponse.json({ ok: true, brief: response }, { status: 200 });
  }

  for (const candidate of modelChain) {
    try {
      const { text } = await generateText({
        model: candidate.model,
        maxOutputTokens: 320,
        maxRetries: 0,
        system: [
          "You are the senior architectural brief writer for Auréve Studio in Abuja, Nigeria.",
          "Write a concise, warm, editorial room description (3 to 4 sentences, under 95 words) that prepares our Abuja design & procurement team for a private consultation.",
          "Cite ONLY the exact dimensions, finishes, furniture pieces, bespoke custom pieces, lighting, mode (owner/renter), and client preferences supplied in the JSON.",
          "Never invent square metres, materials, brands, timelines, or prices.",
          "Spell the studio name 'Auréve' with the accent. Return plain prose only (no markdown headings or bullet points).",
        ].join(" "),
        prompt: JSON.stringify(input),
      });

      const cleanedNarrative = text.trim().replace(/\s+/g, " ");
      const response: GeneratedRoomBrief = {
        ...fallback,
        narrative: cleanedNarrative.length >= 40 ? cleanedNarrative : fallback.narrative,
        source: cleanedNarrative.length >= 40 ? "ai" : "studio-spec",
        generatedAt,
      };
      return NextResponse.json({ ok: true, brief: response }, { status: 200 });
    } catch {
      // Try next healthy model in fallback chain
    }
  }

  const response: GeneratedRoomBrief = {
    ...fallback,
    source: "studio-spec",
    generatedAt,
  };
  return NextResponse.json({ ok: true, brief: response }, { status: 200 });
}
