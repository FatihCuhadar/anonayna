import { NextResponse } from "next/server";
import { shadowReportStatus } from "@/lib/payments";

/** Ödeme stub'ı: gerçek tahsilat yok, her zaman 501 döner. */
export async function GET() {
  return NextResponse.json(shadowReportStatus());
}

export async function POST() {
  return NextResponse.json({ error: "not_implemented", ...shadowReportStatus() }, { status: 501 });
}
