import "dotenv/config";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from "node:fs";
import { resolve } from "node:path";
import postgres from "postgres";
async function local() {
  if (process.env.DATABASE_URL) return;
  const platform = process.platform === "win32" ? "windows" : process.platform;
  const { pg_ctl, initdb } = await import(
    "@embedded-postgres/" + platform + "-" + process.arch
  );
  const dir = resolve(".local/pg");
  mkdirSync(".local", { recursive: true });
  const run = (file: string, ...args: string[]) =>
    execFileSync(file, args, { stdio: "inherit", windowsHide: true });
  if (process.argv.includes("--stop")) return run(pg_ctl, "stop", "-D", dir);
  if (!existsSync(dir + "/PG_VERSION")) {
    writeFileSync(".local/pw", "slotbid", { mode: 0o600 });
    try {
      run(
        initdb,
        "-D",
        dir,
        "-U",
        "slotbid",
        "--pwfile=.local/pw",
        "-A",
        "scram-sha-256",
        "--locale=C",
        "-E",
        "UTF8",
      );
    } finally {
      unlinkSync(".local/pw");
    }
  }
  try {
    execFileSync(pg_ctl, ["status", "-D", dir], {
      stdio: "ignore",
      windowsHide: true,
    });
  } catch {
    run(
      pg_ctl,
      "start",
      "-D",
      dir,
      "-l",
      resolve(".local/server.log"),
      "-o",
      "-p 55439 -h 127.0.0.1",
      "-w",
    );
  }
  const sql = postgres("postgres://slotbid:slotbid@127.0.0.1:55439/postgres");
  if (!(await sql`select 1 from pg_database where datname='slotbid'`).length)
    await sql`create database slotbid`;
  await sql.end();
  for (const file of ["migrate", "seed"])
    run(process.execPath, "--import", "tsx", "scripts/" + file + ".ts");
}
local();
