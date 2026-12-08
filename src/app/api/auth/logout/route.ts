import { route } from "@/lib/http";
import { COOKIE } from "@/lib/session";

export const POST = route(async () =>
  Response.json({ ok: true }, { headers: { "Set-Cookie": `${COOKIE}=; Path=/; HttpOnly; Max-Age=0` } }),
);
