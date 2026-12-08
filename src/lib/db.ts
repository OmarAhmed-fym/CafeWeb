import { PGlite } from "@electric-sql/pglite";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzleLite } from "drizzle-orm/pglite";
import { Pool } from "pg";
import * as schema from "./schema";

type DB = NodePgDatabase<typeof schema> & { $client: Pool | PGlite };

// DATABASE_URL="local" keeps the database inside ./data (no PostgreSQL needed)
function connect(): DB {
  const url = process.env.DATABASE_URL;
  if (url === "local") return drizzleLite(new PGlite("./data/db"), { schema }) as unknown as DB;
  return drizzle(new Pool({ connectionString: url, max: process.env.VERCEL ? 3 : 10 }), { schema });
}

// one shared connection: the local database must only be opened once per process
const g = globalThis as unknown as { db?: DB };
export const db = (g.db ??= connect());

export function dbErrorCode(e: unknown) {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.cause?.code ?? err.code;
}
