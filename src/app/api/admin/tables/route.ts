import QRCode from "qrcode";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser, route } from "@/lib/http";
import { tables } from "@/lib/schema";

export const GET = route(async (req) => {
  await requireUser(req, true);
  const base = (process.env.PUBLIC_URL || new URL(req.url).origin).replace(/\/$/, "");
  const list = await db.select().from(tables).orderBy(tables.number);
  return Promise.all(list.map(async (t) => {
    const url = `${base}/menu?table=${t.number}`;
    return { ...t, url, qr: await QRCode.toDataURL(url, { width: 400, margin: 2 }) };
  }));
});

export const POST = route(async (req) => {
  await requireUser(req, true);
  const { number, active } = z.object({ number: z.number().int().min(1).max(999), active: z.boolean() }).parse(await req.json());
  await db.insert(tables).values({ number, active }).onConflictDoUpdate({ target: tables.number, set: { active } });
});
