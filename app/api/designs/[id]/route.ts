import { NextResponse } from "next/server";
import { designPatchSchema } from "@/lib/validators/design";
import { validateDesignState } from "@/lib/configurator/validate";
import { getValidationContext } from "@/lib/db/catalogue-data";
import { devDesignRepo } from "@/lib/db/memory-repo";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const design = await devDesignRepo.get(id);
  if (!design) {
    return NextResponse.json({ error: "Design not found." }, { status: 404 });
  }
  return NextResponse.json(design, {
    headers: { "Cache-Control": "no-store" },
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const editToken = request.headers.get("x-edit-token") ?? "";
  if (!editToken) {
    return NextResponse.json({ error: "Edit token required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = designPatchSchema.safeParse(body);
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

  try {
    await devDesignRepo.update(id, editToken, validation.state);
    return NextResponse.json({ ok: true, id });
  } catch (err) {
    if (err instanceof Error && err.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Design not found." }, { status: 404 });
    }
    return NextResponse.json({ error: "Invalid edit token." }, { status: 403 });
  }
}
