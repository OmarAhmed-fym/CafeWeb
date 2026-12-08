"use client";
import { useEffect, useState } from "react";
import { api, useLang, useLive, useLoad } from "@/components/client";
import { addLine, useCart, type CartLine } from "@/components/cart";
import { SiteHeader } from "@/components/SiteHeader";
import type { Category, Item } from "@/lib/types";

const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

export default function MenuPage() {
  const { t, name, money, label } = useLang();
  const { data: menu, error, reload } = useLoad<Category[]>("/api/menu");
  useLive(reload, 15000);
  const [table, setTable] = useState("");
  const { cart, setCart, ready, count } = useCart();
  const [review, setReview] = useState(false);
  const [open, setOpen] = useState<Item>();
  const [picked, setPicked] = useState<number[]>([]);
  const [payment, setPayment] = useState("CASH");
  const [notes, setNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [clientKey, setClientKey] = useState("");
  const [last, setLast] = useState("");
  const [active, setActive] = useState<number>();

  useEffect(() => {
    const query = new URLSearchParams(location.search);
    try {
      // remember the table from the QR code while the customer browses other pages
      const fromQr = query.get("table");
      if (fromQr) sessionStorage.setItem("table", fromQr);
      setTable(fromQr ?? sessionStorage.getItem("table") ?? "");
    } catch { setTable(query.get("table") ?? ""); }
    if (query.get("category")) setActive(Number(query.get("category")));
    try { setLast(localStorage.getItem("lastOrder") ?? ""); } catch {}
  }, []);
  // a new key only when the order content changes, so retries are not duplicated
  useEffect(() => setClientKey(newKey()), [cart, table, payment, notes]);

  const items = menu?.flatMap((c) => c.items) ?? [];
  const price = (l: CartLine) => {
    const item = items.find((i) => i.id === l.itemId);
    if (!item) return 0;
    const extra = item.groups.flatMap((g) => g.options).filter((o) => l.optionIds.includes(o.id));
    return (item.price + extra.reduce((s, o) => s + o.price, 0)) * l.quantity;
  };
  const total = cart.reduce((s, l) => s + price(l), 0);
  const optionsOf = (item: Item, l: CartLine) => item.groups.flatMap((g) => g.options).filter((o) => l.optionIds.includes(o.id));

  // drop saved lines whose item or option no longer exists, and open the item chosen on the home page
  useEffect(() => {
    if (!menu || !ready) return;
    setCart((c) => {
      const kept = c.filter((l) => {
        const item = items.find((i) => i.id === l.itemId);
        return item && !item.soldOut && optionsOf(item, l).length === l.optionIds.length;
      });
      return kept.length === c.length ? c : kept;
    });
    const wanted = items.find((i) => i.id === Number(new URLSearchParams(location.search).get("item")));
    if (wanted && !wanted.soldOut) {
      setPicked([]);
      setOpen(wanted);
      setActive(wanted.categoryId);
      history.replaceState(null, "", "/menu");
    }
  }, [menu, ready]);

  function add(item: Item, optionIds: number[]) {
    setCart((c) => addLine(c, item.id, optionIds));
    setOpen(undefined);
  }
  const change = (key: string, by: number) =>
    setCart((c) => c.map((l) => (l.key === key ? { ...l, quantity: Math.min(20, l.quantity + by) } : l)).filter((l) => l.quantity > 0));

  // first show the final bill, then send only after the customer confirms
  function showBill(e: React.FormEvent) {
    e.preventDefault();
    setProblem("");
    setReview(true);
  }

  async function submit() {
    setSending(true);
    setProblem("");
    try {
      const { token } = await api<{ token: string }>("/api/orders", {
        clientKey, tableNumber: Number(table), paymentMethod: payment, notes,
        items: cart.map(({ itemId, optionIds, quantity }) => ({ itemId, optionIds, quantity })),
      });
      try { localStorage.setItem("lastOrder", token); localStorage.removeItem("cart"); } catch {}
      location.href = `/order/${token}`;
    } catch (err) {
      setProblem((err as Error).message);
      setSending(false);
      setReview(false);
      reload();
    }
  }

  const missing = open?.groups.some((g) => g.required && !g.options.some((o) => picked.includes(o.id)));

  const categories = menu?.filter((c) => c.items.length) ?? [];
  const current = categories.some((c) => c.id === active) ? active : categories[0]?.id;

  return (
    <main className="mx-auto max-w-lg p-4 pb-24 lg:max-w-6xl">
      <SiteHeader cartCount={count} />
      <h1 className="mb-3 text-2xl font-bold">{t("Our Menu", "المنيو")}</h1>
      {last && <a className="mb-3 block text-amber-800 underline" href={`/order/${last}`}>{t("Track my last order", "تابع آخر طلب")}</a>}
      {error && <p className="text-red-700">{error}</p>}
      {!menu && !error && <p>{t("Loading…", "جاري التحميل…")}</p>}

      {/* phone: category buttons. wide screen: every category is its own column */}
      <nav className="sticky top-0 z-[5] -mx-4 mb-3 flex gap-2 overflow-x-auto bg-stone-50 px-4 py-2 lg:hidden">
        {categories.map((c) => (
          <button key={c.id} onClick={() => setActive(c.id)} aria-pressed={c.id === current}
            className={`flex min-w-24 flex-1 cursor-pointer flex-col items-center rounded-2xl border p-2 text-sm font-semibold ${c.id === current ? "border-amber-800 bg-amber-800 text-white" : "border-stone-200 bg-white"}`}>
            <span className="text-3xl">{c.icon}</span>
            {name(c)}
          </button>
        ))}
      </nav>

      <div className="mb-6 grid items-start gap-4 lg:grid-cols-3">
        {categories.map((c) => (
          <section key={c.id} className={`${c.id === current ? "" : "hidden"} lg:block lg:rounded-3xl lg:bg-stone-100 lg:p-3`}>
            <h2 className="mb-3 hidden items-center justify-center gap-2 rounded-2xl bg-amber-800 p-3 text-lg font-bold text-white lg:flex">
              <span className="text-2xl">{c.icon}</span>{name(c)}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {c.items.map((i) => (
                <div key={i.id} className={`card flex flex-col items-center !p-3 text-center ${i.soldOut ? "opacity-50" : ""}`}>
                  {i.imageUrl
                    ? <img src={i.imageUrl} alt="" className="h-20 w-20 rounded-full object-cover" />
                    : <span aria-hidden className="flex h-20 w-20 items-center justify-center rounded-full bg-stone-100 text-5xl">{i.icon}</span>}
                  <p className="mt-2 font-semibold">{name(i)}</p>
                  <p className="text-xs text-stone-500">{t(i.descriptionEn, i.descriptionAr)}</p>
                  <p className="mt-auto py-2 font-bold text-amber-800">{money(i.price)}</p>
                  <button className="btn w-full" disabled={i.soldOut}
                    onClick={() => { if (i.groups.length) { setPicked([]); setOpen(i); } else add(i, []); }}>
                    {i.soldOut ? t("Sold out", "خلص") : t("Add", "أضف")}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {open && (
        <div className="fixed inset-0 z-10 flex items-end justify-center bg-black/50" onClick={() => setOpen(undefined)}>
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="mb-3 text-xl font-bold">{open.icon} {name(open)}</h3>
            {open.groups.map((g) => (
              <fieldset key={g.id} className="mb-3">
                <legend className="font-semibold">{name(g)}{g.required && " *"}</legend>
                {g.options.map((o) => (
                  <label key={o.id} className="flex items-center gap-2 py-1.5">
                    <input type={g.multiple ? "checkbox" : "radio"} name={`g${g.id}`} checked={picked.includes(o.id)}
                      onChange={(e) => setPicked((p) => {
                        const others = g.multiple ? p.filter((x) => x !== o.id) : p.filter((x) => !g.options.some((y) => y.id === x));
                        return e.target.checked ? [...others, o.id] : others;
                      })} />
                    <span className="flex-1">{name(o)}</span>
                    {o.price > 0 && <span className="text-sm">+{money(o.price)}</span>}
                  </label>
                ))}
              </fieldset>
            ))}
            <button className="btn w-full" disabled={missing} onClick={() => add(open, picked)}>{t("Add to order", "أضف للطلب")}</button>
          </div>
        </div>
      )}

      {cart.length > 0 && (
        <form id="cart" onSubmit={showBill} className="card mx-auto max-w-lg space-y-3">
          <h2 className="text-lg font-bold">{t("Your order", "طلبك")}</h2>
          {cart.map((l) => {
            const item = items.find((i) => i.id === l.itemId);
            if (!item) return null;
            const options = optionsOf(item, l);
            return (
              <div key={l.key} className="flex items-center gap-2">
                <div className="flex-1">
                  <p>{item.icon} {name(item)}</p>
                  <p className="text-xs text-stone-500">{options.map(name).join(" • ")}</p>
                </div>
                <button type="button" className="btn-light" aria-label="less" onClick={() => change(l.key, -1)}>−</button>
                <span>{l.quantity}</span>
                <button type="button" className="btn-light" aria-label="more" onClick={() => change(l.key, 1)}>+</button>
                <span className="w-20 text-end text-sm">{money(price(l))}</span>
              </div>
            );
          })}
          <label className="block">{t("Table number", "رقم الترابيزة")}
            <input className="mt-1 w-full" type="number" min={1} required value={table} onChange={(e) => setTable(e.target.value)} />
          </label>
          <label className="block">{t("Payment method", "طريقة الدفع")}
            <select className="mt-1 w-full" value={payment} onChange={(e) => setPayment(e.target.value)}>
              {["CASH", "CARD", "INSTAPAY", "VODAFONE_CASH"].map((m) => <option key={m} value={m}>{label(m)}</option>)}
            </select>
          </label>
          <textarea className="w-full" maxLength={300} placeholder={t("Notes (optional)", "ملاحظات (اختياري)")} value={notes} onChange={(e) => setNotes(e.target.value)} />
          {problem && <p role="alert" className="text-red-700">{problem}</p>}
          <button id="place" className="btn w-full">{t("View final bill", "عرض الفاتورة")} · {money(total)}</button>
        </form>
      )}
      {review && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/50 p-4">
          <div role="dialog" aria-modal="true" className="card max-h-[90vh] w-full max-w-md space-y-2 overflow-y-auto">
            <h3 className="text-center text-xl font-bold">🧾 {t("Your bill", "الفاتورة")}</h3>
            <p className="text-center text-sm">{t("Table", "ترابيزة")} {table} · {label(payment)}</p>
            {cart.map((l) => {
              const item = items.find((i) => i.id === l.itemId);
              if (!item) return null;
              return (
                <div key={l.key} className="flex justify-between gap-2 border-b border-dashed border-stone-300 pb-1">
                  <span>{l.quantity}× {name(item)} <span className="text-xs text-stone-500">{optionsOf(item, l).map(name).join(" • ")}</span></span>
                  <span className="shrink-0">{money(price(l))}</span>
                </div>
              );
            })}
            <p className="flex justify-between text-lg font-bold"><span>{t("Total", "الإجمالي")}</span><span>{money(total)}</span></p>
            <button id="confirm" className="btn w-full" disabled={sending} onClick={submit}>
              {sending ? t("Sending…", "جاري الإرسال…") : t("Confirm order", "تأكيد الطلب")}
            </button>
            <button className="btn-light w-full" disabled={sending} onClick={() => setReview(false)}>{t("Back to cart", "رجوع للسلة")}</button>
          </div>
        </div>
      )}
      {cart.length > 0 && (
        <a href="#cart" className="btn fixed inset-x-4 bottom-4 mx-auto max-w-lg text-center shadow-lg">
          {t("View order", "عرض الطلب")} ({count}) · {money(total)}
        </a>
      )}
    </main>
  );
}
