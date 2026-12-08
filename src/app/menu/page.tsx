import { pageUser } from "@/lib/guard";
import MenuView from "./MenuView";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const query = new URLSearchParams(await searchParams).toString();
  await pageUser(query ? `/menu?${query}` : "/menu");
  return <MenuView />;
}
