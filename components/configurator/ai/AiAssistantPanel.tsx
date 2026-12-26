"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  getToolName,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIMessage,
} from "ai";
import {
  AlertCircle,
  Check,
  RotateCcw,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import { getStudioGlass } from "@/components/configurator/studio/studioGlass";
import type { AiAttachment } from "@/lib/ai/schema";
import {
  buildSceneSummary,
  mapAiToolCallToAction,
  type MappedAiAction,
} from "@/lib/ai/tool-mapper";
import { fetchVaultItemClient } from "@/lib/scene/vault-client";
import type { SceneCommand } from "@/lib/scene/commands";
import type { SceneDocument } from "@/lib/scene/schema";
import { runSpatialFitCheck } from "@/lib/scene/spatial";
import type { SceneStoreApi } from "@/lib/scene/store";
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

export type AiAssistantPanelProps = {
  open: boolean;
  doc: SceneDocument;
  store: SceneStoreApi;
  isDark: boolean;
  readOnly?: boolean;
  onClose: () => void;
};

type PlanStatus = "applied" | "kept" | "undone";

type TurnPlanCard = {
  id: string;
  steps: string[];
  status: PlanStatus;
  undoCount: number;
  preTurnDoc: SceneDocument | null;
  preTurnBaselineDoc: SceneDocument | null;
};

function getSuggestionsForRoom(roomKind: string): string[] {
  switch (roomKind) {
    case "bedroom":
      return [
        "Make this bedroom feel like a calm Japandi retreat",
        "Set room to 5.20 × 4.40 × 3.00 m with warm plaster walls",
        "Add a warm reading corner by the window",
        "Restyle the bed in deep forest green velvet",
        "Switch to soft evening lighting",
      ];
    case "kitchen":
      return [
        "Warm up the kitchen with oak and brass finishes",
        "Set kitchen to 4.50 × 3.60 × 2.95 m with travertine floor",
        "Add a sculptural pendant over the island",
        "Switch lighting to golden afternoon sun",
      ];
    case "dining":
      return [
        "Swap the chandelier for a linear brass fixture",
        "Set dining room to 5.60 × 4.20 × 3.10 m in Oak & Heritage",
        "Switch to warm evening dinner lighting",
        "Add a statement indoor plant in the back corner",
      ];
    default:
      return [
        "Make this room feel like a calm Japandi retreat",
        "Resize room to 6.20 × 4.60 × 3.10 m with fluted oak feature wall",
        "Add a reading corner by the window",
        "Swap the sofa for something in green velvet",
        "Switch to warmer evening lighting",
      ];
  }
}

function isNotConfiguredError(error: Error | undefined): boolean {
  if (!error) return false;
  const msg = error.message.toLowerCase();
  return (
    msg.includes("ai_not_configured") ||
    msg.includes("being configured") ||
    msg.includes("503")
  );
}

function shouldAutoContinueAfterTools({ messages }: { messages: UIMessage[] }): boolean {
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
}

export function AiAssistantPanel({
  open,
  doc,
  store,
  isDark,
  readOnly = false,
  onClose,
}: AiAssistantPanelProps) {
  const glass = getStudioGlass(isDark);

  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<AiAttachment[]>([]);
  const [sentAttachmentsByIndex, setSentAttachmentsByIndex] = useState<
    Record<number, AiAttachment[]>
  >({});
  const [notConfigured, setNotConfigured] = useState(false);
  const [memoryEntries, setMemoryEntries] = useState<
    Array<{ id: string; roomName?: string | null; role: string; summary: string; actions?: string[] }>
  >([]);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [clearingMemory, setClearingMemory] = useState(false);

  const loadAiMemory = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/memory?limit=30", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        entries?: Array<{ id: string; roomName?: string | null; role: string; summary: string; actions?: string[] }>;
      };
      if (Array.isArray(data.entries)) setMemoryEntries(data.entries);
    } catch {
      // Non-fatal: AI panel works seamlessly even when offline
    }
  }, []);

  useEffect(() => {
    if (open) void loadAiMemory();
  }, [open, loadAiMemory]);

  const handleClearMemory = useCallback(async () => {
    if (clearingMemory) return;
    setClearingMemory(true);
    try {
      const res = await fetch("/api/ai/memory", { method: "DELETE" });
      if (res.ok) {
        setMemoryEntries([]);
        setMemoryOpen(false);
      }
    } finally {
      setClearingMemory(false);
    }
  }, [clearingMemory]);
  const [plansByMessageId, setPlansByMessageId] = useState<Record<string, TurnPlanCard>>({});
  const [pendingPlan, setPendingPlan] = useState<{
    steps: string[];
    actions: Array<Extract<MappedAiAction, { ok: true }>>;
  } | null>(null);

  const pendingAttachmentsRef = useRef<AiAttachment[]>([]);
  const lastSubmittedRef = useRef<{
    text: string;
    attachments: AiAttachment[];
    msgIndex: number;
  } | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  // Batch collector for tool calls arriving within the same assistant turn
  const activeTurnBatchRef = useRef<{
    steps: string[];
    actions: Array<Extract<MappedAiAction, { ok: true }>>;
    preTurnDoc: SceneDocument | null;
    preTurnBaselineDoc: SceneDocument | null;
    flushTimer: ReturnType<typeof setTimeout> | null;
  }>({ steps: [], actions: [], preTurnDoc: null, preTurnBaselineDoc: null, flushTimer: null });

  const transport = useMemo(
    () =>
      new DefaultChatTransport<UIMessage>({
        api: "/api/ai/design",
        body: () => {
          const state = store.getState();
          const payload: Record<string, unknown> = {
            sceneSummary: buildSceneSummary(state.doc, state.selectedObjectId),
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

  const applyActionsAtomically = useCallback(
    (actions: Array<Extract<MappedAiAction, { ok: true }>>): number => {
      if (readOnly || actions.length === 0) return 0;
      const state = store.getState();
      const commands: SceneCommand[] = [];
      const storeActions: Array<{ type: "apply_theme" | "set_viewpoint"; value: string }> = [];

      for (const action of actions) {
        if (action.commands.length > 0) commands.push(...action.commands);
        if (action.storeAction) storeActions.push(action.storeAction);
      }

      let undoSteps = 0;
      for (const sa of storeActions) {
        if (sa.type === "apply_theme") {
          state.applyTheme(sa.value);
          undoSteps += 1;
        } else if (sa.type === "set_viewpoint") {
          state.setViewpoint(sa.value);
        }
      }
      if (commands.length > 0) {
        store.getState().dispatchBatch(commands);
        undoSteps += 1;
      }
      return undoSteps;
    },
    [readOnly, store],
  );

  const {
    messages,
    status,
    error,
    sendMessage,
    stop,
    regenerate,
    clearError,
    addToolOutput,
  } = useChat({
    transport,
    sendAutomaticallyWhen: shouldAutoContinueAfterTools,
    onError: (err) => {
      if (isNotConfiguredError(err)) {
        setNotConfigured(true);
      }
      const last = lastSubmittedRef.current;
      if (last) {
        setInput((prev) => (prev.trim().length > 0 ? prev : last.text));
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
          errorText: "This shared room is read-only and cannot be edited.",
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

        const batch = activeTurnBatchRef.current;
        if (!batch.preTurnDoc) {
          const curState = store.getState();
          batch.preTurnDoc = structuredClone(curState.doc);
          batch.preTurnBaselineDoc = structuredClone(curState.baselineDoc);
        }
        batch.steps.push(mapped.summary);
        batch.actions.push(mapped);
        setPendingPlan({ steps: [...batch.steps], actions: [...batch.actions] });

        if (batch.flushTimer) clearTimeout(batch.flushTimer);
        batch.flushTimer = setTimeout(() => {
          const toRun = [...batch.actions];
          const steps = [...batch.steps];
          const preTurnDoc = batch.preTurnDoc;
          const preTurnBaselineDoc = batch.preTurnBaselineDoc;
          batch.actions = [];
          batch.steps = [];
          batch.preTurnDoc = null;
          batch.preTurnBaselineDoc = null;
          batch.flushTimer = null;

          const undoCount = applyActionsAtomically(toRun);
          setPendingPlan(null);
          if (undoCount <= 0) {
            return;
          }
          const planId = `plan_${Date.now().toString(36)}`;
          setPlansByMessageId((prev) => ({
            ...prev,
            [planId]: {
              id: planId,
              steps,
              status: "applied",
              undoCount,
              preTurnDoc,
              preTurnBaselineDoc,
            },
          }));
          // Persist applied AI actions to SQLite so memory survives closed panels, reloads & other rooms
          const curDoc = store.getState().doc;
          void fetch("/api/ai/memory", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              designId: curDoc.id,
              roomName: curDoc.room.name,
              themeName: curDoc.themeId,
              role: "action",
              summary: steps.join(" · ").slice(0, 460),
              actions: steps.slice(0, 16),
            }),
          })
            .then(() => loadAiMemory())
            .catch(() => {});
        }, 45);

        void addToolOutput({
          tool: toolName,
          toolCallId: toolCall.toolCallId,
          output: { ok: true, planned: mapped.summary },
        });
      })();
    },
  });

  const isStreaming = status === "submitted" || status === "streaming";
  const showNotConfigured = notConfigured || isNotConfiguredError(error);
  const suggestions = useMemo(
    () => getSuggestionsForRoom(doc.room.kind),
    [doc.room.kind],
  );

  // Keep latest message scrolled in view
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, status, plansByMessageId, pendingPlan]);

  // Escape closes panel
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, open]);

  // Clear pending flush timer on unmount
  useEffect(() => {
    const batch = activeTurnBatchRef.current;
    return () => {
      if (batch.flushTimer) clearTimeout(batch.flushTimer);
    };
  }, []);

  const handleSubmit = useCallback(
    async (text: string, currentAttachments: AiAttachment[]) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;
      setNotConfigured(false);
      clearError();

      const nextUserMsgIdx = messages.length;
      if (currentAttachments.length > 0) {
        setSentAttachmentsByIndex((prev) => ({
          ...prev,
          [nextUserMsgIdx]: currentAttachments,
        }));
      }

      pendingAttachmentsRef.current = currentAttachments;
      lastSubmittedRef.current = {
        text: trimmed,
        attachments: currentAttachments,
        msgIndex: nextUserMsgIdx,
      };
      setInput("");
      setAttachments([]);
      try {
        await sendMessage({ text: trimmed });
      } catch (err) {
        if (err instanceof Error && isNotConfiguredError(err)) {
          setNotConfigured(true);
        }
        // Preserve prompt and attached images so the user never loses work
        setInput(trimmed);
        setAttachments(currentAttachments);
        if (currentAttachments.length > 0) {
          setSentAttachmentsByIndex((prev) => {
            const next = { ...prev };
            delete next[nextUserMsgIdx];
            return next;
          });
        }
      } finally {
        pendingAttachmentsRef.current = [];
      }
    },
    [clearError, isStreaming, messages.length, sendMessage],
  );

  const handleKeepPlan = (planId: string) => {
    setPlansByMessageId((prev) => {
      const target = prev[planId];
      if (!target) return prev;
      return { ...prev, [planId]: { ...target, status: "kept" } };
    });
  };

  const handleUndoPlan = (planId: string) => {
    const plan = plansByMessageId[planId];
    if (!plan || plan.status === "undone" || !plan.preTurnDoc) return;
    const restored = structuredClone(plan.preTurnDoc);
    const restoredBaseline = plan.preTurnBaselineDoc
      ? structuredClone(plan.preTurnBaselineDoc)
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
      lastNotice: "Restored room before AI update",
      lastNoticeKind: "info",
    }));
    store.getState().persistToStorage();
    setPlansByMessageId((prev) => ({
      ...prev,
      [planId]: { ...plan, status: "undone" },
    }));
  };

  if (!open) return null;

  const planCards = Object.values(plansByMessageId);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="false"
      aria-label="Auréve AI Design Assistant"
      data-surface={isDark ? "dark" : "light"}
      data-glass-tone={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      className={`glass-surface-strong pointer-events-auto fixed inset-x-2 bottom-2 z-50 flex h-[78dvh] max-h-[78dvh] flex-col overflow-hidden rounded-3xl shadow-2xl md:inset-x-auto md:top-[calc(var(--studio-top,72px)+64px)] md:right-6 md:bottom-6 md:h-auto md:max-h-[calc(100dvh-var(--studio-top,72px)-88px)] md:w-[420px] ${
        isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
      }`}
    >
      {/* Mobile drag cue */}
      <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
        <span
          className={`h-1 w-10 rounded-full ${
            isDark ? "bg-[var(--ivory-50)]/28" : "bg-[#4A0E1E]/22"
          }`}
        />
      </div>

      {/* Header */}
      <div
        className={`flex shrink-0 items-center justify-between gap-3 border-b px-4 pt-2 pb-3 md:px-5 md:pt-4 md:pb-3.5 ${glass.divider}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C89B54]/60 bg-[#4A0E1E] text-[#FAF9F6]">
            <Sparkles size={16} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className={`font-display truncate text-xl leading-tight ${glass.heading}`}>
              Auréve Design Assistant
            </h2>
            <p className={`truncate text-[11px] ${glass.muted}`}>
              {doc.room.name} · {doc.room.dimsM.widthM.toFixed(2)} × {doc.room.dimsM.depthM.toFixed(2)} m · Photo, voice or text
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close AI Design Assistant"
          className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Conversation & Plan Stream */}
      <div
        data-lenis-prevent
        onWheel={(e) => e.stopPropagation()}
        aria-live="polite"
        aria-relevant="additions text"
        className="no-scrollbar min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-4 py-4 md:px-5"
      >
        {/* Empty State + Room-Aware Suggestions */}
        {messages.length === 0 ? (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 text-xs leading-relaxed ${glass.divider} ${
                isDark ? "bg-white/5" : "bg-white/65"
              }`}
            >
              <p className={`font-medium ${glass.heading}`}>
                Tell me what to design in your {doc.room.name.toLowerCase()} — or attach a reference photo.
              </p>
              <p className={`mt-1 ${glass.muted}`}>
                Upload a photo or paste an image link to match exact room dimensions, wall finishes,
                lighting, and bespoke 3D furniture — or speak in Nigerian English.
              </p>
            </div>

            {memoryEntries.length > 0 ? (
              <div
                className={`rounded-2xl border p-3 text-xs ${glass.divider} ${
                  isDark ? "bg-white/4" : "bg-white/55"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setMemoryOpen((p) => !p)}
                    className={`flex cursor-pointer items-center gap-1.5 font-medium ${glass.heading}`}
                  >
                    <Sparkles size={12} aria-hidden="true" className="text-[var(--gold-400)]" />
                    <span>Saved SQLite Memory ({memoryEntries.length})</span>
                    <span className={`text-[10px] ${glass.muted}`}>{memoryOpen ? "Hide" : "View"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={clearingMemory}
                    onClick={() => void handleClearMemory()}
                    className={`cursor-pointer text-[10.5px] underline underline-offset-2 disabled:opacity-50 ${glass.muted}`}
                  >
                    {clearingMemory ? "Clearing…" : "Clear"}
                  </button>
                </div>
                {memoryOpen ? (
                  <ul className={`mt-2 max-h-40 space-y-1.5 overflow-y-auto pr-1 text-[11px] ${glass.muted}`}>
                    {memoryEntries.slice(0, 10).map((m) => (
                      <li key={m.id} className="leading-snug">
                        <strong className={`font-medium ${glass.heading}`}>
                          {m.roomName || "Studio"}:
                        </strong>{" "}
                        {m.summary}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className={`mt-1 text-[11px] ${glass.muted}`}>
                    I remember your prior changes and preferences across sessions &amp; rooms.
                  </p>
                )}
              </div>
            ) : null}

            <div className="space-y-2">
              <p className={`font-micro text-[10px] ${glass.muted}`}>Try asking</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => void handleSubmit(prompt, attachments)}
                    className={`min-h-[40px] rounded-2xl border px-3.5 py-2 text-left text-xs leading-snug transition-colors disabled:opacity-50 ${glass.divider} ${glass.inactivePill}`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* Chat Messages */}
        {messages.map((msg, msgIdx) => {
          const isUser = msg.role === "user";
          const textParts = msg.parts
            .filter((part): part is Extract<typeof part, { type: "text" }> => part.type === "text")
            .map((part) => part.text)
            .join("")
            .trim();

          const toolParts = msg.parts.filter((part) => isToolUIPart(part));
          const msgAttachments = isUser ? sentAttachmentsByIndex[msgIdx] ?? [] : [];

          if (!textParts && toolParts.length === 0 && msgAttachments.length === 0) return null;

          return (
            <div
              key={msg.id}
              className={`flex flex-col gap-1.5 ${isUser ? "items-end" : "items-start"}`}
            >
              {msgAttachments.length > 0 ? (
                <div className="flex flex-wrap justify-end gap-1.5">
                  {msgAttachments.map((att) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={att.id}
                      src={att.src}
                      alt={att.label ?? "Reference image"}
                      className="h-20 w-28 rounded-xl border border-[#C89B54]/45 object-cover shadow-xs"
                    />
                  ))}
                </div>
              ) : null}

              {textParts ? (
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? "rounded-br-md border border-[#C89B54]/45 bg-[#4A0E1E] text-[#FAF9F6]"
                      : isDark
                        ? "rounded-bl-md border border-white/12 bg-white/8 text-[var(--ivory-50)]"
                        : "rounded-bl-md border border-[#4A0E1E]/12 bg-white/85 text-[#2A0C16]"
                  }`}
                >
                  {textParts}
                </div>
              ) : null}

              {!isUser && toolParts.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {toolParts.map((part, idx) => {
                    const name = getToolName(part);
                    if (name === "search_catalog") {
                      return (
                        <span
                          key={`${msg.id}-tool-${idx}`}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] ${glass.divider} ${glass.muted}`}
                        >
                          <Sparkles size={10} aria-hidden="true" />
                          <span>Checked Auréve catalogue</span>
                        </span>
                      );
                    }
                    return null;
                  })}
                </div>
              ) : null}
            </div>
          );
        })}

        {/* Pending Plan Being Assembled */}
        {pendingPlan && pendingPlan.steps.length > 0 ? (
          <div
            className={`rounded-2xl border p-3.5 text-xs ${
              isDark
                ? "border-[#C89B54]/45 bg-[#4A0E1E]/45"
                : "border-[#C89B54]/60 bg-[#FAF4E8]"
            }`}
          >
            <p className={`font-micro text-[10px] ${glass.heading}`}>Applying room plan…</p>
            <ul className="mt-1.5 space-y-1">
              {pendingPlan.steps.map((step, idx) => (
                <li key={idx} className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#C89B54]" aria-hidden="true" />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Applied Room Plan Cards with Keep / Undo */}
        {planCards.map((plan) => (
          <div
            key={plan.id}
            className={`rounded-2xl border p-3.5 text-xs ${
              plan.status === "undone"
                ? `${glass.divider} opacity-65`
                : isDark
                  ? "border-[#C89B54]/45 bg-[#4A0E1E]/35"
                  : "border-[#C89B54]/55 bg-[#FAF4E8]/90"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`font-micro text-[10px] ${glass.heading}`}>
                {plan.status === "kept"
                  ? "Changes kept"
                  : plan.status === "undone"
                    ? "Changes undone"
                    : "Room updated · Preview live"}
              </p>
              <span className={`text-[10px] tabular-nums ${glass.muted}`}>
                {plan.steps.length} {plan.steps.length === 1 ? "step" : "steps"}
              </span>
            </div>

            <ul className="mt-2 space-y-1">
              {plan.steps.map((step, idx) => (
                <li
                  key={idx}
                  className={`flex items-start gap-2 leading-snug ${
                    plan.status === "undone" ? "line-through opacity-75" : ""
                  }`}
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#C89B54]"
                    aria-hidden="true"
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            {plan.status === "applied" ? (
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleKeepPlan(plan.id)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#4A0E1E] px-3.5 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#5E1428]"
                >
                  <Check size={14} aria-hidden="true" />
                  <span>Keep</span>
                </button>
                {plan.preTurnDoc && plan.undoCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => handleUndoPlan(plan.id)}
                    className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors ${glass.divider} ${glass.inactivePill}`}
                  >
                    <Undo2 size={14} aria-hidden="true" />
                    <span>Undo</span>
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        ))}

        {/* Streaming Indicator */}
        {isStreaming ? (
          <div className={`flex items-center gap-2 text-xs ${glass.muted}`}>
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#C89B54]" aria-hidden="true" />
            <span>Styling your room…</span>
          </div>
        ) : null}

        {/* Honest 503 Not-Configured Notice (never fakes a reply) */}
        {showNotConfigured ? (
          <div
            role="status"
            className={`space-y-2 rounded-2xl border p-4 text-xs leading-relaxed ${
              isDark
                ? "border-[#C89B54]/45 bg-[#4A0E1E]/40 text-[var(--ivory-50)]"
                : "border-[#C89B54]/60 bg-[#FAF4E8] text-[#2A0C16]"
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-[#C89B54]" aria-hidden="true" />
              <div className="space-y-1">
                <p className={`font-medium ${glass.heading}`}>
                  Design Assistant is temporarily unavailable
                </p>
                <p className={glass.muted}>
                  Our studio assistant is currently offline while service settings are being
                  completed. You can keep designing manually or try again shortly.
                </p>
              </div>
            </div>
          </div>
        ) : error ? (
          <div
            role="alert"
            className={`space-y-2 rounded-2xl border p-3.5 text-xs ${
              isDark
                ? "border-red-400/35 bg-red-950/35 text-[var(--ivory-50)]"
                : "border-[#9B1C2E]/25 bg-[#FEF2F2] text-[#4A0E1E]"
            }`}
          >
            <p className="leading-snug">
              {/api key|unavailable/i.test(error.message ?? "")
                ? "The Design Assistant is temporarily unavailable right now. Please try again shortly."
                : "Could not reach the assistant right now. Check your connection and try again."}
            </p>
            <button
              type="button"
              onClick={() => {
                clearError();
                void regenerate();
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#4A0E1E] px-3.5 text-[11px] font-medium text-[#FAF9F6] hover:bg-[#5E1428]"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        ) : null}

        <div ref={scrollEndRef} />
      </div>

      {/* Outline-Free Multimodal Composer (Text + Photo Upload + Image URL + Voice Mic + Send/Stop) */}
      <div className={`shrink-0 border-t p-3 md:p-4 ${glass.divider}`}>
        <StudioPromptComposer
          isDark={isDark}
          readOnly={readOnly}
          isStreaming={isStreaming}
          autoFocus={open}
          defaultIntent="room_style"
          placeholder="Describe a change or attach a room photo / image URL…"
          ariaLabel="Message Auréve Design Assistant"
          value={input}
          attachments={attachments}
          onChangeValue={setInput}
          onChangeAttachments={setAttachments}
          onSubmit={(text, atts) => void handleSubmit(text, atts)}
          onStop={stop}
        />
      </div>
    </div>
  );
}
