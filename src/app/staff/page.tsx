import { pageUser } from "@/lib/guard";
import StaffView from "./StaffView";

export default async function Page() {
  await pageUser("/staff", "staff");
  return <StaffView />;
}
