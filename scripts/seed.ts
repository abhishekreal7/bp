import "dotenv/config";
import { db, sandboxId as org } from "../src/lib/db";
import { names, kinds, themes } from "../src/lib/shared";
import { randomUUID } from "node:crypto";
const brands = [
  "Linear",
  "Vercel",
  "Pitch",
  "Notion",
  "Figma",
  "Raycast",
  "Framer",
  "Supabase",
  "Loom",
  "Arc",
  "Miro",
  "Slack",
];
async function seed() {
  await db.begin(async (t) => {
    const added =
      await t`insert into organizations (id,name,sandbox) values (${org},'Orbit Studio',true) on conflict do nothing returning id`;
    if (!added.length) return;
    await t`insert into memberships values (${org},'demo','admin')`;
    const now = Date.now(),
      hour = 3600000;
    let n = 389;
    function rand() {
      n = (n * 16807) % 2147483647;
      return n / 2147483647;
    }
    for (let i = 0; i < 64; i++) {
      const k = i % 4,
        live = i < 4,
        age = i - 3,
        sold = !live && ![6, 14, 26, 30, 35, 43, 47, 49, 57, 60].includes(i);
      const slot = randomUUID(),
        a = randomUUID();
      const end = new Date(
        now + (live ? [5.59, 12.2, 26.88, 50.43][i] : -24 * age + 2) * hour,
      );
      const start = new Date(
        (live ? now : end.getTime()) - (live ? 58 : 25) * hour,
      );
      const winner = live
        ? [2450, 1850, 960, 1250][i]
        : sold
          ? Math.round(((1500 + rand() * 2800) * (1.5 - age / 60)) / 10) * 10
          : 0;
      const count = live
        ? [28, 19, 14, 11][i]
        : sold
          ? 7 + Math.floor(6 * rand())
          : 0;
      const step = live ? [50, 50, 25, 50][i] : 5;
      const reserve = live
        ? [1000, 750, 500, 600][i]
        : Math.max(
            50,
            Math.floor((winner * (0.51 + rand() * 0.2 + age / 600)) / 10) * 10,
          );
      await t`insert into slots(id,org_id,name,kind,theme,accent,radius,domains,created_at) values(${slot},${org},${names[k] + (live ? "" : " · #" + (65 - i))},${kinds[k]},${themes[k % 3]},${["#526bff", "#7554ee", "#168565", "#de693d"][k]},14,'{}',${start})`;
      await t`insert into auctions(id,slot_id,reserve,increment,buy_now,soft_close,highest_bid_cents,status,starts_at,ends_at,closed_at) values(${a},${slot},${reserve * 100},${step * 100},${live ? (winner + 1000) * 100 : null},120,${winner * 100},${live ? "active" : sold ? "settled" : "unsold"},${start},${end},${live ? null : end})`;
      await t`insert into impressions values (${a},${Math.round(rand() * 24000) + 5000})`;
      if (!count) continue;
      const rows = Array.from({ length: count }, (_, j) => {
        const name = brands[(j * 5 + k + Math.floor(j / 4)) % brands.length],
          time = live
            ? now -
              (j === 0
                ? [90, 267, 484, 721][i] * 1000
                : j * hour * 1.98 + i * hour * 0.29)
            : end.getTime() - (j + 1) * 1.6 * hour;
        return {
          id: randomUUID(),
          auction_id: a,
          name,
          email: "hello@" + name.toLowerCase() + ".example",
          url: "https://" + name.toLowerCase() + ".com",
          cents: (winner - j * step) * 100,
          key: randomUUID(),
          fingerprint: "seed",
          review: live && j === 0 && i !== 1 ? "pending" : "approved",
          winner: sold && j === 0,
          created_at: new Date(time),
        };
      });
      await t`insert into bids ${t(rows)}`;
      if (sold)
        await t`insert into clicks(bid_id,created_at) select ${rows[0].id},${end} from generate_series(1,${Math.round(rand() * 320) + 200}::int)`;
    }
  });
}
seed().finally(() => db.end());
