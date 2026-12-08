import { and, eq, exists, gte, ilike, lt, or, type SQL } from "drizzle-orm";
import { db } from "./db";
import { orderItems, orders as orderTable } from "./schema";

const TZ = "Africa/Cairo";
export const cairoDate = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
export const cairoTime = (d: Date) => d.toLocaleString("en-GB", { timeZone: TZ });
const cairoHour = (d: Date) => Number(d.toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit", hourCycle: "h23" }));

export async function findOrders(q: URLSearchParams) {
  const from = q.get("from") || "";
  const to = q.get("to") || "";
  const where: (SQL | undefined)[] = [];
  const pick = <T extends string>(key: string, allowed: readonly T[]) => allowed.find((a) => a === q.get(key));
  const status = pick("status", orderTable.status.enumValues);
  if (status) where.push(eq(orderTable.status, status));
  const method = pick("payment", orderTable.paymentMethod.enumValues);
  if (method) where.push(eq(orderTable.paymentMethod, method));
  const table = Number(q.get("table"));
  if (Number.isInteger(table) && table > 0 && table < 1000) where.push(eq(orderTable.tableNumber, table));
  const search = q.get("search")?.trim();
  if (search) {
    const like = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const id = Number(search.replace("#", ""));
    where.push(or(
      ilike(orderTable.notes, like),
      exists(db.select().from(orderItems).where(and(
        eq(orderItems.orderId, orderTable.id), or(ilike(orderItems.nameEn, like), ilike(orderItems.nameAr, like))))),
      Number.isInteger(id) && id > 0 && id < 2 ** 31 ? eq(orderTable.id, id) : undefined,
    ));
  }
  // widen by one day in the database, then filter exactly by Cairo calendar date
  const valid = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
  if (valid(from)) where.push(gte(orderTable.createdAt, new Date(Date.parse(from) - 864e5)));
  if (valid(to)) where.push(lt(orderTable.createdAt, new Date(Date.parse(to) + 2 * 864e5)));
  // the relational query aliases the table, so filter ids first
  const orders = await db.query.orders.findMany({
    where: where.length
      ? (o, { inArray }) => inArray(o.id, db.select({ id: orderTable.id }).from(orderTable).where(and(...where)))
      : undefined,
    with: { items: true, events: true },
    orderBy: (o, { desc }) => desc(o.id),
  });
  return orders.filter((o) => {
    const day = cairoDate(o.createdAt);
    return (!valid(from) || day >= from) && (!valid(to) || day <= to);
  });
}

export function buildReport(orders: Awaited<ReturnType<typeof findOrders>>) {
  const daily: Record<string, number> = {};
  const monthly: Record<string, number> = {};
  const sellers: Record<string, number> = {};
  const hours: number[] = Array(24).fill(0);
  const reasons: Record<string, number> = {};
  const prep: number[] = [];
  let sales = 0, cancelled = 0;
  for (const o of orders) {
    if (o.paymentStatus === "PAID") {
      const day = cairoDate(o.createdAt);
      sales += o.total;
      daily[day] = (daily[day] ?? 0) + o.total;
      monthly[day.slice(0, 7)] = (monthly[day.slice(0, 7)] ?? 0) + o.total;
    }
    if (o.status === "CANCELLED") {
      cancelled++;
      reasons[o.cancelReason ?? "-"] = (reasons[o.cancelReason ?? "-"] ?? 0) + 1;
      continue;
    }
    hours[cairoHour(o.createdAt)]++;
    for (const i of o.items) sellers[i.nameEn] = (sellers[i.nameEn] ?? 0) + i.quantity;
    const at = (v: string) => o.events.find((e) => e.kind === "STATUS" && e.value === v)?.at.getTime();
    const start = at("ACCEPTED"), end = at("READY");
    if (start && end) prep.push((end - start) / 60000);
  }
  const desc = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[1] - a[1]);
  const recent = (r: Record<string, number>) => Object.entries(r).sort((a, b) => b[0].localeCompare(a[0]));
  return {
    orders: orders.length,
    sales,
    cancelled,
    avgPrepMinutes: prep.length ? Math.round((prep.reduce((a, b) => a + b, 0) / prep.length) * 10) / 10 : null,
    daily: recent(daily),
    monthly: recent(monthly),
    bestSellers: desc(sellers).slice(0, 10),
    peakHours: hours.map((n, h) => [`${String(h).padStart(2, "0")}:00`, n] as [string, number]).filter(([, n]) => n),
    cancelReasons: desc(reasons),
  };
}

// stops spreadsheet apps from running customer text as a formula
export const safeCell = (v: string | number) => (typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? "'" + v : v);

export function exportRows(orders: Awaited<ReturnType<typeof findOrders>>) {
  const header = ["Order", "Date (Cairo)", "Table", "Items", "Total EGP", "Payment", "Payment status", "Status", "Notes", "Cancel reason", "History"];
  const rows = orders.map((o) => [
    o.id, cairoTime(o.createdAt), o.tableNumber,
    o.items.map((i) => `${i.quantity}x ${i.nameEn}${i.optionsEn ? ` (${i.optionsEn})` : ""}`).join("; "),
    o.total / 100, o.paymentMethod, o.paymentStatus, o.status, o.notes, o.cancelReason ?? "",
    o.events.sort((a, b) => a.id - b.id).map((e) => `${e.value} by ${e.actor} at ${cairoTime(e.at)}`).join("; "),
  ].map(safeCell));
  return [header, ...rows];
}
