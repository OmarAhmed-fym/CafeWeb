"use client";
import { useState } from "react";
import { useLang, useLoad } from "@/components/client";
import { StaffNav } from "@/components/StaffNav";
import { History } from "./History";
import { MenuEditor } from "./MenuEditor";
import { Tables, Users } from "./Manage";

export default function Admin() {
  const { t } = useLang();
  const me = useLoad<{ role: string }>("/api/staff/orders");
  const [tab, setTab] = useState("data");
  const tabs = [["data", t("Data & reports", "البيانات والتقارير")], ["menu", t("Menu", "المنيو")], ["tables", t("Tables & QR", "الترابيزات")], ["users", t("Staff", "الموظفين")]];

  if (me.data && me.data.role !== "ADMIN") return <main className="p-4"><StaffNav admin={false} />{t("Admins only", "للمدير فقط")}</main>;
  return (
    <main className="mx-auto max-w-6xl p-4">
      <StaffNav admin />
      <div className="mb-4 flex flex-wrap gap-2 print:hidden">
        {tabs.map(([key, text]) => <button key={key} className={tab === key ? "btn" : "btn-light"} onClick={() => setTab(key)}>{text}</button>)}
      </div>
      {tab === "data" && <History />}
      {tab === "menu" && <MenuEditor />}
      {tab === "tables" && <Tables />}
      {tab === "users" && <Users />}
    </main>
  );
}
