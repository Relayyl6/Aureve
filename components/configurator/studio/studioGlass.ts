/**
 * Shared frosted glass surface tokens for the floating 3D Studio chrome.
 * Neutral warm-ivory glass in light mode (burgundy #2A0C16 / #5A0F24 text, gold hairlines,
 * never gold text on light surfaces per AGENTS.md §4 rule 5), and dark frosted burgundy glass
 * when appearance mode is "burgundy".
 */
export type StudioGlassClasses = {
  surface: string;
  surfaceStrong: string;
  interactive: string;
  activePill: string;
  inactivePill: string;
  divider: string;
  heading: string;
  muted: string;
  badge: string;
};

export function getStudioGlass(isDark: boolean): StudioGlassClasses {
  if (isDark) {
    return {
      surface:
        "backdrop-blur-xl bg-[rgb(28_6_13_/_0.76)] border border-[color-mix(in_srgb,var(--gold-400)_30%,transparent)] text-[var(--ivory-50)] shadow-[0_12px_34px_rgba(0,0,0,0.42)]",
      surfaceStrong:
        "backdrop-blur-xl bg-[rgb(28_6_13_/_0.88)] border border-[color-mix(in_srgb,var(--gold-400)_38%,transparent)] text-[var(--ivory-50)] shadow-[0_18px_48px_rgba(0,0,0,0.52)]",
      interactive:
        "backdrop-blur-xl bg-[rgb(28_6_13_/_0.76)] border border-[color-mix(in_srgb,var(--gold-400)_30%,transparent)] text-[var(--ivory-50)] shadow-[0_10px_30px_rgba(0,0,0,0.36)] hover:border-[color-mix(in_srgb,var(--gold-400)_55%,transparent)] hover:bg-[rgb(42_10_20_/_0.86)]",
      activePill:
        "bg-[var(--burgundy-700)] text-[var(--ivory-50)] border border-[color-mix(in_srgb,var(--gold-400)_60%,transparent)]",
      inactivePill:
        "text-[var(--ivory-50)]/80 hover:bg-[var(--ivory-50)]/10 hover:text-[var(--ivory-50)]",
      divider: "border-[color-mix(in_srgb,var(--gold-400)_22%,transparent)]",
      heading: "text-[var(--ivory-50)]",
      muted: "text-[var(--ivory-50)]/68",
      badge: "text-[var(--gold-300)]",
    };
  }

  return {
    surface:
      "backdrop-blur-xl bg-[rgb(255_252_247_/_0.78)] border border-[rgb(90_15_36_/_0.14)] text-[#2A0C16] shadow-[0_10px_30px_rgba(42,12,22,0.1)]",
    surfaceStrong:
      "backdrop-blur-xl bg-[rgb(255_252_247_/_0.9)] border border-[color-mix(in_srgb,var(--gold-400)_52%,transparent)] text-[#2A0C16] shadow-[0_18px_48px_rgba(42,12,22,0.16)]",
    interactive:
      "backdrop-blur-xl bg-[rgb(255_252_247_/_0.78)] border border-[rgb(90_15_36_/_0.14)] text-[#2A0C16] shadow-[0_10px_30px_rgba(42,12,22,0.1)] hover:border-[color-mix(in_srgb,var(--gold-700)_55%,transparent)] hover:bg-[rgb(255_252_247_/_0.92)]",
    activePill: "bg-[#4A0E1E] text-[var(--ivory-50)]",
    inactivePill: "text-[#2A0C16]/80 hover:bg-[#5A0F24]/8 hover:text-[#5A0F24]",
    divider: "border-[rgb(90_15_36_/_0.12)]",
    heading: "text-[#5A0F24]",
    muted: "text-[#2A0C16]/68",
    badge: "text-[#5A0F24]",
  };
}
