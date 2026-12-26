import nodemailer from "nodemailer";
import { buildZipArchive, sanitizeZipName, type ZipEntry } from "@/lib/email/zip";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatByteSize(bytes: number): string {
  if (bytes >= 1_048_576) return `${(bytes / 1_048_576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function formatWhatsappHref(phone: string | undefined): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return null;
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = `234${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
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
  packImages?: ConsultationEmailPreviewImage[];
  customArtwork?: ConsultationEmailCustomArtwork;
};

export type DesignPackArchiveResult = {
  filename: string;
  buffer: Buffer;
  imageCount: number;
  imageFilenames: string[];
};

const MAX_ZIP_BYTES = 18 * 1024 * 1024;
const MAX_ZIP_IMAGES = 54;

function parseDataUrlAttachment(
  img: ConsultationEmailPreviewImage,
  idx: number,
): {
  cid: string;
  label: string;
  filename: string;
  ext: string;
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
    ext,
    content: Buffer.from(match[2]!, "base64"),
    contentType,
  };
}

function renderEmailSwatchDot(hex: string): string {
  return `<span style="display:inline-block;width:10px;height:10px;border-radius:999px;background:${escapeHtml(hex)};border:1px solid rgba(24,10,15,0.28);margin-right:6px;vertical-align:middle;"></span>`;
}

function formatBulletLineHtml(rawLine: string): string {
  const cleaned = rawLine.replace(/^[-*•]\s+/, "").trim();
  const colonIdx = cleaned.indexOf(":");
  if (colonIdx > 1 && colonIdx <= 44) {
    const label = cleaned.slice(0, colonIdx).trim();
    const rest = cleaned.slice(colonIdx + 1).trim();
    if (label && rest) {
      return `<li style="margin:0 0 6px;padding:0;color:#2E1C22;font-size:13px;line-height:1.58;"><strong style="color:#3B0A18;">${escapeHtml(label)}:</strong> ${escapeHtml(rest)}</li>`;
    }
  }
  return `<li style="margin:0 0 6px;padding:0;color:#2E1C22;font-size:13px;line-height:1.58;">${escapeHtml(cleaned)}</li>`;
}

function isHeadingLine(line: string): boolean {
  const stripped = line
    .replace(/^\d+[.)]\s*/, "")
    .replace(/^#+\s*/, "")
    .replace(/\*\*/g, "")
    .replace(/:$/, "")
    .trim();
  if (stripped.length < 4 || stripped.length > 72) return false;
  if (!/[A-Z]/.test(stripped)) return false;
  return stripped === stripped.toUpperCase() && !/^[-*•]/.test(line);
}

/**
 * Parses the AI or deterministic dossier into a clean, scannable print-house HTML card
 * with crisp section headers, gold hairline rules, and bulleted `Label: value` items.
 * Never renders a dense wall of text even if the model returns prose paragraphs.
 */
export function renderAiDossierHtml(dossier: ConsultationEmailAiDossier): string {
  const rawLines = dossier.text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  type ParsedSection = { heading: string | null; bullets: string[] };
  const sections: ParsedSection[] = [];
  let current: ParsedSection = { heading: null, bullets: [] };

  const pushCurrent = () => {
    if (current.heading || current.bullets.length > 0) {
      sections.push(current);
      current = { heading: null, bullets: [] };
    }
  };

  for (const line of rawLines) {
    if (isHeadingLine(line)) {
      pushCurrent();
      current.heading = line
        .replace(/^\d+[.)]\s*/, "")
        .replace(/^#+\s*/, "")
        .replace(/\*\*/g, "")
        .replace(/:$/, "")
        .trim();
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      current.bullets.push(line);
      continue;
    }

    // Split dense prose paragraphs into clean scannable bullet sentences
    const sentences = line
      .split(/(?<=[.!?])\s+(?=[A-Z0-9])/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (sentences.length > 1) {
      for (const sentence of sentences) {
        current.bullets.push(sentence);
      }
    } else {
      current.bullets.push(line);
    }
  }
  pushCurrent();

  const sectionsHtml = sections
    .map((sec, idx) => {
      const topPad = idx === 0 ? "0" : "16px";
      const headingHtml = sec.heading
        ? `<h4 style="margin:0 0 8px;padding-bottom:6px;border-bottom:1px solid #EAE2D6;font-size:10.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">${escapeHtml(sec.heading)}</h4>`
        : "";
      const listHtml =
        sec.bullets.length > 0
          ? `<ul style="margin:0;padding-left:18px;">${sec.bullets.map(formatBulletLineHtml).join("")}</ul>`
          : "";
      return `<div style="padding-top:${topPad};">${headingHtml}${listHtml}</div>`;
    })
    .join("");

  const badgeLabel =
    dossier.source === "ai"
      ? "DIRECTOR'S ARCHITECTURAL BRIEF · AI SYNTHESIS"
      : "STUDIO ARCHITECTURAL SUMMARY · SCANNABLE BRIEF";

  return `
    <div style="margin:24px 0;padding:22px 24px;background:#FCFBF8;border:1px solid #DFD5C6;border-top:3px solid #C5A059;border-radius:10px;">
      <p style="margin:0 0 14px;font-size:10px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:#4A0E1E;font-family:monospace;">
        ${badgeLabel}
      </p>
      ${sectionsHtml}
    </div>
  `;
}

export function buildDesignPackArchive(
  payload: ConsultationEmailPayload,
  plainDossier: string,
): DesignPackArchiveResult {
  const safeId = sanitizeZipName(payload.enquiryId, "consultation");
  const filename = `aureve-design-pack-${safeId}.zip`;
  const entries: ZipEntry[] = [];
  const imageFilenames: string[] = [];

  entries.push({
    name: "00-architectural-brief.txt",
    data: Buffer.from(plainDossier, "utf-8"),
  });

  const candidateImages: ConsultationEmailPreviewImage[] = [
    ...(payload.previewImages ?? []),
  ];
  if (payload.customArtwork && payload.customArtwork.src.startsWith("data:")) {
    candidateImages.push({
      label: payload.customArtwork.label || "Client Uploaded Artwork",
      dataUrl: payload.customArtwork.src,
    });
  }
  if (payload.packImages && payload.packImages.length > 0) {
    candidateImages.push(...payload.packImages);
  }

  const seenUrls = new Set<string>();
  let usedBytes = entries[0]!.data.length;
  const imageEntries: ZipEntry[] = [];

  for (const img of candidateImages) {
    if (imageEntries.length >= MAX_ZIP_IMAGES) break;
    if (!img.dataUrl || seenUrls.has(img.dataUrl)) continue;
    const parsed = parseDataUrlAttachment(img, imageEntries.length);
    if (!parsed) continue;
    if (usedBytes + parsed.content.length > MAX_ZIP_BYTES) break;

    seenUrls.add(img.dataUrl);
    usedBytes += parsed.content.length;
    const order = String(imageEntries.length + 1).padStart(2, "0");
    const entryName = `images/${order}-${sanitizeZipName(img.label, `view-${order}`)}.${parsed.ext}`;
    imageFilenames.push(entryName);
    imageEntries.push({
      name: entryName,
      data: parsed.content,
    });
  }

  const specJson = JSON.stringify(
    {
      enquiryId: payload.enquiryId,
      generatedAt: new Date().toISOString(),
      client: {
        name: payload.name,
        email: payload.email,
        phone: payload.phone ?? null,
        city: payload.city ?? null,
        propertyType: payload.propertyType ?? null,
        ownership: payload.ownership ?? null,
      },
      designUrl: payload.designUrl ?? null,
      message: payload.message,
      inquiryContext: payload.inquiryContext ?? null,
      roomBrief: payload.roomBrief ?? null,
      studioSpec: payload.studioSpec ?? null,
      aiDossier: payload.aiDossier ?? null,
      customArtworkRef:
        payload.customArtwork && !payload.customArtwork.src.startsWith("data:")
          ? payload.customArtwork
          : null,
      imageManifest: imageFilenames,
    },
    null,
    2,
  );

  entries.push({
    name: "00-studio-spec.json",
    data: Buffer.from(specJson, "utf-8"),
  });
  entries.push(...imageEntries);

  const buffer = buildZipArchive(entries);
  return {
    filename,
    buffer,
    imageCount: imageEntries.length,
    imageFilenames,
  };
}

export function buildOwnerEmailHtml(
  payload: ConsultationEmailPayload,
  inlineCids: Array<{ cid: string; label: string }>,
  zipMeta?: { filename: string; sizeBytes: number; imageCount: number },
): string {
  const safeName = escapeHtml(payload.name);
  const safeEmail = escapeHtml(payload.email);
  const safePhone = payload.phone ? escapeHtml(payload.phone) : "Not provided";
  const whatsappHref = formatWhatsappHref(payload.phone);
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

  // 4-cell At-a-Glance Summary Strip values
  const glanceRoom =
    payload.studioSpec?.roomName ??
    payload.inquiryContext?.title ??
    payload.roomBrief?.headline ??
    "Consultation";
  const glanceSize =
    payload.studioSpec?.dimsLabel ??
    payload.roomBrief?.dimsLabel ??
    payload.inquiryContext?.dimensions ??
    (payload.city ? payload.city : "Abuja Studio");
  const glanceDirection =
    payload.studioSpec?.themeName ??
    (payload.inquiryContext
      ? payload.inquiryContext.kind === "lookbook"
        ? "Lookbook Study"
        : "Gallery Artwork"
      : safeOwnership);
  const elementCount = payload.studioSpec?.placedElements?.length ?? 0;
  const changeCount = payload.studioSpec?.changesMade?.length ?? 0;
  const glanceScope =
    elementCount > 0 || changeCount > 0
      ? `${elementCount} items · ${changeCount} changes`
      : `${safeProperty} · ${safeOwnership}`;
  const glancePack = zipMeta
    ? `${zipMeta.imageCount} ${zipMeta.imageCount === 1 ? "image" : "images"} · ${formatByteSize(zipMeta.sizeBytes)}`
    : "Brief & spec JSON";

  const glanceStripHtml = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border-collapse:collapse;background:#FAF7F1;border-bottom:1px solid #DFD5C6;">
      <tr>
        <td width="25%" style="padding:12px 14px;border-right:1px solid #EAE2D6;vertical-align:top;">
          <p style="margin:0 0 3px;font-size:9px;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">SPACE</p>
          <p style="margin:0;font-size:12px;font-weight:600;color:#2A0C16;line-height:1.3;">${escapeHtml(glanceRoom.slice(0, 32))}</p>
          <p style="margin:2px 0 0;font-size:10.5px;color:#6E5C62;line-height:1.3;">${escapeHtml(glanceSize.slice(0, 36))}</p>
        </td>
        <td width="25%" style="padding:12px 14px;border-right:1px solid #EAE2D6;vertical-align:top;">
          <p style="margin:0 0 3px;font-size:9px;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">DIRECTION</p>
          <p style="margin:0;font-size:12px;font-weight:600;color:#2A0C16;line-height:1.3;">${escapeHtml(glanceDirection.slice(0, 32))}</p>
          <p style="margin:2px 0 0;font-size:10.5px;color:#6E5C62;line-height:1.3;">${escapeHtml(safeOwnership)}</p>
        </td>
        <td width="25%" style="padding:12px 14px;border-right:1px solid #EAE2D6;vertical-align:top;">
          <p style="margin:0 0 3px;font-size:9px;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">SCOPE</p>
          <p style="margin:0;font-size:12px;font-weight:600;color:#2A0C16;line-height:1.3;">${escapeHtml(glanceScope)}</p>
          <p style="margin:2px 0 0;font-size:10.5px;color:#6E5C62;line-height:1.3;">${escapeHtml(payload.studioSpec?.lightingLabel ?? "Studio brief")}</p>
        </td>
        <td width="25%" style="padding:12px 14px;vertical-align:top;">
          <p style="margin:0 0 3px;font-size:9px;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">ZIP PACK</p>
          <p style="margin:0;font-size:12px;font-weight:600;color:#4A0E1E;line-height:1.3;">${escapeHtml(zipMeta ? "Attached" : "Text dossier")}</p>
          <p style="margin:2px 0 0;font-size:10.5px;color:#6E5C62;line-height:1.3;">${escapeHtml(glancePack)}</p>
        </td>
      </tr>
    </table>
  `;

  // Inquired Lookbook Study / Gallery Artwork card — email-safe swatch spacing (NO inline-flex / gap!)
  const inquiryContextHtml = payload.inquiryContext
    ? (() => {
        const ic = payload.inquiryContext;
        const swatchesHtml =
          ic.swatches && ic.swatches.length > 0
            ? `<div style="margin:12px 0 0;line-height:1.9;">${ic.swatches
                .map(
                  (s) =>
                    `<span style="display:inline-block;margin:0 14px 6px 0;font-size:11.5px;color:#3E2A31;white-space:nowrap;">${renderEmailSwatchDot(s.hex)}<span style="vertical-align:middle;">${escapeHtml(s.name)}</span></span>`,
                )
                .join("")}</div>`
            : "";

        const metaRows: string[] = [];
        if (ic.materials) {
          metaRows.push(
            `<tr><td style="width:92px;padding:5px 0;color:#6E5C62;font-size:12px;vertical-align:top;border-top:1px solid #EAE2D6;"><strong>Materials</strong></td><td style="padding:5px 0;color:#2A0C16;font-size:12px;border-top:1px solid #EAE2D6;">${escapeHtml(ic.materials)}</td></tr>`,
          );
        }
        if (ic.lighting) {
          metaRows.push(
            `<tr><td style="padding:5px 0;color:#6E5C62;font-size:12px;vertical-align:top;border-top:1px solid #EAE2D6;"><strong>Lighting</strong></td><td style="padding:5px 0;color:#2A0C16;font-size:12px;border-top:1px solid #EAE2D6;">${escapeHtml(ic.lighting)}</td></tr>`,
          );
        }
        if (ic.artist) {
          metaRows.push(
            `<tr><td style="padding:5px 0;color:#6E5C62;font-size:12px;vertical-align:top;border-top:1px solid #EAE2D6;"><strong>Artist</strong></td><td style="padding:5px 0;color:#2A0C16;font-size:12px;border-top:1px solid #EAE2D6;">${escapeHtml(ic.artist)}${ic.year ? ` (${escapeHtml(ic.year)})` : ""}</td></tr>`,
          );
        }
        if (ic.dimensions) {
          metaRows.push(
            `<tr><td style="padding:5px 0;color:#6E5C62;font-size:12px;vertical-align:top;border-top:1px solid #EAE2D6;"><strong>Dimensions</strong></td><td style="padding:5px 0;color:#2A0C16;font-size:12px;border-top:1px solid #EAE2D6;">${escapeHtml(ic.dimensions)}</td></tr>`,
          );
        }

        return `
          <div style="margin:22px 0;padding:18px 20px;border:1px solid #DFD5C6;border-left:3px solid #4A0E1E;border-radius:10px;background:#FAF7F2;">
            <p style="margin:0 0 5px;font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              ${escapeHtml(ic.badge || (ic.kind === "lookbook" ? "INQUIRED LOOKBOOK STUDY" : "INQUIRED GALLERY ARTWORK"))}
            </p>
            <h3 style="margin:0;font-size:20px;font-weight:500;font-family:Georgia,serif;color:#2A0C16;">
              ${escapeHtml(ic.title)}
            </h3>
            ${ic.subtitle ? `<p style="margin:3px 0 0;font-size:12px;color:#6E5C62;">${escapeHtml(ic.subtitle)}</p>` : ""}
            ${ic.description ? `<p style="margin:10px 0 0;font-size:13px;line-height:1.6;color:#2C1A20;">${escapeHtml(ic.description)}</p>` : ""}
            ${swatchesHtml}
            ${
              metaRows.length > 0
                ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:10px;border-collapse:collapse;">${metaRows.join("")}</table>`
                : ""
            }
          </div>
        `;
      })()
    : "";

  const zipCalloutHtml = zipMeta
    ? `
      <div style="margin:22px 0;padding:16px 20px;background:#FBF7EE;border:1px solid #D9C39A;border-radius:10px;">
        <p style="margin:0 0 5px;font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
          DOWNLOADABLE DESIGN PACK (.ZIP ATTACHED)
        </p>
        <p style="margin:0;font-size:13.5px;font-weight:600;color:#2A0C16;font-family:monospace;">
          ${escapeHtml(zipMeta.filename)} <span style="font-weight:400;color:#6E5C62;font-family:system-ui,sans-serif;">(${formatByteSize(zipMeta.sizeBytes)})</span>
        </p>
        <ul style="margin:8px 0 0;padding-left:18px;font-size:12px;line-height:1.6;color:#3E2A30;">
          <li><strong>00-architectural-brief.txt</strong> — Full plain-text consultation dossier</li>
          <li><strong>00-studio-spec.json</strong> — Structured dimensions, polygon walls, finishes &amp; elements export</li>
          <li><strong>images/</strong> — ${zipMeta.imageCount} bundled studio ${zipMeta.imageCount === 1 ? "image" : "images"} (preview renders, drawn floor plan, artwork &amp; extra angles)</li>
        </ul>
      </div>
    `
    : "";

  const galleryRows: string[] = [];
  for (let i = 0; i < inlineCids.length; i += 2) {
    const pair = inlineCids.slice(i, i + 2);
    galleryRows.push(
      `<tr>${pair
        .map(
          (item, colIdx) => `
        <td width="50%" style="padding:${colIdx === 0 ? "0 6px 14px 0" : "0 0 14px 6px"};vertical-align:top;">
          <img src="cid:${item.cid}" alt="${escapeHtml(item.label)}" style="display:block;width:100%;height:auto;border-radius:8px;border:1px solid #DFD5C6;" />
          <p style="margin:6px 0 0;font-size:11px;color:#5E4D52;">${escapeHtml(item.label)}</p>
        </td>`,
        )
        .join("")}${pair.length === 1 ? `<td width="50%"></td>` : ""}</tr>`,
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
        <p style="margin:0 0 12px;font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
          HIGHLIGHT PREVIEWS (${inlineCids.length}${zipMeta && zipMeta.imageCount > inlineCids.length ? ` OF ${zipMeta.imageCount} — FULL SET IN .ZIP` : ""})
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

  const aiDossierHtml = payload.aiDossier?.text ? renderAiDossierHtml(payload.aiDossier) : "";

  let roomBriefHtml = "";
  if (payload.roomBrief) {
    const rb = payload.roomBrief;
    const sourceLabel = rb.source === "ai" ? "AI Room Brief" : "Studio Architectural Brief";
    const metaParts = [
      sourceLabel,
      rb.dimsLabel ?? null,
      typeof rb.snapshotCount === "number" && rb.snapshotCount > 0
        ? `${rb.snapshotCount} captured ${rb.snapshotCount === 1 ? "view" : "views"}`
        : null,
    ].filter(Boolean);
    const highlightsHtml =
      rb.teamHighlights && rb.teamHighlights.length > 0
        ? `<ul style="margin:10px 0 0;padding-left:18px;color:#3E2A30;font-size:12.5px;line-height:1.55;">${rb.teamHighlights
            .map((h) => `<li style="margin-bottom:4px;">${escapeHtml(h)}</li>`)
            .join("")}</ul>`
        : "";
    roomBriefHtml = `
      <div style="margin:22px 0;padding:18px 20px;background:#FAF7F1;border:1px solid #E3DACB;border-radius:10px;">
        <p style="margin:0 0 5px;font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
          ${escapeHtml(metaParts.join(" · "))}
        </p>
        <h3 style="margin:0 0 8px;font-size:18px;font-weight:500;color:#2A0C16;font-family:Georgia,serif;">
          ${escapeHtml(rb.headline)}
        </h3>
        <p style="margin:0;color:#2C1A20;font-size:13px;line-height:1.6;">
          ${escapeHtml(rb.narrative).replace(/\n/g, "<br/>")}
        </p>
        ${highlightsHtml}
      </div>
    `;
  }

  let studioSpecHtml = "";
  if (payload.studioSpec) {
    const spec = payload.studioSpec;

    const envelopeRows: Array<{ label: string; value: string }> = [];
    if (spec.roomName) envelopeRows.push({ label: "Room", value: spec.roomName });
    if (spec.houseType) envelopeRows.push({ label: "Property Layout", value: spec.houseType });
    if (spec.dimsLabel) envelopeRows.push({ label: "Dimensions", value: spec.dimsLabel });
    if (spec.themeName) envelopeRows.push({ label: "Design Theme", value: spec.themeName });
    if (spec.mode) {
      envelopeRows.push({
        label: "Scope / Mode",
        value: spec.mode === "renter" ? "Renter-friendly" : "Owner (full renovation)",
      });
    }
    if (spec.lightingDetail || spec.lightingLabel) {
      envelopeRows.push({
        label: "Lighting",
        value: spec.lightingDetail ?? spec.lightingLabel ?? "",
      });
    }
    if (typeof spec.choiceCount === "number" && spec.choiceCount > 0) {
      envelopeRows.push({ label: "Configured Choices", value: String(spec.choiceCount) });
    }
    if (spec.preferences && spec.preferences.length > 0) {
      envelopeRows.push({ label: "Client Preferences", value: spec.preferences.join(" · ") });
    }

    const envelopeTableHtml =
      envelopeRows.length > 0
        ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:12.5px;">${envelopeRows
            .map(
              (r) => `
          <tr>
            <td style="width:148px;color:#6E5C62;border-bottom:1px solid #EFE8DC;"><strong>${escapeHtml(r.label)}</strong></td>
            <td style="color:#180A0F;border-bottom:1px solid #EFE8DC;">${escapeHtml(r.value)}</td>
          </tr>`,
            )
            .join("")}</table>`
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
            return `
              <div style="margin-top:16px;padding:12px 14px;background:#FAF7F2;border:1px solid #EAE2D6;border-radius:8px;">
                <p style="margin:0 0 4px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
                  CUSTOM POLYGON FOOTPRINT (${pts.length} WALLS · ${areaSqm.toFixed(1)} M²)
                </p>
                <p style="margin:0;font-size:12px;line-height:1.55;color:#2A0C16;font-family:monospace;">
                  ${escapeHtml(walls.join("  ·  "))}
                </p>
              </div>
            `;
          })()
        : "";

    const surfacesTableHtml =
      spec.surfaces && spec.surfaces.length > 0
        ? `
          <div style="margin-top:18px;">
            <p style="margin:0 0 8px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              ARCHITECTURAL SURFACES (${spec.surfaces.length})
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="background:#F7F2E9;color:#5E4D52;text-align:left;font-family:monospace;font-size:9.5px;text-transform:uppercase;">
                  <th style="border-bottom:1px solid #DFD5C6;">Surface</th>
                  <th style="border-bottom:1px solid #DFD5C6;">Material &amp; Finish</th>
                  <th style="border-bottom:1px solid #DFD5C6;">Code / Pattern</th>
                </tr>
              </thead>
              <tbody>
                ${spec.surfaces
                  .map(
                    (surf) => `
                  <tr>
                    <td style="border-bottom:1px solid #EFE8DC;color:#2A0C16;"><strong>${escapeHtml(surf.surface)}</strong></td>
                    <td style="border-bottom:1px solid #EFE8DC;color:#3E2A30;">
                      ${surf.colorHex ? renderEmailSwatchDot(surf.colorHex) : ""}<span style="vertical-align:middle;">${escapeHtml(surf.material)}</span>
                    </td>
                    <td style="border-bottom:1px solid #EFE8DC;color:#6E5C62;font-family:monospace;font-size:11px;">
                      ${escapeHtml([surf.colorHex, surf.pattern].filter(Boolean).join(" · ") || "—")}
                    </td>
                  </tr>`,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : "";

    const openingsTableHtml =
      spec.openings && spec.openings.length > 0
        ? `
          <div style="margin-top:18px;">
            <p style="margin:0 0 8px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              STRUCTURAL OPENINGS (${spec.openings.length})
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:12px;">
              <tbody>
                ${spec.openings
                  .map(
                    (op) => `
                  <tr>
                    <td style="width:120px;border-bottom:1px solid #EFE8DC;color:#2A0C16;"><strong>${escapeHtml(op.kind)}</strong></td>
                    <td style="border-bottom:1px solid #EFE8DC;color:#3E2A30;">${escapeHtml(op.wall)} wall</td>
                    <td style="width:120px;border-bottom:1px solid #EFE8DC;color:#6E5C62;font-family:monospace;font-size:11px;">${escapeHtml(op.sizeLabel)}</td>
                  </tr>`,
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `
        : "";

    const highlightsRows =
      spec.highlights && spec.highlights.length > 0
        ? `
          <div style="margin-top:18px;">
            <p style="margin:0 0 8px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              KEY FINISHES &amp; HIGHLIGHTS
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:12.5px;">${spec.highlights
              .map(
                (h) => `
            <tr>
              <td style="width:148px;color:#6E5C62;border-bottom:1px solid #EFE8DC;">
                ${h.swatchHex ? renderEmailSwatchDot(h.swatchHex) : ""}<strong style="vertical-align:middle;">${escapeHtml(h.label)}</strong>
              </td>
              <td style="color:#180A0F;border-bottom:1px solid #EFE8DC;">${escapeHtml(h.value)}</td>
            </tr>`,
              )
              .join("")}</table>
          </div>
        `
        : "";

    const changesHtml =
      spec.changesMade && spec.changesMade.length > 0
        ? `
          <div style="margin-top:18px;padding:14px 16px;background:#FBF7EF;border-left:3px solid #C5A059;border-radius:6px;">
            <p style="margin:0 0 8px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              CLIENT CHANGES &amp; BESPOKE CUSTOMISATIONS (${spec.changesMade.length})
            </p>
            <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.6;color:#2A0C16;">
              ${spec.changesMade
                .map(
                  (c) =>
                    `<li style="margin-bottom:5px;"><strong>${escapeHtml(c.item)}</strong> <span style="color:#7A5E35;">(${escapeHtml(c.area)})</span> — ${escapeHtml(c.detail)}</li>`,
                )
                .join("")}
            </ul>
          </div>
        `
        : "";

    const elementsTableHtml =
      spec.placedElements && spec.placedElements.length > 0
        ? `
          <div style="margin-top:20px;">
            <p style="margin:0 0 8px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              ROOM ELEMENTS, PLACEMENT &amp; DIRECTION SCHEDULE (${spec.placedElements.length})
            </p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="7" border="0" style="border-collapse:collapse;font-size:12px;">
              <thead>
                <tr style="background:#F7F2E9;color:#5E4D52;text-align:left;font-family:monospace;font-size:9.5px;text-transform:uppercase;">
                  <th style="border-bottom:1px solid #DFD5C6;">Element</th>
                  <th style="border-bottom:1px solid #DFD5C6;">Zone &amp; Direction</th>
                  <th style="border-bottom:1px solid #DFD5C6;">Size &amp; Finishes</th>
                </tr>
              </thead>
              <tbody>
                ${spec.placedElements
                  .map(
                    (el) => `
                  <tr>
                    <td style="border-bottom:1px solid #EFE8DC;color:#180A0F;vertical-align:top;">
                      <strong>${escapeHtml(el.label)}</strong>
                      ${el.isCustomAi ? `<span style="display:inline-block;margin-left:5px;padding:1px 5px;background:#4A0E1E;color:#FAF9F6;border-radius:3px;font-size:8.5px;font-family:monospace;">AI BUILT</span>` : ""}
                      ${el.hasCustomArt ? `<span style="display:inline-block;margin-left:5px;padding:1px 5px;background:#C5A059;color:#180A0F;border-radius:3px;font-size:8.5px;font-family:monospace;">CUSTOM ART</span>` : ""}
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
          <div style="margin-top:18px;padding:14px 16px;background:#FAF7F2;border:1px solid #E5DDD0;border-radius:8px;">
            <p style="margin:0 0 6px;font-size:9.5px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              MULTI-ANGLE 3D STUDIO CAPTURE LOG (${spec.captureBreakdown.totalViews} VIEWS)
            </p>
            <p style="margin:0;font-size:12px;color:#2A0C16;">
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

    const notesHtml = spec.studioNotes
      ? `<p style="margin:14px 0 0;font-size:12.5px;line-height:1.6;color:#2C1A20;"><strong>Studio Notes:</strong> ${escapeHtml(spec.studioNotes)}</p>`
      : "";

    if (
      envelopeTableHtml ||
      polygonSummaryHtml ||
      surfacesTableHtml ||
      openingsTableHtml ||
      highlightsRows ||
      changesHtml ||
      elementsTableHtml ||
      captureLogHtml ||
      notesHtml
    ) {
      studioSpecHtml = `
        <div style="margin:24px 0;padding:20px 22px;background:#FFFFFF;border:1px solid #DFD5C6;border-radius:10px;">
          <p style="margin:0 0 12px;font-size:10px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#4A0E1E;font-family:monospace;">
            3D STUDIO SPECIFICATION &amp; SPATIAL SCHEDULE
          </p>
          ${envelopeTableHtml}
          ${polygonSummaryHtml}
          ${surfacesTableHtml}
          ${openingsTableHtml}
          ${highlightsRows}
          ${changesHtml}
          ${elementsTableHtml}
          ${captureLogHtml}
          ${notesHtml}
        </div>
      `;
    }
  }

  return `
    <div style="margin:0;padding:24px 12px;background:#F3EDE3;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#180A0F;">
      <div style="max-width:660px;margin:0 auto;background:#FFFFFF;border:1px solid #DFD5C6;border-radius:12px;overflow:hidden;">
        <!-- Masthead -->
        <div style="padding:24px 28px;background:#3B0A18;color:#FAF9F6;border-bottom:2px solid #C5A059;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="vertical-align:top;">
                <p style="margin:0 0 6px;font-size:10px;letter-spacing:0.22em;text-transform:uppercase;color:#E8C98F;font-family:monospace;">
                  AURÉVE STUDIO · ABUJA
                </p>
                <h1 style="margin:0;font-size:24px;font-weight:500;font-family:Georgia,serif;color:#FAF9F6;line-height:1.25;">
                  New Design Consultation Request
                </h1>
              </td>
              <td style="text-align:right;vertical-align:top;padding-left:12px;">
                <span style="display:inline-block;padding:4px 9px;border:1px solid rgba(232,201,143,0.45);border-radius:4px;font-size:9.5px;letter-spacing:0.12em;text-transform:uppercase;color:#E8C98F;font-family:monospace;white-space:nowrap;">
                  REF ${escapeHtml(payload.enquiryId.slice(-8))}
                </span>
              </td>
            </tr>
          </table>
        </div>

        <!-- 4-Cell At-a-Glance Summary Strip -->
        ${glanceStripHtml}

        <div style="padding:24px 28px;">
          <!-- Client Contact Card -->
          <p style="margin:0 0 8px;font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
            CLIENT CONTACT
          </p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="6" border="0" style="border-collapse:collapse;font-size:13.5px;margin-bottom:20px;">
            <tr>
              <td style="width:140px;color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Client Name</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">${safeName}</td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Email</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;"><a href="mailto:${safeEmail}" style="color:#4A0E1E;text-decoration:underline;">${safeEmail}</a></td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Phone / WhatsApp</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">
                ${safePhone}
                ${
                  whatsappHref
                    ? ` &nbsp;·&nbsp; <a href="${escapeHtml(whatsappHref)}" style="color:#2F6B4F;font-weight:600;text-decoration:underline;">Chat on WhatsApp →</a>`
                    : ""
                }
              </td>
            </tr>
            <tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>Location &amp; Mode</strong></td>
              <td style="color:#180A0F;border-bottom:1px solid #F0EAE0;">${safeCity} · ${safeProperty} (${safeOwnership})</td>
            </tr>
            ${
              safeDesignUrl
                ? `<tr>
              <td style="color:#6E5C62;border-bottom:1px solid #F0EAE0;"><strong>3D Room Link</strong></td>
              <td style="border-bottom:1px solid #F0EAE0;"><a href="${safeDesignUrl}" style="color:#4A0E1E;font-weight:600;text-decoration:underline;">Open Shared Design →</a></td>
            </tr>`
                : ""
            }
          </table>

          <!-- Client Message Elevated Near Top -->
          <div style="margin:0 0 22px;padding:14px 18px;background:#FAF7F1;border-left:3px solid #C5A059;border-radius:6px;">
            <p style="margin:0 0 6px;font-size:9.5px;font-weight:700;letter-spacing:0.18em;text-transform:uppercase;color:#7A5E35;font-family:monospace;">
              CLIENT MESSAGE &amp; STUDIO NOTES
            </p>
            <p style="margin:0;font-size:13.5px;line-height:1.62;color:#180A0F;">
              ${safeMessage.replace(/\n/g, "<br/>")}
            </p>
          </div>

          ${inquiryContextHtml}
          ${zipCalloutHtml}
          ${galleryHtml}
          ${aiDossierHtml}
          ${roomBriefHtml}
          ${studioSpecHtml}
        </div>

        <!-- Footer -->
        <div style="padding:16px 28px;background:#FAF7F2;border-top:1px solid #EAE2D6;font-size:11px;line-height:1.5;color:#6E5C62;">
          Enquiry Reference: <strong>${escapeHtml(payload.enquiryId)}</strong> · Hit Reply to respond directly to ${safeName} (${safeEmail}).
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
      : lowerUser.endsWith("@outlook.com") ||
          lowerUser.endsWith("@hotmail.com") ||
          lowerUser.endsWith("@live.com")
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
  lines.push("", "CLIENT MESSAGE", payload.message);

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
        ? "DIRECTOR'S ARCHITECTURAL BRIEF (AI SYNTHESIS)"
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
      lines.push(
        `Custom Polygon Footprint: ${pts.length} walls (${(Math.abs(area2) / 2).toFixed(1)} m²) — ${walls.join(" · ")}`,
      );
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
        payload.customArtwork.src.startsWith("data:")
          ? " (embedded image + inside ZIP pack)"
          : ` (${payload.customArtwork.src})`
      }`,
    );
  }
  lines.push("");
  return lines.join("\n");
}

/**
 * Dispatches consultation emails to the Auréve Studio business owner inbox via direct SMTP
 * (just paste email + app password in `.env.local`) or Resend API fallback.
 * Sends a scannable print-house editorial email with inline preview highlights and a single
 * downloadable `.zip` design pack containing the brief, structured JSON spec, and all images.
 */
export async function sendConsultationEmail(
  payload: ConsultationEmailPayload,
): Promise<{ status: "sent" | "failed" }> {
  const smtpConfig = resolveSmtpTransportConfig();
  const ownerToEmail = (process.env.CONTACT_TO_EMAIL ?? process.env.SMTP_USER ?? "").trim();
  const fromAddress = (process.env.CONTACT_FROM_EMAIL ?? process.env.SMTP_USER ?? "").trim();
  const ownerReplyTo = (process.env.CONTACT_OWNER_REPLY_TO ?? ownerToEmail).trim();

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

  const plainDossier = buildPlainTextDossier(payload);
  const zipPack = buildDesignPackArchive(payload, plainDossier);

  const html = buildOwnerEmailHtml(
    payload,
    imageAttachments.map((a) => ({ cid: a.cid, label: a.label })),
    {
      filename: zipPack.filename,
      sizeBytes: zipPack.buffer.length,
      imageCount: zipPack.imageCount,
    },
  );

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
            filename: zipPack.filename,
            content: zipPack.buffer,
            contentType: "application/zip",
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
        filename: zipPack.filename,
        content: zipPack.buffer.toString("base64"),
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
