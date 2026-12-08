import { orderFor } from "@/lib/access";
import { route } from "@/lib/http";
import { setStatus } from "@/lib/orders";

export const POST = route(async (req, { token }) => {
  const order = await orderFor(req, token);
  await setStatus(order.id, "CANCELLED", "customer", "Cancelled by customer", "NEW");
});
