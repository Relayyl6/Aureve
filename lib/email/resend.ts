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

export type ConsultationEmailCustomArtwork = {
  label: string;
  src: string;
};

export type ConsultationEmailAiDossier = {
  source: "ai" | "deterministic";
  text: string;
};

export type ConsultationEmailStudioSpec = {
  roomName?: string;
  houseType?: string;
  dimsLabel?: string;
  customPolygon?: Array<{ xM: number; zM: number }>;
  themeName?: string;
  mode?: "owner" | "renter";
  lightingLabel?: string;
  lightingDetail?: string;
  choiceCount?: number;
  preferences?: string[];
  highlights?: Array<{ label: string; value: string; swatchHex?: string }>;
  surfaces?: Array<{ surface: string; material: string; colorHex?: string; pattern?: string }>;
  openings?: Array<{ kind: string; wall: string; sizeLabel: string }>;
  placedElements?: Array<{
    label: string;
    category: string;
    zone: string;
    facing: string;
    dimsLabel: string;
    finishSummary: string;
    isCustomAi?: boolean;
    hasCustomArt?: boolean;
  }>;
  changesMade?: Array<{ item: string; area: string; detail: string }>;
  captureBreakdown?: {
    totalViews: number;
    categories: string;
    viewLabels: string[];
  };
  studioNotes?: string;
};

export type ConsultationEmailInquiryContext = {
  kind: "lookbook" | "gallery";
  title: string;
  subtitle?: string;
  badge?: string;
  imageSrc?: string;
  description?: string;
  materials?: string;
  lighting?: string;
  dimensions?: string;
  artist?: string;
  year?: string;
  themeId?: string;
  swatches?: Array<{ hex: string; name: string }>;
  sourceUrl?: string;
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
  studioSpec?: ConsultationEmailStudioSpec;
  inquiryContext?: ConsultationEmailInquiryContext;
  aiDossier?: ConsultationEmailAiDossier;
  previewImages?: ConsultationEmailPreviewImage[];
  customArtwork?: ConsultationEmailCustomArtwork;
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

  let studioSpecHtml = "";
  if (payload.studioSpec) {
    const spec = payload.studioSpec;
    const summaryBits = [
      spec.roomName,
      spec.houseType,
      spec.dimsLabel,
      spec.themeName,
      spec.mode === "renter" ? "Renter mode" : spec.mode === "owner" ? "Owner mode" : null,
      spec.lightingDetail ?? (spec.lightingLabel ? `${spec.lightingLabel} lighting` : null),
      typeof spec.choiceCount === "number" && spec.choiceCount > 0
        ? `${spec.choiceCount} configured choices`
        : null,
    ].filter(Boolean);

    const highlightsRows =
      spec.highlights && spec.highlights.length > 0
        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="margin-top:12px;border-collapse:collapse;font-size:13px;">${spec.highlights
            .map(
              (h) => `
          <tr>
            <td style="width:140px;color:#6E5C62;border-bottom:1px solid #EFE8DC;">
              ${
                h.swatchHex
                  ? `<span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${escapeHtml(h.swatchHex)};border:1px solid rgba(24,10,15,0.25);margin-right:6px;vertical-align:middle;"></span>`
                  : ""
              }<strong>${escapeHtml(h.label)}</strong>
            </td>
            <td style="color:#180A0F;border-bottom:1px solid #EFE8DC;">${escapeHtml(h.value)}</td>
          </tr>`,
            )
            .join("")}</table>`
        : "";

    const changesHtml =
      spec.changesMade && spec.changesMade.length > 0
        ? `
          <div style="margin-top:16px;padding:14px 16px;background:#FBF7EF;border-left:3px solid #C5A059;border-radius:6px;">
            <p style="margin:0 0 8px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              CLIENT CHANGES &amp; BESPOKE CUSTOMISATIONS (${spec.changesMade.length})
            </p>
            <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6;color:#2A0C16;">
              ${spec.changesMade
                .map(
                  (c) =>
                    `<li style="margin-bottom:4px;"><strong>${escapeHtml(c.item)}</strong> <span style="color:#7A5E35;">(${escapeHtml(c.area)})</span> — ${escapeHtml(c.detail)}</li>`,
                )
                .join("")}
            </ul>
          </div>
        `
        : "";

    const elementsTableHtml =
      spec.placedElements && spec.placedElements.length > 0
        ? `
          <div style="margin-top:18px;">
            <p style="margin:0 0 8px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              ROOM ELEMENTS, PLACEMENT &amp; DIRECTION SCHEDULE (${spec.placedElements.length})
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="background:#F7F2E9;color:#5E4D52;text-align:left;font-family:monospace;font-size:10px;text-transform:uppercase;">
                  <th style="border-bottom:1px solid #E3DACB;">Element</th>
                  <th style="border-bottom:1px solid #E3DACB;">Zone &amp; Direction</th>
                  <th style="border-bottom:1px solid #E3DACB;">Size &amp; Finishes</th>
                </tr>
              </thead>
              <tbody>
                ${spec.placedElements
                  .map(
                    (el) => `
                  <tr>
                    <td style="border-bottom:1px solid #EFE8DC;color:#180A0F;vertical-align:top;">
                      <strong>${escapeHtml(el.label)}</strong>
                      ${el.isCustomAi ? `<span style="display:inline-block;margin-left:4px;padding:1px 5px;background:#4A0E1E;color:#FAF9F6;border-radius:4px;font-size:9px;font-family:monospace;">AI BUILT</span>` : ""}
                      ${el.hasCustomArt ? `<span style="display:inline-block;margin-left:4px;padding:1px 5px;background:#C5A059;color:#180A0F;border-radius:4px;font-size:9px;font-family:monospace;">CUSTOM ART</span>` : ""}
                    </td>
                    <td style="border-bottom:1px solid #EFE8DC;color:#3E2A30;vertical-align:top;">
                      ${escapeHtml(el.zone)}<br/><span style="color:#7A5E35;font-size:11px;">${escapeHtml(el.facing)}</span>
                    </td>
                    <td style="border-bottom:1px solid #EFE8DC;color:#3E2A30;vertical-align:top;">
                      ${escapeHtml(el.dimsLabel)}${el.finishSummary ? `<br/><span style="color:#5E4D52;font-size:11px;">${escapeHtml(el.finishSummary)}</span>` : ""}
                    </td>
                  </tr>`,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : "";

    const captureLogHtml =
      spec.captureBreakdown && spec.captureBreakdown.totalViews > 0
        ? `
          <div style="margin-top:16px;padding:14px 16px;background:#FAF7F2;border:1px solid #E5DDD0;border-radius:8px;">
            <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              MULTI-ANGLE 3D STUDIO CAPTURE LOG (${spec.captureBreakdown.totalViews} VIEWS)
            </p>
            <p style="margin:0;font-size:12.5px;color:#2A0C16;">
              <strong>Coverage:</strong> ${escapeHtml(spec.captureBreakdown.categories || `${spec.captureBreakdown.totalViews} studio views`)}
            </p>
            ${
              spec.captureBreakdown.viewLabels.length > 0
                ? `<p style="margin:6px 0 0;font-size:11px;line-height:1.55;color:#5E4D52;">
                    <strong>Captured Angles:</strong> ${escapeHtml(spec.captureBreakdown.viewLabels.join(" · "))}
                  </p>`
                : ""
            }
          </div>
        `
        : "";

    const prefsHtml =
      spec.preferences && spec.preferences.length > 0
        ? `<p style="margin:12px 0 0;font-size:12.5px;color:#4A0E1E;"><strong>Client Preferences:</strong> ${escapeHtml(spec.preferences.join(" · "))}</p>`
        : "";

    const polygonSummaryHtml =
      spec.customPolygon && spec.customPolygon.length >= 3
        ? (() => {
            const pts = spec.customPolygon;
            let area2 = 0;
            const walls: string[] = [];
            for (let i = 0; i < pts.length; i++) {
              const a = pts[i]!;
              const b = pts[(i + 1) % pts.length]!;
              area2 += a.xM * b.zM - b.xM * a.zM;
              walls.push(`W${i + 1}: ${Math.hypot(b.xM - a.xM, b.zM - a.zM).toFixed(2)} m`);
            }
            const areaSqm = Math.abs(area2) / 2;
            return `<p style="margin:10px 0 0;font-size:12px;color:#4A0E1E;"><strong>Custom Polygon Footprint (${pts.length} walls · ${areaSqm.toFixed(1)} m²):</strong> ${escapeHtml(walls.join(" · "))}</p>`;
          })()
        : "";

    const notesHtml = spec.studioNotes
      ? `<p style="margin:10px 0 0;font-size:13px;line-height:1.6;color:#2C1A20;"><strong>Studio Notes:</strong> ${escapeHtml(spec.studioNotes)}</p>`
      : "";

    if (
      summaryBits.length > 0 ||
      highlightsRows ||
      changesHtml ||
      elementsTableHtml ||
      captureLogHtml ||
      prefsHtml ||
      polygonSummaryHtml ||
      notesHtml
    ) {
      studioSpecHtml = `
        <div style="margin:22px 0;padding:18px 20px;background:#FFFFFF;border:1px solid #E3DACB;border-radius:12px;">
          <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
            3D STUDIO SPECIFICATION, CHANGES &amp; SPATIAL DIRECTION
          </p>
          ${
            summaryBits.length > 0
              ? `<p style="margin:0;font-size:13px;color:#2A0C16;font-weight:500;">${escapeHtml(summaryBits.join(" · "))}</p>`
              : ""
          }
          ${polygonSummaryHtml}
          ${highlightsRows}
          ${changesHtml}
          ${elementsTableHtml}
          ${captureLogHtml}
          ${prefsHtml}
          ${notesHtml}
        </div>
      `;
    }
  }

  const aiDossierHtml = payload.aiDossier?.text
    ? `
      <div style="margin:24px 0;padding:20px 22px;background:#260A14;color:#FAF9F6;border-radius:12px;border:1px solid #592637;">
        <p style="margin:0 0 8px;font-size:10px;letter-spacing:0.2em;text-transform:uppercase;color:#E3C27A;font-family:monospace;">
          ${payload.aiDossier.source === "ai" ? "AI ARCHITECTURAL DIRECTOR'S BRIEF" : "STUDIO ARCHITECTURAL SUMMARY"}
        </p>
        <div style="margin:0;font-size:13.5px;line-height:1.7;color:#F3ECE2;">
          ${escapeHtml(payload.aiDossier.text).replace(/\n/g, "<br/>")}
        </div>
      </div>
    `
    : "";

  const galleryRows: string[] = [];
  for (let i = 0; i < inlineCids.length; i += 2) {
    const pair = inlineCids.slice(i, i + 2);
    galleryRows.push(
      `<tr>${pair
        .map(
          (item) => `
        <td width="50%" style="padding:0 6px 12px 0;vertical-align:top;">
          <img src="cid:${item.cid}" alt="${escapeHtml(item.label)}" style="display:block;width:100%;height:auto;border-radius:8px;border:1px solid #E3DACB;" />
          <p style="margin:6px 0 0;font-size:11px;color:#5E4D52;">${escapeHtml(item.label)}</p>
        </td>`,
        )
        .join("")}</tr>`,
    );
  }

  const remoteArtworkHtml =
    payload.customArtwork && !payload.customArtwork.src.startsWith("data:")
      ? `<p style="margin:8px 0 0;font-size:12px;color:#4A0E1E;"><strong>Selected Wall Artwork Reference:</strong> ${escapeHtml(payload.customArtwork.label)} (${escapeHtml(payload.customArtwork.src)})</p>`
      : "";

  const galleryHtml =
    inlineCids.length > 0 || remoteArtworkHtml
      ? `
      <div style="margin:24px 0;">
        <p style="margin:0 0 12px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
          ATTACHED 3D STUDIO VIEWS &amp; ARTWORK (${inlineCids.length})
        </p>
        ${
          galleryRows.length > 0
            ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">${galleryRows.join("")}</table>`
            : ""
        }
        ${remoteArtworkHtml}
      </div>
    `
      : "";

  const inquiryContextHtml = payload.inquiryContext
    ? (() => {
        const ic = payload.inquiryContext;
        const swatchesHtml =
          ic.swatches && ic.swatches.length > 0
            ? `<div style="margin:10px 0 0;">${ic.swatches
                .map(
                  (s) =>
                    `<span style="display:inline-flex;align-items:center;gap:5px;margin:0 8px 4px 0;font-size:11px;color:#3E2A31;"><span style="display:inline-block;width:11px;height:11px;border-radius:999px;background:${escapeHtml(s.hex)};border:1px solid rgba(24,10,15,0.2);"></span>${escapeHtml(s.name)}</span>`,
                )
                .join("")}</div>`
            : "";
        return `
          <div style="margin:18px 0 0;padding:16px 18px;border:1px solid #DFD5C6;border-radius:12px;background:#FAF7F2;">
            <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              ${escapeHtml(ic.badge || (ic.kind === "lookbook" ? "INQUIRED LOOKBOOK STUDY" : "INQUIRED GALLERY ARTWORK"))}
            </p>
            <h3 style="margin:0;font-size:18px;font-weight:500;color:#2A0C16;">
              ${escapeHtml(ic.title)}
            </h3>
            ${ic.subtitle ? `<p style="margin:3px 0 0;font-size:12px;color:#6E5C62;">${escapeHtml(ic.subtitle)}</p>` : ""}
            ${ic.description ? `<p style="margin:10px 0 0;font-size:13px;line-height:1.58;color:#2C1A20;">${escapeHtml(ic.description)}</p>` : ""}
            ${ic.materials ? `<p style="margin:8px 0 0;font-size:12px;color:#4A353B;"><strong>Materials:</strong> ${escapeHtml(ic.materials)}</p>` : ""}
            ${ic.lighting ? `<p style="margin:4px 0 0;font-size:12px;color:#4A353B;"><strong>Lighting:</strong> ${escapeHtml(ic.lighting)}</p>` : ""}
            ${ic.artist ? `<p style="margin:4px 0 0;font-size:12px;color:#4A353B;"><strong>Artist:</strong> ${escapeHtml(ic.artist)}${ic.year ? ` (${escapeHtml(ic.year)})` : ""}</p>` : ""}
            ${ic.dimensions ? `<p style="margin:4px 0 0;font-size:12px;color:#4A353B;"><strong>Dimensions:</strong> ${escapeHtml(ic.dimensions)}</p>` : ""}
            ${swatchesHtml}
          </div>
        `;
      })()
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

          ${inquiryContextHtml}
          ${aiDossierHtml}
          ${galleryHtml}
          ${roomBriefHtml}
          ${studioSpecHtml}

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

function buildPlainTextDossier(payload: ConsultationEmailPayload): string {
  const lines: string[] = [
    "AURÉVE STUDIO — ARCHITECTURAL CONSULTATION DOSSIER",
    `Reference: ${payload.enquiryId}`,
    "==================================================",
    "",
    "CLIENT DETAILS",
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Phone / WhatsApp: ${payload.phone ?? "Not provided"}`,
    `City: ${payload.city ?? "Not stated"}`,
    `Property Type: ${payload.propertyType ?? "Not specified"}`,
    `Ownership Mode: ${payload.ownership ?? "Not specified"}`,
  ];
  if (payload.designUrl) {
    lines.push(`3D Room Share Link: ${payload.designUrl}`);
  }
  if (payload.inquiryContext) {
    const ic = payload.inquiryContext;
    lines.push(
      "",
      ic.kind === "lookbook" ? "INQUIRED LOOKBOOK STUDY" : "INQUIRED GALLERY ARTWORK",
      "--------------------------------------------------",
      `Title: ${ic.title}`,
    );
    if (ic.subtitle) lines.push(`Direction: ${ic.subtitle}`);
    if (ic.badge) lines.push(`Reference: ${ic.badge}`);
    if (ic.description) lines.push(`Rationale / Notes: ${ic.description}`);
    if (ic.materials) lines.push(`Materials: ${ic.materials}`);
    if (ic.lighting) lines.push(`Lighting: ${ic.lighting}`);
    if (ic.artist) lines.push(`Artist: ${ic.artist}${ic.year ? ` (${ic.year})` : ""}`);
    if (ic.dimensions) lines.push(`Dimensions: ${ic.dimensions}`);
    if (ic.swatches && ic.swatches.length > 0) {
      lines.push(`Palette: ${ic.swatches.map((s) => `${s.name} (${s.hex})`).join(", ")}`);
    }
    if (ic.imageSrc) lines.push(`Image Reference: ${ic.imageSrc}`);
  }
  if (payload.aiDossier?.text) {
    lines.push(
      "",
      payload.aiDossier.source === "ai"
        ? "AI ARCHITECTURAL DIRECTOR'S BRIEF"
        : "STUDIO ARCHITECTURAL SUMMARY",
      "--------------------------------------------------",
      payload.aiDossier.text,
    );
  }
  if (payload.studioSpec) {
    const s = payload.studioSpec;
    lines.push("", "3D STUDIO SPECIFICATION");
    if (s.roomName) lines.push(`Room: ${s.roomName}`);
    if (s.houseType) lines.push(`House Type: ${s.houseType}`);
    if (s.dimsLabel) lines.push(`Dimensions: ${s.dimsLabel}`);
    if (s.customPolygon && s.customPolygon.length >= 3) {
      const pts = s.customPolygon;
      let area2 = 0;
      const walls: string[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i]!;
        const b = pts[(i + 1) % pts.length]!;
        area2 += a.xM * b.zM - b.xM * a.zM;
        walls.push(`W${i + 1} ${Math.hypot(b.xM - a.xM, b.zM - a.zM).toFixed(2)}m`);
      }
      lines.push(`Custom Polygon Footprint: ${pts.length} walls (${(Math.abs(area2) / 2).toFixed(1)} m²) — ${walls.join(" · ")}`);
    }
    if (s.themeName) lines.push(`Direction / Theme: ${s.themeName}`);
    if (s.mode) lines.push(`Mode: ${s.mode === "renter" ? "Renter" : "Owner"}`);
    if (s.lightingDetail || s.lightingLabel) {
      lines.push(`Lighting: ${s.lightingDetail ?? s.lightingLabel}`);
    }
    if (typeof s.choiceCount === "number") lines.push(`Configured Choices: ${s.choiceCount}`);
    if (s.preferences && s.preferences.length > 0) {
      lines.push(`Preferences: ${s.preferences.join(", ")}`);
    }
    if (s.surfaces && s.surfaces.length > 0) {
      lines.push("", "ARCHITECTURAL SURFACES:");
      for (const surf of s.surfaces) {
        lines.push(
          `  - ${surf.surface}: ${surf.material}${surf.colorHex ? ` (${surf.colorHex})` : ""}${
            surf.pattern ? ` · ${surf.pattern}` : ""
          }`,
        );
      }
    }
    if (s.openings && s.openings.length > 0) {
      lines.push("", "ARCHITECTURAL OPENINGS:");
      for (const op of s.openings) {
        lines.push(`  - ${op.kind} on ${op.wall} wall (${op.sizeLabel})`);
      }
    }
    if (s.changesMade && s.changesMade.length > 0) {
      lines.push("", `CLIENT CHANGES & CUSTOMISATIONS (${s.changesMade.length}):`);
      for (const c of s.changesMade) {
        lines.push(`  • ${c.item} [${c.area}]: ${c.detail}`);
      }
    }
    if (s.placedElements && s.placedElements.length > 0) {
      lines.push("", `PLACED ELEMENTS, SPATIAL ZONE & DIRECTION (${s.placedElements.length}):`);
      for (const el of s.placedElements) {
        const flags = [
          el.isCustomAi ? "AI-Built" : null,
          el.hasCustomArt ? "Custom Client Art" : null,
        ]
          .filter(Boolean)
          .join(", ");
        lines.push(
          `  • ${el.label}${flags ? ` [${flags}]` : ""} — Zone: ${el.zone} | ${el.facing} | Size: ${el.dimsLabel}${
            el.finishSummary ? ` | Finishes: ${el.finishSummary}` : ""
          }`,
        );
      }
    }
    if (s.captureBreakdown && s.captureBreakdown.totalViews > 0) {
      lines.push(
        "",
        `MULTI-ANGLE 3D STUDIO CAPTURE PACKAGE (${s.captureBreakdown.totalViews} VIEWS):`,
        `  Categories: ${s.captureBreakdown.categories}`,
      );
      if (s.captureBreakdown.viewLabels.length > 0) {
        lines.push(`  Captured Viewpoints: ${s.captureBreakdown.viewLabels.join(" | ")}`);
      }
    }
    if (s.highlights && s.highlights.length > 0) {
      lines.push("", "KEY FINISHES & FURNITURE HIGHLIGHTS:");
      for (const h of s.highlights) {
        lines.push(`  - ${h.label}: ${h.value}${h.swatchHex ? ` (${h.swatchHex})` : ""}`);
      }
    }
    if (s.studioNotes) {
      lines.push("", `Studio Notes: ${s.studioNotes}`);
    }
  }
  if (payload.roomBrief) {
    const rb = payload.roomBrief;
    lines.push(
      "",
      `ARCHITECTURAL BRIEF (${rb.source === "ai" ? "AI Room Brief" : "Studio Spec"})`,
      `Headline: ${rb.headline}`,
    );
    if (rb.dimsLabel) lines.push(`Dimensions: ${rb.dimsLabel}`);
    lines.push("", rb.narrative);
    if (rb.teamHighlights && rb.teamHighlights.length > 0) {
      lines.push("", "Team Highlights:");
      for (const item of rb.teamHighlights) {
        lines.push(`  • ${item}`);
      }
    }
  }
  if (payload.customArtwork) {
    lines.push(
      "",
      `Custom Artwork Attached: ${payload.customArtwork.label}${
        payload.customArtwork.src.startsWith("data:") ? " (embedded image)" : ` (${payload.customArtwork.src})`
      }`,
    );
  }
  lines.push("", "CLIENT MESSAGE", payload.message, "");
  return lines.join("\n");
}

/**
 * Dispatches consultation emails to the Auréve Studio business owner inbox via direct SMTP
 * (just paste email + app password in `.env.local`) or Resend API fallback.
 * Includes full contact details, architectural room brief, structured finishes table,
 * inline captured 3D views + uploaded artwork, and a downloadable plain-text dossier attachment.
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

  const imageInputs: ConsultationEmailPreviewImage[] = [...(payload.previewImages ?? []).slice(0, 5)];
  if (payload.customArtwork && payload.customArtwork.src.startsWith("data:")) {
    imageInputs.push({
      label: payload.customArtwork.label || "Client Uploaded Artwork",
      dataUrl: payload.customArtwork.src,
    });
  }

  const imageAttachments = imageInputs
    .slice(0, 6)
    .map(parseDataUrlAttachment)
    .filter((a): a is NonNullable<typeof a> => a !== null);

  const html = buildOwnerEmailHtml(
    payload,
    imageAttachments.map((a) => ({ cid: a.cid, label: a.label })),
  );
  const plainDossier = buildPlainTextDossier(payload);

  const subjectRef = payload.inquiryContext?.title ?? payload.roomBrief?.headline;
  const subject = `Auréve Consultation Request — ${payload.name}${subjectRef ? ` (${subjectRef})` : ""}`;
  const clientAckHtml = `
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
  `;
  const clientAckText = `AURÉVE STUDIO · ABUJA\n\nThank you, ${payload.name}.\n\nWe have received your consultation details${payload.roomBrief ? " alongside your 3D studio architectural brief" : ""}. Simply reply to this email if you would like to add extra notes or photos for the studio team.\n\nReference: ${payload.enquiryId}\n`;
  const dossierFilename = `aureve-studio-brief-${payload.enquiryId}.txt`;
  const dossierBuffer = Buffer.from(plainDossier, "utf-8");

  // 1. Direct SMTP path (Gmail App Password / Studio SMTP — paste email + password)
  if (smtpConfig && ownerToEmail && fromAddress) {
    try {
      const transporter = nodemailer.createTransport(smtpConfig);
      await transporter.sendMail({
        from: `Auréve Studio <${fromAddress}>`,
        to: ownerToEmail,
        replyTo: `${payload.name} <${payload.email}>`,
        subject,
        html,
        text: plainDossier,
        attachments: [
          ...imageAttachments.map((att) => ({
            filename: att.filename,
            content: att.content,
            contentType: att.contentType,
            cid: att.cid,
          })),
          {
            filename: dossierFilename,
            content: dossierBuffer,
            contentType: "text/plain; charset=utf-8",
          },
        ],
      });

      // Send a warm acknowledgement copy to the visitor with the business owner's Reply-To
      if (ownerReplyTo && payload.email && payload.email !== ownerToEmail) {
        await transporter
          .sendMail({
            from: `Auréve Studio <${fromAddress}>`,
            to: payload.email,
            replyTo: `Auréve Studio <${ownerReplyTo}>`,
            subject: "We received your Auréve Studio room brief",
            html: clientAckHtml,
            text: clientAckText,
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
    const resendAttachments = [
      ...imageAttachments.map((att) => ({
        filename: att.filename,
        content: att.content.toString("base64"),
        content_id: att.cid,
      })),
      {
        filename: dossierFilename,
        content: dossierBuffer.toString("base64"),
      },
    ];

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `Auréve Studio <${fromAddress}>`,
        to: [ownerToEmail],
        reply_to: payload.email,
        subject,
        html,
        text: plainDossier,
        attachments: resendAttachments,
      }),
    });

    if (!res.ok) {
      return { status: "failed" };
    }

    // Send client acknowledgement copy via Resend as well
    if (ownerReplyTo && payload.email && payload.email !== ownerToEmail) {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `Auréve Studio <${fromAddress}>`,
          to: [payload.email],
          reply_to: `Auréve Studio <${ownerReplyTo}>`,
          subject: "We received your Auréve Studio room brief",
          html: clientAckHtml,
          text: clientAckText,
        }),
      }).catch(() => {
        // Secondary acknowledgement failure does not fail the primary owner delivery
      });
    }

    return { status: "sent" };
  } catch {
    return { status: "failed" };
  }
}
