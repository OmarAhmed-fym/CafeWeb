import { and, asc, eq, gte, inArray, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { requireUser, route } from "@/lib/http";
import { orders } from "@/lib/schema";

export const GET = route(async (req) => {
  const user = await requireUser(req);
  const recent = new Date(Date.now() - 12 * 3600_000);
  const list = await db.query.orders.findMany({
    // active orders, unpaid delivered ones, and everything from the last 12 hours
    where: or(
      inArray(orders.status, ["NEW", "ACCEPTED", "PREPARING", "READY"]),
      and(eq(orders.status, "DELIVERED"), eq(orders.paymentStatus, "UNPAID")),
      gte(orders.createdAt, recent),
    ),
    with: { items: true },
    orderBy: asc(orders.id),
  });
  return { role: user.role, orders: list };
});
