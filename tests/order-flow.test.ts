// End-to-end API test. Needs the app running:  npm run dev   then   npm test
// Use a test database: it creates orders and menu entries.
import assert from "node:assert/strict";
import { test } from "node:test";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd(), true);
const BASE = process.env.TEST_URL || "http://localhost:3000";
let cookie = "";

async function call(path: string, body?: unknown, method = body ? "POST" : "GET", auth = true) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(auth && cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const type = res.headers.get("content-type") ?? "";
  const data: any = type.includes("json") ? await res.json() : new Uint8Array(await res.arrayBuffer());
  return { status: res.status, data, headers: res.headers };
}

let latte: any, tea: any;
const key = () => crypto.randomUUID();
const choose = (item: any) => item.groups.filter((g: any) => g.required).map((g: any) => g.options.at(-1).id);
const newOrder = (extra: object = {}) => ({
  clientKey: key(), tableNumber: 3, paymentMethod: "CASH", notes: "=1+1",
  items: [{ itemId: latte.id, quantity: 2, optionIds: choose(latte) }], ...extra,
});

const loginAdmin = async () => {
  const res = await call("/api/auth/login", { username: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD });
  assert.equal(res.status, 200);
  cookie = res.headers.get("set-cookie")!.split(";")[0];
};

test("strangers are sent to login and get nothing", async () => {
  for (const path of ["/", "/menu?table=3", "/account", "/staff", "/admin"]) {
    const res = await fetch(BASE + path, { redirect: "manual" });
    assert.equal(res.status, 307, path);
    assert.ok(res.headers.get("location")!.includes("/login"), path);
  }
  for (const path of ["/api/menu", "/api/account", "/api/orders/x", "/api/staff/orders", "/api/admin/history", "/api/admin/export", "/api/admin/users", "/api/admin/tables"])
    assert.equal((await call(path, undefined, "GET", false)).status, 401, path);
  assert.equal((await call("/api/orders", {}, "POST", false)).status, 401);
  assert.equal((await call("/api/staff/orders/1", { status: "ACCEPTED" }, "PATCH", false)).status, 401);
  assert.equal((await call("/api/auth/login", { username: "admin", password: "wrong" })).status, 401);
});

test("admin logs in and the menu loads", async () => {
  await loginAdmin();
  const { data } = await call("/api/menu");
  const items = data.flatMap((c: any) => c.items);
  latte = items.find((i: any) => i.nameEn === "Latte");
  tea = items.find((i: any) => i.nameEn === "Mint Tea");
  assert.ok(latte && tea);
});

test("server calculates the total and ignores duplicates", async () => {
  const body = { ...newOrder(), total: 1 };
  const [a, b] = await Promise.all([call("/api/orders", body), call("/api/orders", body)]);
  assert.equal(a.status, 200);
  assert.equal(a.data.token, b.data.token);
  const { data } = await call(`/api/orders/${a.data.token}`);
  assert.equal(data.total, (6500 + 1500) * 2); // last required choice is "Large"
});

test("bad orders are rejected", async () => {
  assert.equal((await call("/api/orders", newOrder({ tableNumber: 999 }))).status, 400);
  assert.equal((await call("/api/orders", newOrder({ items: [] }))).status, 400);
  assert.equal((await call("/api/orders", newOrder({ items: [{ itemId: latte.id, quantity: 1 }] }))).status, 400);
  assert.equal((await call("/api/orders", newOrder({ items: [{ itemId: latte.id, quantity: -2, optionIds: choose(latte) }] }))).status, 400);
  await call("/api/staff/soldout", { id: tea.id, soldOut: true });
  assert.equal((await call("/api/orders", newOrder({ items: [{ itemId: tea.id, quantity: 1, optionIds: choose(tea) }] }))).status, 409);
  await call("/api/staff/soldout", { id: tea.id, soldOut: false });
});

test("full flow with payment and cancel rules", async () => {
  const { data: { token } } = await call("/api/orders", newOrder());
  const order = (await call("/api/staff/orders")).data.orders.at(-1);

  const patch = (body: object) => call(`/api/staff/orders/${order.id}`, body, "PATCH");
  assert.equal((await patch({ status: "DELIVERED" })).status, 409); // cannot skip steps
  assert.equal((await patch({ status: "ACCEPTED" })).status, 200);
  assert.equal((await call(`/api/orders/${token}/cancel`, {})).status, 409); // customer too late
  assert.equal((await patch({ status: "CANCELLED" })).status, 400); // reason required
  for (const status of ["PREPARING", "READY", "DELIVERED"]) assert.equal((await patch({ status })).status, 200);
  assert.equal((await patch({ paymentStatus: "PAID" })).status, 200);
  assert.equal((await call(`/api/orders/${token}`)).data.status, "DELIVERED");
});

test("customer can cancel a new order", async () => {
  const { data: { token } } = await call("/api/orders", newOrder());
  assert.equal((await call(`/api/orders/${token}/cancel`, {})).status, 200);
  assert.equal((await call(`/api/orders/${token}`)).data.status, "CANCELLED");
});

test("reports, search and exports work", async () => {
  const { data } = await call("/api/admin/history?search=latte&table=3&status=DELIVERED");
  assert.ok(data.total >= 1);
  assert.ok(data.report.sales >= 16000);
  assert.ok(data.report.avgPrepMinutes !== null);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Cairo" });
  assert.ok((await call(`/api/admin/history?from=${today}&to=${today}`)).data.total >= 2);
  assert.equal((await call("/api/admin/history?from=2000-01-01&to=2000-01-02")).data.total, 0);
  const csv = new TextDecoder().decode((await call("/api/admin/export")).data);
  assert.ok(csv.includes(`"'=1+1"`)); // formula injection neutralised
  const xlsx = (await call("/api/admin/export?format=xlsx")).data;
  assert.equal(String.fromCharCode(xlsx[0], xlsx[1]), "PK");
});

test("admin manages menu, tables and staff; staff are limited", async () => {
  const name = `test-${Date.now()}`;
  assert.equal((await call("/api/admin/users", { username: name, password: "staff-pass-1", role: "STAFF" })).status, 200);
  const item = {
    categoryId: latte.categoryId, nameEn: name, nameAr: "تجربة", descriptionEn: "", descriptionAr: "", price: 100,
    imageUrl: "", soldOut: false, icon: "🍰",
    groups: [{ nameEn: "G", nameAr: "ج", required: true, multiple: false, options: [{ nameEn: "A", nameAr: "أ", price: 5 }] }],
  };
  assert.equal((await call("/api/admin/menu", { action: "saveItem", item })).status, 200);
  const find = async () => (await call("/api/menu")).data.flatMap((c: any) => c.items).find((i: any) => i.nameEn === name);
  const made = await find();
  assert.equal((await call("/api/admin/menu", { action: "saveItem", id: made.id, item: { ...item, price: 200 } })).status, 200);
  assert.equal((await find()).price, 200);
  assert.equal((await call("/api/admin/menu", { action: "deleteItem", id: made.id })).status, 200);
  assert.equal((await call("/api/admin/tables")).data[0].qr.slice(0, 15), "data:image/png;");

  const login = await call("/api/auth/login", { username: name, password: "staff-pass-1" });
  const admin = cookie;
  cookie = login.headers.get("set-cookie")!.split(";")[0];
  assert.equal((await call("/api/staff/orders")).status, 200);
  assert.equal((await call("/api/admin/history")).status, 403);
  cookie = admin;
  const user = (await call("/api/admin/users")).data.find((u: any) => u.username === name);
  assert.equal((await call("/api/admin/users", { id: user.id, active: false })).status, 200);
});

test("customers register, log in, see their orders and cannot reach staff pages", async () => {
  const username = `cust${Date.now()}`;
  const account = { name: "Test Customer", username, password: "customer-pass-1" };
  assert.equal((await call("/api/auth/register", { ...account, password: "short" }, "POST", false)).status, 400);
  const res = await call("/api/auth/register", { ...account, role: "ADMIN" }, "POST", false);
  assert.equal(res.data.role, "CUSTOMER");
  assert.equal((await call("/api/auth/register", account, "POST", false)).status, 409);
  const login = await call("/api/auth/login", { username: username.toUpperCase(), password: account.password }, "POST", false);
  assert.equal(login.status, 200);

  const admin = cookie;
  cookie = login.headers.get("set-cookie")!.split(";")[0];
  for (const path of ["/api/staff/orders", "/api/admin/history", "/api/admin/export", "/api/admin/users"])
    assert.equal((await call(path)).status, 403, path);
  assert.equal((await call("/api/staff/orders/1", { paymentStatus: "PAID" }, "PATCH")).status, 403);
  const { data: { token } } = await call("/api/orders", newOrder({ tableNumber: 5 }));
  const mine = (await call("/api/account")).data.orders;
  assert.equal(mine.length, 1);
  assert.equal(mine[0].token, token);
  assert.ok((await call(`/api/orders/${token}`)).data.createdAt); // used on the receipt
  await call(`/api/orders/${token}/cancel`, {});

  // another customer cannot open or cancel that order
  const other = await call("/api/auth/register", { ...account, username: `${username}b` }, "POST", false);
  cookie = other.headers.get("set-cookie")!.split(";")[0];
  assert.equal((await call(`/api/orders/${token}`)).status, 404);
  assert.equal((await call(`/api/orders/${token}/cancel`, {})).status, 404);
  assert.equal((await fetch(`${BASE}/admin`, { headers: { cookie }, redirect: "manual" })).status, 307);
  cookie = admin;
});
