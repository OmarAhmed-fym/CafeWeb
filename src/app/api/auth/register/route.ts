import { z } from "zod";
import { db } from "@/lib/db";
import { clientIp, rateLimit, route } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { users } from "@/lib/schema";
import { sessionCookie } from "@/lib/session";

const input = z.object({
  name: z.string().trim().min(2, "Enter your name").max(50),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, "Username: 3-30 English letters, numbers, . _ -"),
  password: z.string().min(8, "Password needs 8+ characters").max(100),
});

export const POST = route(async (req) => {
  rateLimit(`register:${clientIp(req)}`, 1000, 10 * 60_000);
  const { name, username, password } = input.parse(await req.json());
  // the role is fixed here, so nobody can register as staff
  const [user] = await db.insert(users)
    .values({ name, username, passwordHash: hashPassword(password), role: "CUSTOMER" })
    .returning();
  return Response.json({ role: user.role }, { headers: { "Set-Cookie": sessionCookie(user) } });
});
