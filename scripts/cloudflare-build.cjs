const { spawnSync } = require("node:child_process");
const { join } = require("node:path");

const cli = join(__dirname, "../node_modules/@opennextjs/cloudflare/dist/cli/index.js");
const result = spawnSync(process.execPath, [cli, "build"], {
  env: { ...process.env, OPEN_NEXT_BUILD: "1" },
  stdio: "inherit",
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
