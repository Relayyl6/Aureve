import Link from "next/link";
import type { ReactNode } from "react";
import { StickyToc, type TocSection } from "@/components/ui/StickyToc";

export type LegalParagraphBlock =
  | { kind: "p"; lead?: string; text: string }
  | { kind: "list"; intro?: string; lead?: string; items: { lead?: string; text: string }[] }
  | {
      kind: "link-list";
      items: { label: string; detail: string; href?: string }[];
    };

export type LegalArticleSection = {
  id: string;
  title: string;
  blocks: LegalParagraphBlock[];
};

export type LegalDocumentViewProps = {
  eyebrow: string;
  updatedLabel: string;
  title: string;
  intro: readonly string[];
  sections: readonly LegalArticleSection[];
  footerNote?: ReactNode;
};

/**
 * Highlights 2 balanced focal letters in an uppercase display heading with a crisp
 * architectural horizontal rule directly beneath each letter (e.g. A & O in PRIVACY POLICY).
 */
function renderRuledDisplayTitle(title: string): ReactNode {
  const words = title.trim().split(/\s+/);
  if (words.length === 0) return title;

  const pickFocalIndex = (word: string, prefer: readonly string[]): number => {
    const upper = word.toUpperCase();
    for (const ch of prefer) {
      const idx = upper.indexOf(ch);
      if (idx > 0 && idx < upper.length - 1) return idx;
    }
    return word.length >= 3 ? Math.floor(word.length / 2) : 0;
  };

  const firstWordIdx = 0;
  const secondWordIdx = words.length > 1 ? words.length - 1 : -1;

  return words.map((word, wIdx) => {
    const ruledCharIdx =
      wIdx === firstWordIdx
        ? pickFocalIndex(word, ["A", "E", "O", "I"])
        : wIdx === secondWordIdx
          ? pickFocalIndex(word, ["O", "I", "E", "A"])
          : -1;

    return (
      <span key={`${word}-${wIdx}`}>
        {wIdx > 0 ? " " : null}
        {ruledCharIdx >= 0 ? (
          <>
            {word.slice(0, ruledCharIdx)}
            <span className="relative inline-block">
              <span className="inline-block origin-top scale-y-[0.83]">{word[ruledCharIdx]}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[0.03em] bottom-[0.11em] h-[0.042em] bg-[#8A6A3A] [[data-appearance=burgundy]_&]:bg-[#E3C27A]"
              />
            </span>
            {word.slice(ruledCharIdx + 1)}
          </>
        ) : (
          word
        )}
      </span>
    );
  });
}

/**
 * Shared architectural legal & editorial attribution layout inspired by Shutabug's
 * 2-column sticky numbered policy presentation, styled natively for Auréve Light Ivory
 * (default) and Dark Burgundy.
 */
export function LegalDocumentView({
  eyebrow,
  updatedLabel,
  title,
  intro,
  sections,
  footerNote,
}: LegalDocumentViewProps) {
  const tocSections: TocSection[] = sections.map((s) => ({
    id: s.id,
    title: s.title,
  }));

  return (
    <div className="bg-[var(--surface-page)] text-[var(--text-primary)]">
      <div className="mx-auto max-w-[1260px] px-5 pt-10 pb-24 sm:px-10 sm:pt-14 sm:pb-32">
        {/* Top Metadata Eyebrow Row */}
        <header className="border-b border-[#4A0E1E]/14 pb-10 [[data-appearance=burgundy]_&]:border-[#FAF9F6]/14">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-2 font-mono text-[10px] tracking-[0.2em] uppercase text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#C9A86A]">
            <span className="font-semibold text-[#4A0E1E] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
              {eyebrow}
            </span>
            <span className="text-[#6E5C62] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/52">
              {updatedLabel}
            </span>
          </div>

          <h1 className="mt-4 font-display text-[clamp(2.8rem,6.5vw,5.4rem)] leading-[0.98] font-semibold tracking-[-0.025em] uppercase text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
            {renderRuledDisplayTitle(title)}
          </h1>

          <div className="mt-6 max-w-[66ch] space-y-4 text-[16px] leading-[1.68] text-[#4A383E] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/78">
            {intro.map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </header>

        {/* Two-column Sticky Contents & Numbered Articles */}
        <div className="mt-12 grid gap-12 lg:grid-cols-12 lg:gap-10">
          <aside className="lg:col-span-3">
            <StickyToc sections={tocSections} />
          </aside>

          <div className="lg:col-span-9">
            <div className="divide-y divide-[#4A0E1E]/14 [[data-appearance=burgundy]_&]:divide-[#FAF9F6]/14">
              {sections.map((section, idx) => (
                <article
                  key={section.id}
                  id={`section-${section.id}`}
                  data-toc-id={section.id}
                  className={`${idx === 0 ? "pt-1 pb-12" : "py-12"} scroll-mt-28`}
                >
                  <div className="grid gap-4 sm:grid-cols-12 sm:gap-6">
                    <div className="sm:col-span-1">
                      <span className="font-mono text-[11px] font-medium tabular-nums tracking-[0.14em] text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]">
                        {section.id}
                      </span>
                    </div>

                    <div className="space-y-5 sm:col-span-11">
                      <h2 className="font-display text-[clamp(1.65rem,2.7vw,2.35rem)] leading-[1.06] font-semibold tracking-[-0.015em] uppercase text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                        {section.title}
                      </h2>

                      <div className="max-w-[66ch] space-y-4 text-[15.5px] leading-[1.7] text-[#4A383E] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/76">
                        {section.blocks.map((block, bIdx) => {
                          if (block.kind === "p") {
                            return (
                              <p key={bIdx}>
                                {block.lead ? (
                                  <strong className="font-semibold text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                    {block.lead}{" "}
                                  </strong>
                                ) : null}
                                {block.text}
                              </p>
                            );
                          }

                          if (block.kind === "list") {
                            return (
                              <div key={bIdx} className="space-y-2.5">
                                {(block.lead || block.intro) && (
                                  <p>
                                    {block.lead ? (
                                      <strong className="font-semibold text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                        {block.lead}{" "}
                                      </strong>
                                    ) : null}
                                    {block.intro}
                                  </p>
                                )}
                                <ul className="space-y-2 pl-5">
                                  {block.items.map((item, iIdx) => (
                                    <li
                                      key={iIdx}
                                      className="relative pl-3 before:absolute before:top-[0.65em] before:left-0 before:h-1 before:w-1 before:rounded-full before:bg-[#7A5E35] [[data-appearance=burgundy]_&]:before:bg-[#E3C27A]"
                                    >
                                      {item.lead ? (
                                        <strong className="font-semibold text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                          {item.lead}{" "}
                                        </strong>
                                      ) : null}
                                      {item.text}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          }

                          return (
                            <ul
                              key={bIdx}
                              className="divide-y divide-[#4A0E1E]/10 rounded-xl border border-[#4A0E1E]/12 bg-[#F3EFE6]/60 px-5 [[data-appearance=burgundy]_&]:divide-[#FAF9F6]/10 [[data-appearance=burgundy]_&]:border-[#FAF9F6]/12 [[data-appearance=burgundy]_&]:bg-[#FAF9F6]/[0.03]"
                            >
                              {block.items.map((item, iIdx) => (
                                <li
                                  key={iIdx}
                                  className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                                >
                                  <span className="font-semibold text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]">
                                    {item.href ? (
                                      <a
                                        href={item.href}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="underline decoration-[#7A5E35]/40 underline-offset-4 transition hover:text-[#4A0E1E] [[data-appearance=burgundy]_&]:decoration-[#E3C27A]/40 [[data-appearance=burgundy]_&]:hover:text-[#E3C27A]"
                                      >
                                        {item.label} ↗
                                      </a>
                                    ) : (
                                      item.label
                                    )}
                                  </span>
                                  <span className="text-[13.5px] text-[#6E5C62] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/62 sm:text-right">
                                    {item.detail}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Editorial Policy Footer Note */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#4A0E1E]/14 pt-8 text-sm text-[#6E5C62] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/14 [[data-appearance=burgundy]_&]:text-[#FAF9F6]/62">
              <div>{footerNote}</div>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-full border border-[#4A0E1E]/24 bg-[#4A0E1E] px-5 py-2.5 text-[11px] font-medium tracking-[0.14em] uppercase text-[#FAF9F6] transition hover:bg-[#6A172B] [[data-appearance=burgundy]_&]:border-[#E3C27A]/35 [[data-appearance=burgundy]_&]:bg-[#FAF9F6] [[data-appearance=burgundy]_&]:text-[#2A0C16]"
              >
                Speak with the studio →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
