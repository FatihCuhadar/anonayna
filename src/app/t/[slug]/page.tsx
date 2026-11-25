import type { Metadata } from "next";
import Link from "next/link";
import { FriendForm } from "@/components/FriendForm";
import { getPublicTest } from "@/lib/service";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const res = await getPublicTest(slug);
  if (!res.ok) return { title: "AnonAyna" };
  const t = res.data;
  const title = `${t.archetypeName} mı? Sence doğru mu? — AnonAyna`;
  const description = t.comparisonHeadline ?? "Arkadaşını anonim puanla. Kim yazdı asla gösterilmez.";
  const kind = t.comparisonHeadline ? "compare" : "result";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title,
      description,
      images: [{ url: `/api/og/${slug}?format=x&kind=${kind}`, width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title, description, images: [`/api/og/${slug}?format=x&kind=${kind}`] },
  };
}

export default async function FriendPage({ params }: Props) {
  const { slug } = await params;
  const res = await getPublicTest(slug);
  if (!res.ok) {
    return (
      <div className="card">
        <h1>Link bulunamadı</h1>
        <p className="muted">{res.message} Testler 30 gün sonra otomatik silinir.</p>
        <Link className="btn" href="/">
          Kendi testini çöz
        </Link>
      </div>
    );
  }
  return <FriendForm test={res.data} />;
}
