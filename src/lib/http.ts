import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import type { Requester, Result } from "./service";

export const DEVICE_COOKIE = "aa_dev";
const DEVICE_RE = /^[A-Za-z0-9_-]{16,64}$/;

/** IP (yalnızca hash'lenmek üzere) ve cihaz çerezi. Cihaz çerezi yoksa üretilir ve yanıta yazılır. */
export function requesterFrom(req: NextRequest): { requester: Requester; newDeviceId: string | null } {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || req.headers.get("x-real-ip") || "yerel";
  const existing = req.cookies.get(DEVICE_COOKIE)?.value;
  const deviceId = existing && DEVICE_RE.test(existing) ? existing : randomBytes(18).toString("base64url");
  return { requester: { ip, deviceId }, newDeviceId: existing === deviceId ? null : deviceId };
}

/** Çapraz site isteklerini reddeder (CSRF). Origin başlığı yoksa (ör. curl) izin verilir. */
export function sameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}

export function ownerToken(req: NextRequest): string | null {
  return req.headers.get("x-owner-token");
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function respond<T>(result: Result<T>, newDeviceId: string | null = null): NextResponse {
  const res = result.ok
    ? NextResponse.json(result.data)
    : NextResponse.json(
        { error: result.code, message: result.message, ...(result.reasons ? { reasons: result.reasons } : {}) },
        { status: result.status },
      );
  res.headers.set("Cache-Control", "no-store");
  if (newDeviceId) {
    res.cookies.set(DEVICE_COOKIE, newDeviceId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }
  return res;
}

export const forbiddenOrigin = () =>
  NextResponse.json({ error: "bad_origin", message: "Geçersiz istek kaynağı." }, { status: 403 });
