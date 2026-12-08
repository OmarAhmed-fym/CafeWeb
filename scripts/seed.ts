import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const { db } = await import("../src/lib/db");
const { users, tables, categories, items, optionGroups, options } = await import("../src/lib/schema");
const { hashPassword } = await import("../src/lib/password");
const { eq } = await import("drizzle-orm");

type Choice = { nameEn: string; nameAr: string; price?: number };
type Group = { nameEn: string; nameAr: string; required?: boolean; multiple?: boolean; options: Choice[] };

const size = { nameEn: "Size", nameAr: "الحجم", required: true, options: [
  { nameEn: "Regular", nameAr: "عادي" }, { nameEn: "Large", nameAr: "كبير", price: 1500 }] };
const sugar = { nameEn: "Sugar", nameAr: "السكر", required: true, options: [
  { nameEn: "No sugar", nameAr: "سادة" }, { nameEn: "Medium", nameAr: "مظبوط" }, { nameEn: "Extra", nameAr: "زيادة" }] };
const extras = { nameEn: "Extras", nameAr: "إضافات", multiple: true, options: [
  { nameEn: "Extra shot", nameAr: "شوت إضافي", price: 2000 }, { nameEn: "Oat milk", nameAr: "حليب شوفان", price: 2500 }] };

const menu = [
  { nameEn: "Hot Drinks", icon: "☕", nameAr: "مشروبات ساخنة", items: [
    { nameEn: "Turkish Coffee", icon: "☕", nameAr: "قهوة تركي", price: 4000, groups: [sugar] },
    { nameEn: "Latte", icon: "🥛", nameAr: "لاتيه", price: 6500, groups: [size, extras] },
    { nameEn: "Mint Tea", icon: "🍵", nameAr: "شاي بالنعناع", price: 2500, groups: [sugar] }] },
  { nameEn: "Cold Drinks", icon: "🧊", nameAr: "مشروبات باردة", items: [
    { nameEn: "Iced Latte", icon: "🧋", nameAr: "آيس لاتيه", price: 7500, groups: [size, extras] },
    { nameEn: "Mango Juice", icon: "🥭", nameAr: "عصير مانجو", price: 6000 }] },
  { nameEn: "Desserts", icon: "🍩", nameAr: "حلويات", items: [
    { nameEn: "Cheesecake", icon: "🍰", nameAr: "تشيز كيك", price: 9000 },
    { nameEn: "Brownie", icon: "🍫", nameAr: "براوني", price: 7000 }] },
];

const username = (process.env.ADMIN_USERNAME || "admin").toLowerCase();
const password = process.env.ADMIN_PASSWORD || "";

if (!(await db.query.users.findFirst({ where: eq(users.role, "ADMIN") }))) {
  if (password.length < 8) throw new Error("Set ADMIN_PASSWORD (8+ characters) before seeding");
  await db.insert(users).values({ username, passwordHash: hashPassword(password), role: "ADMIN" });
  console.log(`Created admin "${username}"`);
}
await db.insert(tables).values(Array.from({ length: 10 }, (_, i) => ({ number: i + 1 }))).onConflictDoNothing();

if (!(await db.query.categories.findFirst()))
  for (const [sort, c] of menu.entries()) {
    const [category] = await db.insert(categories).values({ nameEn: c.nameEn, nameAr: c.nameAr, icon: c.icon, sort }).returning();
    for (const { groups = [], ...item } of c.items as ({ nameEn: string; nameAr: string; price: number; groups?: Group[] })[]) {
      const [row] = await db.insert(items).values({ ...item, categoryId: category.id }).returning();
      for (const { options: choices, ...group } of groups) {
        const [g] = await db.insert(optionGroups).values({ ...group, itemId: row.id }).returning();
        await db.insert(options).values(choices.map((o) => ({ ...o, groupId: g.id })));
      }
    }
  }
const client = db.$client as { end?: () => Promise<void>; close?: () => Promise<void> };
await (client.end ? client.end() : client.close!());
console.log("Database ready");
