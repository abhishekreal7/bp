import { db, local } from "@/lib/db";
import { settle } from "@/lib/settlement";
import { identity } from "@/lib/data";
import { z } from "zod";
export const dynamic = "force-dynamic";
export async function GET(r: Request) {
  const slot = new URL(r.url).searchParams.get("slot");
  const org = slot ? null : (await identity()).org;
  if (slot && !z.uuid().safeParse(slot).success)
    return new Response(null, { status: 400 });
  let stopped = false,
    timeout: ReturnType<typeof setTimeout>;
  function stop() {
    stopped = true;
    clearTimeout(timeout);
  }
  const body = new ReadableStream({
    start(c) {
      const send = (event: string) =>
        c.enqueue(
          new TextEncoder().encode(
            "event: " + event + "\ndata: " + Date.now() + "\n\n",
          ),
        );
      let version = "",
        last = 0;
      async function tick() {
        if (stopped) return;
        try {
          const [row] =
            await db`select sum(a.version+1) v,min(a.id::text) filter(where a.ends_at<=now() and a.status in ('active','closing') and o.sandbox) due from auctions a join slots s on s.id=a.slot_id join organizations o on o.id=s.org_id where ${org ? db`s.org_id=${org}` : db`s.id=${slot!}`}`;
          if (stopped) return;
          if (local && row.due) await settle(row.due);
          if (version !== row.v) {
            send("change");
            version = row.v;
          }
          if (Date.now() - last > 15000) {
            send("clock");
            last = Date.now();
          }
          timeout = setTimeout(tick, 450);
        } catch {
          stop();
          c.close();
        }
      }
      r.signal.addEventListener("abort", stop, { once: true });
      void tick();
    },
    cancel: stop,
  });
  return new Response(body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
      "Content-Encoding": "identity",
    },
  });
}
