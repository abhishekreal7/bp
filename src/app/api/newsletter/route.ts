import { z } from "zod";
import { subscribeNewsletter } from "@/lib/newsletter";
import { handle, protect } from "@/lib/http";
import { local, requireThat } from "@/lib/db";

export async function POST(req: Request) {
  return handle(async () => {
    const origin = req.headers.get("sec-fetch-site");
    requireThat(!origin || origin === "same-origin", "Cross-site signup", 403);
    const input = z
      .object({ email: z.email().trim().toLowerCase().max(254) })
      .parse(await req.json());
    await protect(req, false);
    await subscribeNewsletter(input.email);
    return {
      ok: true,
      sandbox:
        local &&
        !(
          process.env.RESEND_API_KEY &&
          process.env.MAIL_FROM &&
          process.env.APP_URL
        ),
    };
  });
}
