import { pageUser } from "@/lib/guard";
import TrackView from "./TrackView";

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  await pageUser(`/order/${encodeURIComponent((await params).token)}`);
  return <TrackView params={params} />;
}
