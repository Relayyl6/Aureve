"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { ImagePlus, Link2, Mic, MicOff, Send, Square, X } from "lucide-react";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import {
  compressAndStripImageFile,
  validateImageReferenceSrc,
} from "@/lib/ai/attachments";
import type { AiAttachment, AiAttachmentIntent } from "@/lib/ai/schema";
import { useVoiceTranscript } from "./useVoiceTranscript";

export type StudioPromptComposerProps = {
  isDark: boolean;
  readOnly?: boolean;
  isStreaming?: boolean;
  compact?: boolean;
  defaultIntent: AiAttachmentIntent;
  placeholder: string;
  ariaLabel: string;
  autoFocus?: boolean;
  value: string;
  attachments: AiAttachment[];
  onChangeValue: (next: string) => void;
  onChangeAttachments: (next: AiAttachment[]) => void;
  onSubmit: (text: string, attachments: AiAttachment[]) => void;
  onStop?: () => void;
};

/**
 * Reusable studio prompt composer with:
 * - Outline-free auto-growing textarea (Enter sends, Shift+Enter newline)
 * - Web Speech API voice dictation (`en-NG` -> `en-GB`)
 * - Reference photo file upload (EXIF-stripped & compressed <= 1024px)
 * - Reference image URL pasting (`https://...`) with live thumbnail chips
 */
export function StudioPromptComposer({
  isDark,
  readOnly = false,
  isStreaming = false,
  compact = false,
  defaultIntent,
  placeholder,
  ariaLabel,
  autoFocus = false,
  value,
  attachments,
  onChangeValue,
  onChangeAttachments,
  onSubmit,
  onStop,
}: StudioPromptComposerProps) {
  const glass = getStudioGlass(isDark);
  const [urlBarOpen, setUrlBarOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");
  const [attachError, setAttachError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const valueRef = useRef(value);
  valueRef.current = value;
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const urlInputRef = useRef<HTMLInputElement | null>(null);

  const voice = useVoiceTranscript({
    getCurrentValue: () => valueRef.current,
    onTranscriptUpdate: onChangeValue,
  });

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const maxH = compact ? 88 : 124;
    const minH = compact ? 38 : 44;
    el.style.height = `${Math.min(maxH, Math.max(minH, el.scrollHeight))}px`;
  }, [value, compact]);

  useEffect(() => {
    if (!autoFocus) return;
    const timer = setTimeout(() => textareaRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [autoFocus]);

  useEffect(() => {
    if (urlBarOpen) {
      urlInputRef.current?.focus();
    }
  }, [urlBarOpen]);

  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      setAttachError(null);
      setUploading(true);
      try {
        const compressed = await compressAndStripImageFile(file);
        const nextItem: AiAttachment = {
          id: `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          kind: "upload",
          src: compressed.dataUrl,
          intent: defaultIntent,
          label: compressed.label,
        };
        onChangeAttachments([...attachments.slice(-1), nextItem]);
      } catch (err) {
        setAttachError(err instanceof Error ? err.message : "Could not attach image.");
      } finally {
        setUploading(false);
      }
    },
    [attachments, defaultIntent, onChangeAttachments],
  );

  const handleAttachUrl = useCallback(() => {
    setAttachError(null);
    const check = validateImageReferenceSrc(urlDraft);
    if (!check.ok) {
      setAttachError(check.reason);
      return;
    }
    let shortLabel = "Image link";
    try {
      const u = new URL(check.normalized);
      shortLabel = u.hostname.replace(/^www\./, "");
    } catch {
      // keep default label
    }
    const nextItem: AiAttachment = {
      id: `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      kind: check.kind,
      src: check.normalized,
      intent: defaultIntent,
      label: shortLabel,
    };
    onChangeAttachments([...attachments.slice(-1), nextItem]);
    setUrlDraft("");
    setUrlBarOpen(false);
  }, [attachments, defaultIntent, onChangeAttachments, urlDraft]);

  const handleRemoveAttachment = (id: string) => {
    onChangeAttachments(attachments.filter((a) => a.id !== id));
  };

  const triggerSubmit = useCallback(() => {
    if (readOnly || isStreaming) return;
    const trimmed = value.trim();
    if (!trimmed && attachments.length === 0) return;
    voice.stopListening();
    setAttachError(null);
    const effectiveText =
      trimmed ||
      (defaultIntent === "swap_piece"
        ? "Swap this piece to match the attached reference photo with precise proportions and finishes."
        : "Design this room to match the attached reference image with exact room dimensions, surfaces, lighting, and furniture.");
    onSubmit(effectiveText, attachments);
  }, [attachments, defaultIntent, isStreaming, onSubmit, readOnly, value, voice]);

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      triggerSubmit();
    }
  };

  const canSend = !readOnly && !uploading && (value.trim().length > 0 || attachments.length > 0);
  const iconBtnSize = compact ? "min-h-[36px] min-w-[36px]" : "min-h-[42px] min-w-[42px]";

  return (
    <div className="space-y-2">
      {/* Hidden native image uploader */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Upload reference photo"
        onChange={(e) => void handleFileChange(e)}
      />

      {/* Attached Reference Image Preview Chips */}
      {attachments.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {attachments.map((att) => (
            <div
              key={att.id}
              className={`inline-flex max-w-full items-center gap-2 rounded-xl border py-1 pr-1.5 pl-1.5 text-[11px] ${glass.divider} ${
                isDark ? "bg-white/8 text-[var(--ivory-50)]" : "bg-white/90 text-[#2A0C16]"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={att.src}
                alt={att.label ?? "Attached reference"}
                className="h-8 w-8 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 leading-tight">
                <p className="max-w-[140px] truncate font-medium">
                  {att.label ?? (att.kind === "url" ? "Image URL" : "Reference photo")}
                </p>
                <p className={`text-[10px] ${glass.muted}`}>
                  {att.intent === "swap_piece" ? "Swap reference" : "Room style & size"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveAttachment(att.id)}
                aria-label="Remove attached reference image"
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors ${glass.inactivePill}`}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {/* Inline Paste Image URL Bar */}
      {urlBarOpen ? (
        <div
          className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 transition-colors focus-within:border-[#C89B54] ${glass.divider} ${
            isDark ? "bg-black/30" : "bg-white/90"
          }`}
        >
          <Link2 size={13} className={`shrink-0 ${glass.muted}`} aria-hidden="true" />
          <input
            ref={urlInputRef}
            type="url"
            value={urlDraft}
            onChange={(e) => {
              setUrlDraft(e.target.value);
              if (attachError) setAttachError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAttachUrl();
              } else if (e.key === "Escape") {
                e.stopPropagation();
                setUrlBarOpen(false);
              }
            }}
            placeholder="Paste https:// image URL…"
            aria-label="Paste reference image URL"
            className={`min-h-[32px] min-w-0 flex-1 bg-transparent text-xs focus:outline-none ${
              isDark
                ? "text-[var(--ivory-50)] placeholder:text-[var(--ivory-50)]/45"
                : "text-[#2A0C16] placeholder:text-[#2A0C16]/45"
            }`}
          />
          <button
            type="button"
            onClick={handleAttachUrl}
            disabled={!urlDraft.trim()}
            className="rounded-lg bg-[#4A0E1E] px-2.5 py-1 text-[11px] font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-40"
          >
            Attach
          </button>
          <button
            type="button"
            onClick={() => setUrlBarOpen(false)}
            aria-label="Close image URL input"
            className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${glass.inactivePill}`}
          >
            <X size={12} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Listening & Validation Messages */}
      {voice.listening ? (
        <p className={`flex items-center gap-1.5 px-1 text-[11px] ${glass.heading}`}>
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#9B1C2E]" aria-hidden="true" />
          <span>Listening ({voice.activeLang}) — review text, then send</span>
        </p>
      ) : null}

      {attachError || voice.error ? (
        <p role="alert" className="px-1 text-[11px] font-medium text-[#9B1C2E]">
          {attachError ?? voice.error}
        </p>
      ) : null}

      {/* Main Clean Outline-Free Composer Box */}
      <div
        className={`rounded-2xl border transition-colors focus-within:border-[#C89B54] ${glass.divider} ${
          isDark ? "bg-black/25" : "bg-white/85"
        }`}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChangeValue(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          disabled={readOnly}
          placeholder={readOnly ? "Read-only shared room" : placeholder}
          aria-label={ariaLabel}
          className={`w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-xs leading-relaxed focus:outline-none ${
            compact ? "max-h-[88px] min-h-[38px]" : "max-h-[124px] min-h-[44px]"
          } ${
            isDark
              ? "text-[var(--ivory-50)] placeholder:text-[var(--ivory-50)]/45"
              : "text-[#2A0C16] placeholder:text-[#2A0C16]/45"
          }`}
        />

        <div className="flex items-center justify-between gap-1 px-1.5 pb-1.5">
          {/* Left media & voice tools */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={readOnly || uploading}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach reference photo from device"
              title="Upload reference photo"
              className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${glass.inactivePill}`}
            >
              <ImagePlus size={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={readOnly}
              onClick={() => setUrlBarOpen((prev) => !prev)}
              aria-label="Paste reference image link"
              aria-expanded={urlBarOpen}
              title="Paste image URL"
              className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${
                urlBarOpen ? glass.activePill : glass.inactivePill
              }`}
            >
              <Link2 size={15} aria-hidden="true" />
            </button>

            {voice.supported ? (
              <button
                type="button"
                disabled={readOnly}
                onClick={voice.toggleListening}
                aria-label={voice.listening ? "Stop voice dictation" : "Speak with voice"}
                aria-pressed={voice.listening}
                title={voice.listening ? "Stop listening" : "Speak your request"}
                className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-xl transition-colors disabled:opacity-40 ${
                  voice.listening
                    ? "bg-[#4A0E1E] text-[#FAF9F6] ring-2 ring-[#C89B54]"
                    : glass.inactivePill
                }`}
              >
                {voice.listening ? (
                  <MicOff size={15} aria-hidden="true" />
                ) : (
                  <Mic size={15} aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>

          {/* Right Send / Stop action */}
          {isStreaming && onStop ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop response"
              className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-xl border border-[#C89B54]/60 bg-[#4A0E1E] text-[#FAF9F6] transition-colors hover:bg-[#5E1428]`}
            >
              <Square size={13} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSend}
              onClick={triggerSubmit}
              aria-label="Send request"
              className={`inline-flex ${iconBtnSize} shrink-0 items-center justify-center rounded-xl border border-[#C89B54]/60 bg-[#4A0E1E] text-[#FAF9F6] transition-colors hover:bg-[#5E1428] disabled:opacity-35`}
            >
              <Send size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
