import { db, requireThat } from "@/lib/db";
import { handle, protect } from "@/lib/http";
import { place } from "@/lib/auction-engine";
import { settle } from "@/lib/settlement";
import { bidInput } from "@/lib/shared";
export const POST = (r: Request) =>
  handle(async () => {
    const body = await r.json(),
      data = bidInput.parse(body);
    const [org] =
      await db`select o.sandbox from organizations o join slots s on o.id=s.org_id join auctions a on a.slot_id=s.id where a.id=${data.id}`;
    requireThat(org, "Unknown auction", 404);
    const prepare = body.phase === "prepare";
    await protect(r, !org.sandbox, body.challenge || "");
    const result = await place(
      data,
      r.headers.get("Idempotency-Key") || "",
      prepare,
    );
    if (org.sandbox && data.buy && result.token) await settle(data.id);
    return result;
  });
