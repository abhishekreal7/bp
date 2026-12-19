import { absolute, profile } from "./archive";
import type { Tx } from "./db";

export function indexNowKey() {
  const key = process.env.INDEXNOW_KEY;
  return key && /^[A-Za-z0-9-]{8,128}$/.test(key) ? key : undefined;
}

export async function queuePublication(
  t: Tx,
  org: string,
  bid: string,
  slug: string,
) {
  const [record] =
    await t`insert into listing_publications(bid_id) values(${bid})
    on conflict do nothing returning bid_id`;
  if (!record) return;
  const [job] = await t`insert into outbox(org_id,kind,payload)
    values(${org},'indexnow.publish',${t.json({ bid, slug })}) returning id`;
  return job.id as string;
}

export async function submitIndexNow(slug: string) {
  if (!(await profile(slug))) return false;
  const key = indexNowKey();
  const url = new URL(absolute("/p/" + slug));
  if (!key || !process.env.APP_URL || url.protocol !== "https:") {
    throw Error("IndexNow requires a key and the public HTTPS app URL");
  }
  const result = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: url.hostname,
      key,
      keyLocation: absolute("/" + key + ".txt"),
      urlList: [url.href],
    }),
    signal: AbortSignal.timeout(6000),
  });
  if (result.status !== 200 && result.status !== 202)
    throw Error("IndexNow HTTP " + result.status);
  return true;
}
