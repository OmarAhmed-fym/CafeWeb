import { requireUser, route } from "@/lib/http";
import { buildReport, findOrders } from "@/lib/reports";

export const GET = route(async (req) => {
  await requireUser(req, true);
  const orders = await findOrders(new URL(req.url).searchParams);
  return { report: buildReport(orders), orders: orders.slice(0, 200), total: orders.length };
});
