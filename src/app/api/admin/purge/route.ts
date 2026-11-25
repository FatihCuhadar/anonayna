import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { purgeExpired } from "@/lib/service";

/** Elle 14 gün temizliği. Zamanlanmış görev için /api/cron/purge kullan. */
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ deleted: await purgeExpired() });
}
