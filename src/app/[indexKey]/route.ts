import { indexNowKey } from "@/lib/indexnow";

export function GET(
  _: Request,
  { params }: { params: Promise<{ indexKey: string }> },
) {
  return params.then(({ indexKey }) => {
    const key = indexNowKey();
    return key && indexKey === key + ".txt"
      ? new Response(key, {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
          },
        })
      : new Response(null, { status: 404 });
  });
}
