import { eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError, requireUser, route } from "@/lib/http";
import { hashPassword } from "@/lib/password";
import { users } from "@/lib/schema";

const password = z.string().min(8, "Password needs 8+ characters").max(100);

export const GET = route(async (req) => {
  await requireUser(req, true);
  return db.select({ id: users.id, username: users.username, role: users.role, active: users.active }).from(users).where(ne(users.role, "CUSTOMER")).orderBy(users.id);
});

export const POST = route(async (req) => {
  const me = await requireUser(req, true);
  const b = z.object({
    id: z.number().int().optional(),
    username: z.string().trim().toLowerCase().min(3).max(30).optional(),
    password: password.optional(),
    role: z.enum(["ADMIN", "STAFF"]).optional(),
    active: z.boolean().optional(),
  }).parse(await req.json());
  const passwordHash = b.password ? hashPassword(b.password) : undefined;
  if (b.id) {
    if (b.id === me.id && (b.active === false || b.role === "STAFF"))
      throw new AppError("You cannot disable or demote your own account");
    const data = { role: b.role, active: b.active, passwordHash };
    if (Object.values(data).every((v) => v === undefined)) throw new AppError("Nothing to change");
    await db.update(users).set(data).where(eq(users.id, b.id));
  } else {
    if (!b.username || !passwordHash) throw new AppError("Username and password are required");
    await db.insert(users).values({ username: b.username, passwordHash, role: b.role });
  }
});
