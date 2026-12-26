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

function buildFallbackArchitecturalDossier(
  data: EnquiryInput,
): ConsultationEmailAiDossier | undefined {
  const spec = data.studioSpec;
  const rb = data.roomBrief;
  if (!spec && !rb) return undefined;

  const paragraphs: string[] = [];
  if (rb?.narrative) {
    paragraphs.push(rb.narrative);
  }
  if (spec?.changesMade && spec.changesMade.length > 0) {
    const changeSummary = spec.changesMade
      .slice(0, 12)
      .map((c) => `${c.item} (${c.area}: ${c.detail})`)
      .join("; ");
    paragraphs.push(`Client customisations & changes made: ${changeSummary}.`);
  }
  if (spec?.placedElements && spec.placedElements.length > 0) {
    const layoutLines = spec.placedElements
      .slice(0, 14)
      .map(
        (el) =>
          `${el.label} in the ${el.zone} (${el.facing}, ${el.dimsLabel}${
            el.finishSummary ? `, finished in ${el.finishSummary}` : ""
          })`,
      )
      .join("; ");
    paragraphs.push(`Spatial placement & element orientation: ${layoutLines}.`);
  }
  if (spec?.captureBreakdown && spec.captureBreakdown.totalViews > 0) {
    paragraphs.push(
      `Studio visual package: ${spec.captureBreakdown.totalViews} captured 3D angles (${spec.captureBreakdown.categories}) prepared for team review.`,
    );
  }

  if (paragraphs.length === 0) return undefined;
  return {
    source: "deterministic",
    text: paragraphs.join("\n\n"),
  };
}

async function synthesizeOwnerArchitecturalDossier(
  data: EnquiryInput,
): Promise<ConsultationEmailAiDossier | undefined> {
  const fallback = buildFallbackArchitecturalDossier(data);
  if (!data.studioSpec && !data.roomBrief) return fallback;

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
          "Write a comprehensive, richly detailed internal consultation dossier for the studio owner based STRICTLY on the JSON supplied.",
          "Structure your output into 4 concise plain-text sections with ALL-CAPS labels on their own line (no markdown asterisks or hashes):",
          "1. DESIGN DIRECTION & ENVELOPE (exact dimensions, house type, theme, surfaces, openings, lighting atmosphere, owner/renter scope)",
          "2. CLIENT CHANGES & CUSTOMISATIONS (explicitly detail every change, bespoke finish, added/AI-built object, or custom wall artwork the client modified)",
          "3. SPATIAL LAYOUT & ELEMENT DIRECTION (walk wall-by-wall and zone-by-zone through placed pieces, their exact facing direction, proportions, and materials)",
          "4. 42-VIEW CAPTURE COVERAGE & CONSULTATION PREP (summarise the multi-angle studio capture package and concrete technical points for the owner's call)",
          "Never invent prices, timelines, brands, or measurements not present in the JSON. Always write 'Auréve' with the accent.",
        ].join(" "),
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
  let body: unknown;
  try {
    body = await request.json();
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

  const consentAt = new Date().toISOString();
  const ip = request.headers.get("cf-connecting-ip") ?? "127.0.0.1";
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
    aiDossier,
    previewImages: parsed.data.previewImages,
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
