import { ArchFrame } from "@/components/brand/ArchFrame";
import { StarGlyph } from "@/components/brand/StarGlyph";
import { PillButton } from "@/components/ui/PillButton";
import { copy } from "@/lib/copy";

export default function NotFound() {
  return (
    <main
      id="main-content"
      className="flex min-h-dvh flex-col items-center justify-center bg-[var(--ivory-50)] px-6 py-16 text-center"
    >
      <ArchFrame surface="light" className="mb-8 flex h-44 w-32 items-center justify-center bg-[var(--ivory-100)]">
        <StarGlyph size={22} className="text-[var(--gold-700)]" />
      </ArchFrame>
      <h1 className="font-display text-4xl text-[var(--burgundy-800)]">{copy.empty.notFound}</h1>
      <p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">
        Return to the gallery or step into the living room to start designing.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <PillButton href="/" variant="secondary-light">
          Return home
        </PillButton>
        <PillButton href="/visualise" variant="primary">
          {copy.home.cta}
        </PillButton>
      </div>
    </main>
  );
}
