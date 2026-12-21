"use client";

import { useEffect, useState } from "react";

export type TocSection = {
  id: string;
  title: string;
};

/**
 * Sticky numbered Table of Contents with scroll-spy (Shutabug editorial policy layout).
 * Defaults cleanly to Ivory Light and adapts to Dark Burgundy when toggled.
 */
export function StickyToc({ sections }: { sections: TocSection[] }) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute("data-toc-id");
            if (id) setActiveId(id);
          }
        }
      },
      { rootMargin: "-18% 0px -68% 0px", threshold: 0.04 },
    );

    for (const sec of sections) {
      const el = document.getElementById(`section-${sec.id}`);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav aria-label="Table of contents" className="lg:sticky lg:top-28 lg:self-start">
      <p className="mb-4 font-mono text-[10px] tracking-[0.22em] uppercase text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#C9A86A]">
        Contents
      </p>
      <ol className="space-y-1.5 border-l border-[#4A0E1E]/15 pl-3.5 text-[13px] [[data-appearance=burgundy]_&]:border-[#FAF9F6]/15">
        {sections.map((s) => {
          const isActive = activeId === s.id;
          return (
            <li key={s.id}>
              <a
                href={`#section-${s.id}`}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setActiveId(s.id)}
                className={`group flex items-baseline gap-2.5 py-1 transition-colors ${
                  isActive
                    ? "font-medium text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]"
                    : "text-[#6E5C62] hover:text-[#2A0C16] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/52 [[data-appearance=burgundy]_&]:hover:text-[#FAF9F6]"
                }`}
              >
                <span
                  className={`shrink-0 font-mono text-[10px] tabular-nums tracking-[0.06em] transition-colors ${
                    isActive
                      ? "text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#E3C27A]"
                      : "text-[#8A757B] group-hover:text-[#7A5E35] [[data-appearance=burgundy]_&]:text-[#FAF9F6]/38 [[data-appearance=burgundy]_&]:group-hover:text-[#E3C27A]"
                  }`}
                >
                  {s.id}
                </span>
                <span className="leading-snug">{s.title}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
