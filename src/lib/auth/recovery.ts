import "server-only";
import type { NextResponse } from "next/server";

export const RECOVERY_COOKIE = "siraj_password_recovery";

export function setRecoveryCookie(response: NextResponse, userId: string) {
  response.cookies.set(RECOVERY_COOKIE, userId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 15 * 60,
  });
}
