import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { purgeExpired } from "@/lib/service";

/** 30 gün temizliği. Üretimde Firestore TTL politikası + zamanlanmış görev (Cloud Scheduler) ile çağrılır. */
export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ deleted: await purgeExpired() });
}
