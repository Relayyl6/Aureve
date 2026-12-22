"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy } from "lucide-react";
import { Backdrop } from "@/components/ui/Backdrop";
import { PillButton } from "@/components/ui/PillButton";
import { copy } from "@/lib/copy";

type QrHandoffProps = {
  open: boolean;
  url: string;
  onClose: () => void;
};

type ScannableQrSvg = {
  viewBoxSize: number;
  pathData: string;
};

const QUIET_ZONE = 4;

/**
 * Encodes `targetUrl` into a genuine ISO/IEC 18004 scannable QR code SVG path
 * (Error Correction Level M + 4-module white quiet zone for instant iOS/Android camera scanning).
 */
function buildScannableQrSvg(targetUrl: string): ScannableQrSvg {
  const safeUrl = targetUrl.trim() || "https://aureve.studio/visualise";
  const qr = QRCode.create(safeUrl, { errorCorrectionLevel: "M" });
  const size = qr.modules.size;
  const data = qr.modules.data;

  const commands: string[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (data[y * size + x]) {
        commands.push(`M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`);
      }
    }
  }

  return {
    viewBoxSize: size + QUIET_ZONE * 2,
    pathData: commands.join(""),
  };
}

/**
 * R16 Continue on your phone QR hand-off modal (INSPIRATION-ANALYSIS.md F29, PAGES.md §4b).
 * Renders a real scannable QR code + one-tap copy link.
 */
export function QrHandoff({ open, url, onClose }: QrHandoffProps) {
  const qrSvg = useMemo(() => buildScannableQrSvg(url), [url]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, open]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <>
      <Backdrop open={open} onClose={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.gallery.handoffTitle}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div className="w-full max-w-sm rounded-2xl border border-[color-mix(in_srgb,var(--gold-400)_55%,transparent)] bg-[var(--ivory-50)] p-7 text-center text-[var(--ink)] shadow-[var(--shadow-sheet)]">
          <p className="font-micro text-[var(--gold-700)]">Mobile Hand-off</p>
          <h2 className="font-display mt-2 text-3xl text-[var(--burgundy-800)]">
            {copy.gallery.handoffTitle}
          </h2>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">{copy.gallery.handoffBody}</p>

          <div className="mx-auto my-6 inline-block rounded-xl border border-[rgb(74_14_30_/_0.2)] bg-[#FFFFFF] p-3 shadow-sm">
            <svg
              width="204"
              height="204"
              viewBox={`0 0 ${qrSvg.viewBoxSize} ${qrSvg.viewBoxSize}`}
              shapeRendering="crispEdges"
              role="img"
              aria-label={`Scannable QR code for ${url}`}
              className="block"
            >
              <rect width={qrSvg.viewBoxSize} height={qrSvg.viewBoxSize} fill="#FFFFFF" />
              <path d={qrSvg.pathData} fill="#2A0C16" />
            </svg>
          </div>

          <div className="mb-5 flex items-center gap-2 rounded-lg bg-[var(--ivory-100)] px-3 py-2 text-left">
            <p className="min-w-0 flex-1 truncate text-xs text-[var(--ink-muted)]">{url}</p>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[rgb(74_14_30_/_0.2)] bg-white px-2 py-1 text-[11px] font-medium text-[var(--burgundy-800)] transition-colors hover:bg-[var(--ivory-50)]"
            >
              {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>

          <PillButton variant="primary" onClick={onClose} className="w-full">
            {copy.gallery.handoffClose}
          </PillButton>
        </div>
      </div>
    </>
  );
}
