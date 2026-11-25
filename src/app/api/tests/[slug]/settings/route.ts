import type { NextRequest } from "next/server";
import { forbiddenOrigin, ownerToken, readJson, respond, sameOrigin } from "@/lib/http";
import { setCompareShared, setFrozen } from "@/lib/service";

/** Sahip: { frozen?: boolean } veya { compareShared?: boolean } */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/tests/[slug]/settings">) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { slug } = await ctx.params;
  const body = await readJson(req);
  const token = ownerToken(req);
  if (typeof body.frozen === "boolean") return respond(await setFrozen(slug, token, body.frozen));
  if (typeof body.compareShared === "boolean") return respond(await setCompareShared(slug, token, body.compareShared));
  return respond({ ok: false, status: 400, code: "bad_input", message: "Geçersiz ayar." });
}
