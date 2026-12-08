"use client";
import { useLang, useLoad } from "@/components/client";
import { useCart } from "@/components/cart";
import { SiteHeader } from "@/components/SiteHeader";

type Data = { name: string; orders: { id: number; token: string; createdAt: string; status: string; total: number }[] };

export default function Account() {
  const { t, label, money } = useLang();
  const { count } = useCart();
  const { data, error } = useLoad<Data>("/api/account");
  return (
    <main className="mx-auto max-w-lg space-y-3 p-4">
      <SiteHeader cartCount={count} />
      <h1 className="text-2xl font-bold">{t("My orders", "طلباتي")}</h1>
      {error && <p className="text-red-700">{error}</p>}
      {data?.orders.length === 0 && <p>{t("No orders yet.", "مفيش طلبات لسه.")}</p>}
      {data?.orders.map((o) => (
        <div key={o.id} className="card flex flex-wrap items-center gap-2">
          <div className="me-auto">
            <p className="font-bold">#{o.id} · {money(o.total)}</p>
            <p className="text-sm text-stone-500">{new Date(o.createdAt).toLocaleDateString("en-GB", { timeZone: "Africa/Cairo" })} · {label(o.status)}</p>
          </div>
          <a className="btn-light" href={`/order/${o.token}`}>{t("Track", "تابع")}</a>
          <a className="btn-light" href={`/order/${o.token}/receipt`}>{t("Receipt", "الإيصال")}</a>
        </div>
      ))}
    </main>
  );
}
