import { auctions } from "@/lib/data";
import { handle, redis } from "@/lib/http";
import { db, requireThat } from "@/lib/db";
import { z } from "zod";
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const id = z.uuid().parse((await params).id);
    const [v] = await db`select version from auctions where slot_id=${id}`;
    requireThat(v, "Unknown slot", 404);
    const key = "slot:" + id + ":" + v.version;
    const cached = await redis?.get(key);
    const auction = cached || (await auctions(undefined, id))[0];
    if (!cached) await redis?.set(key, auction, { ex: 30 });
    if (new URL(req.url).searchParams.has("view"))
      await db`insert into impressions(auction_id,count) select id,1 from auctions where slot_id=${id} on conflict(auction_id) do update set count=impressions.count+1`;
    return { auction, now: Date.now() };
  });
}
