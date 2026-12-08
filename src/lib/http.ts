import { z, ZodError } from "zod";
import { dbErrorCode } from "./db";
import { userFromCookie } from "./session";

export class AppError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

type Ctx = { params: Promise<Record<string, string>> };

export function route(fn: (req: Request, params: Record<string, string>) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx) => {
    try {
      const result = await fn(req, await ctx.params);
      return result instanceof Response ? result : Response.json(result ?? { ok: true });
    } catch (e) {
      if (e instanceof AppError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return Response.json({ error: "Invalid input: " + z.prettifyError(e) }, { status: 400 });
      if (dbErrorCode(e) === "23505") return Response.json({ error: "That already exists" }, { status: 409 });
      console.error(e);
      return Response.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}

export async function requireLogin(req: Request) {
  const user = await userFromCookie(req.headers.get("cookie"));
  if (!user) throw new AppError("Please log in", 401);
  return user;
}

export async function requireUser(req: Request, adminOnly = false) {
  const user = await userFromCookie(req.headers.get("cookie"));
  if (!user) throw new AppError("Please log in", 401);
  if (user.role === "CUSTOMER") throw new AppError("Staff only", 403);
  if (adminOnly && user.role !== "ADMIN") throw new AppError("Admins only", 403);
  return user;
}

const hits = new Map<string, number[]>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new AppError("Too many requests, please wait a few minutes", 429);
  hits.set(key, [...recent, now]);
}

export const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",").pop()?.trim() || "unknown";
