import { z } from "zod";
import { requireUser, route } from "@/lib/http";
import { setPayment, setStatus } from "@/lib/orders";

const body = z.union([
  z.object({ status: z.enum(["ACCEPTED", "PREPARING", "READY", "DELIVERED", "CANCELLED"]), reason: z.string().max(200).optional() }),
  z.object({ paymentStatus: z.enum(["UNPAID", "PAID", "REFUNDED"]) }),
]);

export const PATCH = route(async (req, params) => {
  const user = await requireUser(req);
  const id = z.coerce.number().int().positive().parse(params.id);
  const change = body.parse(await req.json());
  await ("status" in change
    ? setStatus(id, change.status, user.username, change.reason)
    : setPayment(id, change.paymentStatus, user.username));
});
