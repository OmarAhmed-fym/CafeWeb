import { desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { AppError, route } from "@/lib/http";
import { orders } from "@/lib/schema";
import { userFromCookie } from "@/lib/session";

export const GET = route(async (req) => {
  const user = await userFromCookie(req.headers.get("cookie"));
  if (!user) throw new AppError("Please log in", 401);
  const list = await db.query.orders.findMany({
    where: eq(orders.userId, user.id),
    columns: { id: true, token: true, createdAt: true, status: true, total: true },
    orderBy: desc(orders.id),
    limit: 50,
  });
  return { name: user.name, orders: list };
});
