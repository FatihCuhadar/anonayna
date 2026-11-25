import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sayfalar depodan dinamik okunuyor; Cache Components bu MVP'de kapalı (klasik model).
  poweredByHeader: false,
  // OG kartları fontları çalışma anında assets/fonts'tan okur.
  outputFileTracingIncludes: { "/api/og/[slug]": ["./assets/fonts/**"], "/pwa-icon/[size]": ["./assets/fonts/**"] },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
