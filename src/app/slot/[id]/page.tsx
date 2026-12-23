import { notFound } from "next/navigation";
import { auctions } from "@/lib/data";
import { PublicWidget } from "@/components/widget";
import { z } from "zod";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [a] = await auctions(undefined, id);
  if (!a) notFound();
  return (
    <main className="center">
      <style>{"html,body{background:transparent}"}</style>
      <PublicWidget initial={JSON.parse(JSON.stringify(a))} />
    </main>
  );
}
