import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { AppError, requireUser, route } from "@/lib/http";
import { categories, items, optionGroups, options } from "@/lib/schema";

const name = z.string().trim().min(1).max(60);
const money = z.number().int().min(0).max(10_000_000);
const icon = z.string().trim().min(1).max(8);
const item = z.object({
  icon,
  categoryId: z.number().int(),
  nameEn: name, nameAr: name,
  descriptionEn: z.string().max(200), descriptionAr: z.string().max(200),
  price: money,
  imageUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500), z.string().regex(/^\/[\w\-./]+$/)]),
  soldOut: z.boolean(),
  groups: z.array(z.object({
    nameEn: name, nameAr: name, required: z.boolean(), multiple: z.boolean(),
    options: z.array(z.object({ nameEn: name, nameAr: name, price: money })).min(1).max(15),
  })).max(8),
});
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("saveCategory"), id: z.number().int().optional(), nameEn: name, nameAr: name, icon, sort: z.number().int() }),
  z.object({ action: z.literal("deleteCategory"), id: z.number().int() }),
  z.object({ action: z.literal("saveItem"), id: z.number().int().optional(), item }),
  z.object({ action: z.literal("deleteItem"), id: z.number().int() }),
]);

export const POST = route(async (req) => {
  await requireUser(req, true);
  const b = body.parse(await req.json());
  if (b.action === "saveCategory") {
    const data = { nameEn: b.nameEn, nameAr: b.nameAr, icon: b.icon, sort: b.sort };
    await (b.id ? db.update(categories).set(data).where(eq(categories.id, b.id)) : db.insert(categories).values(data));
  } else if (b.action === "deleteCategory") {
    if (await db.query.items.findFirst({ where: eq(items.categoryId, b.id) }))
      throw new AppError("Delete or move its items first", 409);
    await db.delete(categories).where(eq(categories.id, b.id));
  } else if (b.action === "deleteItem") {
    await db.delete(items).where(eq(items.id, b.id));
  } else {
    const { groups, ...data } = b.item;
    await db.transaction(async (tx) => {
      let itemId = b.id;
      if (itemId) {
        const found = await tx.update(items).set(data).where(eq(items.id, itemId)).returning();
        if (!found.length) throw new AppError("Item not found", 404);
        await tx.delete(optionGroups).where(eq(optionGroups.itemId, itemId));
      } else {
        [{ id: itemId }] = await tx.insert(items).values(data).returning();
      }
      for (const { options: choices, ...group } of groups) {
        const [{ id: groupId }] = await tx.insert(optionGroups).values({ ...group, itemId }).returning();
        await tx.insert(options).values(choices.map((c) => ({ ...c, groupId })));
      }
    });
  }
});
