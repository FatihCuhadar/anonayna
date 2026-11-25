import type { NextRequest } from "next/server";
import { forbiddenOrigin, readJson, requesterFrom, respond, sameOrigin } from "@/lib/http";
import { reportTest } from "@/lib/service";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/tests/[slug]/report">) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { slug } = await ctx.params;
  const { requester, newDeviceId } = requesterFrom(req);
  return respond(await reportTest(slug, await readJson(req), requester), newDeviceId);
}
