"use client";
import { useState } from "react";
import { useLang, useLoad } from "@/components/client";
import type { Order } from "@/lib/types";

type Pair = [string, number];
type Data = {
  total: number;
  orders: (Order & { events: { id: number; value: string; actor: string; at: string }[] })[];
  report: {
    orders: number; sales: number; cancelled: number; avgPrepMinutes: number | null;
    daily: Pair[]; monthly: Pair[]; bestSellers: Pair[]; peakHours: Pair[]; cancelReasons: Pair[];
  };
};

export function History() {
  const { t, name, money, label } = useLang();
  const [filters, setFilters] = useState({ from: "", to: "", status: "", payment: "", table: "", search: "" });
  const query = new URLSearchParams(filters).toString();
  const { data, error } = useLoad<Data>(`/api/admin/history?${query}`);
  const set = (key: keyof typeof filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters({ ...filters, [key]: e.target.value });
  const r = data?.report;

  const list = (title: string, rows: Pair[], format: (n: number) => string = String) => (
    <div className="card">
      <h3 className="mb-2 font-bold">{title}</h3>
      <div className="max-h-56 overflow-y-auto text-sm">
        {rows.length === 0 && "—"}
        {rows.map(([k, v]) => <p key={k} className="flex justify-between gap-2 border-b border-stone-100 py-1"><span>{k}</span><span>{format(v)}</span></p>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-end gap-2">
        <label className="text-sm">{t("From", "من")}<br /><input type="date" value={filters.from} onChange={set("from")} /></label>
        <label className="text-sm">{t("To", "إلى")}<br /><input type="date" value={filters.to} onChange={set("to")} /></label>
        <select value={filters.status} onChange={set("status")}>
          <option value="">{t("All statuses", "كل الحالات")}</option>
          {["NEW", "ACCEPTED", "PREPARING", "READY", "DELIVERED", "CANCELLED"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        <select value={filters.payment} onChange={set("payment")}>
          <option value="">{t("All payments", "كل طرق الدفع")}</option>
          {["CASH", "CARD", "INSTAPAY", "VODAFONE_CASH"].map((s) => <option key={s} value={s}>{label(s)}</option>)}
        </select>
        <input className="w-24" type="number" min={1} placeholder={t("Table", "ترابيزة")} value={filters.table} onChange={set("table")} />
        <input placeholder={t("Search item, note, #", "بحث")} value={filters.search} onChange={set("search")} />
        <a className="btn" href={`/api/admin/export?format=xlsx&${query}`}>Excel</a>
        <a className="btn-light" href={`/api/admin/export?${query}`}>CSV</a>
      </div>
      {error && <p className="text-red-700">{error}</p>}
      {r && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[[t("Paid sales", "المبيعات المدفوعة"), money(r.sales)], [t("Orders", "الطلبات"), r.orders],
              [t("Cancelled", "الملغية"), r.cancelled], [t("Avg prep (min)", "متوسط التحضير (دقيقة)"), r.avgPrepMinutes ?? "—"]].map(([k, v]) => (
              <div key={k} className="card"><p className="text-sm text-stone-500">{k}</p><p className="text-2xl font-bold">{v}</p></div>
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {list(t("Daily sales", "المبيعات اليومية"), r.daily, money)}
            {list(t("Monthly sales", "المبيعات الشهرية"), r.monthly, money)}
            {list(t("Best sellers", "الأكثر مبيعاً"), r.bestSellers)}
            {list(t("Orders by hour", "الطلبات حسب الساعة"), r.peakHours)}
            {list(t("Cancel reasons", "أسباب الإلغاء"), r.cancelReasons)}
          </div>
          <div className="card overflow-x-auto">
            <h3 className="mb-2 font-bold">{t("Order history", "سجل الطلبات")} ({data.total})</h3>
            {data.total > data.orders.length && <p className="text-sm text-stone-500">{t("Showing the latest 200. Export includes all.", "يظهر آخر ٢٠٠. التصدير يشمل الكل.")}</p>}
            <table className="w-full text-sm">
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id} className="border-b border-stone-100 align-top">
                    <td className="p-1">#{o.id}</td>
                    <td className="p-1">{new Date(o.createdAt).toLocaleString("en-GB", { timeZone: "Africa/Cairo" })}</td>
                    <td className="p-1">{t("T", "ت")}{o.tableNumber}</td>
                    <td className="p-1">
                      <details>
                        <summary>{o.items.map((i) => `${i.quantity}× ${name(i)}`).join(", ")}</summary>
                        {o.events.sort((a, b) => a.id - b.id).map((e) => (
                          <p key={e.id} className="text-stone-500">{label(e.value)} · {e.actor} · {new Date(e.at).toLocaleTimeString("en-GB", { timeZone: "Africa/Cairo" })}</p>
                        ))}
                        {o.cancelReason && <p className="text-red-700">{o.cancelReason}</p>}
                      </details>
                    </td>
                    <td className="p-1">{money(o.total)}</td>
                    <td className="p-1">{label(o.paymentMethod)} · {label(o.paymentStatus)}</td>
                    <td className="p-1">{label(o.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
