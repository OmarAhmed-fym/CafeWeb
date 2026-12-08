"use client";
import { LangButton, logout, useLang, useLoad } from "./client";

export type Me = { user: { name: string; username: string; role: string } | null };

export function SiteHeader({ cartCount }: { cartCount: number }) {
  const { t } = useLang();
  const { data } = useLoad<Me>("/api/auth/me");
  const user = data?.user;
  return (
    <header className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
      <a href="/" className="me-auto text-xl font-bold">☕ {t("Our Cafe", "كافيهنا")}</a>
      {user && <a className="btn-light" href="/menu">{t("Menu", "المنيو")}</a>}
      {user && <a className="btn-light" href="/menu#cart">🛒 {t("Cart", "السلة")} ({cartCount})</a>}
      {data && !user && <a className="btn-light" href="/login">{t("Log in", "دخول")}</a>}
      {data && !user && <a className="btn" href="/register">{t("Register", "حساب جديد")}</a>}
      {user?.role === "CUSTOMER" && <a className="btn-light" href="/account">👤 {user.name || user.username}</a>}
      {user && user.role !== "CUSTOMER" && <a className="btn-light" href="/staff">{t("Dashboard", "لوحة التحكم")}</a>}
      {user && <button className="btn-light" onClick={() => logout()}>{t("Log out", "خروج")}</button>}
      <LangButton />
    </header>
  );
}
