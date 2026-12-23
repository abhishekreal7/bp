import { db } from "@/lib/db";
import { z } from "zod";
export async function GET(
  r: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return Response.json([]);
  const [s] = await db`select domains from slots where id=${id}`;
  return Response.json(s?.domains || []);
}
