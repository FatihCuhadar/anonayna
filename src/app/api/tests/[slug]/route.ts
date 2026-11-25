import type { NextRequest } from "next/server";
import { forbiddenOrigin, ownerToken, respond, sameOrigin } from "@/lib/http";
import { deleteTest, getPublicTest } from "@/lib/service";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/tests/[slug]">) {
  const { slug } = await ctx.params;
  return respond(await getPublicTest(slug));
}

/** KVKK silme hakkı: sahip testini ve tüm yanıtları hemen siler. */
export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/tests/[slug]">) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { slug } = await ctx.params;
  return respond(await deleteTest(slug, ownerToken(req)));
}
