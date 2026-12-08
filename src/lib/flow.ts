// shared by server and browser
export type OrderStatus = "NEW" | "ACCEPTED" | "PREPARING" | "READY" | "DELIVERED" | "CANCELLED";
export type PaymentStatus = "UNPAID" | "PAID" | "REFUNDED";

export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export const NEXT_PAYMENT: Record<PaymentStatus, PaymentStatus[]> = {
  UNPAID: ["PAID"],
  PAID: ["REFUNDED", "UNPAID"],
  REFUNDED: [],
};

export const LABELS: Record<string, [string, string]> = {
  NEW: ["New", "جديد"], ACCEPTED: ["Accepted", "تم القبول"], PREPARING: ["Preparing", "قيد التحضير"],
  READY: ["Ready", "جاهز"], DELIVERED: ["Delivered", "تم التسليم"], CANCELLED: ["Cancelled", "ملغي"],
  UNPAID: ["Unpaid", "غير مدفوع"], PAID: ["Paid", "مدفوع"], REFUNDED: ["Refunded", "مسترد"],
  CASH: ["Cash", "كاش"], CARD: ["Card at table", "فيزا عند الطاولة"],
  INSTAPAY: ["InstaPay", "إنستاباي"], VODAFONE_CASH: ["Vodafone Cash", "فودافون كاش"],
};
