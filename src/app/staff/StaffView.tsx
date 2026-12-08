"use client";
import { useEffect, useRef, useState } from "react";
import { api, useLang, useLive, useLoad } from "@/components/client";
import { StaffNav } from "@/components/StaffNav";
import { NEXT_STATUS } from "@/lib/flow";
import type { Category, Order } from "@/lib/types";

const COLUMNS = ["NEW", "ACCEPTED", "PREPARING", "READY", "DELIVERED", "CANCELLED"];

export default function Staff() {
  const { t, name, money, label } = useLang();
  const { data, error, reload } = useLoad<{ role: string; orders: Order[] }>("/api/staff/orders");
  const menu = useLoad<Category[]>("/api/menu");
  useLive(reload);
  const [audio, setAudio] = useState<AudioContext>();
  const [now, setNow] = useState(Date.now());
  const [stock, setStock] = useState(false);
  const newest = useRef<number>(undefined);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!data) return;
    const top = Math.max(0, ...data.orders.map((o) => o.id));
    if (newest.current !== undefined && top > newest.current && audio) {
      for (const start of [0, 0.25]) {
        const osc = audio.createOscillator();
        osc.frequency.value = 880;
        osc.connect(audio.destination);
        osc.start(audio.currentTime + start);
        osc.stop(audio.currentTime + start + 0.15);
      }
    }
    newest.current = top;
  }, [data, audio]);

  async function update(id: number, body: object) {
    await api(`/api/staff/orders/${id}`, body, "PATCH").catch((e) => alert(e.message));
    reload();
  }
  function cancel(id: number) {
    const reason = prompt(t("Why cancel this order?", "سبب الإلغاء؟"))?.trim();
    if (reason) update(id, { status: "CANCELLED", reason });
  }

  return (
    <main className="p-4">
      <StaffNav admin={data?.role === "ADMIN"}>
        <button className="btn-light" onClick={() => setAudio(audio ? undefined : new AudioContext())}>
          {audio ? `🔔 ${t("Sound on", "الصوت شغال")}` : `🔕 ${t("Enable sound", "شغّل الصوت")}`}
        </button>
        <button className="btn-light" onClick={() => setStock(!stock)}>{t("Sold out items", "الأصناف الخلصانة")}</button>
      </StaffNav>
      {error && <p className="text-red-700">{error}</p>}

      {stock && (
        <div className="card mb-4 flex flex-wrap gap-2">
          {menu.data?.flatMap((c) => c.items).map((i) => (
            <button key={i.id} className={i.soldOut ? "btn-danger" : "btn-light"}
              onClick={() => api("/api/staff/soldout", { id: i.id, soldOut: !i.soldOut }).then(menu.reload).catch((e) => alert(e.message))}>
              {name(i)}{i.soldOut && ` · ${t("sold out", "خلص")}`}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {COLUMNS.map((status) => {
          const orders = data?.orders.filter((o) => o.status === status) ?? [];
          if (status === "DELIVERED" || status === "CANCELLED") orders.reverse();
          return (
            <section key={status} className="rounded-xl bg-stone-200/60 p-2">
              <h2 className="mb-2 font-bold">{label(status)} ({orders.length})</h2>
              <div className="space-y-2">
                {orders.map((o) => {
                  const next = NEXT_STATUS[o.status as keyof typeof NEXT_STATUS].find((s) => s !== "CANCELLED");
                  const minutes = Math.max(0, Math.floor((now - Date.parse(o.createdAt)) / 60000));
                  return (
                    <article key={o.id} data-order={o.id} className="card space-y-2 !p-3 text-sm">
                      <p className="flex justify-between text-base font-bold">
                        <span>#{o.id} · {t("Table", "ترابيزة")} {o.tableNumber}</span>
                        {next && <span className={minutes >= 15 ? "text-red-700" : "text-stone-500"}>{minutes}{t("m", "د")}</span>}
                      </p>
                      <ul>
                        {o.items.map((i) => (
                          <li key={i.id}>{i.quantity}× {name(i)} <span className="text-stone-500">{t(i.optionsEn, i.optionsAr)}</span></li>
                        ))}
                      </ul>
                      {o.notes && <p className="rounded bg-amber-100 p-1">📝 {o.notes}</p>}
                      {o.cancelReason && <p className="text-red-700">{o.cancelReason}</p>}
                      <p>{money(o.total)} · {label(o.paymentMethod)} · <b className={o.paymentStatus === "PAID" ? "text-green-700" : "text-red-700"}>{label(o.paymentStatus)}</b></p>
                      <div className="flex flex-wrap gap-1">
                        {next && <button className="btn !px-3 text-sm" onClick={() => update(o.id, { status: next })}>→ {label(next)}</button>}
                        {o.paymentStatus === "UNPAID" && o.status !== "CANCELLED" && (
                          <button className="btn-light" onClick={() => update(o.id, { paymentStatus: "PAID" })}>{t("Mark paid", "تم الدفع")}</button>
                        )}
                        {o.paymentStatus === "PAID" && (
                          <button className="btn-light" onClick={() => confirm(t("Refund this order?", "استرداد المبلغ؟")) && update(o.id, { paymentStatus: "REFUNDED" })}>{t("Refund", "استرداد")}</button>
                        )}
                        {next && <button className="btn-danger" onClick={() => cancel(o.id)}>{t("Cancel", "إلغاء")}</button>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
