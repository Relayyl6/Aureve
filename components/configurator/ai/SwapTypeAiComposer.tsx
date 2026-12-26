"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import { AlertCircle, Check, RotateCcw, Sparkles, Undo2 } from "lucide-react";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import type { AiAttachment } from "@/lib/ai/schema";
import { buildSceneSummary, mapAiToolCallToAction } from "@/lib/ai/tool-mapper";
import { fetchVaultItemClient } from "@/lib/scene/vault-client";
import type { SceneDocument, SceneObject } from "@/lib/scene/schema";
import { runSpatialFitCheck } from "@/lib/scene/spatial";
import { getGlobalSceneStore } from "@/lib/scene/store";
import { StudioPromptComposer } from "./StudioPromptComposer";

function createTimeoutCombinedSignal(
  existing: AbortSignal | null | undefined,
  timeoutMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(new Error("Request timed out."));
  }, timeoutMs);
  const onParentAbort = () => controller.abort(existing?.reason);
  if (existing) {
    if (existing.aborted) {
      controller.abort(existing.reason);
    } else {
      existing.addEventListener("abort", onParentAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      existing?.removeEventListener("abort", onParentAbort);
    },
  };
}

export type SwapTypeAiComposerProps = {
  obj: SceneObject;
  isDark: boolean;
  readOnly?: boolean;
};

/**
 * Inline custom swap prompt panel embedded inside ContextInspector's "Swap Type" tab
 * (directly under silhouette cards and right above the Hide / Remove footer bar).
 * Accepts text, voice dictation, uploaded photos, or pasted image URLs to swap the
 * selected piece into a matching catalogue silhouette or bespoke 3D parametric piece.
 */
export function SwapTypeAiComposer({
  obj,
  isDark,
  readOnly = false,
}: SwapTypeAiComposerProps) {
  const glass = getStudioGlass(isDark);
  const store = getGlobalSceneStore();

  const [value, setValue] = useState("");
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const [notConfigured, setNotConfigured] = useState(false);
  const [appliedSummary, setAppliedSummary] = useState<string | null>(null);
  const [kept, setKept] = useState(false);

  const pendingAttachmentsRef = useRef<AiAttachment[]>([]);
  const lastSubmittedRef = useRef<{ text: string; attachments: AiAttachment[] } | null>(null);
  const preTurnDocRef = useRef<SceneDocument | null>(null);
  const preTurnBaselineDocRef = useRef<SceneDocument | null>(null);
  const targetObjIdRef = useRef(obj.id);
  targetObjIdRef.current = obj.id;

  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/ai/design",
        body: () => {
          const state = store.getState();
          const payload: Record<string, unknown> = {
            sceneSummary: buildSceneSummary(state.doc, targetObjIdRef.current),
            swapTargetObjectId: targetObjIdRef.current,
          };
          if (pendingAttachmentsRef.current.length > 0) {
            payload.attachments = pendingAttachmentsRef.current;
          }
          return payload;
        },
        fetch: async (url, init) => {
          const { signal, cleanup } = createTimeoutCombinedSignal(init?.signal, 45_000);
          try {
            const res = await window.fetch(url, { ...init, signal });
            if (res.status === 503) {
              setNotConfigured(true);
            }
            return res;
          } finally {
            cleanup();
          }
        },
      }),
    [store],
  );

  const { status, error, sendMessage, stop, regenerate, clearError, addToolOutput } = useChat({
    id: `swap-ai-${obj.id}`,
    transport,
    sendAutomaticallyWhen: ({ messages }) => {
      const last = messages[messages.length - 1];
      if (!last || last.role !== "assistant") return false;
      const lastStepStartIdx = last.parts.reduce(
        (idx, p, i) => (p.type === "step-start" ? i : idx),
        -1,
      );
      const stepParts = last.parts.slice(lastStepStartIdx + 1);
      const lastToolIdx = stepParts.reduce(
        (idx, p, i) => (isToolUIPart(p) && !p.providerExecuted ? i : idx),
        -1,
      );
      if (lastToolIdx === -1) return false;
      const hasTextAfterTools = stepParts
        .slice(lastToolIdx + 1)
        .some((p) => p.type === "text" && p.text.trim().length > 0);
      if (hasTextAfterTools) return false;
      return lastAssistantMessageIsCompleteWithToolCalls({ messages });
    },
    onError: (err) => {
      if (
        err.message.toLowerCase().includes("ai_not_configured") ||
        err.message.toLowerCase().includes("being configured") ||
        err.message.includes("503")
      ) {
        setNotConfigured(true);
      }
      const last = lastSubmittedRef.current;
      if (last) {
        setValue((prev) => (prev.trim().length > 0 ? prev : last.text));
        if (last.attachments.length > 0) {
          setAttachments((prev) => (prev.length > 0 ? prev : last.attachments));
        }
      }
    },
    onToolCall: ({ toolCall }) => {
      if (toolCall.dynamic) return;
      const toolName = toolCall.toolName;
      if (readOnly) {
        void addToolOutput({
          state: "output-error",
          tool: toolName,
          toolCallId: toolCall.toolCallId,
          errorText: "Room is read-only.",
        });
        return;
      }

      void (async () => {
        const inputObj =
          toolCall.input && typeof toolCall.input === "object"
            ? (toolCall.input as Record<string, unknown>)
            : null;
        const candidateId =
          typeof inputObj?.catalogId === "string"
            ? inputObj.catalogId
            : typeof inputObj?.newCatalogId === "string"
              ? inputObj.newCatalogId
              : null;
        const vaultItem =
          candidateId && candidateId.startsWith("vault_")
            ? await fetchVaultItemClient(candidateId)
            : null;

        const mapped = mapAiToolCallToAction(
          toolName,
          toolCall.input,
          store.getState().doc,
          vaultItem,
        );
        if (!mapped.ok) {
          void addToolOutput({
            state: "output-error",
            tool: toolName,
            toolCallId: toolCall.toolCallId,
            errorText: mapped.error,
          });
          return;
        }

        if (mapped.commands.length > 0) {
          if (!preTurnDocRef.current) {
            const curState = store.getState();
            preTurnDocRef.current = structuredClone(curState.doc);
            preTurnBaselineDocRef.current = structuredClone(curState.baselineDoc);
          }
          store.getState().dispatchBatch(mapped.commands);
          setAppliedSummary(mapped.summary);
          setKept(false);
        }

        void addToolOutput({
          tool: toolName,
          toolCallId: toolCall.toolCallId,
          output: { ok: true, applied: mapped.summary },
        });
      })();
    },
  });

  const isStreaming = status === "submitted" || status === "streaming";

  const handleSubmit = useCallback(
    async (text: string, currentAttachments: AiAttachment[]) => {
      if (isStreaming || readOnly) return;
      setNotConfigured(false);
      setAppliedSummary(null);
      setKept(false);
      clearError();
      pendingAttachmentsRef.current = currentAttachments;
      lastSubmittedRef.current = { text, attachments: currentAttachments };
      preTurnDocRef.current = null;
      preTurnBaselineDocRef.current = null;
      setValue("");
      setAttachments([]);
      try {
        await sendMessage({ text });
      } catch {
        setValue(text);
        setAttachments(currentAttachments);
      } finally {
        pendingAttachmentsRef.current = [];
      }
    },
    [clearError, isStreaming, readOnly, sendMessage],
  );

  const handleUndoSwap = () => {
    const snapshot = preTurnDocRef.current;
    if (!snapshot) return;
    const restored = structuredClone(snapshot);
    const restoredBaseline = preTurnBaselineDocRef.current
      ? structuredClone(preTurnBaselineDocRef.current)
      : undefined;
    store.setState((s) => ({
      doc: restored,
      baselineDoc: restoredBaseline ?? s.baselineDoc,
      compareMode: false,
      roomSnapshotsById: {
        ...s.roomSnapshotsById,
        [restored.room.id]: structuredClone(restored),
      },
      past: [
        ...s.past,
        { doc: structuredClone(s.doc), baselineDoc: structuredClone(s.baselineDoc) },
      ].slice(-50),
      future: [],
      fitWarnings: runSpatialFitCheck(restored),
      lastNotice: "Restored piece before AI swap",
      lastNoticeKind: "info",
    }));
    store.getState().persistToStorage();
    preTurnDocRef.current = null;
    preTurnBaselineDocRef.current = null;
    setAppliedSummary(null);
    setKept(false);
  };

  return (
    <div
      data-testid="swap-type-ai-composer"
      className={`mt-3 space-y-2 border-t pt-3 ${glass.divider}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className={`font-micro inline-flex items-center gap-1.5 text-[10px] ${glass.heading}`}>
          <Sparkles size={11} className="text-[#C89B54]" aria-hidden="true" />
          <span>Describe or upload a custom replacement</span>
        </p>
        {isStreaming ? (
          <span className={`text-[10px] ${glass.muted}`}>Designing…</span>
        ) : null}
      </div>

      {appliedSummary ? (
        <div
          className={`space-y-2 rounded-xl border p-2.5 text-[11px] ${
            isDark
              ? "border-[#C89B54]/45 bg-[#4A0E1E]/35 text-[var(--ivory-50)]"
              : "border-[#C89B54]/55 bg-[#FAF4E8] text-[#2A0C16]"
          }`}
        >
          <p className="font-medium leading-snug">{appliedSummary}</p>
          {!kept ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  preTurnDocRef.current = null;
                  preTurnBaselineDocRef.current = null;
                  setKept(true);
                }}
                className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-full bg-[#4A0E1E] px-3 text-[11px] font-medium text-[#FAF9F6] hover:bg-[#5E1428]"
              >
                <Check size={12} aria-hidden="true" />
                <span>Keep</span>
              </button>
              {preTurnDocRef.current ? (
                <button
                  type="button"
                  onClick={handleUndoSwap}
                  className={`inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-full border px-3 text-[11px] font-medium ${glass.divider} ${glass.inactivePill}`}
                >
                  <Undo2 size={12} aria-hidden="true" />
                  <span>Undo</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {notConfigured ? (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-xl border p-2.5 text-[11px] leading-snug ${
            isDark
              ? "border-[#C89B54]/40 bg-[#4A0E1E]/35 text-[var(--ivory-50)]"
              : "border-[#C89B54]/55 bg-[#FAF4E8] text-[#2A0C16]"
          }`}
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0 text-[#C89B54]" aria-hidden="true" />
          <span>
            Custom AI swap is temporarily unavailable while our studio service is being configured.
            You can choose from the silhouettes above or try again shortly.
          </span>
        </div>
      ) : error ? (
        <div
          role="alert"
          className={`space-y-1.5 rounded-xl border p-2.5 text-[11px] ${
            isDark
              ? "border-red-400/35 bg-red-950/35 text-[var(--ivory-50)]"
              : "border-[#9B1C2E]/25 bg-[#FEF2F2] text-[#4A0E1E]"
          }`}
        >
          <p className="leading-snug">
            {/api key|unavailable/i.test(error.message ?? "")
              ? "The Design Assistant is temporarily unavailable right now. Please try again shortly."
              : "Could not reach the assistant right now. Try again shortly."}
          </p>
          <button
            type="button"
            onClick={() => {
              clearError();
              void regenerate();
            }}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-[#4A0E1E] px-3 text-[10px] font-medium text-[#FAF9F6] hover:bg-[#5E1428]"
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : null}

      <StudioPromptComposer
        compact
        isDark={isDark}
        readOnly={readOnly}
        isStreaming={isStreaming}
        defaultIntent="swap_piece"
        placeholder={`Describe a custom ${obj.label.toLowerCase()} or attach a photo/link…`}
        ariaLabel={`Describe or upload custom replacement for ${obj.label}`}
        value={value}
        attachments={attachments}
        onChangeValue={setValue}
        onChangeAttachments={setAttachments}
        onSubmit={(text, atts) => void handleSubmit(text, atts)}
        onStop={stop}
      />
    </div>
  );
}
