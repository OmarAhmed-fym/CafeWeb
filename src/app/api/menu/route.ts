import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { requireLogin, route } from "@/lib/http";
import { categories, items, optionGroups, options } from "@/lib/schema";

export const GET = route(async (req) => {
  await requireLogin(req);
  return db.query.categories.findMany({
    orderBy: [asc(categories.sort), asc(categories.id)],
    with: { items: { orderBy: asc(items.id), with: { groups: { orderBy: asc(optionGroups.id), with: { options: { orderBy: asc(options.id) } } } } } },
  });
});
