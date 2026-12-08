import { orderFor } from "@/lib/access";
import { route } from "@/lib/http";

export const GET = route(async (req, { token }) => {
  const o = await orderFor(req, token);
  const { id, createdAt, tableNumber, status, paymentMethod, paymentStatus, total, notes, cancelReason, items } = o;
  return {
    id, createdAt, tableNumber, status, paymentMethod, paymentStatus, total, notes, cancelReason, items,
    instapay: process.env.INSTAPAY_ADDRESS ?? "",
    vodafone: process.env.VODAFONE_CASH_NUMBER ?? "",
  };
});
