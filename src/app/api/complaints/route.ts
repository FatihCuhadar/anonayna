import type { NextRequest } from "next/server";
import { forbiddenOrigin, readJson, requesterFrom, respond, sameOrigin } from "@/lib/http";
import { submitComplaint } from "@/lib/service";

/** 5651 kapsamında içerik şikayeti. */
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { requester } = requesterFrom(req);
  return respond(await submitComplaint(await readJson(req), requester));
}
