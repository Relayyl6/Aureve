import { randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const USER_SESSION_COOKIE = "aureve_uid";
const USER_ID_RE = /^usr_[a-f0-9]{24,48}$/;

export function generateAnonymousUserId(): string {
  return `usr_${randomBytes(16).toString("hex")}`;
}

export function readUserIdFromRequest(request: NextRequest | Request): {
  userId: string;
  isNew: boolean;
} {
  const cookieHeader = request.headers.get("cookie") ?? "";
  for (const part of cookieHeader.split(";")) {
    const [rawKey, ...rest] = part.trim().split("=");
    if (rawKey === USER_SESSION_COOKIE) {
      const val = decodeURIComponent(rest.join("=").trim());
      if (USER_ID_RE.test(val)) {
        return { userId: val, isNew: false };
      }
    }
  }
  return { userId: generateAnonymousUserId(), isNew: true };
}

export function attachUserIdCookie(response: NextResponse, userId: string): void {
  response.cookies.set({
    name: USER_SESSION_COOKIE,
    value: userId,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365, // 1 year
  });
}
