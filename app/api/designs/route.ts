import { NextResponse } from "next/server";
import { designCreateSchema } from "@/lib/validators/design";
import { MAX_DESIGN_BYTES, validateDesignState } from "@/lib/configurator/validate";
import { getValidationContext } from "@/lib/db/catalogue-data";
import { devDesignRepo, getSiteSettings } from "@/lib/db/memory-repo";
import { hashIpAddress } from "@/lib/ids";

/**
 * Creates a new saved design after kill-switch check + Zod + catalogue allowlist validation (SECURITY.md §3.1).
 */
export async function POST(request: Request) {
  if (!getSiteSettings().acceptDesigns) {
    return NextResponse.json({ error: "Design saving is temporarily paused." }, { status: 503 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_DESIGN_BYTES * 2) {
    return NextResponse.json({ error: "Payload too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = designCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid design payload.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const validation = validateDesignState(parsed.data.state, getValidationContext());
  if (!validation.ok) {
    return NextResponse.json(
      { error: "Design failed catalogue validation.", issues: validation.issues },
      { status: 400 },
    );
  }

  const ip = request.headers.get("cf-connecting-ip") ?? "127.0.0.1";
  const ipHash = hashIpAddress(ip, process.env.IP_HASH_SALT ?? "dev-salt");
  const created = await devDesignRepo.create(validation.state, {
    ipHash,
    title: parsed.data.title,
  });

  return NextResponse.json(
    {
      id: created.id,
      editToken: created.editToken,
      shareUrl: `/d/${created.id}`,
      roomId: validation.state.roomId,
      roomVersion: validation.state.roomVersion,
    },
    { status: 201 },
  );
}
