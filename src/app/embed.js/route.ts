import { readFile } from "node:fs/promises";
export const dynamic = "force-static";
export async function GET() {
  return new Response(
    await readFile(process.cwd() + "/packages/embed/embed.js", "utf8"),
    { headers: { "Content-Type": "application/javascript; charset=utf-8" } },
  );
}
