import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export type AiProviderName = "google" | "openai" | "anthropic";

export type ResolvedAiModel = {
  provider: AiProviderName;
  modelId: string;
  model: LanguageModel;
};

const DEFAULT_MODELS: Record<AiProviderName, string> = {
  google: "gemini-3.5-flash-lite",
  openai: "gpt-4o-mini",
  anthropic: "claude-sonnet-4-5",
};

const GOOGLE_FALLBACK_ORDER = [
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
  "gemini-flash-latest",
  "gemini-3.1-flash-lite-preview",
] as const;

const unavailableUntil = new Map<string, number>();

export function markAiModelUnavailable(modelId: string, cooldownMs = 20 * 60 * 1000): void {
  unavailableUntil.set(modelId, Date.now() + cooldownMs);
}

function isModelAvailable(modelId: string): boolean {
  const until = unavailableUntil.get(modelId);
  if (!until) return true;
  if (Date.now() >= until) {
    unavailableUntil.delete(modelId);
    return true;
  }
  return false;
}

export function resolveFallbackAiModel(
  failedProvider: AiProviderName,
  failedModelId: string,
): ResolvedAiModel | null {
  if (failedProvider !== "google") return null;
  const apiKey = getGoogleApiKey();
  if (!apiKey) return null;
  const nextId = GOOGLE_FALLBACK_ORDER.find(
    (id) => id !== failedModelId && isModelAvailable(id),
  );
  if (!nextId) return null;
  const google = createGoogle({ apiKey });
  return { provider: "google", modelId: nextId, model: google(nextId) };
}

export function resolveAiModelChain(): ResolvedAiModel[] {
  const primary = resolveAiModel();
  if (!primary) return [];
  const all: ResolvedAiModel[] = [primary];
  if (primary.provider === "google") {
    const apiKey = getGoogleApiKey();
    if (apiKey) {
      const google = createGoogle({ apiKey });
      for (const fallbackId of GOOGLE_FALLBACK_ORDER) {
        if (fallbackId !== primary.modelId) {
          all.push({ provider: "google", modelId: fallbackId, model: google(fallbackId) });
        }
      }
    }
  }
  const ready = all.filter((c) => isModelAvailable(c.modelId));
  return ready.length > 0 ? ready : all;
}

function getNonEmptyEnv(name: string): string | null {
  const raw = process.env[name];
  if (!raw) return null;
  let value = raw.replace(/[\u200B-\u200D\uFEFF]/g, "").trim();
  // Strip accidental `VAR_NAME=` prefix if someone pasted a whole .env line into Vercel
  const prefix = `${name}=`;
  if (value.startsWith(prefix)) {
    value = value.slice(prefix.length).trim();
  }
  // Strip any repeated surrounding straight quotes, smart quotes, or backticks
  value = value.replace(/^["'`\u201C\u201D\u2018\u2019]+|["'`\u201C\u201D\u2018\u2019]+$/g, "").trim();
  return value.length > 0 ? value : null;
}

export function getAiKeyDiagnostics(): {
  provider: AiProviderName | "none";
  envVar: string | null;
  rawLength: number;
  cleanedLength: number;
  hadWrappingNoise: boolean;
  looksValidPrefix: boolean;
} {
  const gName =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY !== undefined &&
    process.env.GOOGLE_GENERATIVE_AI_API_KEY.trim().length > 0
      ? "GOOGLE_GENERATIVE_AI_API_KEY"
      : process.env.GEMINI_API_KEY !== undefined &&
          process.env.GEMINI_API_KEY.trim().length > 0
        ? "GEMINI_API_KEY"
        : null;
  if (gName) {
    const raw = process.env[gName] ?? "";
    const cleaned = getNonEmptyEnv(gName) ?? "";
    return {
      provider: "google",
      envVar: gName,
      rawLength: raw.length,
      cleanedLength: cleaned.length,
      hadWrappingNoise: raw !== cleaned,
      looksValidPrefix: cleaned.startsWith("AIza") || cleaned.startsWith("AQ."),
    };
  }
  if (getNonEmptyEnv("OPENAI_API_KEY")) {
    const raw = process.env.OPENAI_API_KEY ?? "";
    const cleaned = getNonEmptyEnv("OPENAI_API_KEY") ?? "";
    return {
      provider: "openai",
      envVar: "OPENAI_API_KEY",
      rawLength: raw.length,
      cleanedLength: cleaned.length,
      hadWrappingNoise: raw !== cleaned,
      looksValidPrefix: cleaned.startsWith("sk-"),
    };
  }
  if (getNonEmptyEnv("ANTHROPIC_API_KEY")) {
    const raw = process.env.ANTHROPIC_API_KEY ?? "";
    const cleaned = getNonEmptyEnv("ANTHROPIC_API_KEY") ?? "";
    return {
      provider: "anthropic",
      envVar: "ANTHROPIC_API_KEY",
      rawLength: raw.length,
      cleanedLength: cleaned.length,
      hadWrappingNoise: raw !== cleaned,
      looksValidPrefix: cleaned.startsWith("sk-ant-"),
    };
  }
  return {
    provider: "none",
    envVar: null,
    rawLength: 0,
    cleanedLength: 0,
    hadWrappingNoise: false,
    looksValidPrefix: false,
  };
}

function getGoogleApiKey(): string | null {
  return getNonEmptyEnv("GOOGLE_GENERATIVE_AI_API_KEY") ?? getNonEmptyEnv("GEMINI_API_KEY");
}

function parseProviderName(raw: string | null): AiProviderName | null {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === "google" || lower === "gemini") return "google";
  if (lower === "openai") return "openai";
  if (lower === "anthropic" || lower === "claude") return "anthropic";
  return null;
}

function buildModelForProvider(
  provider: AiProviderName,
  modelOverride: string | null,
): ResolvedAiModel | null {
  const modelId = modelOverride || DEFAULT_MODELS[provider];

  if (provider === "google") {
    const apiKey = getGoogleApiKey();
    if (!apiKey) return null;
    const google = createGoogle({ apiKey });
    return { provider, modelId, model: google(modelId) };
  }

  if (provider === "openai") {
    const apiKey = getNonEmptyEnv("OPENAI_API_KEY");
    if (!apiKey) return null;
    const openai = createOpenAI({ apiKey });
    return { provider, modelId, model: openai(modelId) };
  }

  const apiKey = getNonEmptyEnv("ANTHROPIC_API_KEY");
  if (!apiKey) return null;
  const anthropic = createAnthropic({ apiKey });
  return { provider, modelId, model: anthropic(modelId) };
}

/**
 * Resolves the active server-side language model from environment variables.
 * Uses AI_PROVIDER if specified, otherwise selects the first configured key
 * across Google, OpenAI, and Anthropic. Returns null when no key is configured.
 */
export function resolveAiModel(): ResolvedAiModel | null {
  const modelOverride = getNonEmptyEnv("AI_MODEL");
  const explicitProvider = parseProviderName(getNonEmptyEnv("AI_PROVIDER"));

  if (explicitProvider) {
    return buildModelForProvider(explicitProvider, modelOverride);
  }

  for (const candidate of ["google", "openai", "anthropic"] as const) {
    const resolved = buildModelForProvider(candidate, modelOverride);
    if (resolved) return resolved;
  }

  return null;
}

export function isAiConfigured(): boolean {
  return resolveAiModel() !== null;
}
