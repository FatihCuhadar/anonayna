import type { NextRequest } from "next/server";
import { forbiddenOrigin, readJson, requesterFrom, respond, sameOrigin } from "@/lib/http";
import { logClientEvent } from "@/lib/service";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { requester } = requesterFrom(req);
  return respond(await logClientEvent(await readJson(req), requester));
}
