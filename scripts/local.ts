// One-command local demo: builds once, prepares the database, starts the site.
import { exec, spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";

const port = Number(process.env.PORT) || 3000;
// these win over anything in .env
const env = {
  ...process.env,
  NODE_ENV: "production" as const,
  DATABASE_URL: "local",
  SESSION_SECRET: randomBytes(32).toString("hex"), // you log in again after a restart
  ADMIN_USERNAME: "admin",
  ADMIN_PASSWORD: "admin12345",
  COOKIE_SECURE: "false",
};
const next = "node_modules/next/dist/bin/next";
const run = (args: string[], extra: Record<string, string> = {}) => {
  if (spawnSync(process.execPath, args, { stdio: "inherit", env: { ...env, ...extra } }).status !== 0) process.exit(1);
};

if (!existsSync(".next/BUILD_ID")) {
  console.log("First run: building the website, please wait...");
  run([next, "build"], { DATABASE_URL: "postgresql://unused-while-building" });
}
run(["--import", "tsx", "scripts/setup.ts"]);

// this computer only, because the password above is public
const server = spawn(process.execPath, [next, "start", "-H", "127.0.0.1", "-p", String(port)], { stdio: "inherit", env });
server.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.kill(signal));

const url = `http://localhost:${port}`;
console.log(`
  Open:   ${url}
  Admin:  admin / admin12345

  Keep this window open. Press Ctrl+C to stop.
`);
const open = process.platform === "win32" ? 'start ""' : process.platform === "darwin" ? "open" : "xdg-open";
setTimeout(() => exec(`${open} ${url}`, () => {}), 3000);
