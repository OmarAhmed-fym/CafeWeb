import { redirect } from "next/navigation";
import { pageUser } from "@/lib/guard";
import HomeView from "./HomeView";

export default async function Page({ searchParams }: { searchParams: Promise<{ table?: string }> }) {
  const { table } = await searchParams;
  const menu = table ? `/menu?table=${encodeURIComponent(table)}` : undefined; // old QR codes
  const user = await pageUser(menu);
  if (menu) redirect(menu);
  if (user.role !== "CUSTOMER") redirect("/staff");
  return <HomeView />;
}
