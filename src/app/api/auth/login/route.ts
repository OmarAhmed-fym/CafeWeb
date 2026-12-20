import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError, clientIp, rateLimit, route } from "@/lib/http";
import { verifyPassword, hashPassword } from "@/lib/password";
import { users } from "@/lib/schema";
import { sessionCookie } from "@/lib/session";

const dummy = hashPassword("not-a-real-password");

export const POST = route(async (req) => {
  rateLimit(`login:${clientIp(req)}`, 1000, 5 * 60_000);
  const { username, password } = z.object({ username: z.string().max(50), password: z.string().max(100) }).parse(await req.json());
  rateLimit(`login-name:${username.trim().toLowerCase()}`, 30, 5 * 60_000);
  const user = await db.query.users.findFirst({ where: eq(users.username, username.trim().toLowerCase()) });
  const ok = verifyPassword(password, user?.passwordHash ?? dummy);
  if (!user?.active || !ok) throw new AppError("Wrong username or password", 401);
  return Response.json({ role: user.role }, { headers: { "Set-Cookie": sessionCookie(user) } });
});
