"use client";
import { use } from "react";
import { useLang, useLive, useLoad } from "@/components/client";
import type { Order } from "@/lib/types";

export default function Receipt({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const { t, name, money, label } = useLang();
  const { data: o, error, reload } = useLoad<Order>(`/api/orders/${token}`);
  useLive(reload);
  if (!o) return <main className="p-6">{error || t("Loading…", "جاري التحميل…")}</main>;

  const title =
    o.status === "CANCELLED" ? t("Cancelled order", "طلب ملغي")
    : o.paymentStatus === "PAID" ? t("Payment receipt", "إيصال دفع")
    : o.paymentStatus === "REFUNDED" ? t("Refund receipt", "إيصال استرداد")
    : t("Bill (not paid yet)", "فاتورة (لم تُدفع)");

  return (
    <main className="mx-auto max-w-sm space-y-3 p-4">
      <article className="card space-y-3 print:border-0 print:shadow-none">
        <header className="text-center">
          <p className="text-3xl">☕</p>
          <h1 className="text-xl font-bold">{t("Our Cafe", "كافيهنا")}</h1>
          <p className="font-semibold">{title}</p>
        </header>
        <div className="border-y border-dashed border-stone-400 py-2 text-sm">
          <p>{t("Receipt no.", "رقم الإيصال")} {String(o.id).padStart(5, "0")}</p>
          <p>{t("Date", "التاريخ")}: <span dir="ltr">{new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Africa/Cairo" })}</span></p>
          <p>{t("Table", "ترابيزة")}: {o.tableNumber}</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-start text-stone-500">
              <th className="text-start">{t("Item", "الصنف")}</th><th>{t("Qty", "الكمية")}</th><th>{t("Price", "السعر")}</th><th className="text-end">{t("Amount", "المبلغ")}</th>
            </tr>
          </thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id} className="align-top">
                <td className="py-1">{name(i)}<span className="block text-xs text-stone-500">{t(i.optionsEn, i.optionsAr)}</span></td>
                <td className="text-center">{i.quantity}</td>
                <td className="text-center">{i.unitPrice / 100}</td>
                <td className="text-end">{money(i.unitPrice * i.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border-t border-dashed border-stone-400 pt-2">
          <p className="flex justify-between text-lg font-bold"><span>{t("Total", "الإجمالي")}</span><span>{money(o.total)}</span></p>
          <p className="text-sm">{t("Payment", "الدفع")}: {label(o.paymentMethod)} · {label(o.paymentStatus)}</p>
        </div>
        <p className="text-center text-sm">{t("Thank you!", "شكراً لزيارتكم!")}</p>
      </article>
      <div className="flex gap-2 print:hidden">
        <button className="btn flex-1" onClick={() => window.print()}>{t("Print / Save PDF", "طباعة / حفظ PDF")}</button>
        <a className="btn-light" href={`/order/${token}`}>{t("Back", "رجوع")}</a>
      </div>
    </main>
  );
}
