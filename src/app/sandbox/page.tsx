import { auctions } from "@/lib/data";
import { sandboxId } from "@/lib/db";
import { PublicWidget } from "@/components/widget";
export const dynamic = "force-dynamic";
export default async function Page() {
  const slots = await auctions(sandboxId);
  return (
    <main className="content max-w-5xl">
      <h1>Live sandbox</h1>
      <p>Try a bid with fictional details. No funds move in this workspace.</p>
      <div className="sandbox">
        {slots
          .filter((a) => a.status === "active")
          .map((a) => (
            <PublicWidget key={a.id} initial={JSON.parse(JSON.stringify(a))} />
          ))}
      </div>
    </main>
  );
}
