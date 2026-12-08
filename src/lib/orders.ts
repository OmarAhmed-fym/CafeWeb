import { randomBytes } from "node:crypto";
import { and, count, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, dbErrorCode } from "./db";
import { AppError } from "./http";
import { NEXT_STATUS, NEXT_PAYMENT, type OrderStatus, type PaymentStatus } from "./flow";
import { items, orderEvents, orderItems, orders, tables } from "./schema";

export const orderInput = z.object({
  clientKey: z.string().min(8).max(64),
  tableNumber: z.number().int().positive(),
  paymentMethod: z.enum(["CASH", "CARD", "INSTAPAY", "VODAFONE_CASH"]),
  notes: z.string().trim().max(300).default(""),
  items: z.array(z.object({
    itemId: z.number().int(),
    quantity: z.number().int().min(1).max(20),
    optionIds: z.array(z.number().int()).max(20).default([]),
  })).min(1).max(30),
});

export async function createOrder(raw: unknown, userId?: number) {
  const input = orderInput.parse(raw);
  const byKey = () => db.query.orders.findFirst({ where: eq(orders.clientKey, input.clientKey) });
  const existing = await byKey();
  if (existing && existing.userId !== (userId ?? null)) throw new AppError("Please try again", 409);
  if (existing) return existing; // double tap or retry on a weak connection

  const table = await db.query.tables.findFirst({ where: eq(tables.number, input.tableNumber) });
  if (!table?.active) throw new AppError("This table number does not exist");
  const [waiting] = await db.select({ n: count() }).from(orders)
    .where(and(eq(orders.tableNumber, table.number), eq(orders.status, "NEW")));
  if (waiting.n >= 5) throw new AppError("This table has several orders waiting. Please call a waiter.", 429);

  const menu = await db.query.items.findMany({
    where: inArray(items.id, input.items.map((i) => i.itemId)),
    with: { groups: { with: { options: true } } },
  });

  // prices come only from the database, never from the browser
  const lines = input.items.map((line) => {
    const item = menu.find((m) => m.id === line.itemId);
    if (!item) throw new AppError("An item is no longer on the menu", 409);
    if (item.soldOut) throw new AppError(`${item.nameEn} is sold out`, 409);
    const wanted = new Set(line.optionIds);
    const chosen = item.groups.flatMap((g) => {
      const picked = g.options.filter((o) => wanted.has(o.id));
      if (g.required && picked.length === 0) throw new AppError(`Choose ${g.nameEn} for ${item.nameEn}`);
      if (!g.multiple && picked.length > 1) throw new AppError(`Only one ${g.nameEn} allowed`);
      return picked;
    });
    if (chosen.length !== wanted.size) throw new AppError("The menu changed, please add the item again", 409);
    return {
      nameEn: item.nameEn,
      nameAr: item.nameAr,
      optionsEn: chosen.map((o) => o.nameEn).join(", "),
      optionsAr: chosen.map((o) => o.nameAr).join("، "),
      unitPrice: item.price + chosen.reduce((s, o) => s + o.price, 0),
      quantity: line.quantity,
    };
  });

  try {
    return await db.transaction(async (tx) => {
      const [order] = await tx.insert(orders).values({
        token: randomBytes(18).toString("base64url"),
        userId,
        clientKey: input.clientKey,
        tableNumber: input.tableNumber,
        paymentMethod: input.paymentMethod,
        notes: input.notes,
        total: lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0),
      }).returning();
      await tx.insert(orderItems).values(lines.map((l) => ({ ...l, orderId: order.id })));
      await tx.insert(orderEvents).values({ orderId: order.id, kind: "STATUS", value: "NEW", actor: "customer" });
      return order;
    });
  } catch (e) {
    const duplicate = dbErrorCode(e) === "23505" ? await byKey() : undefined;
    if (duplicate) return duplicate;
    throw e;
  }
}

export async function setStatus(id: number, status: OrderStatus, actor: string, reason?: string, onlyFrom?: OrderStatus) {
  return db.transaction(async (tx) => {
    const order = await tx.query.orders.findFirst({ where: eq(orders.id, id) });
    if (!order) throw new AppError("Order not found", 404);
    if (onlyFrom && order.status !== onlyFrom) throw new AppError("The cafe already accepted it. Please ask a waiter.", 409);
    if (!NEXT_STATUS[order.status].includes(status))
      throw new AppError(`Cannot move from ${order.status} to ${status}`, 409);
    const note = status === "CANCELLED" ? reason?.trim() : undefined;
    if (status === "CANCELLED" && !note) throw new AppError("A cancel reason is required");
    // matching on the old status stops two people changing the same order at once
    const changed = await tx.update(orders).set({ status, cancelReason: note })
      .where(and(eq(orders.id, id), eq(orders.status, order.status))).returning();
    if (!changed.length) throw new AppError("The order was just updated, try again", 409);
    await tx.insert(orderEvents).values({ orderId: id, kind: "STATUS", value: status, actor, note });
    return order;
  });
}

export async function setPayment(id: number, paymentStatus: PaymentStatus, actor: string) {
  return db.transaction(async (tx) => {
    const order = await tx.query.orders.findFirst({ where: eq(orders.id, id) });
    if (!order) throw new AppError("Order not found", 404);
    if (!NEXT_PAYMENT[order.paymentStatus].includes(paymentStatus))
      throw new AppError("That payment change is not allowed", 409);
    if (order.status === "CANCELLED" && paymentStatus === "PAID")
      throw new AppError("A cancelled order cannot be marked paid", 409);
    const changed = await tx.update(orders).set({ paymentStatus })
      .where(and(eq(orders.id, id), eq(orders.paymentStatus, order.paymentStatus), eq(orders.status, order.status))).returning();
    if (!changed.length) throw new AppError("The order was just updated, try again", 409);
    await tx.insert(orderEvents).values({ orderId: id, kind: "PAYMENT", value: paymentStatus, actor });
    return order;
  });
}
