"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Camera, Check, Focus, Loader2, Sparkles, X } from "lucide-react";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import {
  setDesignBriefNotes,
  useCaptureProgress,
  useDesignBriefNotes,
  useFullRoomSnapshots,
} from "@/lib/design-session";
import type { SceneDocument } from "@/lib/scene/schema";

export type CaptureBriefSheetProps = {
  open: boolean;
  isDark: boolean;
  sceneDoc: SceneDocument;
  onCaptureFullAndGoToContact: () => Promise<void>;
  onCaptureCurrentAndGoToContact: () => Promise<void>;
  onSnapAngleOnly: () => Promise<void>;
  onClose: () => void;
};

/**
 * Focused glass sheet triggered by the toolbar's "Capture" pill.
 * Captures a bespoke framed angle or full 42+ view studio sweep, generates the
 * AI / Studio architectural room description for Auréve, and routes directly to /contact.
 */
export function CaptureBriefSheet({
  open,
  isDark,
  sceneDoc,
  onCaptureFullAndGoToContact,
  onCaptureCurrentAndGoToContact,
  onSnapAngleOnly,
  onClose,
}: CaptureBriefSheetProps) {
  const glass = getStudioGlass(isDark);
  const snapshots = useFullRoomSnapshots();
  const captureProgress = useCaptureProgress();
  const briefNotes = useDesignBriefNotes();

  const [busyMode, setBusyMode] = useState<"full" | "single" | "save-only" | null>(null);
  const [savedShotFeedback, setSavedShotFeedback] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyMode) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busyMode, onClose]);

  if (!open) return null;

  const isWorking = busyMode !== null || captureProgress.active;
  const progressPct =
    captureProgress.total > 0
      ? Math.min(100, Math.round((captureProgress.completed / captureProgress.total) * 100))
      : 0;

  const dimsLabel = `${sceneDoc.room.dimsM.widthM.toFixed(2)} × ${sceneDoc.room.dimsM.depthM.toFixed(2)} × ${sceneDoc.room.dimsM.heightM.toFixed(2)} m`;

  const handleFullGo = async () => {
    if (isWorking) return;
    setBusyMode("full");
    try {
      await onCaptureFullAndGoToContact();
    } finally {
      setBusyMode(null);
    }
  };

  const handleSingleGo = async () => {
    if (isWorking) return;
    setBusyMode("single");
    try {
      await onCaptureCurrentAndGoToContact();
    } finally {
      setBusyMode(null);
    }
  };

  const handleSaveOnly = async () => {
    if (isWorking) return;
    setBusyMode("save-only");
    try {
      await onSnapAngleOnly();
      setSavedShotFeedback(true);
      setTimeout(() => setSavedShotFeedback(false), 2000);
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Capture bespoke room brief and continue to consultation"
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isWorking) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(24_4_10_/_0.32)] backdrop-blur-xs md:items-start md:justify-end md:bg-transparent md:pt-[calc(var(--studio-top,72px)+64px)] md:pr-6 md:backdrop-blur-none"
    >
      <div
        className={`glass-surface-strong w-full max-w-[400px] overflow-hidden rounded-t-3xl md:rounded-3xl ${
          isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
        }`}
      >
        {/* Header */}
        <div className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${glass.divider}`}>
          <div className="min-w-0">
            <p className={`font-micro text-[10px] ${glass.badge}`}>BESPOKE STUDIO CAPTURE</p>
            <h2 className={`font-display mt-0.5 text-xl ${glass.heading}`}>
              Capture &amp; Send to Auréve
            </h2>
            <p className={`mt-0.5 text-[11px] ${glass.muted}`}>
              {sceneDoc.room.name} · {dimsLabel}
            </p>
          </div>
          <button
            type="button"
            disabled={isWorking}
            onClick={onClose}
            aria-label="Close capture sheet"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors disabled:opacity-40 ${glass.divider} ${glass.inactivePill}`}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-4">
          <div
            className={`flex items-start gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs leading-relaxed ${glass.divider} ${
              isDark ? "bg-[var(--ivory-50)]/6" : "bg-white/60"
            }`}
          >
            <Sparkles size={14} className={`mt-0.5 shrink-0 ${glass.badge}`} aria-hidden="true" />
            <p className={glass.muted}>
              Once captured, we automatically package your 3D views and generate a tailored{" "}
              <strong className={glass.heading}>room description</strong> for the Auréve Abuja
              team, then open your consultation page.
            </p>
          </div>

          {/* Optional note before capturing */}
          <div className="space-y-1.5">
            <label htmlFor="capture-quick-note" className={`block text-[11px] font-medium ${glass.muted}`}>
              Quick note for our designers (optional)
            </label>
            <textarea
              id="capture-quick-note"
              rows={2}
              disabled={isWorking}
              value={briefNotes}
              onChange={(e) => setDesignBriefNotes(e.target.value)}
              placeholder="e.g. Keep my existing console, warm Abuja evening mood, delivery in Maitama..."
              className={`w-full resize-none rounded-xl border px-3 py-2 text-xs leading-relaxed focus:outline-none disabled:opacity-50 ${
                isDark
                  ? "border-[var(--gold-400)]/28 bg-black/30 text-[var(--ivory-50)] placeholder:text-[var(--ivory-50)]/45"
                  : "border-[#4A0E1E]/18 bg-white/85 text-[#2A0C16] placeholder:text-[#2A0C16]/45"
              }`}
            />
          </div>

          {/* Live Capture + AI Brief Progress */}
          {isWorking ? (
            <div
              role="status"
              aria-live="polite"
              className={`rounded-2xl border p-3 ${glass.divider} ${
                isDark ? "bg-black/25" : "bg-white/75"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={`inline-flex items-center gap-1.5 font-medium ${glass.heading}`}>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  <span>
                    {captureProgress.active
                      ? `Capturing ${captureProgress.completed}/${captureProgress.total} · ${captureProgress.label}`
                      : busyMode === "single"
                        ? "Snapping framed view & writing room brief…"
                        : busyMode === "full"
                          ? "Writing architectural brief for Auréve…"
                          : "Saving current angle…"}
                  </span>
                </span>
                {captureProgress.active ? (
                  <span className={`tabular-nums text-[11px] ${glass.muted}`}>{progressPct}%</span>
                ) : null}
              </div>
              {captureProgress.active ? (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-black/15">
                  <div
                    className={`h-full rounded-full transition-[width] duration-150 ${
                      isDark ? "bg-[var(--gold-400)]" : "bg-[#4A0E1E]"
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          {/* Primary & Secondary Capture Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={isWorking}
              onClick={() => void handleFullGo()}
              className="flex min-h-[48px] w-full items-center justify-between gap-2 rounded-2xl border border-[#C89B54]/65 bg-[#4A0E1E] px-4 py-3 text-left text-[#FAF9F6] shadow-sm transition-colors hover:bg-[#5E1428] disabled:opacity-60"
            >
              <span className="flex items-center gap-2.5">
                <Camera size={16} aria-hidden="true" className="shrink-0 text-[#E6C282]" />
                <span>
                  <span className="block text-xs font-semibold">
                    Capture Full Room (42+ views)
                  </span>
                  <span className="block text-[11px] text-[#FAF9F6]/75">
                    Multi-angle sweep + AI room description → Contact
                  </span>
                </span>
              </span>
              <ArrowRight size={15} aria-hidden="true" className="shrink-0" />
            </button>

            <button
              type="button"
              disabled={isWorking}
              onClick={() => void handleSingleGo()}
              className={`flex min-h-[46px] w-full items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-left transition-colors disabled:opacity-55 ${glass.divider} ${glass.inactivePill}`}
            >
              <span className="flex items-center gap-2.5">
                <Focus size={15} aria-hidden="true" className={`shrink-0 ${glass.badge}`} />
                <span>
                  <span className={`block text-xs font-medium ${glass.heading}`}>
                    Capture This Framed Angle
                  </span>
                  <span className={`block text-[11px] ${glass.muted}`}>
                    Instant bespoke shot + AI room description → Contact
                  </span>
                </span>
              </span>
              <ArrowRight size={14} aria-hidden="true" className={`shrink-0 ${glass.muted}`} />
            </button>
          </div>

          {/* Quiet Utility Footer */}
          <div className={`flex items-center justify-between border-t pt-3 ${glass.divider}`}>
            <span className={`text-[11px] ${glass.muted}`}>
              {snapshots.length > 0
                ? `${snapshots.length} captured ${snapshots.length === 1 ? "view" : "views"} saved`
                : "No views captured yet"}
            </span>
            <button
              type="button"
              disabled={isWorking}
              onClick={() => void handleSaveOnly()}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 text-[11px] font-medium transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
            >
              {savedShotFeedback ? (
                <>
                  <Check size={12} aria-hidden="true" />
                  <span>Shot saved</span>
                </>
              ) : (
                <span>+ Keep angle &amp; stay</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
