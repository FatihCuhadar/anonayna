import type { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";

/** ADMIN_SECRET tanımlı değilse yönetim uçları tamamen kapalıdır. */
export function isAdmin(req: NextRequest): boolean {
  const secret = process.env.ADMIN_SECRET;
  const given = req.headers.get("x-admin-secret");
  if (!secret || !given) return false;
  const a = Buffer.from(secret);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
