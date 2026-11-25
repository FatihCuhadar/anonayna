import type { NextRequest } from "next/server";
import { forbiddenOrigin, readJson, requesterFrom, respond, sameOrigin } from "@/lib/http";
import { createTest } from "@/lib/service";

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return forbiddenOrigin();
  const { requester, newDeviceId } = requesterFrom(req);
  return respond(await createTest(await readJson(req), requester), newDeviceId);
}
