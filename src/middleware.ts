import {
  NextResponse,
  type NextRequest,
  type NextFetchEvent,
} from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import { z } from "zod";
const clerk = clerkMiddleware();
export default async function middleware(
  req: NextRequest,
  event: NextFetchEvent,
) {
  if (req.nextUrl.pathname.startsWith("/slot/")) {
    const id = req.nextUrl.pathname.split("/")[2];
    const res = NextResponse.next();
    if (!id || !z.uuid().safeParse(id).success) {
      res.headers.set("Content-Security-Policy", "frame-ancestors 'self'");
      return res;
    }
    if (!process.env.APP_URL && process.env.DATABASE_URL)
      return new NextResponse("Configure APP_URL", { status: 503 });
    let list: string[] = [];
    try {
      const upstream = await fetch(
        new URL(
          "/api/ancestors/" + encodeURIComponent(id),
          process.env.APP_URL || "http://localhost:3000",
        ),
        { cache: "no-store" },
      );
      if (upstream.ok) {
        const data = await upstream.json();
        if (Array.isArray(data)) {
          list = data.filter((s): s is string => typeof s === "string" && s.length > 0);
        }
      }
    } catch {
      list = [];
    }
    res.headers.set(
      "Content-Security-Policy",
      list.length
        ? "frame-ancestors 'self' " + list.map((s) => "https://" + s).join(" ")
        : "frame-ancestors 'self'",
    );
    return res;
  }
  if (process.env.CLERK_SECRET_KEY) return clerk(req, event);
  return NextResponse.next();
}
export const config = {
  matcher: ["/dashboard(.*)", "/api/studio", "/api/live", "/slot/:path*"],
};
