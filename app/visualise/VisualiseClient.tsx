"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, type ErrorInfo, type ReactNode } from "react";
import { copy } from "@/lib/copy";

function StudioSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex h-full min-h-dvh w-full flex-col items-center justify-center bg-[var(--ivory-50)] px-6 text-center"
    >
      <div className="flex w-full max-w-xs flex-col items-center gap-4">
        <p className="font-label text-[var(--burgundy-800)]">AURÉVE</p>
        <p className="font-display text-2xl text-[var(--burgundy-800)] sm:text-3xl">
          {copy.viz.loading}
        </p>
        <span
          aria-hidden="true"
          className="mt-1 block h-px w-44 overflow-hidden bg-[rgb(74_14_30_/_0.14)]"
        >
          <span className="mx-auto block h-full w-1/2 bg-[var(--gold-400)] motion-safe:animate-pulse" />
        </span>
      </div>
    </div>
  );
}

const ConfiguratorShell = dynamic(
  () => import("@/components/configurator/ConfiguratorShell").then((m) => m.ConfiguratorShell),
  { ssr: false, loading: () => <StudioSkeleton /> },
);

interface BoundaryState {
  failed: boolean;
  isChunkError: boolean;
  retryKey: number;
}

function isChunkOrImportFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const msg = `${error.name} ${error.message}`.toLowerCase();
  return (
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk") ||
    msg.includes("failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed")
  );
}

class StudioBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  override state: BoundaryState = { failed: false, isChunkError: false, retryKey: 0 };

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { failed: true, isChunkError: isChunkOrImportFailure(error) };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[Auréve Studio] Visualiser failed:", error, info.componentStack);
    // If the app was rebuilt/redeployed while this tab stayed open, auto-reload once
    // to fetch the fresh JS chunk manifest cleanly instead of stranding the user.
    if (isChunkOrImportFailure(error) && typeof window !== "undefined") {
      try {
        const key = "aureve:studio-chunk-reload-ts";
        const last = Number(sessionStorage.getItem(key) ?? "0");
        if (Date.now() - last > 15_000) {
          sessionStorage.setItem(key, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Fallback to manual Try again button
      }
    }
  }

  private handleRetry = (): void => {
    if (this.state.isChunkError && typeof window !== "undefined") {
      window.location.reload();
      return;
    }
    this.setState((prev) => ({ failed: false, isChunkError: false, retryKey: prev.retryKey + 1 }));
  };

  override render(): ReactNode {
    if (!this.state.failed) {
      return (
        <div key={this.state.retryKey} className="h-full w-full">
          {this.props.children}
        </div>
      );
    }

    return (
      <div
        role="alert"
        className="flex h-full min-h-dvh w-full items-center justify-center bg-[var(--ivory-50)] px-6 py-24 text-center"
      >
        <div className="w-full max-w-md rounded-2xl border border-[color-mix(in_srgb,var(--gold-400)_55%,transparent)] bg-[var(--white)] px-8 py-10 shadow-[var(--shadow-sheet)]">
          <p className="font-label text-[var(--burgundy-800)]">AURÉVE STUDIO</p>
          <span aria-hidden="true" className="mx-auto my-4 block h-px w-12 bg-[var(--gold-400)]" />
          <h1 className="font-display text-3xl text-[var(--burgundy-800)]">
            We couldn&apos;t open the 3D room
          </h1>
          <p className="mt-3 text-sm text-[var(--ink-muted)]">
            Your device could not start the 3D room view just now. Try loading the room again, or
            return home to explore Auréve Studio.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[color-mix(in_srgb,var(--gold-400)_70%,transparent)] bg-[var(--burgundy-800)] px-6 text-sm font-medium text-[var(--ivory-50)] transition-colors hover:bg-[var(--burgundy-600)]"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[rgb(74_14_30_/_0.3)] px-6 text-sm font-medium text-[var(--burgundy-800)] transition-colors hover:bg-[var(--ivory-100)]"
            >
              Return home
            </Link>
          </div>
        </div>
      </div>
    );
  }
}

/**
 * Client lazy boundary for the 3D configurator shell (ARCHITECTURE.md §3).
 * ConfiguratorShell reads `#theme=` / `room=` hash params itself.
 */
export function VisualiseClient({ readOnly = false }: { readOnly?: boolean }) {
  return (
    <StudioBoundary>
      <ConfiguratorShell readOnly={readOnly} />
    </StudioBoundary>
  );
}
