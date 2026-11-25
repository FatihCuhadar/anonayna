import type { NextRequest } from "next/server";
import { ownerToken, respond } from "@/lib/http";
import { getOwnerView } from "@/lib/service";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/tests/[slug]/owner">) {
  const { slug } = await ctx.params;
  return respond(await getOwnerView(slug, ownerToken(req)));
}
