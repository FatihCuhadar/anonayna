import type { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";

function safeEq(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** ADMIN_SECRET tanımlı değilse yönetim uçları kapalıdır. */
export function isAdmin(req: NextRequest): boolean {
  const secret = process.env.ADMIN_SECRET;
  const given = req.headers.get("x-admin-secret");
  if (!secret || !given) return false;
  return safeEq(secret, given);
}

/**
 * Vercel Cron, CRON_SECRET tanımlıysa Authorization: Bearer <CRON_SECRET> gönderir.
 * Elle temizlik için x-admin-secret de kabul edilir.
 */
export function isCronOrAdmin(req: NextRequest): boolean {
  if (isAdmin(req)) return true;
  const cron = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!cron || !auth) return false;
  return safeEq(`Bearer ${cron}`, auth);
}
