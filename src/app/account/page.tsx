import { pageUser } from "@/lib/guard";
import AccountView from "./AccountView";

export default async function Page() {
  await pageUser("/account");
  return <AccountView />;
}
