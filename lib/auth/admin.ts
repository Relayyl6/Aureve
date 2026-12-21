export type AdminRole = "owner" | "studio";

export type AdminIdentity = {
  email: string;
  role: AdminRole;
};

export class AuthError extends Error {
  readonly status: 401 | 403;
  constructor(status: 401 | 403, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Parses comma-separated allowlist emails (case-insensitive).
 * Empty allowlist fails closed (SECURITY.md §2).
 */
export function parseAllowlist(raw: string | undefined): Set<string> {
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Server-side authorisation guard for `/admin` and `/api/admin/*`.
 * Fails closed when session is absent, email is unverified, or ADMIN_ALLOWLIST is empty.
 */
export function requireAdmin(
  session: { email?: string | null; emailVerified?: boolean; role?: AdminRole } | null,
  env: { ADMIN_ALLOWLIST?: string; STUDIO_ALLOWLIST?: string } = {
    ADMIN_ALLOWLIST: process.env.ADMIN_ALLOWLIST,
    STUDIO_ALLOWLIST: process.env.STUDIO_ALLOWLIST,
  },
): AdminIdentity {
  if (!session?.email) {
    throw new AuthError(401, "Authentication required.");
  }
  if (session.emailVerified === false) {
    throw new AuthError(403, "Verified email required.");
  }

  const normalized = session.email.trim().toLowerCase();
  const owners = parseAllowlist(env.ADMIN_ALLOWLIST);
  const studios = parseAllowlist(env.STUDIO_ALLOWLIST);

  if (owners.size === 0 && studios.size === 0) {
    throw new AuthError(403, "Admin allowlist is not configured.");
  }
  if (owners.has(normalized)) {
    return { email: normalized, role: "owner" };
  }
  if (studios.has(normalized)) {
    return { email: normalized, role: "studio" };
  }
  throw new AuthError(403, "Account is not on the studio allowlist.");
}
