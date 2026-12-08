"use client";
import { useState } from "react";
import { api, useLang, useLoad } from "@/components/client";
import type { Category, Item } from "@/lib/types";

const ICONS = ["☕", "🥛", "🍵", "🧋", "🥤", "🧃", "🥭", "🍓", "🍋", "🧊", "🍰", "🍫", "🍩", "🍪", "🥐", "🥪", "🍕", "🍔", "🥗", "🍨", "🍽️"];

type Choice = { nameEn: string; nameAr: string; price: number };
type Draft = Omit<Item, "id" | "groups" | "price"> & {
  id?: number; price: number;
  groups: { nameEn: string; nameAr: string; required: boolean; multiple: boolean; options: Choice[] }[];
};

export function MenuEditor() {
  const { t, name, money } = useLang();
  const { data, reload } = useLoad<Category[]>("/api/menu");
  const [draft, setDraft] = useState<Draft>();

  const send = (body: object) =>
    api("/api/admin/menu", body).then(() => { reload(); return true; }).catch((e) => { alert(e.message); return false; });

  function editCategory(c?: Category) {
    const nameEn = prompt("Category name (English)", c?.nameEn);
    const nameAr = nameEn && prompt("اسم القسم بالعربي", c?.nameAr);
    const icon = nameAr && prompt(`Icon (emoji), e.g. ${ICONS.slice(0, 8).join(" ")}`, c?.icon ?? "🍽️");
    if (nameEn && nameAr && icon) send({ action: "saveCategory", id: c?.id, nameEn, nameAr, icon, sort: c?.sort ?? data?.length ?? 0 });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const { id, ...d } = draft!;
    const item = {
      categoryId: d.categoryId, nameEn: d.nameEn, nameAr: d.nameAr, descriptionEn: d.descriptionEn, descriptionAr: d.descriptionAr,
      price: d.price, imageUrl: d.imageUrl, soldOut: d.soldOut, icon: d.icon,
      groups: d.groups.map((g) => ({
        nameEn: g.nameEn, nameAr: g.nameAr, required: g.required, multiple: g.multiple,
        options: g.options.map((o) => ({ nameEn: o.nameEn, nameAr: o.nameAr, price: o.price })),
      })),
    };
    if (await send({ action: "saveItem", id, item })) setDraft(undefined);
  }

  const up = (patch: Partial<Draft>) => setDraft({ ...draft!, ...patch });
  const upGroup = (g: number, patch: Partial<Draft["groups"][number]>) => up({ groups: draft!.groups.map((x, i) => (i === g ? { ...x, ...patch } : x)) });
  const upChoice = (g: number, c: number, patch: Partial<Choice>) =>
    upGroup(g, { options: draft!.groups[g].options.map((x, i) => (i === c ? { ...x, ...patch } : x)) });
  const pounds = (v: string) => Math.round(Number(v) * 100);
  const names = (v: { nameEn: string; nameAr: string }, change: (p: { nameEn?: string; nameAr?: string }) => void) => (
    <>
      <input required placeholder="Name (English)" value={v.nameEn} onChange={(e) => change({ nameEn: e.target.value })} />
      <input required dir="rtl" placeholder="الاسم بالعربي" value={v.nameAr} onChange={(e) => change({ nameAr: e.target.value })} />
    </>
  );

  if (draft) return (
    <form onSubmit={save} className="card space-y-3">
      <div className="grid gap-2 md:grid-cols-2">
        {names(draft, up)}
        <input placeholder="Description (English)" value={draft.descriptionEn} onChange={(e) => up({ descriptionEn: e.target.value })} />
        <input dir="rtl" placeholder="الوصف بالعربي" value={draft.descriptionAr} onChange={(e) => up({ descriptionAr: e.target.value })} />
        <label>{t("Price (EGP)", "السعر")}<input className="w-full" type="number" min={0} step="0.01" required defaultValue={draft.price / 100} onChange={(e) => up({ price: pounds(e.target.value) })} /></label>
        <label>{t("Category", "القسم")}
          <select className="w-full" value={draft.categoryId} onChange={(e) => up({ categoryId: Number(e.target.value) })}>
            {data?.map((c) => <option key={c.id} value={c.id}>{name(c)}</option>)}
          </select>
        </label>
        <input className="md:col-span-2" placeholder={t("Photo link (https://… or /photo.jpg)", "رابط الصورة")} value={draft.imageUrl} onChange={(e) => up({ imageUrl: e.target.value })} />
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="text-sm">{t("Icon", "الأيقونة")}</span>
        {ICONS.map((i) => (
          <button key={i} type="button" aria-pressed={draft.icon === i} onClick={() => up({ icon: i })}
            className={`h-10 w-10 cursor-pointer rounded-lg border text-xl ${draft.icon === i ? "border-amber-800 bg-amber-100" : "border-stone-200"}`}>{i}</button>
        ))}
      </div>
      <label className="flex gap-2"><input type="checkbox" checked={draft.soldOut} onChange={(e) => up({ soldOut: e.target.checked })} />{t("Sold out", "خلص")}</label>

      {draft.groups.map((g, gi) => (
        <fieldset key={gi} className="space-y-2 rounded-lg border border-stone-300 p-3">
          <div className="flex flex-wrap items-center gap-2">
            {names(g, (p) => upGroup(gi, p))}
            <label className="flex gap-1"><input type="checkbox" checked={g.required} onChange={(e) => upGroup(gi, { required: e.target.checked })} />{t("Required", "إجباري")}</label>
            <label className="flex gap-1"><input type="checkbox" checked={g.multiple} onChange={(e) => upGroup(gi, { multiple: e.target.checked })} />{t("Multiple", "أكثر من اختيار")}</label>
            <button type="button" className="btn-danger" onClick={() => up({ groups: draft.groups.filter((_, i) => i !== gi) })}>✕</button>
          </div>
          {g.options.map((c, ci) => (
            <div key={`${g.options.length}-${ci}`} className="flex flex-wrap gap-2 ps-4">
              {names(c, (p) => upChoice(gi, ci, p))}
              <input className="w-28" type="number" min={0} step="0.01" aria-label="extra price" defaultValue={c.price / 100} onChange={(e) => upChoice(gi, ci, { price: pounds(e.target.value) })} />
              <button type="button" className="btn-light" onClick={() => upGroup(gi, { options: g.options.filter((_, i) => i !== ci) })}>✕</button>
            </div>
          ))}
          <button type="button" className="btn-light" onClick={() => upGroup(gi, { options: [...g.options, { nameEn: "", nameAr: "", price: 0 }] })}>+ {t("Choice", "اختيار")}</button>
        </fieldset>
      ))}
      <button type="button" className="btn-light" onClick={() => up({ groups: [...draft.groups, { nameEn: "", nameAr: "", required: false, multiple: false, options: [{ nameEn: "", nameAr: "", price: 0 }] }] })}>
        + {t("Option group (size, sugar…)", "مجموعة اختيارات")}
      </button>
      <div className="flex gap-2">
        <button className="btn">{t("Save", "حفظ")}</button>
        <button type="button" className="btn-light" onClick={() => setDraft(undefined)}>{t("Back", "رجوع")}</button>
      </div>
    </form>
  );

  return (
    <div className="space-y-3">
      <button className="btn" onClick={() => editCategory()}>+ {t("Category", "قسم")}</button>
      {data?.map((c) => (
        <div key={c.id} className="card space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="flex-1 font-bold">{c.icon} {name(c)}</h3>
            <button className="btn-light" onClick={() => setDraft({ categoryId: c.id, nameEn: "", nameAr: "", descriptionEn: "", descriptionAr: "", price: 0, imageUrl: "", icon: c.icon, soldOut: false, groups: [] })}>+ {t("Item", "صنف")}</button>
            <button className="btn-light" onClick={() => editCategory(c)}>{t("Rename", "تعديل")}</button>
            <button className="btn-light" onClick={() => confirm(t("Delete category?", "حذف القسم؟")) && send({ action: "deleteCategory", id: c.id })}>{t("Delete", "حذف")}</button>
          </div>
          {c.items.map((i) => (
            <div key={i.id} className="flex items-center gap-2 border-t border-stone-100 pt-2">
              <span className="flex-1">{i.icon} {name(i)} · {money(i.price)}{i.soldOut && ` · ${t("sold out", "خلص")}`}</span>
              <button className="btn-light" onClick={() => setDraft(i)}>{t("Edit", "تعديل")}</button>
              <button className="btn-light" onClick={() => confirm(t("Delete item?", "حذف الصنف؟")) && send({ action: "deleteItem", id: i.id })}>{t("Delete", "حذف")}</button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
