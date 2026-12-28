import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { BidapestMark } from "@/components/bidapest-mark";
import { profile } from "@/lib/archive";
import { db } from "@/lib/db";
import { directorySpotlights, featuredSites } from "@/lib/featured";
import { timeAtTop } from "@/lib/rank";
import { rankLogo } from "@/lib/rank-logo";
import { money } from "@/lib/shared";
export const dynamic = "force-dynamic";

async function loadFont(reqUrl: string, file: string): Promise<ArrayBuffer> {
  if (process.env.CLOUDFLARE_WORKER === "1") {
    const { env } = getCloudflareContext();
    const assets = (env as { ASSETS?: { fetch: typeof fetch } } | undefined)
      ?.ASSETS;
    const assetUrl = new URL("/fonts/" + file, reqUrl);
    const res = assets
      ? await assets.fetch(new Request(assetUrl.href))
      : await fetch(assetUrl);
    if (!res.ok) throw new Error(`Font fetch failed: ${file} (${res.status})`);
    return res.arrayBuffer();
  }
  const buf = await readFile(join(process.cwd(), "public/fonts", file));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const dbProfile = await profile(slug);
  const site = dbProfile
    ? null
    : [...featuredSites, ...directorySpotlights].find(
        (s) => s.domain === slug,
      );
  if (!dbProfile && !site) {
    return new Response(null, { status: 404 });
  }
  try {
  const p = dbProfile
    ? dbProfile
    : {
        name: site!.name,
        logo: site!.logo,
        cents: site!.placementCents,
        current: false,
        held: 0,
        clicks: await db<{ count: string | number }[]>`
          select count from featured_clicks where domain = ${site!.domain}
        `
          .then((rows) => Number(rows[0]?.count ?? 0))
          .catch(() => 0),
        spotlight: site!.placementCents > 0,
      };
  const [logo, regular, bold] = await Promise.all([
    rankLogo(p.logo),
    loadFont(req.url, "Geist-Regular.ttf"),
    loadFont(req.url, "Geist-Bold.ttf"),
  ]);
  const stats = [
    ["Peak Bid", money(p.cents)],
    ["Time at #1", p.current || p.held > 0 ? timeAtTop(p.held) : "—"],
    ["Outbound Clicks", p.clicks.toLocaleString("en-US")],
  ];
  const status = p.current
    ? "Currently #1"
    : p.spotlight
      ? p.held > 0
        ? "Former #1"
        : "Ranked"
      : "Featured";
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        background: "#fff",
        color: "#141b2b",
        width: "100%",
        height: "100%",
        padding: "40px 60px",
        fontWeight: 700,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          fontSize: 34,
          letterSpacing: -1,
        }}
      >
        <BidapestMark width={42} height={42} style={{ marginRight: 10 }} />
        Bidapest
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          flex: 1,
        }}
      >
        {logo ? (
          <img
            width="108"
            height="108"
            src={logo}
            alt=""
            style={{ borderRadius: 24 }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 108,
              height: 108,
              borderRadius: 24,
              background: "#eaf0ff",
              color: "#315fe6",
              fontSize: 60,
            }}
          >
            {Array.from(p.name)[0]?.toUpperCase() ?? "?"}
          </div>
        )}
        <div
          style={{
            display: "flex",
            textAlign: "center",
            fontSize: Math.min(70, Math.floor(1450 / p.name.length)),
            letterSpacing: -1,
            margin: "14px 0 20px",
            wordBreak: "break-all",
          }}
        >
          {p.name}
        </div>
        <div
          style={{
            display: "flex",
            borderRadius: 14,
            background: p.current ? "#fff5d7" : "#edf2ff",
            color: p.current ? "#905000" : "#3059bf",
            fontSize: 28,
            padding: "10px 22px",
          }}
        >
          {status + " · Engraved on Bidapest"}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          borderTop: "1px solid #dce2ed",
          paddingTop: 28,
        }}
      >
        {stats.map(([label, value], i) => (
          <div
            key={label}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              width: 360,
              borderLeft: i ? "1px solid #dce2ed" : "none",
            }}
          >
            <div style={{ color: "#667187", fontSize: 23, fontWeight: 400 }}>
              {label}
            </div>
            <div
              style={{ marginTop: 6, fontSize: value.length > 11 ? 34 : 42 }}
            >
              {value}
            </div>
          </div>
        ))}
      </div>
    </div>,
    {
      fonts: [
        { name: "Geist", data: regular, weight: 400 },
        { name: "Geist", data: bold, weight: 700 },
      ],
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control":
          "public, max-age=0, s-maxage=60, stale-while-revalidate=60",
      },
    },
  );
  } catch (err) {
    console.error("OG rank card fallback:", err);
    return Response.redirect(new URL("/og-image.png", req.url), 302);
  }
}
