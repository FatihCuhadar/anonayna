import type { NextRequest } from "next/server";
import { forbiddenOrigin, readJson, requesterFrom, respond, sameOrigin } from "@/lib/http";
import { submitResponse } from "@/lib/service";

export async function POST(req: NextRequest, ctx: RouteContext<"/api/tests/[slug]/responses">) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { slug } = await ctx.params;
  const { requester, newDeviceId } = requesterFrom(req);
  return respond(await submitResponse(slug, await readJson(req), requester), newDeviceId);
}
