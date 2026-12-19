import { unsubscribeNewsletter } from "@/lib/newsletter";

export async function POST(request: Request) {
  const token = new URL(request.url).searchParams.get("token") || "";
  return new Response(null, {
    status: (await unsubscribeNewsletter(token)) ? 204 : 404,
  });
}
