"use client";
import { useLang, useLive, useLoad } from "@/components/client";
import { addLine, useCart } from "@/components/cart";
import { SiteHeader } from "@/components/SiteHeader";
import type { Category, Item } from "@/lib/types";

export default function Home() {
  const { t, name, money } = useLang();
  const { data: menu, reload } = useLoad<Category[]>("/api/menu");
  useLive(reload, 15000);
  const { setCart, count } = useCart();

  const featured = menu?.flatMap((c) => c.items.filter((i) => !i.soldOut).slice(0, 2)) ?? [];
  const add = (item: Item) => {
    if (item.groups.length) location.href = `/menu?item=${item.id}`;
    else setCart((c) => addLine(c, item.id, []));
  };

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-4">
      <SiteHeader cartCount={count} />

      <section className="rounded-3xl bg-amber-800 px-6 py-12 text-center text-white">
        <p className="text-6xl">☕</p>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">{t("Order from your table", "اطلب من ترابيزتك")}</h1>
        <p className="mx-auto mt-2 max-w-md">{t("Fresh coffee, cold drinks and desserts. No waiting in line.", "قهوة طازة ومشروبات وحلويات من غير طابور.")}</p>
        <a href="/menu" className="mt-5 inline-block rounded-full bg-white px-6 py-3 font-bold text-amber-800">{t("Start your order", "ابدأ طلبك")}</a>
      </section>

      <section className="grid grid-cols-3 gap-3 text-center">
        {[["🛒", t("Add to cart", "أضف للسلة")], ["🧾", t("Check your bill", "راجع الفاتورة")], ["🔔", t("Track your order", "تابع طلبك")]].map(([icon, text]) => (
          <div key={icon} className="card !p-3"><p className="text-3xl">{icon}</p><p className="text-sm font-semibold">{text}</p></div>
        ))}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">{t("Categories", "الأقسام")}</h2>
        <div className="grid grid-cols-3 gap-3">
          {menu?.filter((c) => c.items.length).map((c) => (
            <a key={c.id} href={`/menu?category=${c.id}`} className="card !p-3 text-center font-semibold hover:bg-stone-100">
              <span className="block text-4xl">{c.icon}</span>{name(c)}
            </a>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">{t("Featured", "مختاراتنا")}</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {featured.map((i) => (
            <div key={i.id} data-featured={i.nameEn} className="card flex flex-col items-center !p-3 text-center">
              {i.imageUrl
                ? <img src={i.imageUrl} alt="" className="h-20 w-20 rounded-full object-cover" />
                : <span aria-hidden className="text-5xl">{i.icon}</span>}
              <p className="mt-2 font-semibold">{name(i)}</p>
              <p className="py-2 font-bold text-amber-800">{money(i.price)}</p>
              <button className="btn mt-auto w-full" onClick={() => add(i)}>{t("Add to cart", "أضف للسلة")}</button>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
