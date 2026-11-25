import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { CARD_SIZE, CompareCard, ResultCard, type CardFormat } from "@/lib/og/cards";
import { ogFonts } from "@/lib/og/fonts";
import { getOwnerView, getPublicTest } from "@/lib/service";
import { computeComparison } from "@/lib/unlock";
import { getStore } from "@/lib/store";
import { getTheme } from "@/lib/themes";

/**
 * Paylaşım kartları (PNG).
 *  ?format=story (1080x1920, Instagram Story) | x (1200x630, X / Open Graph)
 *  ?kind=result | compare
 * Karşılaştırma kartı yalnızca sahibe (x-owner-token) veya sahip paylaşmayı açtıysa herkese görünür.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/og/[slug]">) {
  const { slug } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const format: CardFormat = sp.get("format") === "story" ? "story" : "x";
  const kind = sp.get("kind") === "compare" ? "compare" : "result";
  const pub = await getPublicTest(slug);
  if (!pub.ok) return new Response("Bulunamadı", { status: 404 });

  let element: React.ReactElement;
  if (kind === "compare") {
    const owner = await getOwnerView(slug, req.headers.get("x-owner-token"));
    const allowed = owner.ok || pub.data.compareShared;
    if (!allowed) return new Response("Bulunamadı", { status: 404 });
    const store = await getStore();
    const test = await store.getTest(slug);
    const theme = getTheme(pub.data.themeId);
    if (!test || !theme) return new Response("Bulunamadı", { status: 404 });
    const responses = await store.listResponses(slug);
    if (responses.length < 2) return new Response("Kilitli", { status: 404 });
    const c = computeComparison(test, theme, responses);
    element = (
      <CompareCard
        format={format}
        selfArchetype={c.selfArchetype}
        friendsArchetype={c.friendsArchetype}
        sameArchetype={c.sameArchetype}
        biggestGap={c.biggestGap}
        responseCount={responses.length}
      />
    );
  } else {
    element = (
      <ResultCard
        format={format}
        themeTitle={pub.data.themeTitle}
        archetypeName={pub.data.archetypeName}
        tagline={pub.data.tagline}
        claims={pub.data.claims}
      />
    );
  }

  return new ImageResponse(element, {
    ...CARD_SIZE[format],
    fonts: await ogFonts(),
    headers: { "Cache-Control": kind === "compare" ? "private, no-store" : "public, max-age=300" },
  });
}
