import { clientIp, rateLimit, requireLogin, route } from "@/lib/http";
import { createOrder } from "@/lib/orders";

export const POST = route(async (req) => {
  const user = await requireLogin(req);
  // generous per IP because everyone on the cafe Wi-Fi may share one address
  rateLimit(`order:${clientIp(req)}`, 500, 10 * 60_000);
  const order = await createOrder(await req.json(), user.id);
  return { token: order.token };
});
