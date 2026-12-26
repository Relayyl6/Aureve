import { generateText } from "ai";
import { NextResponse } from "next/server";
import { resolveAiModelChain } from "@/lib/ai/provider";
import { enquirySchema, type EnquiryInput } from "@/lib/validators/enquiry";
import { insertEnquiryFirst, updateEnquiryEmailStatus } from "@/lib/db/memory-repo";
import {
  sendConsultationEmail,
  type ConsultationEmailAiDossier,
} from "@/lib/email/resend";
import { hashIpAddress } from "@/lib/ids";
import { siteConfig } from "@/lib/site-config";

export const runtime = "nodejs";
export const maxDuration = 30;

const MAX_ENQUIRY_BODY_BYTES = 4_500_000;
const ENQUIRY_RATE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const ENQUIRY_RATE_MAX_REQUESTS = 8;

const enquiryIpBuckets = new Map<string, number[]>();

function getClientIp(request: Request): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return "local";
}

function checkEnquiryRateLimit(
  ip: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSec: number } {
  const cutoff = now - ENQUIRY_RATE_WINDOW_MS;
  const existing = enquiryIpBuckets.get(ip) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);

  if (recent.length >= ENQUIRY_RATE_MAX_REQUESTS) {
    const oldest = recent[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + ENQUIRY_RATE_WINDOW_MS - now) / 1000));
    enquiryIpBuckets.set(ip, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  enquiryIpBuckets.set(ip, recent);

  if (enquiryIpBuckets.size > 500) {
    for (const [key, timestamps] of enquiryIpBuckets.entries()) {
      const kept = timestamps.filter((ts) => ts > cutoff);
      if (kept.length === 0) enquiryIpBuckets.delete(key);
      else enquiryIpBuckets.set(key, kept);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

async function verifyTurnstileToken(token: string, ip: string): Promise<boolean> {
  const secret = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  if (!secret) {
    // Skip gracefully when Turnstile secret is unset in local development
    return true;
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token);
    if (ip && ip !== "local" && ip !== "unknown") {
      form.set("remoteip", ip);
    }

    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (err) {
    console.error("[enquiries] Turnstile verification request failed", err);
    return false;
  }
}

function buildFallbackArchitecturalDossier(
  data: EnquiryInput,
): ConsultationEmailAiDossier | undefined {
  const spec = data.studioSpec;
  const rb = data.roomBrief;
  const ic = data.inquiryContext;
  if (!spec && !rb && !ic) return undefined;

  const sections: string[] = [];

  const envBullets: string[] = [];
  if (ic) {
    envBullets.push(
      `- Inquired Reference (${ic.kind === "lookbook" ? "Lookbook Study" : "Gallery Artwork"}): ${ic.title}${ic.subtitle ? ` — ${ic.subtitle}` : ""}`,
    );
    if (ic.materials) envBullets.push(`- Reference Materials: ${ic.materials}`);
    if (ic.lighting) envBullets.push(`- Reference Lighting: ${ic.lighting}`);
    if (ic.dimensions) envBullets.push(`- Reference Dimensions: ${ic.dimensions}`);
    if (ic.artist) {
      envBullets.push(`- Artist: ${ic.artist}${ic.year ? ` (${ic.year})` : ""}`);
    }
    if (ic.swatches && ic.swatches.length > 0) {
      envBullets.push(
        `- Reference Palette: ${ic.swatches.map((s) => `${s.name} (${s.hex})`).join(", ")}`,
      );
    }
  }
  if (spec?.roomName || spec?.houseType) {
    envBullets.push(
      `- Space: ${[spec.roomName, spec.houseType].filter(Boolean).join(" · ")}${
        data.city ? ` in ${data.city}` : ""
      }`,
    );
  }
  if (spec?.dimsLabel || rb?.dimsLabel) {
    envBullets.push(`- Exact Dimensions: ${spec?.dimsLabel ?? rb?.dimsLabel}`);
  }
  if (spec?.customPolygon && spec.customPolygon.length >= 3) {
    const pts = spec.customPolygon;
    let area2 = 0;
    const walls: string[] = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i]!;
      const b = pts[(i + 1) % pts.length]!;
      area2 += a.xM * b.zM - b.xM * a.zM;
      walls.push(`W${i + 1}: ${Math.hypot(b.xM - a.xM, b.zM - a.zM).toFixed(2)} m`);
    }
    envBullets.push(
      `- Custom Drawn Footprint: ${pts.length} walls (${(Math.abs(area2) / 2).toFixed(1)} m²) — ${walls.join(" · ")}`,
    );
  }
  if (spec?.themeName) envBullets.push(`- Design Direction: ${spec.themeName}`);
  if (spec?.mode) {
    envBullets.push(`- Scope / Mode: ${spec.mode === "renter" ? "Renter-friendly" : "Owner (full scope)"}`);
  }
  if (spec?.surfaces && spec.surfaces.length > 0) {
    for (const surf of spec.surfaces) {
      envBullets.push(
        `- ${surf.surface}: ${surf.material}${surf.colorHex ? ` (${surf.colorHex})` : ""}${
          surf.pattern ? ` · ${surf.pattern}` : ""
        }`,
      );
    }
  }
  if (spec?.openings && spec.openings.length > 0) {
    envBullets.push(
      `- Structural Openings: ${spec.openings
        .map((op) => `${op.kind} on ${op.wall} (${op.sizeLabel})`)
        .join("; ")}`,
    );
  }
  if (spec?.lightingDetail || spec?.lightingLabel) {
    envBullets.push(`- Lighting Setup: ${spec.lightingDetail ?? spec.lightingLabel}`);
  }
  if (envBullets.length > 0) {
    sections.push(`DESIGN DIRECTION & ENVELOPE\n${envBullets.join("\n")}`);
  }

  const changeBullets: string[] = [];
  if (spec?.changesMade && spec.changesMade.length > 0) {
    for (const c of spec.changesMade.slice(0, 16)) {
      changeBullets.push(`- ${c.item} (${c.area}): ${c.detail}`);
    }
  }
  if (data.customArtwork) {
    changeBullets.push(`- Custom Wall Artwork: ${data.customArtwork.label} included in design pack`);
  }
  if (spec?.preferences && spec.preferences.length > 0) {
    changeBullets.push(`- Client Preferences: ${spec.preferences.join(" · ")}`);
  }
  if (changeBullets.length > 0) {
    sections.push(`CLIENT CHANGES & CUSTOMISATIONS\n${changeBullets.join("\n")}`);
  }

  if (spec?.placedElements && spec.placedElements.length > 0) {
    const layoutBullets = spec.placedElements.slice(0, 18).map((el) => {
      const tags = [
        el.isCustomAi ? "AI-built" : null,
        el.hasCustomArt ? "Custom art" : null,
      ]
        .filter(Boolean)
        .join(", ");
      return `- ${el.label}${tags ? ` [${tags}]` : ""}: ${el.zone}, ${el.facing}, ${el.dimsLabel}${
        el.finishSummary ? ` · ${el.finishSummary}` : ""
      }`;
    });
    sections.push(`SPATIAL LAYOUT & ELEMENT DIRECTION\n${layoutBullets.join("\n")}`);
  }

  const prepBullets: string[] = [];
  if (spec?.captureBreakdown && spec.captureBreakdown.totalViews > 0) {
    prepBullets.push(
      `- Visual Coverage: ${spec.captureBreakdown.totalViews} captured angles (${spec.captureBreakdown.categories})`,
    );
  }
  if (rb?.teamHighlights && rb.teamHighlights.length > 0) {
    for (const h of rb.teamHighlights.slice(0, 6)) {
      prepBullets.push(`- Studio Note: ${h}`);
    }
  }
  if (prepBullets.length > 0) {
    sections.push(`CAPTURE COVERAGE & CONSULTATION PREP\n${prepBullets.join("\n")}`);
  }

  if (sections.length === 0) return undefined;
  return {
    source: "deterministic",
    text: sections.join("\n\n"),
  };
}

async function synthesizeOwnerArchitecturalDossier(
  data: EnquiryInput,
): Promise<ConsultationEmailAiDossier | undefined> {
  const fallback = buildFallbackArchitecturalDossier(data);
  if (!data.studioSpec && !data.roomBrief && !data.inquiryContext) return fallback;

  const modelChain = resolveAiModelChain();
  if (modelChain.length === 0) return fallback;

  const briefInput = {
    client: {
      name: data.name,
      city: data.city ?? null,
      propertyType: data.propertyType ?? null,
      ownership: data.ownership ?? null,
      message: data.message.slice(0, 900),
    },
    roomBrief: data.roomBrief ?? null,
    studioSpec: data.studioSpec ?? null,
    inquiryContext: data.inquiryContext ?? null,
    hasCustomArtwork: Boolean(data.customArtwork),
  };

  for (const candidate of modelChain.slice(0, 2)) {
    try {
      const { text } = await generateText({
        model: candidate.model,
        maxOutputTokens: 900,
        maxRetries: 0,
        abortSignal: AbortSignal.timeout(7000),
        system: [
          "You are the Principal Interior Architect & Technical Director at Auréve Studio (Abuja, Nigeria).",
          "Write a highly SCANNABLE internal consultation dossier for the studio owner based STRICTLY on the JSON supplied.",
          "CRITICAL FORMAT RULE: Do NOT write dense prose paragraphs. Every single section MUST use concise bullet points starting with '- Label: value' so the owner can scan the entire email in 15 seconds without losing ANY detail.",
          "Output exactly these 4 plain-text ALL-CAPS section headers on their own line (no markdown hashes, no asterisks, no numbered prefixes):",
          "DESIGN DIRECTION & ENVELOPE",
          "(- Space, exact dimensions, custom polygon wall lengths if present, theme/inquired lookbook study, every surface with hex code, openings, lighting atmosphere, owner/renter mode)",
          "CLIENT CHANGES & CUSTOMISATIONS",
          "(- Every change, bespoke finish, added/AI-built object, custom wall artwork, and stated preference)",
          "SPATIAL LAYOUT & ELEMENT DIRECTION",
          "(- Every key placed element with its zone, facing direction, exact dimensions, and finish summary)",
          "CAPTURE COVERAGE & CONSULTATION PREP",
          "(- Total captured angles & category breakdown, plus 2-3 sharp technical points to confirm on the consultation call)",
          "Keep every bullet crisp (ideally under 24 words). Never invent prices, timelines, brands, or measurements not present in the JSON. Always write 'Auréve' with the accent.",
        ].join("\n"),
        prompt: JSON.stringify(briefInput),
      });

      const cleaned = text.trim();
      if (cleaned.length >= 120) {
        return {
          source: "ai",
          text: cleaned,
        };
      }
    } catch {
      // Try next healthy model or gracefully use deterministic dossier
    }
  }

  return fallback;
}

/**
 * Consultation enquiry endpoint (ARCHITECTURE.md §9, SECURITY.md §3.3).
 * Persists the enquiry row FIRST before attempting email delivery so a failed email never loses a lead.
 */
export async function POST(request: Request) {
  const ip = getClientIp(request);

  // Rate limit before parsing JSON or invoking any LLM work
  const rate = checkEnquiryRateLimit(ip);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many consultation requests. Please wait a few minutes and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSec) },
      },
    );
  }

  // Body-size guard via Content-Length header before reading payload
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const parsedLen = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(parsedLen) && parsedLen > MAX_ENQUIRY_BODY_BYTES) {
      return NextResponse.json(
        { error: "Your submission is too large. Please remove extra images and try again." },
        { status: 413 },
      );
    }
  }

  let rawText = "";
  try {
    rawText = await request.text();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (rawText.length === 0 || Buffer.byteLength(rawText, "utf8") > MAX_ENQUIRY_BODY_BYTES) {
    return NextResponse.json(
      { error: "Your submission is empty or exceeds the maximum allowed size." },
      { status: rawText.length === 0 ? 400 : 413 },
    );
  }

  let body: unknown;
  try {
    body = JSON.parse(rawText);
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = enquirySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your form details and try again.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  // Honeypot check: silently accept spam without saving or sending email.
  if (parsed.data.website && parsed.data.website.length > 0) {
    return NextResponse.json({ ok: true }, { status: 202 });
  }

  // Verify Cloudflare Turnstile server-side when TURNSTILE_SECRET_KEY is configured
  const turnstileOk = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!turnstileOk) {
    return NextResponse.json(
      { error: "Security verification failed. Please refresh and try again." },
      { status: 403 },
    );
  }

  const consentAt = new Date().toISOString();
  const ipHash = hashIpAddress(ip, process.env.IP_HASH_SALT ?? "dev-salt");

  // 1. Save before you send (AGENTS rule 19).
  const enquiry = insertEnquiryFirst({
    designId: parsed.data.designId,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    propertyType: parsed.data.propertyType,
    ownership: parsed.data.ownership,
    city: parsed.data.city,
    message: parsed.data.message,
    consentAt,
    ipHash,
  });

  // 2. Synthesize rich AI architectural dossier detailing all 42 views, changes, and element directions
  const aiDossier = await synthesizeOwnerArchitecturalDossier(parsed.data);

  // 3. Attempt email notification; failures are recorded without failing the enquiry.
  const baseUrl = siteConfig.siteUrl?.replace(/\/$/, "");
  const designUrl =
    parsed.data.designId && baseUrl ? `${baseUrl}/d/${parsed.data.designId}` : undefined;
  const { status: emailStatus } = await sendConsultationEmail({
    enquiryId: enquiry.id,
    name: enquiry.name,
    email: enquiry.email,
    phone: enquiry.phone,
    propertyType: enquiry.propertyType,
    ownership: enquiry.ownership,
    city: enquiry.city,
    message: enquiry.message,
    designUrl,
    roomBrief: parsed.data.roomBrief,
    studioSpec: parsed.data.studioSpec,
    inquiryContext: parsed.data.inquiryContext,
    aiDossier,
    previewImages: parsed.data.previewImages,
    packImages: parsed.data.packImages,
    customArtwork: parsed.data.customArtwork,
  });
  updateEnquiryEmailStatus(enquiry.id, emailStatus);

  return NextResponse.json(
    {
      ok: true,
      id: enquiry.id,
      emailStatus,
      consentAt,
    },
    { status: 201 },
  );
}
