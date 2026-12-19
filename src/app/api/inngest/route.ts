import { Inngest } from "inngest";
import { serve } from "inngest/next";
import { expireCheckouts } from "@/lib/auction-engine/checkout";
import { ensureRound } from "@/lib/showcase";
import { db, local } from "@/lib/db";
import { closeDue, dispatch, sweep } from "@/lib/settlement/jobs";
import { queueMondayDigest } from "@/lib/newsletter";
const client = new Inngest({ id: "slotbid" });
// Keep idle schedules within the Inngest Free allowance on Bidapest's Worker.
const lowVolume = process.env.CLOUDFLARE_WORKER === "1";
const close = client.createFunction(
  { id: "auction-close", retries: 5 },
  { cron: lowVolume ? "*/10 * * * *" : "* * * * *" },
  async ({ step }) => {
    const ids = await step.run("due", async () =>
      Array.from(
        await db`select id from auctions where ends_at<=now() and status in ('active','closing') and not exists(select 1 from spotlight_checkouts c where c.auction_id=auctions.id and c.state='open') order by ends_at limit 100`,
        (a) => String(a.id),
      ),
    );
    await Promise.all(ids.map((id) => step.run(id, () => closeDue(id))));
    await step.run("checkout-recovery", expireCheckouts);
    if (!local)
      await step.run("open-next", async () => {
        await ensureRound();
      });
  },
);
const send = client.createFunction(
  { id: "outbox", retries: 4 },
  { cron: lowVolume ? "*/5 * * * *" : "* * * * *" },
  async () => {
    for (let i = 0; i < 100 && (await dispatch()); i++) {}
  },
);
const digest = client.createFunction(
  { id: "monday-founder-digest", retries: 4 },
  { cron: "0 9 * * 1" },
  async ({ event, step }) =>
    step.run("queue-digest", () =>
      queueMondayDigest(new Date(event.ts ?? Date.now())),
    ),
);
const payments = client.createFunction(
  { id: "reconciliation", retries: 4 },
  { cron: lowVolume ? "*/10 * * * *" : "*/5 * * * *" },
  sweep,
);
export const { GET, POST, PUT } = serve({
  client,
  functions: [close, send, digest, payments],
});
