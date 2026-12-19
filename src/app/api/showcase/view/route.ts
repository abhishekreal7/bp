import { db } from "@/lib/db";
import { handle } from "@/lib/http";
import { z } from "zod";
export const POST = (r: Request) =>
  handle(async () => {
    const id = z.uuid().parse((await r.json()).id);
    await db`insert into impressions(auction_id,count) select a.id,1 from auctions a join slots s on s.id=a.slot_id where a.id=${id} and s.showcase on conflict(auction_id) do update set count=impressions.count+1`;
    return {};
  });
