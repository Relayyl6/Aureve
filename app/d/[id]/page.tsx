import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Wordmark } from "@/components/brand/Wordmark";
import { PillButton } from "@/components/ui/PillButton";
import { copy } from "@/lib/copy";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { VisualiseClient } from "@/app/visualise/VisualiseClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Shared 3D Room Design",
  description: "Explore a bespoke room configuration created inside Auréve Studio in Abuja.",
  path: "/visualise",
  noIndex: true,
});

export default async function SharedDesignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^[0-9A-HJKMNP-TV-Z]{20}$/.test(id) && id !== "demo") {
    notFound();
  }

  return (
    <div className="min-h-dvh bg-[var(--ivory-50)]">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[rgb(74_14_30_/_0.14)] bg-[var(--ivory-50)] px-5 py-3 sm:px-8">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Wordmark surface="light" />
          </Link>
          <span className="text-xs text-[var(--ink-muted)]">A design by a visitor</span>
        </div>
        <div className="flex items-center gap-3">
          <PillButton href="/visualise" variant="secondary-light" className="px-4 py-2 text-xs">
            Make this yours
          </PillButton>
          <PillButton href={`/contact?design=${id}`} variant="primary" className="px-4 py-2 text-xs">
            {copy.viz.consult}
          </PillButton>
        </div>
      </header>

      <main id="main-content">
        <VisualiseClient readOnly />
      </main>
    </div>
  );
}
