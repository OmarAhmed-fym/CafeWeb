import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, route } from "@/lib/http";
import { items } from "@/lib/schema";

export const POST = route(async (req) => {
  await requireUser(req);
  const { id, soldOut } = z.object({ id: z.number().int(), soldOut: z.boolean() }).parse(await req.json());
  await db.update(items).set({ soldOut }).where(eq(items.id, id));
});
