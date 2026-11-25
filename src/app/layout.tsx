import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { RegisterSW } from "@/components/RegisterSW";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: "AnonAyna — Kendini nasıl görüyorsun?",
  description: "90 saniyelik test çöz, arkadaşların seni anonim puanlasın. Kör noktanı keşfet.",
  applicationName: "AnonAyna",
  appleWebApp: { capable: true, title: "AnonAyna", statusBarStyle: "black-translucent" },
  icons: { icon: "/pwa-icon/192", apple: "/pwa-icon/192" },
};

export const viewport: Viewport = {
  themeColor: "#120a24",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>
        <main className="wrap">
          <div className="brand">
            <Link href="/">AnonAyna</Link>
            <span>18+ · kayıt yok</span>
          </div>
          {children}
        </main>
        <footer className="foot">
          <Link href="/kvkk">KVKK Aydınlatma</Link>·<Link href="/kosullar">Kullanım Koşulları</Link>·
          <Link href="/sikayet">Şikayet (5651)</Link>
          <p>Kim yazdı asla gösterilmez ve satılmaz. Sahte mesaj yoktur. Veriler 30 gün sonra silinir.</p>
        </footer>
        <RegisterSW />
      </body>
    </html>
  );
}
