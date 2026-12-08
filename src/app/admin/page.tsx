import { pageUser } from "@/lib/guard";
import AdminView from "./AdminView";

export default async function Page() {
  await pageUser("/admin", "admin");
  return <AdminView />;
}
