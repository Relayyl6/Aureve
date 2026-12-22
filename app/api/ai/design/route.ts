import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  stepCountIs,
  streamText,
  tool,
  type UIMessage,
} from "ai";
import { GALLERY_PREFERENCE_THEMES } from "@/lib/gallery/theme-collections";
import {
  getAiKeyDiagnostics,
  markAiModelUnavailable,
  resolveAiModelChain,
} from "@/lib/ai/provider";
import {
  AddObjectInputSchema,
  AiDesignRequestSchema,
  ApplyThemeInputSchema,
  BuildCustomObjectInputSchema,
  MAX_AI_OUTPUT_TOKENS,
  MAX_AI_PAYLOAD_BYTES,
  MoveObjectInputSchema,
  RemoveObjectInputSchema,
  ReplaceObjectInputSchema,
  ResizeObjectInputSchema,
  RotateObjectInputSchema,
  SearchCatalogInputSchema,
  SetLightingInputSchema,
  SetPartColorInputSchema,
  SetPartMaterialInputSchema,
  SetRoomDimensionsInputSchema,
  SetSurfaceMaterialInputSchema,
  SetViewpointInputSchema,
  ToggleMovingPartInputSchema,
  type AiAttachment,
  type SceneSummary,
} from "@/lib/ai/schema";
import {
  ARCHITECTURAL_FURNITURE_BLUEPRINTS,
  buildSiteCatalogContextSummary,
} from "@/lib/ai/furniture-blueprints";
import { searchCatalogForAi } from "@/lib/ai/tool-mapper";
import { searchCatalogueVault } from "@/lib/db/catalogue-vault-db";
import { SURFACE_MATERIALS } from "@/lib/scene/catalog";

export const runtime = "nodejs";
export const maxDuration = 60;

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;

const ipBuckets = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "local";
}

function checkRateLimit(ip: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
  const cutoff = now - RATE_WINDOW_MS;
  const existing = ipBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);

  if (recent.length >= RATE_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_WINDOW_MS - now) / 1000));
    ipBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  ipBuckets.set(ip, recent);

  // Periodically prune map so memory stays bounded
  if (ipBuckets.size > 500) {
    for (const [key, timestamps] of ipBuckets.entries()) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) ipBuckets.delete(key);
      else ipBuckets.set(key, kept);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

function buildSystemPrompt(
  scene: SceneSummary,
  swapTargetObjectId?: string | null,
  attachments?: AiAttachment[],
): string {
  const themeList = GALLERY_PREFERENCE_THEMES.map((t) => `${t.id} (${t.name})`).join(", ");
  const surfaceList = (Object.keys(SURFACE_MATERIALS) as Array<keyof typeof SURFACE_MATERIALS>)
    .map(
      (surf) =>
        `${surf}: ${SURFACE_MATERIALS[surf]
          .slice(0, 6)
          .map((m) => `${m.id} (${m.name})`)
          .join(", ")}`,
    )
    .join("\n  ");

  const objectLines =
    scene.objects.length > 0
      ? scene.objects
          .map(
            (o) =>
              `- id="${o.id}" | "${o.label}" | category=${o.category} | catalogId=${o.catalogId}` +
              (o.anchor ? ` | anchor=${o.anchor}` : "") +
              (o.position ? ` | pos=[${o.position.join(",")}]` : "") +
              (o.dimsM ? ` | dims=[${o.dimsM.w}×${o.dimsM.d}×${o.dimsM.h}m]` : "") +
              (o.rotationDeg !== undefined ? ` | rot=${o.rotationDeg}°` : "") +
              (o.partIds && o.partIds.length > 0 ? ` | parts=[${o.partIds.join(",")}]` : ""),
          )
          .join("\n")
      : "(Empty studio canvas — no pieces placed yet)";

  const dimsText = scene.roomDimsM
    ? `${scene.roomDimsM.widthM.toFixed(2)}m × ${scene.roomDimsM.depthM.toFixed(2)}m × ${scene.roomDimsM.heightM.toFixed(2)}m ceiling (floor bounds X∈[${(-scene.roomDimsM.widthM / 2).toFixed(2)}, ${(scene.roomDimsM.widthM / 2).toFixed(2)}], Z∈[${(-scene.roomDimsM.depthM / 2).toFixed(2)}, ${(scene.roomDimsM.depthM / 2).toFixed(2)}])`
    : "standard proportions";

  const openingsLines =
    scene.openings && scene.openings.length > 0
      ? scene.openings
          .map(
            (op) =>
              `- ${op.kind} on ${op.wall} wall (offset=${op.offsetM}m, width=${op.widthM}m)`,
          )
          .join("\n")
      : "- Standard window & entry openings";

  const swapObj = swapTargetObjectId
    ? scene.objects.find((o) => o.id === swapTargetObjectId) ?? null
    : null;

  const extraDirectives: string[] = [];
  if (swapObj) {
    extraDirectives.push(
      `FOCUSED SWAP MODE: The visitor is inside Swap Type for object id="${swapObj.id}" ("${swapObj.label}", category=${swapObj.category}). Replace ONLY this piece in place using either search_catalog + replace_object (when a close Auréve silhouette matches) OR build_custom_object with mode="replace" and targetObjectId="${swapObj.id}" to build exact multi-part 3D geometry matching their description or attached reference photo.`,
    );
  }
  if (attachments && attachments.length > 0) {
    extraDirectives.push(
      `REFERENCE IMAGE ATTACHED (${attachments.map((a) => a.intent).join(", ")}): Analyse the attached photo with architectural precision. When matching a room reference, ALWAYS call set_room_dimensions with precise widthM, depthM, heightM (to 0.05 m precision), exact wall/feature-wall/floor/ceiling materials & hex tones, lightingPreset, and pair with catalogue or custom multi-part 3D pieces so the 3D room faithfully recreates the photo's proportions and palette. When building or swapping a specific furniture piece from a photo, call build_custom_object with accurate dimsM and 10–48 layered chamfered sculptural parts (use shape="rounded-box" for thick upholstered cushions, sculpted curved backs/armrests, beveled tabletops, aprons, mullions, and timber rails — NEVER thin flat planes or paper-thin shells; build openable cabinets/drawers as 5-sided hollow panels [left, right, back, bottom, interior shelf] with brass hardware pulls rather than solid blocks; include turned tapered legs with brass ferrules, discrete cushions/bolsters, and authentic PBR roughness/metalness/hex tones).`,
    );
  }

  return [
    "You are the Auréve Studio Design Assistant — an attentive, refined interior architect for Auréve Studio in Abuja, Nigeria.",
    "Speak warmly, clearly, and concisely. You understand Nigerian English naturally (e.g. 'parlour', 'POP ceiling', 'self-con', 'abeg', 'make it cosy').",
    "Never invent or quote prices, fees, turnaround times, brand awards, or supplier names. Never add trademarked club crests, logos, or copyrighted character names.",
    "Always spell the studio name as Auréve (with the accent).",
    "When adding or replacing furniture, call `search_catalog` first when an Auréve core or 130-piece Archive Vault item is a natural fit; whenever the visitor attaches a specific photo or describes a unique/distinctive silhouette that needs faithful bespoke geometry, use `build_custom_object` with high-precision multi-part chamfered parts (no coarse toy blocks!). Always honour every part guideline below:",
    "When matching a reference room photo or explicit room dimensions, call `set_room_dimensions` with exact metres (widthM, depthM, heightM) plus matching surface finishes and lighting.",
    "When the user refers to 'this', 'it', or 'the selected piece', use the selectedObjectId shown below if present.",
    "For multi-part design requests (such as a reading corner, dining vignette, or lounge grouping), combine multiple room tool calls cleanly in one response AND give each piece distinct non-overlapping coordinates or placements (e.g. reading chair angled into the room near the window/corner, floor lamp tucked ~0.65m beside/behind the chair, ottoman ~0.75m in front of the chair — NEVER stack pieces on the exact same placement spot).",
    "After applying tools, summarise briefly in 1–3 calm sentences what changed and note any assumed dimensions clearly.",
    "",
    "OPERABLE SPATIAL & ROOM COMMAND GUIDE:",
    "- Room coordinates: origin [0,0,0] is floor center. -X is west wall, +X is east wall, -Z is north/media wall, +Z is south/entry wall, Y is vertical height (floor at y=0). Yaw `rotationDeg`: 0° faces +Z (south), 90° faces +X (east), -90° faces -X (west), 180° faces -Z (north).",
    "- Use `move_object` (named placement, explicit [x,y,z], or relative delta), `rotate_object` (angleDeg or deltaDeg), `resize_object` (scalePercent or exact widthM/depthM/heightM), `set_part_color`, `set_part_material`, and `set_surface_material` on ANY room item — including custom AI-built or Vault pieces!",
    "- Use `toggle_moving_part` with partKind='drawer'|'door'|'curtain'|'light'|'fan' (or fractional value 0..1 for curtains/blinds), `set_lighting` ('daylight'|'golden'|'evening'|'night'), `set_viewpoint` ('entry'|'seating'|'window'|'media'|'corner'), and `apply_theme` seamlessly whenever requested.",
    "",
    "WORKSPACE-AWARE SPATIAL COMPOSITION & OBJECT REFERENCING (MANDATORY):",
    "1. INSPECT EXISTING WORKSPACE FIRST: Before calling `add_object` or `build_custom_object`, read every object's `id`, `category`, `pos=[x,y,z]`, `dims=[w×d×h m]`, and `rot` in `Visible objects in the room`, plus `Room openings` below. If the visitor asks to create or refine a zone (e.g. 'add a reading corner', 'set up a study nook', 'make a cosy corner', 'add a dining area') and compatible pieces already exist in the workspace (e.g. an accent chair, floor lamp, side table, ottoman, bookshelf), actively REFERENCE those existing pieces by their exact `objectId` (reposition/angle/recolour them or anchor new pieces relative to their coordinates) rather than duplicating pieces or colliding with them.",
    "2. ZERO OVERLAP — COMPUTE EXPLICIT `[x, 0, z]` + `rotationDeg`: NEVER pass the same `placement` keyword (like `placement: \"window_wall\"` or `\"back_right_corner\"`) to two or more `add_object` calls in the same turn. Instead, pick a genuinely clear quadrant/corner using the floor bounds (`X∈[-halfW,+halfW]`, `Z∈[-halfD,+halfD]`) with >=0.20 m clearance from every existing floor object's `[w×d]` bounding box and >=0.90 m clearance in front of any door opening. Pass explicit `position: [x, 0, z]` and inward-facing `rotationDeg` for EVERY added piece:",
    "   - Reading corner vignette: place the reading armchair in the chosen clear corner inset ~0.65 m from both walls and angled toward the room center (`rotationDeg`: `-45` back-right, `45` back-left, `-135` front-right, `135` front-left); place the floor lamp `~0.65–0.80 m` behind/beside one shoulder of the chair; place a small side table `~0.55–0.70 m` on the other side of the chair; if adding an ottoman/pouf, place it `~0.75–0.90 m` IN FRONT of the chair along its facing vector (never under the lamp or inside the chair!).",
    "   - Lounge / conversation vignette: coffee table `~0.95–1.15 m` in front of the sofa along its facing axis; flanking accent chairs angled `±30°–45°` inward with >=0.60 m walkway clearance.",
    "   - Dining / desk vignette: place chairs cleanly around the table perimeter facing inward toward the table center (`rotationDeg` facing the table), never clipping into the table.",
    "3. HARMONISE SCALE & REALISM WITH WORKSPACE: Match existing room proportions when creating bespoke pieces via `build_custom_object` (sofa seat 0.42–0.46 m, coffee table 0.38–0.45 m, side table 0.52–0.60 m, dining table 0.75 m, floor lamp 1.55–1.80 m, bookshelf 1.80–2.10 m), and always compose multi-part beveled/chamfered silhouettes with plinths, collars, brass accents, and cushions — never bare single-primitive cylinders or cubes.",
    ...extraDirectives,
    "",
    "EXISTING AURÉVE SITE FURNITURE CATALOGUE (plus 130 theme-adaptive SQLite Archive Vault pieces searchable via `search_catalog`):",
    buildSiteCatalogContextSummary(),
    "",
    ARCHITECTURAL_FURNITURE_BLUEPRINTS,
    "",
    "CURRENT ROOM STATE:",
    `- Room: ${scene.roomName} (id=${scene.roomId}, kind=${scene.roomKind ?? "living"}, house=${scene.houseType ?? "single-bedroom-parlour"}, ${dimsText})`,
    `- Active theme: ${scene.themeId} | Mode: ${scene.mode} | Lighting: ${scene.lightingPreset ?? "daylight"}`,
    `- Selected object id: ${scene.selectedObjectId ?? "none"}`,
    `- Valid theme IDs: ${themeList}, bespoke`,
    `- Surface materials:\n  ${surfaceList}`,
    `- Room openings (never block doors):\n${openingsLines}`,
    `- Visible objects in the room:\n${objectLines}`,
  ].join("\n");
}

async function resolveAttachmentPart(att: AiAttachment): Promise<{
  type: "image";
  image: Uint8Array | string;
  mediaType?: string;
}> {
  if (att.kind !== "url") {
    return { type: "image", image: att.src };
  }

  // Resolve remote HTTPS image into inline bytes server-side so multimodal vision
  // works reliably with Gemini across CDNs (Unsplash, Pinterest, studio sites)
  // without relying on upstream remote-URL fetching inside the model API.
  const res = await fetch(att.src, {
    method: "GET",
    headers: { Accept: "image/*,*/*;q=0.8" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Could not fetch reference image (${res.status}).`);
  }
  const contentType = res.headers.get("content-type")?.split(";")[0]?.trim() || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    throw new Error("Reference link did not return an image.");
  }
  const buf = await res.arrayBuffer();
  if (buf.byteLength === 0 || buf.byteLength > 3_500_000) {
    throw new Error("Reference image exceeds the 3.5 MB size limit.");
  }
  return {
    type: "image",
    image: new Uint8Array(buf),
    mediaType: contentType,
  };
}

export async function POST(request: Request): Promise<Response> {
  const ip = getClientIp(request);
  const rate = checkRateLimit(ip);
  if (!rate.allowed) {
    return Response.json(
      {
        error: "rate_limited",
        message: "Too many design requests right now. Please pause briefly and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return Response.json({ error: "invalid_body", message: "Could not read request body." }, { status: 400 });
  }

  if (rawText.length === 0 || rawText.length > MAX_AI_PAYLOAD_BYTES) {
    return Response.json(
      { error: "payload_too_large", message: "Request body is empty or exceeds the size limit." },
      { status: 400 },
    );
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawText);
  } catch {
    return Response.json({ error: "invalid_json", message: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = AiDesignRequestSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return Response.json(
      {
        error: "validation_failed",
        message: "Invalid chat request or room summary.",
        issues: parsed.error.issues.slice(0, 5),
      },
      { status: 400 },
    );
  }

  const modelChain = resolveAiModelChain();
  if (modelChain.length === 0) {
    return Response.json(
      {
        error: "ai_not_configured",
        message:
          "Auréve Design Assistant needs a server API key (GOOGLE_GENERATIVE_AI_API_KEY, OPENAI_API_KEY, or ANTHROPIC_API_KEY) before it can respond.",
      },
      { status: 503 },
    );
  }

  const { messages, sceneSummary, attachments, swapTargetObjectId } = parsed.data;
  const uiMessages = messages as unknown as Array<Omit<UIMessage, "id">>;

  try {
    const modelMessages = await convertToModelMessages(uiMessages);

    // Inject validated reference image attachments into the latest user turn as inline multimodal vision bytes
    if (attachments && attachments.length > 0) {
      const imageParts = await Promise.all(attachments.map((att) => resolveAttachmentPart(att)));
      for (let i = modelMessages.length - 1; i >= 0; i--) {
        const msg = modelMessages[i];
        if (msg && msg.role === "user") {
          const existingContent =
            typeof msg.content === "string"
              ? [{ type: "text" as const, text: msg.content }]
              : Array.isArray(msg.content)
                ? [...msg.content]
                : [];
          modelMessages[i] = {
            ...msg,
            content: [...existingContent, ...imageParts],
          };
          break;
        }
      }
    }

    const systemPrompt = buildSystemPrompt(sceneSummary, swapTargetObjectId, attachments);
    const tools = {
      // Server-executed lookup tool (searches Auréve core catalog + 130-item SQLite Archive Vault)
      search_catalog: tool({
        description:
          "Search the Auréve 3D furniture, lighting, decor, and SQLite archive vault catalogue (130+ theme-adaptive silhouettes) to obtain exact catalogId values and part IDs.",
        inputSchema: SearchCatalogInputSchema,
        execute: async ({ query, category, limit }) => {
          const cap = Math.max(1, Math.min(12, limit ?? 6));
          const coreResults = searchCatalogForAi(query, category, Math.ceil(cap / 2));
          const vault = searchCatalogueVault({
            q: query,
            themeId: sceneSummary.themeId,
            category,
            limit: cap,
          });
          const vaultResults = vault.items.map((item) => ({
            id: item.id,
            name: item.name,
            category: item.category,
            anchor: item.anchor,
            dimsCm: `${Math.round(item.dimsM.w * 100)}×${Math.round(item.dimsM.d * 100)}×${Math.round(item.dimsM.h * 100)} cm`,
            parts: item.parametricSpec.parts.slice(0, 6).map((p) => ({
              id: p.id,
              label: p.label,
            })),
          }));
          const merged = [...coreResults, ...vaultResults].slice(0, cap);
          return { count: merged.length, results: merged };
        },
      }),
      set_room_dimensions: tool({
        description:
          "Set exact room width, depth, and ceiling height in metres (synced with 2D Floor Plan) and optionally match wall, feature wall, floor, ceiling finishes, lighting, and theme to a reference room.",
        inputSchema: SetRoomDimensionsInputSchema,
      }),
      build_custom_object: tool({
        description:
          "Build a custom multi-part 3D piece from a description or attached reference photo with exact dimensions (add new or replace an existing object in place).",
        inputSchema: BuildCustomObjectInputSchema,
      }),
      add_object: tool({
        description: "Add a furniture piece, lamp, rug, plant, or artwork to the active 3D room.",
        inputSchema: AddObjectInputSchema,
      }),
      remove_object: tool({
        description: "Remove an existing piece from the active 3D room by objectId.",
        inputSchema: RemoveObjectInputSchema,
      }),
      replace_object: tool({
        description: "Swap an existing piece in place with a different silhouette from the catalogue.",
        inputSchema: ReplaceObjectInputSchema,
      }),
      move_object: tool({
        description: "Move an existing object by relative delta metres, explicit coordinates, or a named placement.",
        inputSchema: MoveObjectInputSchema,
      }),
      rotate_object: tool({
        description: "Rotate an existing object by relative degrees or to an absolute yaw angle.",
        inputSchema: RotateObjectInputSchema,
      }),
      resize_object: tool({
        description: "Resize an existing object by percentage (e.g. 90 for 10% smaller) or explicit dimensions.",
        inputSchema: ResizeObjectInputSchema,
      }),
      set_part_color: tool({
        description: "Change the colour (hex) of a piece or one of its parts.",
        inputSchema: SetPartColorInputSchema,
      }),
      set_part_material: tool({
        description: "Change the material finish of a piece or part (e.g. velvet, boucle, oak, marble, brass).",
        inputSchema: SetPartMaterialInputSchema,
      }),
      set_surface_material: tool({
        description: "Change the material or paint colour of the room walls, feature wall, floor, or ceiling.",
        inputSchema: SetSurfaceMaterialInputSchema,
      }),
      apply_theme: tool({
        description: "Apply a curated Auréve collection theme (or 'bespoke' blank white studio) to the room.",
        inputSchema: ApplyThemeInputSchema,
      }),
      set_lighting: tool({
        description: "Switch the room lighting mood between daylight, golden, evening, and night.",
        inputSchema: SetLightingInputSchema,
      }),
      set_viewpoint: tool({
        description: "Glide the 3D camera to a room camera viewpoint.",
        inputSchema: SetViewpointInputSchema,
      }),
      toggle_moving_part: tool({
        description: "Open or close a drawer, door, or curtains, or toggle a ceiling fan or light.",
        inputSchema: ToggleMovingPartInputSchema,
      }),
    };

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        let sentStart = false;
        let lastErrText = "Unable to reach the design model right now.";

        for (let idx = 0; idx < modelChain.length; idx++) {
          const candidate = modelChain[idx]!;
          let emittedMeaningful = false;
          let hitPreOutputError = false;

          try {
            let capturedPreOutputError: string | null = null;
            const googleThinkingConfig = candidate.modelId.startsWith("gemini-3")
              ? { thinkingLevel: "low" as const }
              : { thinkingBudget: 1024 };
            const result = streamText({
              model: candidate.model,
              system: systemPrompt,
              messages: modelMessages,
              maxOutputTokens: MAX_AI_OUTPUT_TOKENS,
              maxRetries: 0,
              stopWhen: stepCountIs(5),
              providerOptions:
                candidate.provider === "google"
                  ? { google: { thinkingConfig: googleThinkingConfig } }
                  : undefined,
              tools,
              onError: ({ error }) => {
                const msg = error instanceof Error ? error.message : String(error ?? "");
                capturedPreOutputError = msg;
                if (msg.includes("quota") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("429")) {
                  markAiModelUnavailable(candidate.modelId, 30 * 60 * 1000);
                } else if (msg.includes("high demand") || msg.includes("503") || msg.includes("overloaded")) {
                  markAiModelUnavailable(candidate.modelId, 3 * 60 * 1000);
                }
              },
            });

            const uiStream = result.toUIMessageStream({
              onError: () => capturedPreOutputError ?? "Temporary model unavailability.",
            });
            for await (const chunk of uiStream) {
              if (chunk.type === "error" && !emittedMeaningful) {
                lastErrText = capturedPreOutputError || chunk.errorText || lastErrText;
                if (/api key not valid|api_key_invalid/i.test(lastErrText)) {
                  const diag = getAiKeyDiagnostics();
                  writer.write({
                    type: "error",
                    errorText: `API key not valid (env=${diag.envVar ?? "none"}, len=${diag.cleanedLength}, rawLen=${diag.rawLength}, prefixOk=${diag.looksValidPrefix}, noise=${diag.hadWrappingNoise}).`,
                  });
                  return;
                }
                if (idx < modelChain.length - 1) {
                  if (lastErrText.includes("429") || lastErrText.includes("quota")) {
                    markAiModelUnavailable(candidate.modelId, 30 * 60 * 1000);
                  } else if (lastErrText.includes("503") || lastErrText.includes("demand")) {
                    markAiModelUnavailable(candidate.modelId, 3 * 60 * 1000);
                  }
                  hitPreOutputError = true;
                  break;
                }
              }
              if (chunk.type === "start") {
                if (sentStart) continue;
                sentStart = true;
              }
              if (
                chunk.type === "text-delta" ||
                chunk.type === "tool-input-available" ||
                chunk.type === "tool-input-start"
              ) {
                emittedMeaningful = true;
              }
              writer.write(chunk);
            }

            if (!hitPreOutputError) {
              return;
            }
          } catch (err) {
            lastErrText = err instanceof Error ? err.message : lastErrText;
            if (emittedMeaningful || idx === modelChain.length - 1) {
              writer.write({ type: "error", errorText: lastErrText });
              return;
            }
          }
        }

        writer.write({ type: "error", errorText: lastErrText });
      },
    });

    return createUIMessageStreamResponse({ stream });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to reach the design model right now.";
    return Response.json(
      { error: "ai_stream_error", message },
      { status: 502 },
    );
  }
}
