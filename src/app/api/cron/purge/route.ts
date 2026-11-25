import { NextResponse, type NextRequest } from "next/server";
import { isCronOrAdmin } from "@/lib/admin";
import { purgeExpired } from "@/lib/service";

/** Günlük 14 gün temizliği. Vercel Cron (Hobby: günde 1 kez, ücretsiz kota dahil) veya admin. */
export async function GET(req: NextRequest) {
  if (!isCronOrAdmin(req)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ deleted: await purgeExpired() });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
