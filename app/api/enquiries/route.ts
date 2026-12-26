import { NextResponse } from "next/server";
import { enquirySchema } from "@/lib/validators/enquiry";
import { insertEnquiryFirst, updateEnquiryEmailStatus } from "@/lib/db/memory-repo";
import { sendConsultationEmail } from "@/lib/email/resend";
import { hashIpAddress } from "@/lib/ids";
import { siteConfig } from "@/lib/site-config";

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

  // 2. Attempt email notification; failures are recorded without failing the enquiry.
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
