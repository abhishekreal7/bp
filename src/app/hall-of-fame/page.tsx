import { ArrowRight, Crown, ExternalLink } from "lucide-react";
import { Archive } from "@/components/archive";
import { Avatar } from "@/components/avatar";
import {
  absolute,
  directory,
  hallOfFame,
  type HallOfFameEntry,
} from "@/lib/archive";
import { directorySpotlights, featuredSites } from "@/lib/featured";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Hall of Fame · Bidapest",
  description:
    "The Bidapest red-carpet Walk of Fame — the top products on Bidapest.",
  alternates: { canonical: absolute("/hall-of-fame") },
};

type StarEntry = HallOfFameEntry & { isLiveTop?: boolean };

const liveTopEntries: StarEntry[] = [
  ...featuredSites.map((site, i) => ({
    slug: site.domain.replace(/[^a-z0-9]+/gi, "-").toLowerCase(),
    name: site.name,
    logo: site.logo,
    url: site.url,
    current: i === 0,
    held: 0,
    isLiveTop: true,
  })),
  ...directorySpotlights.map((site) => ({
    slug: site.domain.replace(/[^a-z0-9]+/gi, "-").toLowerCase(),
    name: site.name,
    logo: site.logo,
    url: site.url,
    current: false,
    held: 0,
    isLiveTop: true,
  })),
];

function timeAtNumberOne(milliseconds: number) {
  const minutes = Math.floor(Math.max(0, milliseconds) / 60_000);
  if (minutes < 1) return "< 1M";
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days) return hours ? `${days}D ${hours}H` : `${days}D`;
  return hours ? `${hours}H ${minutes % 60}M` : `${minutes}M`;
}

const sparkles = [
  { x: 9, y: 20, s: 24, d: "0s" },
  { x: 18, y: 48, s: 38, d: "0.9s" },
  { x: 26, y: 14, s: 46, d: "1.6s" },
  { x: 35, y: 34, s: 22, d: "2.3s" },
  { x: 65, y: 32, s: 24, d: "0.6s" },
  { x: 75, y: 14, s: 32, d: "1.4s" },
  { x: 83, y: 46, s: 42, d: "2.1s" },
  { x: 92, y: 22, s: 36, d: "1.1s" },
];

function Sparkle({ x, y, s, d }: { x: number; y: number; s: number; d: string }) {
  return (
    <svg
      className="rcSparkle"
      style={{
        left: `${x}%`,
        top: `${y}%`,
        width: s,
        height: s,
        animationDelay: d,
      }}
      viewBox="0 0 64 64"
      aria-hidden="true"
    >
      <g stroke="#f8eba2" strokeLinecap="round" fill="none">
        <line x1="32" y1="2" x2="32" y2="62" strokeWidth="2.4" />
        <line x1="2" y1="32" x2="62" y2="32" strokeWidth="2.4" />
        <line x1="12" y1="12" x2="52" y2="52" strokeWidth="1.5" />
        <line x1="52" y1="12" x2="12" y2="52" strokeWidth="1.5" />
        <line x1="22" y1="8" x2="42" y2="56" strokeWidth="1" />
        <line x1="42" y1="8" x2="22" y2="56" strokeWidth="1" />
        <line x1="8" y1="22" x2="56" y2="42" strokeWidth="1" />
        <line x1="8" y1="42" x2="56" y2="22" strokeWidth="1" />
      </g>
      <circle cx="32" cy="32" r="4.5" fill="#fff9d6" />
    </svg>
  );
}

/**
 * Pure vector red-carpet runway matching the reference's warm coral-crimson,
 * pale butter-gold rails, matte champagne-gold stanchions, and speckled mauve floor.
 */
function CarpetBackdrop() {
  return (
    <svg
      className="rcBackdrop"
      viewBox="0 0 1200 560"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rcFloorGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#c27e80" />
          <stop offset="55%" stopColor="#b46d70" />
          <stop offset="100%" stopColor="#a05a5f" />
        </linearGradient>
        <pattern
          id="rcFloorGrain"
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="0.9" fill="#f7e2de" opacity="0.26" />
          <circle cx="7" cy="5" r="0.8" fill="#5b2228" opacity="0.24" />
          <circle cx="4" cy="8" r="0.7" fill="#ffd9cf" opacity="0.18" />
        </pattern>
        <linearGradient id="rcCarpetFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8746a" />
          <stop offset="22%" stopColor="#de5b58" />
          <stop offset="70%" stopColor="#d34c4c" />
          <stop offset="100%" stopColor="#c63f42" />
        </linearGradient>
        <linearGradient id="rcRailFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fceaa0" />
          <stop offset="55%" stopColor="#f7d972" />
          <stop offset="100%" stopColor="#e8c356" />
        </linearGradient>
        <linearGradient id="rcPostFill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c5a454" />
          <stop offset="35%" stopColor="#f7e39c" />
          <stop offset="68%" stopColor="#fff4c4" />
          <stop offset="100%" stopColor="#b39246" />
        </linearGradient>
        <linearGradient id="rcBaseFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f9e6a4" />
          <stop offset="100%" stopColor="#bfa052" />
        </linearGradient>
      </defs>

      <rect width="1200" height="560" fill="url(#rcFloorGrad)" />
      <rect width="1200" height="560" fill="url(#rcFloorGrain)" />
      <polygon points="410,0 790,0 1095,560 105,560" fill="url(#rcCarpetFill)" />
      <polygon points="410,0 430,0 136,560 105,560" fill="url(#rcRailFill)" />
      <polygon points="770,0 790,0 1095,560 1064,560" fill="url(#rcRailFill)" />

      <g>
        <path d="M352 44 Q300 156 244 176" fill="none" stroke="#c83434" strokeWidth="9" strokeLinecap="round" />
        <path d="M244 176 Q178 318 102 344" fill="none" stroke="#c83434" strokeWidth="13" strokeLinecap="round" />
        <path d="M102 344 Q42 464 -10 498" fill="none" stroke="#c83434" strokeWidth="15" strokeLinecap="round" />
        <ellipse cx="352" cy="118" rx="22" ry="6" fill="url(#rcBaseFill)" />
        <rect x="346" y="38" width="12" height="80" rx="5" fill="url(#rcPostFill)" />
        <circle cx="352" cy="30" r="12" fill="url(#rcPostFill)" />
        <ellipse cx="244" cy="294" rx="34" ry="9" fill="url(#rcBaseFill)" />
        <rect x="235" y="162" width="18" height="132" rx="6" fill="url(#rcPostFill)" />
        <circle cx="244" cy="152" r="16" fill="url(#rcPostFill)" />
        <ellipse cx="102" cy="520" rx="48" ry="13" fill="url(#rcBaseFill)" />
        <rect x="89" y="316" width="26" height="204" rx="8" fill="url(#rcPostFill)" />
        <circle cx="102" cy="302" r="22" fill="url(#rcPostFill)" />
      </g>

      <g transform="translate(1200 0) scale(-1 1)">
        <path d="M352 44 Q300 156 244 176" fill="none" stroke="#c83434" strokeWidth="9" strokeLinecap="round" />
        <path d="M244 176 Q178 318 102 344" fill="none" stroke="#c83434" strokeWidth="13" strokeLinecap="round" />
        <path d="M102 344 Q42 464 -10 498" fill="none" stroke="#c83434" strokeWidth="15" strokeLinecap="round" />
        <ellipse cx="352" cy="118" rx="22" ry="6" fill="url(#rcBaseFill)" />
        <rect x="346" y="38" width="12" height="80" rx="5" fill="url(#rcPostFill)" />
        <circle cx="352" cy="30" r="12" fill="url(#rcPostFill)" />
        <ellipse cx="244" cy="294" rx="34" ry="9" fill="url(#rcBaseFill)" />
        <rect x="235" y="162" width="18" height="132" rx="6" fill="url(#rcPostFill)" />
        <circle cx="244" cy="152" r="16" fill="url(#rcPostFill)" />
        <ellipse cx="102" cy="520" rx="48" ry="13" fill="url(#rcBaseFill)" />
        <rect x="89" y="316" width="26" height="204" rx="8" fill="url(#rcPostFill)" />
        <circle cx="102" cy="302" r="22" fill="url(#rcPostFill)" />
      </g>
    </svg>
  );
}

/**
 * Classic regular 5-point Hollywood Walk of Fame star projected in true
 * one-point perspective onto the red carpet (no pinched inner notch!).
 */
const STAR_GEOMETRY = {
  sm: {
    viewBox: "0 0 320 108",
    points:
      "160.0,11.4 190.3,39.6 288.4,39.6 212.0,59.8 253.3,98.3 160.0,73.6 66.7,98.3 108.0,59.8 31.6,39.6 129.7,39.6",
    iconTop: "49%",
    fillTop: "#7f5b44",
    fillBot: "#644233",
    stroke: "#f6e7b8",
    strokeWidth: 2.2,
  },
  md: {
    viewBox: "0 0 320 134",
    points:
      "160.0,15.0 190.1,49.2 287.6,49.2 212.1,74.3 255.1,123.0 160.0,91.5 64.9,123.0 107.9,74.3 32.4,49.2 129.9,49.2",
    iconTop: "50%",
    fillTop: "#561f22",
    fillBot: "#3a1115",
    stroke: "#f7e6ad",
    strokeWidth: 2.4,
  },
  hero: {
    viewBox: "0 0 320 162",
    points:
      "160.0,19.2 189.9,59.7 286.9,59.7 212.3,89.8 256.9,150.0 160.0,110.9 63.1,150.0 107.7,89.8 33.1,59.7 130.1,59.7",
    iconTop: "51%",
    fillTop: "#4f171c",
    fillBot: "#2d0b0f",
    stroke: "#f8e8b0",
    strokeWidth: 2.6,
  },
  grid: {
    viewBox: "0 0 240 228",
    points:
      "120.0,12.0 149.1,82.0 224.6,88.0 167.1,137.3 184.7,211.0 120.0,171.5 55.3,211.0 72.9,137.3 15.4,88.0 90.9,82.0",
    iconTop: "53.5%",
    fillTop: "#561f24",
    fillBot: "#310e12",
    stroke: "#f6e5aa",
    strokeWidth: 2.6,
  },
} as const;

function WalkStar({
  entry,
  rank,
  size,
}: {
  entry: StarEntry;
  rank: number;
  size: "hero" | "md" | "sm" | "grid";
}) {
  const g = STAR_GEOMETRY[size];
  const uid = `wof-${size}-${rank}`;
  const href = entry.isLiveTop ? entry.url : "/p/" + entry.slug;
  const external = Boolean(entry.isLiveTop);

  return (
    <a
      className={`rcStar rcStar-${size}`}
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener sponsored" : undefined}
      aria-label={`Rank ${rank}: ${entry.name}`}
    >
      <div className="rcStarGraphic">
        <svg className="rcStarSvg" viewBox={g.viewBox} aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={g.fillTop} />
              <stop offset="100%" stopColor={g.fillBot} />
            </linearGradient>
            <clipPath id={`${uid}-clip`}>
              <polygon points={g.points} />
            </clipPath>
            <filter id={`${uid}-speck`} x="0" y="0" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="1.45"
                numOctaves="2"
                seed={rank * 11 + 5}
                result="noise"
              />
              <feColorMatrix
                in="noise"
                type="matrix"
                values="0 0 0 0 0.94  0 0 0 0 0.62  0 0 0 0 0.54  0.55 0 0 0 -0.22"
              />
            </filter>
          </defs>

          <polygon points={g.points} fill={`url(#${uid}-fill)`} />
          <rect
            width="100%"
            height="100%"
            clipPath={`url(#${uid}-clip)`}
            filter={`url(#${uid}-speck)`}
            opacity="0.65"
          />
          <polygon
            points={g.points}
            fill="none"
            stroke={g.stroke}
            strokeWidth={g.strokeWidth}
            strokeLinejoin="miter"
            strokeMiterlimit="10"
          />
        </svg>

        <span
          className="rcStarFavicon"
          style={{ top: g.iconTop }}
          aria-hidden="true"
        >
          <Avatar product={entry} />
        </span>
      </div>

      <div className="rcStarCaption">
        <span className="rcStarName">
          {rank === 1 && <Crown aria-hidden="true" />}
          <span className="rcStarRank">#{rank}</span>
          {entry.name}
          {!entry.isLiveTop && entry.held > 0 && (
            <>
              <span className="rcStarDot" aria-hidden="true">·</span>
              <span className="rcStarTime">{timeAtNumberOne(entry.held)}</span>
            </>
          )}
        </span>
      </div>
    </a>
  );
}

type WallItem = {
  slug: string;
  name: string;
  logo: string | null;
  url: string;
  internal: boolean;
};

const WALL_SIDE_SLOTS = 42; // 6 cols × 7 rows per sky wing

function domainKey(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

function SkyWallWing({
  side,
  items,
}: {
  side: "left" | "right";
  items: (WallItem | null)[];
}) {
  return (
    <div
      className={`rcSkyWing rcSkyWing-${side}`}
      aria-label={side === "left" ? "Featured community listings" : undefined}
      aria-hidden={side === "right" && items.every((i) => !i) ? true : undefined}
    >
      {items.map((item, idx) =>
        item ? (
          <a
            key={`${side}-${item.slug}-${idx}`}
            className="rcSkyNode rcSkyNode-filled"
            href={item.internal ? "/p/" + item.slug : item.url}
            target={item.internal ? undefined : "_blank"}
            rel={item.internal ? undefined : "noopener sponsored"}
            aria-label={item.name}
            data-name={item.name}
          >
            <Avatar product={item} />
          </a>
        ) : (
          <span
            key={`${side}-empty-${idx}`}
            className="rcSkyNode rcSkyNode-empty"
            aria-hidden="true"
          />
        ),
      )}
    </div>
  );
}

export default async function HallOfFamePage() {
  const [realEntriesRaw, directoryEntries] = await Promise.all([
    hallOfFame(),
    directory(undefined, 120),
  ]);
  const realEntries: StarEntry[] = realEntriesRaw;
  const showingLiveFallback = realEntries.length === 0;
  const entries = showingLiveFallback ? liveTopEntries : realEntries;
  const [record] = entries;
  const totalHeld = realEntries.reduce((sum, e) => sum + e.held, 0);
  const carpetTop = entries.slice(0, 3).reverse();
  const walkRest = entries.slice(3);

  // Deduplicate real listings for the bokeh sky wall (capped at 84 slots = 42 per side)
  const seen = new Set<string>();
  const wallPool: WallItem[] = [];
  const pushItem = (item: WallItem) => {
    const key = domainKey(item.url);
    if (seen.has(key) || wallPool.length >= WALL_SIDE_SLOTS * 2) return;
    seen.add(key);
    wallPool.push(item);
  };
  for (const e of realEntries) {
    pushItem({ slug: e.slug, name: e.name, logo: e.logo, url: e.url, internal: true });
  }
  for (const e of directoryEntries) {
    pushItem({ slug: e.slug, name: e.name, logo: e.logo, url: e.url, internal: true });
  }
  for (const e of liveTopEntries) {
    pushItem({ slug: e.slug, name: e.name, logo: e.logo, url: e.url, internal: false });
  }

  // Spread real favicons across inner-flank rows closest to the stage (balanced left/right)
  const leftSlots: (WallItem | null)[] = Array(WALL_SIDE_SLOTS).fill(null);
  const rightSlots: (WallItem | null)[] = Array(WALL_SIDE_SLOTS).fill(null);
  // Preferred inner-wing indices (closer to center column on rows 2–5)
  const leftOrder = [17, 23, 29, 11, 16, 22, 28, 35, 10, 15, 21, 27, 34, 5, 4, 9, 14, 20, 26, 33, 41, 40, 39, 3, 8, 13, 19, 25, 32, 38, 2, 7, 12, 18, 24, 31, 37, 1, 6, 0, 30, 36];
  const rightOrder = [12, 18, 24, 6, 13, 19, 25, 30, 7, 14, 20, 26, 31, 0, 1, 8, 15, 21, 27, 32, 36, 37, 38, 2, 9, 16, 22, 28, 33, 39, 3, 10, 17, 23, 29, 34, 40, 4, 11, 5, 35, 41];
  wallPool.forEach((item, idx) => {
    const slotNum = Math.floor(idx / 2);
    if (idx % 2 === 0) {
      if (leftOrder[slotNum] !== undefined) leftSlots[leftOrder[slotNum]] = item;
    } else {
      if (rightOrder[slotNum] !== undefined) rightSlots[rightOrder[slotNum]] = item;
    }
  });

  return (
    <Archive page="hall-of-fame">
      <div className="rcStage">
        {/* Warm espresso-charcoal sky with dusty-rose sunburst rays, sparkles, and favicon bokeh wall */}
        <section className="rcSky">
          <div className="rcRays" aria-hidden="true" />
          <div className="rcHorizonGlow" aria-hidden="true" />
          <SkyWallWing side="left" items={leftSlots} />
          <SkyWallWing side="right" items={rightSlots} />
          {sparkles.map((sp, i) => (
            <Sparkle key={i} {...sp} />
          ))}

          <div className="rcSkyContent">
            <span className="rcEyebrow">
              <Crown aria-hidden="true" />
              Bidapest Walk of Fame
            </span>
            <h1 className="rcTitle">Hall of Fame</h1>
            <p className="rcSubtitle">
              {showingLiveFallback
                ? "Current top listings walking the Bidapest red carpet."
                : "Every verified product that walked the red carpet and held #1 on Bidapest."}
            </p>
            <div className="rcSkyActions">
              <a className="rcGoldBtn" href="/">
                <Crown aria-hidden="true" />
                Claim #1 on the carpet
                <ArrowRight aria-hidden="true" />
              </a>
              {record && (
                <a
                  className="rcOutlineBtn"
                  href={record.url}
                  target="_blank"
                  rel="noopener sponsored"
                >
                  Visit #1
                  <ExternalLink aria-hidden="true" />
                </a>
              )}
            </div>
            <div className="rcStats">
              <div>
                <span>{showingLiveFallback ? "On the carpet" : "Champions"}</span>
                <strong>{entries.length.toLocaleString("en-US")}</strong>
              </div>
              <div>
                <span>Longest Reign</span>
                <strong>
                  {realEntries.length ? timeAtNumberOne(record.held) : "—"}
                </strong>
              </div>
              <div>
                <span>Total #1 Time</span>
                <strong>
                  {realEntries.length ? timeAtNumberOne(totalHeld) : "—"}
                </strong>
              </div>
            </div>
          </div>
        </section>

        {/* Pure vector perspective red carpet with inlaid 5-point Walk of Fame stars */}
        <section className="rcCarpetScene" aria-label="Red carpet Walk of Fame">
          <CarpetBackdrop />
          <div className="rcHexRunway">
            {carpetTop.map((entry) => {
              const rank = entries.indexOf(entry) + 1;
              const size = rank === 1 ? "hero" : rank === 2 ? "md" : "sm";
              return (
                <WalkStar
                  key={entry.slug}
                  entry={entry}
                  rank={rank}
                  size={size}
                />
              );
            })}
          </div>
        </section>

        {/* Additional top products continuing below the carpet */}
        {walkRest.length > 0 && (
          <section className="rcGallery" aria-labelledby="more-walk-of-fame">
            <div className="rcGalleryHead">
              <h2 id="more-walk-of-fame">More on the Walk of Fame</h2>
              <span>{entries.length} listed</span>
            </div>
            <div className="rcHexGrid">
              {walkRest.map((entry, idx) => (
                <WalkStar
                  key={entry.slug}
                  entry={entry}
                  rank={idx + 4}
                  size="grid"
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </Archive>
  );
}
