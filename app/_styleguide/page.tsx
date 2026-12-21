import { notFound } from "next/navigation";
import { ArchFrame } from "@/components/brand/ArchFrame";
import { Wordmark } from "@/components/brand/Wordmark";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { GoldRule } from "@/components/ui/GoldRule";
import { PillButton } from "@/components/ui/PillButton";
import { Swatch } from "@/components/ui/Swatch";
import { colors, contrastRatio, themeAccents } from "@/lib/design-tokens";

/**
 * Dev-only token & contrast verification page (ROADMAP.md P0 exit gate).
 */
export default function StyleguidePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const contrastChecks = [
    { label: "Ink on Ivory-50", fg: colors.ink, bg: colors.ivory50, target: "≥ 4.5 (Body)" },
    {
      label: "Burgundy-800 on Ivory-50",
      fg: colors.burgundy800,
      bg: colors.ivory50,
      target: "≥ 4.5 (Headlines)",
    },
    {
      label: "Gold-300 on Burgundy-800",
      fg: colors.gold300,
      bg: colors.burgundy800,
      target: "≥ 4.5 (Small text on dark)",
    },
    {
      label: "Gold-400 on Burgundy-800",
      fg: colors.gold400,
      bg: colors.burgundy800,
      target: "≥ 4.5 (Large gold on dark)",
    },
    {
      label: "Gold-700 on Ivory-50",
      fg: colors.gold700,
      bg: colors.ivory50,
      target: "≥ 4.5 (Only gold text on light)",
    },
    {
      label: "Gold-400 on Ivory-50 (Ornament only)",
      fg: colors.gold400,
      bg: colors.ivory50,
      target: "< 3.0 (Banned for text)",
    },
    {
      label: "Purple-700 on White",
      fg: colors.purple700,
      bg: colors.white,
      target: "≥ 4.5 (Accents ≤ 10%)",
    },
  ];

  return (
    <main id="main-content" className="min-h-dvh bg-[var(--ivory-50)] px-6 py-14">
      <div className="mx-auto max-w-[1120px] space-y-14">
        <header className="space-y-4">
          <Eyebrow>Dev Only · P0 Foundation Styleguide</Eyebrow>
          <Wordmark surface="light" />
          <h1 className="font-display text-[var(--fs-h1)] text-[var(--burgundy-800)]">
            Design Tokens &amp; Contrast Matrix
          </h1>
        </header>

        <section className="space-y-4">
          <h2 className="font-display text-3xl text-[var(--burgundy-800)]">Contrast verification</h2>
          <div className="overflow-x-auto rounded-xl border border-[rgb(74_14_30_/_0.2)] bg-[var(--white)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[rgb(74_14_30_/_0.15)] bg-[var(--ivory-100)]">
                <tr>
                  <th className="p-3">Pair</th>
                  <th className="p-3">Sample</th>
                  <th className="p-3">Ratio</th>
                  <th className="p-3">Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgb(74_14_30_/_0.1)]">
                {contrastChecks.map((row) => {
                  const ratio = contrastRatio(row.fg, row.bg);
                  return (
                    <tr key={row.label}>
                      <td className="p-3 font-medium">{row.label}</td>
                      <td className="p-3">
                        <span
                          className="inline-block rounded px-3 py-1 font-medium"
                          style={{ color: row.fg, backgroundColor: row.bg }}
                        >
                          AURÉVE · Aa
                        </span>
                      </td>
                      <td className="p-3 tabular-nums">{ratio.toFixed(2)} : 1</td>
                      <td className="p-3 text-[var(--ink-muted)]">{row.target}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <GoldRule />

        <section className="space-y-4">
          <h2 className="font-display text-3xl text-[var(--burgundy-800)]">
            Theme stage accents (on Ivory-50)
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {Object.entries(themeAccents).map(([id, t]) => (
              <div
                key={id}
                className="rounded-lg border border-[rgb(74_14_30_/_0.15)] bg-[var(--white)] p-4"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-6 w-6 rounded-full"
                    style={{ backgroundColor: t.accent }}
                    aria-hidden="true"
                  />
                  <span className="font-medium">{id}</span>
                </div>
                <p className="mt-2 text-xs text-[var(--ink-muted)]">
                  Ratio on ivory: {contrastRatio(t.accent, colors.ivory50).toFixed(2)} : 1
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-8 sm:grid-cols-2">
          <div className="space-y-4">
            <h2 className="font-display text-3xl text-[var(--burgundy-800)]">Buttons &amp; Swatches</h2>
            <div className="flex flex-wrap gap-3">
              <PillButton variant="primary">Primary</PillButton>
              <PillButton variant="secondary-light">Secondary</PillButton>
              <PillButton variant="gold">Gold CTA</PillButton>
            </div>
            <div className="space-y-2 pt-2">
              <Swatch name="Burgundy Velvet" hex="#5A0F24" selected />
              <Swatch name="Warm Ivory Linen" hex="#F4EEE3" />
            </div>
          </div>
          <ArchFrame surface="light" className="aspect-[4/3] bg-[var(--ivory-100)]">
            <div className="flex h-full items-center justify-center p-8 text-center">
              <p className="font-display text-2xl text-[var(--burgundy-800)]">
                Arch Doorway Motif
              </p>
            </div>
          </ArchFrame>
        </section>
      </div>
    </main>
  );
}
