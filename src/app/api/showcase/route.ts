import { z } from "zod";
import { BOARD_MAX_PAGE_SIZE, BOARD_PAGE_SIZE, board } from "@/lib/showcase";
import { handle } from "@/lib/http";
export const dynamic = "force-dynamic";
const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(BOARD_MAX_PAGE_SIZE).default(BOARD_PAGE_SIZE),
  offset: z.coerce.number().int().min(0).default(0),
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(40).optional(),
  listed: z.string().max(10).optional(),
  sort: z.enum(["top", "newest"]).default("top"),
});
export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url);
    const parsed = querySchema.parse({
      limit: url.searchParams.get("limit") ?? undefined,
      offset: url.searchParams.get("offset") ?? undefined,
      q: url.searchParams.get("q") ?? undefined,
      category: url.searchParams.get("category") ?? undefined,
      listed: url.searchParams.get("listed") ?? undefined,
      sort: url.searchParams.get("sort") ?? undefined,
    });
    return board(parsed);
  });
}
