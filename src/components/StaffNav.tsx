"use client";
import { LangButton, logout, useLang } from "./client";

export function StaffNav({ admin, children }: { admin: boolean; children?: React.ReactNode }) {
  const { t } = useLang();
  return (
    <nav className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
      <a className="btn-light" href="/staff">{t("Orders", "الطلبات")}</a>
      {admin && <a className="btn-light" href="/admin">{t("Admin", "الإدارة")}</a>}
      {children}
      <span className="flex-1" />
      <LangButton />
      <button className="btn-light" onClick={() => logout()}>{t("Log out", "خروج")}</button>
    </nav>
  );
}
