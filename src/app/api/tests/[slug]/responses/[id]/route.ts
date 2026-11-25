import type { NextRequest } from "next/server";
import { forbiddenOrigin, ownerToken, readJson, requesterFrom, respond, sameOrigin } from "@/lib/http";
import { ownerNoteAction } from "@/lib/service";

/** Sahip: { action: "delete" | "report" } */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/tests/[slug]/responses/[id]">) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { slug, id } = await ctx.params;
  const body = await readJson(req);
  const action = body.action === "report" ? "report" : body.action === "delete" ? "delete" : null;
  if (!action) return respond({ ok: false, status: 400, code: "bad_action", message: "Geçersiz işlem." });
  const { requester } = requesterFrom(req);
  return respond(await ownerNoteAction(slug, ownerToken(req), id, action, requester));
}
