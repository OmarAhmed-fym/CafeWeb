"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { LABELS } from "@/lib/flow";

type Lang = "en" | "ar";
const LangContext = createContext<{ lang: Lang; toggle: () => void }>({ lang: "en", toggle: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  useEffect(() => {
    try { if (localStorage.getItem("lang") === "ar") setLang("ar"); } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);
  const toggle = () => setLang((l) => {
    const next = l === "en" ? "ar" : "en";
    try { localStorage.setItem("lang", next); } catch {}
    return next;
  });
  return <LangContext.Provider value={{ lang, toggle }}>{children}</LangContext.Provider>;
}

export function useLang() {
  const { lang, toggle } = useContext(LangContext);
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en);
  const label = (key: string) => (LABELS[key] ? t(...LABELS[key]) : key);
  const name = (x: { nameEn: string; nameAr: string }) => t(x.nameEn, x.nameAr);
  const money = (p: number) => `${(p / 100).toLocaleString("en-US")} ${t("EGP", "ج.م")}`;
  return { lang, toggle, t, label, name, money };
}

export function LangButton() {
  const { lang, toggle } = useLang();
  return <button className="btn-light" onClick={toggle}>{lang === "en" ? "العربية" : "English"}</button>;
}

export async function api<T = unknown>(url: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  const res = await fetch(url, {
    method, cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Request failed"), { status: res.status });
  return data as T;
}

// refreshes on a timer while the tab is visible (works on serverless hosting)
export function useLive(onChange: () => void, ms = 4000) {
  const callback = useRef(onChange);
  callback.current = onChange;
  useEffect(() => {
    const run = () => { if (!document.hidden) callback.current(); };
    const timer = setInterval(run, ms);
    document.addEventListener("visibilitychange", run);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", run); };
  }, [ms]);
}

export async function logout() {
  await api("/api/auth/logout", {});
  // the next person on this device must not see the previous cart
  try { localStorage.removeItem("cart"); localStorage.removeItem("lastOrder"); sessionStorage.clear(); } catch {}
  location.href = "/login";
}

export function useLoad<T>(url: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  const reload = useCallback(() => {
    api<T>(url).then((d) => { setData(d); setError(""); }).catch((e) => {
      if (e.status === 401) location.href = "/login";
      else setError(e.message);
    });
  }, [url]);
  useEffect(reload, [reload]);
  return { data, error, reload };
}
