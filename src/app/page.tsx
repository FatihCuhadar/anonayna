import { ThemePicker } from "@/components/ThemePicker";
import { THEMES } from "@/lib/themes";

export default async function Home({ searchParams }: { searchParams: Promise<{ tema?: string }> }) {
  const { tema } = await searchParams;
  return (
    <ThemePicker
      initial={tema}
      themes={THEMES.map(({ id, title, description, placeholder }) => ({ id, title, description, placeholder }))}
    />
  );
}
