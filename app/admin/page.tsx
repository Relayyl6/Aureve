import type { Metadata } from "next";
import Link from "next/link";
import { AuthError, requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Studio Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function AdminPage() {
  // Server-side fail-closed admin check (ADMIN.md §2, SECURITY.md §2).
  let identity: { email: string; role: string } | null = null;
  let authStatus: 401 | 403 = 401;

  try {
    identity = requireAdmin(null);
  } catch (err) {
    if (err instanceof AuthError) {
      authStatus = err.status;
    }
  }

  if (!identity) {
    return (
      <main
        id="main-content"
        className="flex min-h-dvh items-center justify-center bg-[var(--ivory-50)] px-6"
      >
        <div className="max-w-md rounded-xl border border-[rgb(74_14_30_/_0.2)] bg-[var(--white)] p-8 text-center">
          <p className="font-micro text-[var(--ink-muted)]">Studio Access · {authStatus}</p>
          <h1 className="font-display mt-3 text-3xl text-[var(--burgundy-800)]">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            The Auréve studio dashboard requires an allowlisted owner or studio account
            (OPEN-QUESTIONS Q2).
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-[var(--burgundy-800)] px-6 text-sm text-[var(--ivory-50)]"
          >
            Return home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main id="main-content" className="min-h-dvh bg-[var(--ivory-50)] px-6 py-10">
      <div className="mx-auto max-w-5xl space-y-6">
        <h1 className="font-display text-3xl text-[var(--burgundy-800)]">
          Auréve Admin ({identity.role})
        </h1>
        <p className="text-sm text-[var(--ink-muted)]">Enquiries · Saved designs · Settings</p>
      </div>
    </main>
  );
}
