import {
  NextResponse,
  type NextRequest,
  type NextFetchEvent,
} from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
const clerk = clerkMiddleware();
export default async function middleware(
  req: NextRequest,
  event: NextFetchEvent,
) {
  if (req.nextUrl.pathname.startsWith("/slot/")) {
    const id = req.nextUrl.pathname.split("/")[2];
    const res = NextResponse.next();
    if (!process.env.APP_URL && process.env.DATABASE_URL)
      return new NextResponse("Configure APP_URL", { status: 503 });
    const list: string[] = await (
      await fetch(
        new URL(
          "/api/ancestors/" + encodeURIComponent(id),
          process.env.APP_URL || "http://localhost:3000",
        ),
        { cache: "no-store" },
      )
    ).json();
    if (list.length)
      res.headers.set(
        "Content-Security-Policy",
        "frame-ancestors 'self' " + list.map((s) => "https://" + s).join(" "),
      );
    return res;
  }
  if (process.env.CLERK_SECRET_KEY) return clerk(req, event);
  return NextResponse.next();
}
export const config = {
  matcher: ["/dashboard(.*)", "/api/studio", "/api/live", "/slot/:path*"],
};
