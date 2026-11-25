import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { PRODUCT_NAME } from "@/lib/config";
import { CARD_SIZE, CompareCard, ResultCard, type CardFormat } from "@/lib/og/cards";
import { ogFonts } from "@/lib/og/fonts";
import { getShareCardData } from "@/lib/service";
import { computeComparison } from "@/lib/unlock";

/**
 * Paylaşım kartları (PNG).
 *  ?format=story (1080x1920) | x (1200x630)
 *  ?kind=result | compare
 * Tek test okuması (+ karşılaştırma için tek yanıt listesi). N+1 yok.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/og/[slug]">) {
  const { slug } = await ctx.params;
  const sp = req.nextUrl.searchParams;
  const format: CardFormat = sp.get("format") === "story" ? "story" : "x";
  const kind = sp.get("kind") === "compare" ? "compare" : "result";
  const data = await getShareCardData(slug, kind, req.headers.get("x-owner-token"));
  if ("error" in data) return new Response("Bulunamadı", { status: 404 });

  const { test, theme, responses, public: pub } = data;
  const element =
    kind === "compare"
      ? (() => {
          const c = computeComparison(test, theme, responses);
          return (
            <CompareCard
              format={format}
              selfArchetype={c.selfArchetype}
              friendsArchetype={c.friendsArchetype}
              sameArchetype={c.sameArchetype}
              biggestGap={c.biggestGap}
              responseCount={responses.length}
            />
          );
        })()
      : (
          <ResultCard
            format={format}
            themeTitle={pub.themeTitle}
            archetypeName={pub.archetypeName}
            tagline={pub.tagline}
            claims={[...pub.claims]}
          />
        );

  const cache = kind === "result"
    ? "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800, immutable"
    : pub.compareShared
      ? "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400"
      : "private, no-store";

  return new ImageResponse(element, {
    ...CARD_SIZE[format],
    fonts: await ogFonts(),
    headers: { "Cache-Control": cache, "X-Product": PRODUCT_NAME },
  });
}
