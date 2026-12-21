import nodemailer from "nodemailer";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export type ConsultationEmailRoomBrief = {
  headline: string;
  narrative: string;
  teamHighlights?: string[];
  source: "ai" | "studio-spec";
  dimsLabel?: string;
  snapshotCount?: number;
  captureKind?: "full-sweep" | "single-angle";
};

export type ConsultationEmailPreviewImage = {
  label: string;
  dataUrl: string;
};

export type ConsultationEmailPayload = {
  enquiryId: string;
  name: string;
  email: string;
  phone?: string;
  propertyType?: string;
  ownership?: string;
  city?: string;
  message: string;
  designUrl?: string;
  roomBrief?: ConsultationEmailRoomBrief;
  previewImages?: ConsultationEmailPreviewImage[];
};

function parseDataUrlAttachment(
  img: ConsultationEmailPreviewImage,
  idx: number,
): {
  cid: string;
  label: string;
  filename: string;
  content: Buffer;
  contentType: string;
} | null {
  const match = img.dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
  if (!match) return null;
  const contentType = match[1]!.toLowerCase();
  const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
  return {
    cid: `aureve-room-view-${idx}@aureve.studio`,
    label: img.label,
    filename: `aureve-view-${idx + 1}.${ext}`,
    content: Buffer.from(match[2]!, "base64"),
    contentType,
  };
}

function buildOwnerEmailHtml(
  payload: ConsultationEmailPayload,
  inlineCids: Array<{ cid: string; label: string }>,
): string {
  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safePhone = payload.phone ? escapeHtml(payload.phone) : "Not provided";
  const safeCity = escapeHtml(payload.city ?? "Not stated");
  const safeProperty = payload.propertyType ? escapeHtml(payload.propertyType) : "Not specified";
  const safeOwnership =
    payload.ownership === "own"
      ? "Owner"
      : payload.ownership === "rent"
        ? "Renter"
        : payload.ownership
          ? escapeHtml(payload.ownership)
          : "Not specified";
  const safeMessage = escapeHtml(payload.message);
  const safeDesignUrl = payload.designUrl ? escapeHtml(payload.designUrl) : null;

  let roomBriefHtml = "";
  if (payload.roomBrief) {
    const rb = payload.roomBrief;
    const sourceLabel =
      rb.source === "ai" ? "AI Room Brief" : "Studio Architectural Brief";
    const metaParts = [
      sourceLabel,
      rb.dimsLabel ? rb.dimsLabel : null,
      typeof rb.snapshotCount === "number" && rb.snapshotCount > 0
        ? `${rb.snapshotCount} captured ${rb.snapshotCount === 1 ? "view" : "views"}`
        : null,
    ].filter(Boolean);
    const highlightsHtml =
      rb.teamHighlights && rb.teamHighlights.length > 0
        ? `<ul style="margin:12px 0 0;padding-left:18px;color:#3E2A30;font-size:13px;line-height:1.55;">${rb.teamHighlights
            .map((h) => `<li style="margin-bottom:4px;">${escapeHtml(h)}</li>`)
            .join("")}</ul>`
        : "";
    roomBriefHtml = `
      <div style="margin:24px 0;padding:20px;background:#FAF7F1;border:1px solid #E3DACB;border-radius:12px;">
        <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
          ${escapeHtml(metaParts.join(" · "))}
        </p>
        <h3 style="margin:0 0 10px;font-size:20px;font-weight:500;color:#2A0C16;font-family:Georgia,serif;">
          ${escapeHtml(rb.headline)}
        </h3>
        <p style="margin:0;color:#2C1A20;font-size:14px;line-height:1.65;">
          ${escapeHtml(rb.narrative).replace(/\n/g, "<br/>")}
        </p>
        ${highlightsHtml}
      </div>
    `;
  }

  const galleryHtml =
    inlineCids.length > 0
      ? `
      <div style="margin:24px 0;">
        <p style="margin:0 0 12px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
          CAPTURED 3D STUDIO VIEWS (${inlineCids.length})
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            ${inlineCids
              .slice(0, 2)
              .map(
                (item) => `
              <td width="50%" style="padding:0 6px 12px 0;vertical-align:top;">
                <img src="cid:${item.cid}" alt="${escapeHtml(item.label)}" style="display:block;width:100%;height:auto;border-radius:8px;border:1px solid #E3DACB;" />
                <p style="margin:6px 0 0;font-size:11px;color:#5E4D52;">${escapeHtml(item.label)}</p>
              </td>
            `,
              )
              .join("")}
          </tr>
          ${
            inlineCids.length > 2
              ? `<tr>
            ${inlineCids
              .slice(2, 4)
              .map(
                (item) => `
              <td width="50%" style="padding:0 6px 0 0;vertical-align:top;">
                <img src="cid:${item.cid}" alt="${escapeHtml(item.label)}" style="display:block;width:100%;height:auto;border-radius:8px;border:1px solid #E3DACB;" />
                <p style="margin:6px 0 0;font-size:11px;color:#5E4D52;">${escapeHtml(item.label)}</p>
              </td>
            `,
              )
              .join("")}
          </tr>`
              : ""
          }
        </table>
      </div>
    `
      : "";

  return `
    <div style="margin:0;padding:28px 16px;background:#F5F0E7;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#180A0F;">
      <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #DFD5C6;border-radius:16px;overflow:hidden;">
        <div style="padding:24px 28px;background:#4A0E1E;color:#FAF9F6;">
          <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#E8C98F;font-family:monospace;">
            AURÉVE STUDIO · ABUJA
          </p>
          <h1 style="margin:0;font-size:26px;font-weight:500;font-family:Georgia,serif;color:#FAF9F6;">
            New Design Consultation Request
          </h1>
        </div>

        <div style="padding:26px 28px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:14px;">
            <tr>
              <td style="width:140px;color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Client Name</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">${safeName}</td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Client Email</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;"><a href="mailto:${safeEmail}" style="color:#4A0E1E;">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Phone / WhatsApp</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">${safePhone}</td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>City</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">${safeCity}</td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Property &amp; Mode</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">${safeProperty} · ${safeOwnership}</td>
            </tr>
            ${
              safeDesignUrl
                ? `<tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>3D Room Link</strong></td>
              <td style="border-bottom:1px solid #F0EAE0;"><a href="${safeDesignUrl}" style="color:#4A0E1E;">Open Shared Design →</a></td>
            </tr>`
                : ""
            }
          </table>

          ${galleryHtml}
          ${roomBriefHtml}

          <div style="margin:22px 0 0;padding-top:18px;border-top:1px solid #E5DDD0;">
            <p style="margin:0 0 8px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              CLIENT MESSAGE &amp; STUDIO NOTES
            </p>
            <p style="margin:0;font-size:14px;line-height:1.65;color:#180A0F;">
              ${safeMessage.replace(/\n/g, "<br/>")}
            </p>
          </div>
        </div>

        <div style="padding:16px 28px;background:#FAF7F2;border-top:1px solid #EAE2D6;font-size:11px;color:#6E5C62;">
          Enquiry Reference: ${escapeHtml(payload.enquiryId)} · Hit Reply to respond directly to ${safeName} (${safeEmail}).
        </div>
      </div>
    </div>
  `;
}

function resolveSmtpTransportConfig() {
  const user = (process.env.SMTP_USER ?? "").trim();
  const rawPass = (process.env.SMTP_PASS ?? "").trim();
  if (!user || !rawPass) return null;

  const explicitHost = (process.env.SMTP_HOST ?? "").trim();
  const lowerUser = user.toLowerCase();
  const host =
    explicitHost ||
    (lowerUser.endsWith("@gmail.com") || lowerUser.endsWith("@googlemail.com")
      ? "smtp.gmail.com"
      : lowerUser.endsWith("@outlook.com") || lowerUser.endsWith("@hotmail.com") || lowerUser.endsWith("@live.com")
        ? "smtp-mail.outlook.com"
        : lowerUser.endsWith("@zoho.com")
          ? "smtp.zoho.com"
          : "smtp.gmail.com");

  const pass = host.includes("gmail") ? rawPass.replace(/\s+/g, "") : rawPass;

  const portNum = Number.parseInt((process.env.SMTP_PORT ?? "465").trim(), 10);
  const port = Number.isFinite(portNum) ? portNum : 465;

  return {
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  };
}

/**
 * Dispatches consultation emails to the Auréve Studio business owner inbox via direct SMTP
 * (just paste email + app password in `.env.local`) or Resend API fallback.
 * Includes full contact details, architectural room brief, and inline captured 3D views.
 */
export async function sendConsultationEmail(
  payload: ConsultationEmailPayload,
): Promise<{ status: "sent" | "failed" }> {
  const smtpConfig = resolveSmtpTransportConfig();
  const ownerToEmail =
    (process.env.CONTACT_TO_EMAIL ?? process.env.SMTP_USER ?? "").trim();
  const fromAddress =
    (process.env.CONTACT_FROM_EMAIL ?? process.env.SMTP_USER ?? "").trim();
  const ownerReplyTo =
    (process.env.CONTACT_OWNER_REPLY_TO ?? ownerToEmail).trim();

  const attachments = (payload.previewImages ?? [])
    .slice(0, 4)
    .map(parseDataUrlAttachment)
    .filter((a): a is NonNullable<typeof a> => a !== null);

  const html = buildOwnerEmailHtml(
    payload,
    attachments.map((a) => ({ cid: a.cid, label: a.label })),
  );

  // 1. Direct SMTP path (Gmail App Password / Studio SMTP — paste email + password)
  if (smtpConfig && ownerToEmail && fromAddress) {
    try {
      const transporter = nodemailer.createTransport(smtpConfig);
      await transporter.sendMail({
        from: `Auréve Studio <${fromAddress}>`,
        to: ownerToEmail,
        replyTo: `${payload.name} <${payload.email}>`,
        subject: `Auréve Consultation Request — ${payload.name}${payload.roomBrief?.headline ? ` (${payload.roomBrief.headline})` : ""}`,
        html,
        text: [
          `New Auréve Studio Consultation Request (${payload.enquiryId})`,
          `Name: ${payload.name}`,
          `Email: ${payload.email}`,
          `Phone: ${payload.phone ?? "Not provided"}`,
          `City: ${payload.city ?? "Not stated"}`,
          payload.designUrl ? `Design URL: ${payload.designUrl}` : null,
          "",
          payload.message,
        ]
          .filter(Boolean)
          .join("\n"),
        attachments: attachments.map((att) => ({
          filename: att.filename,
          content: att.content,
          contentType: att.contentType,
          cid: att.cid,
        })),
      });

      // Send a warm acknowledgement copy to the visitor with the business owner's Reply-To
      if (ownerReplyTo && payload.email && payload.email !== ownerToEmail) {
        await transporter
          .sendMail({
            from: `Auréve Studio <${fromAddress}>`,
            to: payload.email,
            replyTo: `Auréve Studio <${ownerReplyTo}>`,
            subject: "We received your Auréve Studio room brief",
            html: `
              <div style="margin:0;padding:28px 16px;background:#F5F0E7;font-family:Georgia,serif;color:#180A0F;">
                <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #DFD5C6;border-radius:14px;padding:28px;">
                  <p style="margin:0 0 8px;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">AURÉVE STUDIO · ABUJA</p>
                  <h2 style="margin:0 0 12px;font-size:22px;font-weight:500;color:#4A0E1E;">Thank you, ${escapeHtml(payload.name)}.</h2>
                  <p style="margin:0 0 14px;font-family:system-ui,sans-serif;font-size:14px;line-height:1.6;color:#2C1A20;">
                    We have received your consultation details${payload.roomBrief ? " alongside your 3D studio architectural brief" : ""}. Simply reply to this email if you would like to add extra notes or photos for the studio team.
                  </p>
                  <p style="margin:0;font-family:system-ui,sans-serif;font-size:12px;color:#6E5C62;">Reference: ${escapeHtml(payload.enquiryId)}</p>
                </div>
              </div>
            `,
          })
          .catch(() => {
            // Secondary acknowledgement failure does not fail the primary owner delivery
          });
      }

      return { status: "sent" };
    } catch {
      return { status: "failed" };
    }
  }

  // 2. Resend REST fallback if RESEND_API_KEY is configured
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !ownerToEmail || !fromAddress) {
    return { status: "failed" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [ownerToEmail],
        reply_to: payload.email,
        subject: `Auréve Consultation Request — ${payload.name}`,
        html,
      }),
    });
    return { status: res.ok ? "sent" : "failed" };
  } catch {
    return { status: "failed" };
  }
}
