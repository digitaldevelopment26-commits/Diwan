import { existsSync, rmSync } from "node:fs";

for (const lockfile of ["package-lock.json", "yarn.lock"]) {
  if (existsSync(lockfile)) {
    rmSync(lockfile, { force: true });
  }
}

const userAgent = process.env.npm_config_user_agent ?? "";
const execPath = process.env.npm_execpath ?? "";

if (!userAgent.startsWith("pnpm/") && !execPath.toLowerCase().includes("pnpm")) {
  console.error("Use pnpm instead of npm or yarn.");
  process.exit(1);
}
