"use client";
import { api, useLang, useLoad } from "@/components/client";

export function Tables() {
  const { t } = useLang();
  const { data, reload } = useLoad<{ number: number; active: boolean; url: string; qr: string }[]>("/api/admin/tables");
  const save = (number: number, active: boolean) => api("/api/admin/tables", { number, active }).then(reload).catch((e) => alert(e.message));
  return (
    <div className="space-y-3">
      <div className="flex gap-2 print:hidden">
        <button className="btn" onClick={() => save(Number(prompt(t("Table number", "رقم الترابيزة"))), true)}>+ {t("Table", "ترابيزة")}</button>
        <button className="btn-light" onClick={() => window.print()}>{t("Print QR codes", "اطبع الأكواد")}</button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 print:grid-cols-3">
        {data?.map((x) => (
          <div key={x.number} className={`card break-inside-avoid text-center ${x.active ? "" : "opacity-40 print:hidden"}`}>
            <p className="text-lg font-bold">{t("Table", "ترابيزة")} {x.number}</p>
            <img src={x.qr} alt={`QR table ${x.number}`} className="w-full" />
            <p className="text-sm">{t("Scan to order", "امسح للطلب")}</p>
            <p dir="ltr" className="text-xs break-all text-stone-500 print:hidden">{x.url}</p>
            <button className="btn-light mt-2 print:hidden" onClick={() => save(x.number, !x.active)}>{x.active ? t("Disable", "إيقاف") : t("Enable", "تفعيل")}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Users() {
  const { t } = useLang();
  const { data, reload } = useLoad<{ id: number; username: string; role: string; active: boolean }[]>("/api/admin/users");
  const save = (body: object) => api("/api/admin/users", body).then(() => { reload(); return true; }).catch((e) => { alert(e.message); return false; });

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await save(Object.fromEntries(new FormData(form)))) form.reset();
  }

  return (
    <div className="space-y-3">
      <form onSubmit={create} className="card flex flex-wrap gap-2">
        <input name="username" required minLength={3} placeholder={t("Username", "اسم المستخدم")} autoComplete="off" />
        <input name="password" type="password" required minLength={8} placeholder={t("Password (8+)", "كلمة السر")} autoComplete="new-password" />
        <select name="role"><option value="STAFF">Staff</option><option value="ADMIN">Admin</option></select>
        <button className="btn">{t("Add", "أضف")}</button>
      </form>
      {data?.map((u) => (
        <div key={u.id} className="card flex flex-wrap items-center gap-2">
          <span className="flex-1">{u.username} · {u.role}{!u.active && ` · ${t("disabled", "موقوف")}`}</span>
          <button className="btn-light" onClick={() => { const password = prompt(t("New password (8+)", "كلمة سر جديدة")); if (password) save({ id: u.id, password }); }}>{t("Reset password", "تغيير كلمة السر")}</button>
          <button className="btn-light" onClick={() => save({ id: u.id, active: !u.active })}>{u.active ? t("Disable", "إيقاف") : t("Enable", "تفعيل")}</button>
        </div>
      ))}
    </div>
  );
}
