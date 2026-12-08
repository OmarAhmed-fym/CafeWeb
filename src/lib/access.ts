import { eq } from "drizzle-orm";
import { db } from "./db";
import { AppError, requireLogin } from "./http";
import { orders } from "./schema";

// customers only reach their own orders; staff reach all of them
export async function orderFor(req: Request, token: string) {
  const user = await requireLogin(req);
  const order = await db.query.orders.findFirst({ where: eq(orders.token, token), with: { items: true } });
  if (!order || (user.role === "CUSTOMER" && order.userId !== user.id)) throw new AppError("Order not found", 404);
  return order;
}
