import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getMetrics } from "@/lib/service";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(await getMetrics());
}
