import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { userFromCookie } from "./session";

// runs on the server before a page is shown
export async function pageUser(path?: string, need: "user" | "staff" | "admin" = "user") {
  const user = await userFromCookie((await headers()).get("cookie"));
  if (!user) redirect(path ? `/login?next=${encodeURIComponent(path)}` : "/login");
  if (need === "staff" && user.role === "CUSTOMER") redirect("/");
  if (need === "admin" && user.role !== "ADMIN") redirect(user.role === "STAFF" ? "/staff" : "/");
  return user;
}
