import { notFound } from "next/navigation";
import { TestRunner } from "@/components/TestRunner";
import { getTheme } from "@/lib/themes";

export default async function TestPage({ params }: { params: Promise<{ themeId: string }> }) {
  const { themeId } = await params;
  const theme = getTheme(themeId);
  if (!theme) notFound();
  return <TestRunner theme={theme} />;
}
