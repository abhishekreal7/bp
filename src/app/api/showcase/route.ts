import { board } from "@/lib/showcase";
import { handle } from "@/lib/http";
export const dynamic = "force-dynamic";
export async function GET() {
  return handle(board);
}
