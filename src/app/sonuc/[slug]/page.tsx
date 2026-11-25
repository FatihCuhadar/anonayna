import type { Metadata } from "next";
import { OwnerDashboard } from "@/components/OwnerDashboard";

export const metadata: Metadata = { title: "Sonuç paneli — AnonAyna", robots: { index: false, follow: false } };

export default async function OwnerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <OwnerDashboard slug={slug} />;
}
