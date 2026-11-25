import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { ogFonts } from "@/lib/og/fonts";

export async function GET(_req: NextRequest, ctx: RouteContext<"/pwa-icon/[size]">) {
  const { size } = await ctx.params;
  const px = size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
          background: "linear-gradient(160deg, #3b1c6e 0%, #b8327a 100%)", color: "#ffd166",
          fontFamily: "DejaVu", fontWeight: 700, fontSize: px * 0.42,
        }}
      >
        AA
      </div>
    ),
    { width: px, height: px, fonts: await ogFonts(), headers: { "Cache-Control": "public, max-age=86400" } },
  );
}
