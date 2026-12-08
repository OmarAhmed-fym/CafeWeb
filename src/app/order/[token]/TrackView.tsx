"use client";
import { use } from "react";
import { api, LangButton, useLang, useLive, useLoad } from "@/components/client";
import type { Order } from "@/lib/types";

const STEPS = ["NEW", "ACCEPTED", "PREPARING", "READY", "DELIVERED"];

export default function Track({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { t, name, money, label } = useLang();
  const { data: o, error, reload } = useLoad<Order & { instapay: string; vodafone: string }>(`/api/orders/${token}`);
  useLive(reload);

  if (!o) return <main className="p-6">{error || t("Loading…", "جاري التحميل…")}</main>;
  const step = STEPS.indexOf(o.status);

  async function cancel() {
    if (!confirm(t("Cancel this order?", "تلغي الطلب؟"))) return;
    await api(`/api/orders/${token}/cancel`, {}).catch((e) => alert(e.message));
    reload();
  }

  return (
    <main className="mx-auto max-w-lg space-y-4 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("Order", "طلب")} #{o.id}</h1>
        <div className="flex gap-2"><a className="btn-light" href="/">{t("Home", "الرئيسية")}</a><LangButton /></div>
      </header>
      <p>{t("Table", "ترابيزة")} {o.tableNumber}</p>

      {o.status === "CANCELLED" ? (
        <div className="card border-red-300 text-red-700">{t("This order was cancelled.", "تم إلغاء الطلب.")} {o.cancelReason}</div>
      ) : (
        <ol className="card space-y-3">
          {STEPS.map((s, i) => (
            <li key={s} className={`flex items-center gap-3 ${i > step ? "text-stone-400" : "font-semibold"}`}>
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${i <= step ? "bg-green-700 text-white" : "bg-stone-200"}`}>
                {i <= step ? "✓" : i + 1}
              </span>
              {label(s)}
            </li>
          ))}
        </ol>
      )}

      <div className="card space-y-2">
        {o.items.map((i) => (
          <div key={i.id} className="flex justify-between gap-2">
            <span>{i.quantity}× {name(i)} <span className="text-xs text-stone-500">{t(i.optionsEn, i.optionsAr)}</span></span>
            <span className="shrink-0">{money(i.unitPrice * i.quantity)}</span>
          </div>
        ))}
        <p className="flex justify-between border-t pt-2 font-bold"><span>{t("Total", "الإجمالي")}</span><span>{money(o.total)}</span></p>
        <p className="text-sm">{label(o.paymentMethod)} · {label(o.paymentStatus)}</p>
        {o.paymentStatus === "UNPAID" && o.status !== "CANCELLED" && (o.paymentMethod === "INSTAPAY" || o.paymentMethod === "VODAFONE_CASH") && (
          <p className="rounded-lg bg-amber-50 p-3 text-sm">
            {t("Send the total to", "حوّل المبلغ على")} <b dir="ltr">{o.paymentMethod === "INSTAPAY" ? o.instapay : o.vodafone}</b>{" "}
            {t("and show the receipt to the staff.", "وورّي الإيصال للموظف.")}
          </p>
        )}
      </div>

      {o.status !== "CANCELLED" && (
        <a className="btn block text-center" href={`/order/${token}/receipt`}>🧾 {t("View receipt", "عرض الإيصال")}</a>
      )}
      {o.status === "NEW" && <button className="btn-danger w-full" onClick={cancel}>{t("Cancel order", "إلغاء الطلب")}</button>}
      <a className="btn-light block text-center" href={`/menu?table=${o.tableNumber}`}>{t("Order something else", "اطلب حاجة تانية")}</a>
    </main>
  );
}
