import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";

const MAX_REDIRECTS = 3;
const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 5000;

export function normalizeDomain(rawUrl: string): string {
  return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
}

export function isValidXPostUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== "https:" || u.username || u.password || u.port) {
      return false;
    }
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    if (host !== "x.com" && host !== "twitter.com") return false;
    return /^\/[a-zA-Z0-9_]{1,15}\/status\/\d+\/?$/.test(u.pathname);
  } catch {
    return false;
  }
}

export function normalizeBadgeUrl(rawUrl: string): string {
  const u = new URL(rawUrl);
  u.hash = "";
  u.hostname = u.hostname.toLowerCase();
  if (u.pathname === "/") u.pathname = "";
  return u.toString().replace(/\/$/, "");
}

export function makeBadgeSlug(domain: string): string {
  const cleaned = domain
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "product";
}

async function assertPublicHost(hostname: string): Promise<boolean> {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return false;
  }
  try {
    const records = await lookup(lower, { all: true });
    if (!records.length) return false;
    return records.every((rec) => {
      try {
        return ipaddr.parse(rec.address).range() === "unicast";
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

function stripNonRenderedHtml(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|textarea|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ");
}

export function htmlHasBidapestBadge(
  html: string,
  baseUrl: string,
  allowedHosts = ["bidapest.lol", "www.bidapest.lol"],
): boolean {
  const normalizedAllowed = new Set(allowedHosts.map((h) => h.toLowerCase()));
  const cleaned = stripNonRenderedHtml(html);
  const anchorRegex = /<a\b[^>]*\shref\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(cleaned)) !== null) {
    const rawHref = (match[1] ?? match[2] ?? match[3] ?? "").trim();
    if (!rawHref) continue;
    try {
      const target = new URL(rawHref, baseUrl);
      if (
        (target.protocol === "https:" || target.protocol === "http:") &&
        normalizedAllowed.has(target.hostname.toLowerCase())
      ) {
        return true;
      }
    } catch {
      // Ignore malformed hrefs
    }
  }
  return false;
}

export async function verifyBadgeOnSite(
  rawUrl: string,
): Promise<{ ok: boolean; reason?: string; finalUrl?: string }> {
  let current: URL;
  try {
    current = new URL(rawUrl);
  } catch {
    return { ok: false, reason: "Use a public HTTPS website URL." };
  }
  if (
    current.protocol !== "https:" ||
    current.username ||
    current.password ||
    current.port
  ) {
    return { ok: false, reason: "Use a public HTTPS website URL." };
  }
  const initialDomain = normalizeDomain(current.toString());

  const allowedHosts = ["bidapest.lol", "www.bidapest.lol"];
  if (process.env.APP_URL) {
    try {
      const appHost = new URL(process.env.APP_URL).hostname.toLowerCase();
      if (appHost && !allowedHosts.includes(appHost)) {
        allowedHosts.push(appHost);
      }
    } catch {}
  }

  const deadline = Date.now() + TIMEOUT_MS;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) {
      return {
        ok: false,
        reason: "Could not reach your website within 5 seconds.",
      };
    }

    const isPublic = await assertPublicHost(current.hostname);
    if (!isPublic) {
      return { ok: false, reason: "Website host must be publicly reachable." };
    }

    let res: Response;
    try {
      res = await fetch(current.toString(), {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(Math.max(100, deadline - Date.now())),
        headers: {
          "User-Agent": "BidapestBadgeVerifier/1.0 (+https://bidapest.lol/badges)",
          Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1",
        },
      });
    } catch {
      return {
        ok: false,
        reason: "Could not reach your website within 5 seconds.",
      };
    }

    if (res.status >= 300 && res.status < 400) {
      res.body?.cancel().catch(() => {});
      const location = res.headers.get("location");
      if (!location || hop === MAX_REDIRECTS) {
        return { ok: false, reason: "Too many redirects checking your website." };
      }
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, current);
      } catch {
        return { ok: false, reason: "Your website returned an invalid redirect." };
      }
      if (
        nextUrl.protocol !== "https:" ||
        nextUrl.username ||
        nextUrl.password ||
        nextUrl.port
      ) {
        return { ok: false, reason: "Redirect target must use HTTPS." };
      }
      if (normalizeDomain(nextUrl.toString()) !== initialDomain) {
        return {
          ok: false,
          reason: "Redirects must stay on the same domain.",
        };
      }
      current = nextUrl;
      continue;
    }

    if (!res.ok) {
      return {
        ok: false,
        reason: `Your website returned HTTP ${res.status}. Make sure it is publicly accessible.`,
      };
    }

    const mediaType = (res.headers.get("content-type") ?? "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (
      mediaType &&
      mediaType !== "text/html" &&
      mediaType !== "application/xhtml+xml"
    ) {
      return { ok: false, reason: "Homepage did not return HTML." };
    }

    const reader = res.body?.getReader();
    if (!reader) {
      return { ok: false, reason: "Homepage returned an empty response." };
    }
    const chunks: Uint8Array[] = [];
    let total = 0;
    try {
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const remaining = MAX_BYTES - total;
          chunks.push(value.subarray(0, remaining));
          total += Math.min(value.length, remaining);
        }
      }
    } finally {
      reader.cancel().catch(() => {});
    }

    const decoder = new TextDecoder("utf-8", { fatal: false });
    const html = chunks.map((c) => decoder.decode(c, { stream: true })).join("") + decoder.decode();
    if (htmlHasBidapestBadge(html, current.toString(), allowedHosts)) {
      return { ok: true, finalUrl: current.toString() };
    }

    return {
      ok: false,
      reason:
        "No Bidapest badge link found on your homepage HTML. Add the HTML snippet linking to https://bidapest.lol and try again.",
    };
  }

  return { ok: false, reason: "Could not verify badge." };
}
