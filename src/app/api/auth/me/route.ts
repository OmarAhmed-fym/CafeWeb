import { route } from "@/lib/http";
import { userFromCookie } from "@/lib/session";

export const GET = route(async (req) => {
  const user = await userFromCookie(req.headers.get("cookie"));
  return { user: user ? { name: user.name, username: user.username, role: user.role } : null };
});
