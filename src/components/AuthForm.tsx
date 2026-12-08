"use client";
import { useState } from "react";
import { api, useLang } from "./client";
import { useCart } from "./cart";
import { SiteHeader } from "./SiteHeader";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { t } = useLang();
  const { count } = useCart();
  const [error, setError] = useState("");
  const register = mode === "register";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (register && data.password !== data.confirm) return setError(t("Passwords do not match", "كلمتا السر مش متطابقتين"));
    try {
      const { role } = await api<{ role: string }>(`/api/auth/${mode}`, data);
      // only follow links inside this site
      const next = new URLSearchParams(location.search).get("next");
      const safe = next && /^\/(?![\/\\])/.test(next) ? next : null;
      location.href = safe ?? (role !== "CUSTOMER" ? "/staff" : count ? "/menu#cart" : "/");
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-4">
      <SiteHeader cartCount={count} />
      <div className="card mx-auto mt-8 max-w-xs space-y-3">
        <h1 className="text-center text-2xl font-bold">{register ? t("Create account", "حساب جديد") : t("Log in", "تسجيل الدخول")}</h1>
        <form onSubmit={submit} className="space-y-3">
          {register && <input className="w-full" name="name" required minLength={2} autoComplete="name" placeholder={t("Your name", "اسمك")} />}
          <input className="w-full" name="username" autoComplete="username" required placeholder={t("Username", "اسم المستخدم")} />
          <input className="w-full" name="password" type="password" required minLength={register ? 8 : undefined}
            autoComplete={register ? "new-password" : "current-password"} placeholder={t("Password", "كلمة السر")} />
          {register && <input className="w-full" name="confirm" type="password" required autoComplete="new-password" placeholder={t("Confirm password", "تأكيد كلمة السر")} />}
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button id="auth" className="btn w-full">{register ? t("Register", "سجّل") : t("Log in", "دخول")}</button>
        </form>
        <a className="block text-center text-sm text-amber-800 underline" href={register ? "/login" : "/register"}
          onClick={(e) => { e.preventDefault(); location.href = (register ? "/login" : "/register") + location.search; }}>
          {register ? t("I already have an account", "عندي حساب") : t("Create a new account", "إنشاء حساب جديد")}
        </a>
      </div>
    </main>
  );
}
