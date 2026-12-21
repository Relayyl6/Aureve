"use client";

import { ArchFrame } from "@/components/brand/ArchFrame";
import type { ThemePack } from "@/lib/configurator/schema";

const LIFESTYLE_INTERESTS = [
  { id: "lifestyle-music", label: "Music" },
  { id: "lifestyle-travel", label: "Travel" },
  { id: "lifestyle-film", label: "Film" },
  { id: "lifestyle-art", label: "Art" },
] as const;

type ThemePickerProps = {
  themes: ThemePack[];
  selectedThemeId: string;
  lifestyleText?: string;
  onSelectTheme: (themeId: string) => void;
  onLifestyleTextChange?: (text: string) => void;
};

/**
 * Phase 1 Theme Picker with the four core choices, Personalised Lifestyle interests,
 * and "Describe your own" (<= 280 chars) per DESIGN.md §6.4 & THEMES.md §3.3.
 * Reduced-motion behaviour: static border/surface highlight without scale/motion.
 */
export function ThemePicker({
  themes,
  selectedThemeId,
  lifestyleText = "",
  onSelectTheme,
  onLifestyleTextChange,
}: ThemePickerProps) {
  const isLifestyle = selectedThemeId.startsWith("lifestyle-");
  const primaryCards = [
    themes.find((t) => t.id === "japandi"),
    themes.find((t) => t.id === "contemporary-luxury"),
    {
      id: "lifestyle-music",
      name: "Personalised Lifestyle",
      tagline: "Music, Travel, Film, or Art — tailored to your taste.",
      accentHex: themes.find((t) => t.id === selectedThemeId)?.accentHex ?? "#9A6A12",
      washHex: themes.find((t) => t.id === selectedThemeId)?.washHex ?? "#F2EAD9",
    },
    themes.find((t) => t.id === "neutral"),
  ].filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div className="space-y-6">
      <div
        role="radiogroup"
        aria-label="Room themes"
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        {primaryCards.map((theme) => {
          const selected =
            theme.id === "lifestyle-music" ? isLifestyle : selectedThemeId === theme.id;

          return (
            <button
              key={theme.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onSelectTheme(theme.id)}
              className={`flex flex-col items-stretch rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-[var(--gold-700)] bg-[var(--ivory-100)]"
                  : "border-[rgb(74_14_30_/_0.16)] bg-[var(--white)] hover:border-[var(--burgundy-800)]"
              }`}
            >
              <ArchFrame surface="light" className="mb-4 aspect-[4/5] w-full">
                <div
                  className="flex h-full w-full items-center justify-center p-6"
                  style={{ backgroundColor: theme.washHex }}
                >
                  <span
                    className="h-6 w-6 rounded-full border border-white/60"
                    style={{ backgroundColor: theme.accentHex }}
                    aria-hidden="true"
                  />
                </div>
              </ArchFrame>
              <span className="font-display text-2xl text-[var(--burgundy-800)]">
                {theme.name}
              </span>
              <span className="mt-1 text-sm text-[var(--ink-muted)]">{theme.tagline}</span>
            </button>
          );
        })}
      </div>

      {isLifestyle ? (
        <div className="space-y-4 rounded-xl border border-[rgb(74_14_30_/_0.18)] bg-[var(--white)] p-5">
          <div>
            <p className="font-micro text-[var(--ink-muted)]">Choose an interest</p>
            <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Lifestyle interests">
              {LIFESTYLE_INTERESTS.map((interest) => {
                const active = selectedThemeId === interest.id;
                return (
                  <button
                    key={interest.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onSelectTheme(interest.id)}
                    className={`min-h-[44px] rounded-full border px-5 text-sm transition-colors ${
                      active
                        ? "border-[var(--burgundy-800)] bg-[var(--burgundy-800)] text-[var(--ivory-50)]"
                        : "border-[rgb(74_14_30_/_0.2)] text-[var(--ink)] hover:border-[var(--burgundy-800)]"
                    }`}
                  >
                    {interest.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1 text-sm">
            <span className="text-[var(--ink-muted)]">
              Describe your own (shared with our studio team, optional)
            </span>
            <input
              type="text"
              maxLength={280}
              value={lifestyleText}
              onChange={(e) => onLifestyleTextChange?.(e.target.value)}
              placeholder="Warm jazz evenings, travertine textures, framed photography…"
              className="w-full border-b border-[rgb(74_14_30_/_0.25)] bg-transparent py-2 text-base focus:border-[var(--gold-700)] focus:outline-none"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
