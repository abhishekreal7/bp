import { NextResponse } from "next/server";
import ipaddr from "ipaddr.js";
import { website } from "@/lib/shared";
import { protect } from "@/lib/http";

export const dynamic = "force-dynamic";

const MAX_BYTES = 128 * 1024;
const MAX_REDIRECTS = 2;

function isSafeHost(rawUrl: string): URL | null {
  const parsed = website.safeParse(rawUrl);
  if (!parsed.success) return null;
  let u: URL;
  try {
    u = new URL(parsed.data);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".home.arpa")
  ) {
    return null;
  }
  const bare = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  if (ipaddr.isValid(bare)) {
    const addr = ipaddr.parse(bare);
    if (addr.range() !== "unicast") return null;
  }
  return u;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_m, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => {
      const code = parseInt(h, 16);
      return Number.isFinite(code) && code > 0 && code < 0x110000
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0*39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMetaContent(html: string, key: string): string {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']*)["'][^>]*>`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']*)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
      "i",
    ),
  ];
  for (const re of patterns) {
    const match = html.match(re);
    if (match?.[1]) return decodeHtmlEntities(match[1]);
  }
  return "";
}

function extractTitle(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return match?.[1] ? decodeHtmlEntities(match[1]) : "";
}

function trimToLength(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace >= Math.floor(max * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return cut
    .replace(/[.,;:\-–—]+$/, "")
    .replace(/\s+(?:and|or|to|for|with|of|the|a|an|in|on|at)$/i, "")
    .replace(/[.,;:\-–—]+$/, "")
    .trim();
}

async function readHead(url: URL): Promise<string | null> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(current.href, {
      method: "GET",
      redirect: "manual",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "BidapestBot/1.0 (+https://bidapest.lol)",
      },
      signal: AbortSignal.timeout(5000),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (!location) return null;
      let nextUrl: URL;
      try {
        nextUrl = new URL(location, current);
      } catch {
        return null;
      }
      const checked = isSafeHost(nextUrl.href);
      if (!checked) return null;
      current = checked;
      continue;
    }

    if (!res.ok) return null;
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("text/html") && !contentType.includes("xhtml")) {
      return null;
    }

    const reader = res.body?.getReader();
    if (!reader) return null;
    const decoder = new TextDecoder("utf-8", { fatal: false });
    let html = "";
    let total = 0;
    try {
      while (total < MAX_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        html += decoder.decode(value, { stream: true });
        if (/<\/head>/i.test(html)) break;
      }
      html += decoder.decode();
    } finally {
      reader.cancel().catch(() => {});
    }
    return html;
  }
  return null;
}

export async function GET(req: Request) {
  try {
    await protect(req, false);
  } catch {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const rawUrl = new URL(req.url).searchParams.get("url") || "";
  const target = isSafeHost(rawUrl);
  if (!target) {
    return NextResponse.json({ name: "", tagline: "", description: "" });
  }

  try {
    const html = await readHead(target);
    if (!html) {
      return NextResponse.json({ name: "", tagline: "", description: "" });
    }
    const rawTitle =
      extractMetaContent(html, "og:site_name") ||
      extractMetaContent(html, "og:title") ||
      extractMetaContent(html, "twitter:title") ||
      extractTitle(html);
    const shortName = rawTitle
      ? trimToLength(rawTitle.split(/\s+[|–—-]\s+/)[0] || rawTitle, 60)
      : "";
    const rawDesc =
      extractMetaContent(html, "og:description") ||
      extractMetaContent(html, "twitter:description") ||
      extractMetaContent(html, "description");
    const tagline = rawDesc ? trimToLength(rawDesc, 80) : "";
    const description = rawDesc ? trimToLength(rawDesc, 600) : "";

    return NextResponse.json(
      { name: shortName, tagline, description },
      {
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=300",
        },
      },
    );
  } catch {
    return NextResponse.json({ name: "", tagline: "", description: "" });
  }
}
