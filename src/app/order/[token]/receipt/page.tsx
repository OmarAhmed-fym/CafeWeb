import { pageUser } from "@/lib/guard";
import ReceiptView from "./ReceiptView";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  await pageUser(`/order/${encodeURIComponent((await params).token)}/receipt`);
  return <ReceiptView params={params} />;
}
