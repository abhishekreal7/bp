import { z } from "zod";
import { Problem, requireThat, local } from "./db";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { getCloudflareContext } from "@opennextjs/cloudflare";

type WorkerRateLimit = {
  limit(input: { key: string }): Promise<{ success: boolean }>;
};

export const redis = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  ? Redis.fromEnv()
  : null;
const limit =
  redis &&
  new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(20, "1 m") });
const buckets = new Map<string, number[]>();

function workerRateLimit() {
  if (process.env.CLOUDFLARE_WORKER !== "1") return;
  const { env } = getCloudflareContext();
  return (env as { BIDAPEST_RATE_LIMIT?: WorkerRateLimit }).BIDAPEST_RATE_LIMIT;
}

export function rateLimitReady() {
  return !!(limit || workerRateLimit());
}

export async function protect(
  req: Request,
  live: boolean,
  challenge?: string,
  requireChallenge = false,
) {
  const worker = workerRateLimit();
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    (forwarded || undefined) ||
    "localhost";
  if (limit)
    requireThat((await limit.limit(ip)).success, "Too many attempts", 429);
  else if (worker)
    requireThat((await worker.limit({ key: ip })).success, "Too many attempts", 429);
  else {
    requireThat(local && !live, "Rate limiting unavailable", 503);
    const now = Date.now();
    if (buckets.size >= 2000) {
      for (const [k, times] of buckets) {
        const fresh = times.filter((t) => now - t < 60000);
        if (!fresh.length) buckets.delete(k);
        else buckets.set(k, fresh);
      }
      if (buckets.size >= 2000) buckets.clear();
    }
    const recent = (buckets.get(ip) || []).filter((t) => now - t < 60000);
    requireThat(recent.length < 40, "Too many attempts", 429);
    buckets.set(ip, [...recent, now]);
  }
  if (live && (requireChallenge || challenge !== undefined)) {
    requireThat(
      Boolean(challenge) && Boolean(process.env.TURNSTILE_SECRET),
      "Complete bot protection",
    );
    const body = new URLSearchParams({
      secret: process.env.TURNSTILE_SECRET!,
      response: challenge!,
    });
    if (ip && ip !== "localhost") body.set("remoteip", ip);
    const result = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        signal: AbortSignal.timeout(5000),
      },
    );
    requireThat(result.ok, "Bot verification failed", 502);
    const verified = await result.json().catch(() => null);
    requireThat(
      Boolean(verified?.success) &&
        Boolean(process.env.APP_URL) &&
        verified.hostname === new URL(process.env.APP_URL!).hostname,
      "Bot verification failed",
    );
  }
}
export async function handle(fn: () => Promise<unknown>) {
  try {
    return Response.json(await fn(), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    if (e instanceof z.ZodError)
      return Response.json(
        { error: e.issues[0].path.join(".") + " " + e.issues[0].message },
        { status: 400 },
      );
    if (e instanceof Problem)
      return Response.json({ error: e.message }, { status: e.status });
    console.error(e);
    if (process.env.SENTRY_DSN)
      (await import("@sentry/node")).captureException(e);
    return Response.json(
      { error: "Request failed. Please retry." },
      { status: 500 },
    );
  }
}
