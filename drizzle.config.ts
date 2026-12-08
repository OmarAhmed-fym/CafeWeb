import { defineConfig } from "drizzle-kit";

// drizzle-kit reads .env by itself
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
