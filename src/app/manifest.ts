import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "AnonAyna",
    short_name: "AnonAyna",
    description: "Kendini nasıl görüyorsun, arkadaşların seni nasıl görüyor? Anonim test ve sosyal oyun.",
    start_url: "/",
    display: "standalone",
    background_color: "#120a24",
    theme_color: "#120a24",
    lang: "tr",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
