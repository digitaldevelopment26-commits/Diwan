const { spawnSync } = require("node:child_process");

const node = process.execPath;
const tsc = "node_modules/typescript/bin/tsc";

const commands = [
  [node, [tsc, "--build"]],
  [node, [tsc, "-p", "artifacts/api-server/tsconfig.json", "--noEmit"]],
  [node, [tsc, "-p", "artifacts/booking-app/tsconfig.json", "--noEmit"]],
  [node, [tsc, "-p", "scripts/tsconfig.json", "--noEmit"]],
];

for (const [command, args] of commands) {
  console.log(`> ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    stdio: "inherit",
    shell: false,
  });

  if (result.error) {
    console.error(result.error.message);
  }

  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}
