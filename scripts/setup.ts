// creates or updates the tables, then adds the sample menu and admin if missing
import { mkdirSync } from "node:fs";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
if (url === "local") mkdirSync("data", { recursive: true });

const { db } = await import("../src/lib/db");
const { migrate } = url === "local" ? await import("drizzle-orm/pglite/migrator") : await import("drizzle-orm/node-postgres/migrator");
await migrate(db as never, { migrationsFolder: "drizzle" });
await import("./seed");
