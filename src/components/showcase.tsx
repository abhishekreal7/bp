"use client";
import { useState, useEffect, useRef, type ComponentProps } from "react";
import {
  ArrowRight,
  ChevronDown,
  Crown,
  Gavel,
  MousePointerClick,
  Globe,
  Link2,
  Pin,
  Clock3,
  AudioLines,
  Blocks,
  Layers,
  Orbit,
  Feather,
  Compass,
  Diamond,
  Gem,
  Medal,
  Search,
  Star,
  Minus,
  Plus,
  X,
  BarChart3,
  BriefcaseBusiness,
  Code2,
  Megaphone,
  Newspaper,
  Puzzle,
  Sparkles,
} from "lucide-react";
import {
  directorySpotlights,
  featuredSites,
  rankedFeaturedSites,
} from "@/lib/featured";
import { Avatar } from "./avatar";
import { EarlyBackerBadge } from "./early-backer";
import { NewsletterSignup } from "./newsletter";
import type { Board, BoardEvent, Product } from "@/lib/showcase";
import { amount, listingMinimumCents, money, rankIncrement, website } from "@/lib/shared";
import { Modal, useLive, request } from "./ui";
import { PublicHeader } from "./public-header";
import { ClaimCrown } from "./claim-crown";
import { Checkout } from "./widget";
const price = (c: number) =>
  "$" +
  (c / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const oneTimePaymentNote = "Pay once • No subscription";
const previewPaymentNote = "No payment in preview";
const samples = [
  [
    "Wavekit",
    "Turn customer calls into searchable product insights.",
    "AI & Audio",
    4500,
    AudioLines,
    "#6454eb",
    "Find recurring requests across interviews and share clips with your team.",
    1240,
  ],
  [
    "Stacklane",
    "A visual workspace for planning software releases.",
    "Productivity",
    3500,
    Layers,
    "#1674ed",
    "Map dependencies, assign owners and track every launch in one view.",
    986,
  ],
  [
    "Emberly",
    "Send beautiful product emails with a few lines of code.",
    "Marketing",
    2700,
    Feather,
    "#fa683d",
    "Build onboarding sequences and see which messages bring users back.",
    748,
  ],
  [
    "Orbitnote",
    "A shared notebook for distributed teams.",
    "Collaboration",
    2000,
    Orbit,
    "#088878",
    "Keep meeting notes, decisions and action items in sync across time zones.",
    512,
  ],
  [
    "Blocksmith",
    "Build internal tools from reusable components.",
    "Developer tools",
    1500,
    Blocks,
    "#20283b",
    "Connect your database and assemble admin panels without boilerplate.",
    384,
  ],
  [
    "Northpath",
    "Find the moments that drive customer retention.",
    "Analytics",
    1000,
    Compass,
    "#d84684",
    "Compare cohorts and trace the paths your most loyal customers take.",
    262,
  ],
  [
    "Facetly",
    "Collect design feedback in one place.",
    "Design",
    500,
    Diamond,
    "#8060cf",
    "Pin comments to mockups and turn client feedback into tasks.",
    155,
  ],
] as const;
function productDomain(url: string | null) {
  return url ? new URL(url).hostname.replace(/^www\./, "") : "";
}
const featuredDomains = new Set(
  [...featuredSites, ...directorySpotlights].map((site) => site.domain),
);
function featuredAnchor(domain: string) {
  return featuredDomains.has(domain)
    ? "featured-" + domain.replaceAll(".", "-")
    : undefined;
}
function PlatinumShield() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.5 22 5l-1.5 10L12 22.5 3.5 15 2 5Z" fill="#e8faff" stroke="#45637d" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M12 2.4 21 5.5 17 8 12 6Z" fill="#9bbccd" />
      <path d="M3 5.5 7 8l1 5-3.7 1.6Z" fill="#86afc6" />
      <path d="M21 5.5 17 8l-1 5 3.7 1.6Z" fill="#c1e7f5" />
      <path d="M4.3 14.6 8 13l4 4.5v4Z" fill="#b2d5e6" />
      <path d="M19.7 14.6 16 13l-4 4.5v4Z" fill="#66849e" />
      <path d="M12 5 18 7.5 17 13l-5 5-5-5-1-5.5Z" fill="#537f99" />
      <path d="M12 6.5 13.5 10 16 11l-2.5 1L12 16l-1.5-4L8 11l2.5-1Z" fill="white" />
    </svg>
  );
}

const rankTiers = [
  { name: "Diamond", icon: Gem },
  { name: "Platinum", icon: PlatinumShield },
  { name: "Gold", icon: Medal },
  { name: "Silver", icon: Medal },
];

function CategoryTag({ category }: { category: string }) {
  const normalized = category.toLowerCase();
  const CategoryIcon =
    /analytic|data|seo/.test(normalized)
      ? BarChart3
      : /marketing|sales|newsletter/.test(normalized)
        ? Megaphone
        : /developer|code|tool/.test(normalized)
          ? Code2
          : /ai|audio/.test(normalized)
            ? Sparkles
            : /productivity|collaboration|project/.test(normalized)
              ? BriefcaseBusiness
              : /news|media/.test(normalized)
                ? Newspaper
                : /form|design|game/.test(normalized)
                  ? Puzzle
                  : Layers;
  return (
    <span className="lbCategory">
      <CategoryIcon aria-hidden="true" />
      {category}
    </span>
  );
}

function RankDecoration({ rank }: { rank?: number }) {
  if (rank === 4) {
    return (
      <>
        <span className="lbSilverScroll" aria-hidden="true" />
        <span className="lbSilverScroll" aria-hidden="true" />
      </>
    );
  }
  if (rank === 2) {
    return (
      <>
        <span className="lbPlatinumFrame" aria-hidden="true" />
        <span className="lbPlatinumFrame" aria-hidden="true" />
      </>
    );
  }
  if (rank !== 1) return null;
  return (
    <span className="lbTopBadge" aria-hidden="true">
      Top
    </span>
  );
}

function Rank({ rank }: { rank?: number }) {
  const tier = rank && rankTiers[rank - 1];
  const label = rank
    ? `Rank ${rank}${tier ? " · " + tier.name : ""}`
    : "No current rank";
  return (
    <span className="lbRank" aria-label={label} title={label}>
      {tier ? <tier.icon aria-hidden="true" /> : null}
      {rank ?? "—"}
    </span>
  );
}

function RowBid({
  cents,
  preview = false,
  ...buttonProps
}: ComponentProps<"button"> & { cents: number; preview?: boolean }) {
  return (
    <button
      {...buttonProps}
      type="button"
      className="lbOutbid"
      title={preview ? previewPaymentNote : oneTimePaymentNote}
    >
      <Gavel aria-hidden="true" />
      <span>Outbid · <span className="lbBidAmount">{money(cents)}</span></span>
      <ArrowRight aria-hidden="true" />
    </button>
  );
}
function listedAgo(listed: string, now: number) {
  const dateOnly = listed.length === 10;
  const elapsed = Math.max(0, now - Date.parse(listed));
  if (!dateOnly) {
    const minutes = Math.floor(elapsed / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return minutes + "m ago";
    if (minutes < 1440) return Math.floor(minutes / 60) + "h ago";
  }
  const days = Math.floor(elapsed / 86400000);
  if (days === 0) return "today";
  if (days < 30) return days + "d ago";
  return days < 365
    ? Math.floor(days / 30) + "mo ago"
    : Math.floor(days / 365) + "y ago";
}
function BoardActivity({
  events,
  featuredClicks,
  now,
  status,
}: {
  events: BoardEvent[];
  featuredClicks?: Record<string, number>;
  now: number;
  status: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const sites = rankedFeaturedSites(featuredClicks);
  const total = sites.reduce((sum, site) => sum + site.clicks, 0);
  return (
    <section className="lbActivity" aria-label="Board activity">
      <div className="lbActivityTitle">
        <h2>Board activity</h2>
        <span className={status === "Live" ? "lbStatus" : undefined}>
          {status === "Live" && <i />}
          {status}
        </span>
      </div>
      {events.length > 0 && (
        <ol id="board-activity" aria-live="polite" aria-relevant="additions">
          {events.slice(0, expanded ? 10 : 4).map((event) => (
            <li key={event.id}>
              <span className={event.spotlight ? "lbEventGold" : "lbEventBlue"}>
                {event.spotlight ? (
                  <Crown aria-hidden="true" />
                ) : (
                  <Gavel aria-hidden="true" />
                )}
              </span>
              <div>
                {event.slug ? (
                  <a href={"/p/" + event.slug}>{event.name}</a>
                ) : (
                  <b>{event.name}</b>
                )}
                <p>
                  {event.spotlight ? "Took #1 for " : "Bid "}
                  {money(event.cents)}
                </p>
              </div>
              <time dateTime={event.at}>{listedAgo(event.at, now)}</time>
            </li>
          ))}
        </ol>
      )}
      {events.length > 4 && (
        <button
          aria-expanded={expanded}
          aria-controls="board-activity"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show less" : "More activity"}{" "}
          <ChevronDown aria-hidden="true" />
        </button>
      )}
      {featuredClicks && (
        <div className="lbTraffic">
          <div className="lbTrafficTitle">
            <span>Featured site clicks</span>
            <b>{total.toLocaleString("en-US")}</b>
          </div>
          <ul aria-label="Outbound clicks by featured site">
            {sites.map((site) => (
              <li key={site.domain}>
                <span className="lbMark">
                  <Avatar product={site} />
                </span>
                <span className="lbTrafficSite">
                  <b>{site.name}</b>
                  <span className="lbTrafficTrack" aria-hidden="true">
                    <span
                      style={{
                        width: total ? (site.clicks / total) * 100 + "%" : "0%",
                      }}
                    />
                  </span>
                </span>
                <span className="lbTrafficCount">
                  {site.clicks.toLocaleString("en-US")}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
function RowLine({
  tagline,
  domain,
  clicks,
  listed,
  now,
}: {
  tagline: string | null;
  domain: string;
  clicks?: number;
  listed?: string;
  now: number;
}) {
  return (
    <span className="lbRowLine">
      <span className="lbSummary">{tagline}</span>
      <span className="lbRowFacts">
        {domain && (
          <span>
            <Globe aria-hidden="true" />
            <span>{domain}</span>
          </span>
        )}
        {clicks != null && (
          <span>
            <MousePointerClick aria-hidden="true" />
            {clicks.toLocaleString("en-US")} {clicks === 1 ? "click" : "clicks"}
          </span>
        )}
        {listed && (
          <time dateTime={listed}>
            <Clock3 aria-hidden="true" />
            Listed {listedAgo(listed, now)}
          </time>
        )}
      </span>
    </span>
  );
}
function Mark({
  product,
  index,
  demo,
}: {
  product?: Product;
  index: number;
  demo: boolean;
}) {
  const sample = demo ? samples[index] : undefined;
  const Icon = sample?.[4] || Crown;
  return (
    <span
      className="lbMark"
      style={sample ? { background: sample[5] } : undefined}
    >
      {sample || !product ? <Icon /> : <Avatar product={product} />}
    </span>
  );
}
export default function Showcase({
  initial,
  setupPending = false,
  showExamples = false,
  catalog = [],
}: {
  initial: Board;
  setupPending?: boolean;
  showExamples?: boolean;
  catalog?: Array<
    Pick<Product, "slug" | "name" | "tagline" | "logo" | "url" | "cents"> & {
      category: string;
      listed: string;
      clicks: number;
      early_backer?: boolean;
    }
  >;
}) {
  const [examples, setExamples] = useState(showExamples);
  type BidTarget = ComponentProps<typeof Checkout>["target"];
  const [target, setTarget] = useState<BidTarget>();
  const [detail, inspect] = useState<number | null>(null);
  const [claimUrl, setClaimUrl] = useState("");
  const [claimCategory, setClaimCategory] = useState("");
  const [extraBid, setExtraBid] = useState(0);
  const [claimError, setClaimError] = useState("");
  const [claimDraft, setClaimDraft] = useState<{
    url: string;
    category: string;
    cents: number;
  } | null>(null);
  const [query, search] = useState(""),
    [category, choose] = useState(""),
    [mode, sort] = useState("Top bids");
  const [pending, notice] = useState("");
  useEffect(() => {
    notice(new URLSearchParams(location.search).get("checkout") || "");
  }, []);
  const [board, set] = useState(initial),
    [checkout, open] = useState(false),
    [started, ready] = useState(false);
  const { auction: a, leaders } = board;
  const seq = useRef(0),
    view = useRef("");
  useEffect(() => {
    if (view.current !== a.id) {
      view.current = a.id;
      void request("/api/showcase/view", { id: a.id }).catch(() => {});
    }
  }, [a.id]);
  async function refresh() {
    const id = ++seq.current;
    const data: Board = await request("/api/showcase");
    if (id === seq.current)
      set((current) => {
        const featuredClicks = { ...data.featuredClicks };
        // A poll started before a click response can arrive with an older count.
        for (const [domain, count] of Object.entries(current.featuredClicks ?? {})) {
          featuredClicks[domain] = Math.max(featuredClicks[domain] ?? 0, count);
        }
        return { ...data, featuredClicks };
      });
    return data.now;
  }
  const { now, online } = useLive(refresh, a.slot_id, initial.now, !setupPending);
  async function trackFeatured(domain: string) {
    try {
      const response = await fetch(
        "/api/track?featured=" + encodeURIComponent(domain),
        {
          method: "POST",
          keepalive: true,
        },
      );
      if (!response.ok) return;
      const { count } = await response.json();
      set((current) => ({
        ...current,
        featuredClicks: {
          ...current.featuredClicks,
          [domain]: Math.max(current.featuredClicks?.[domain] ?? 0, count),
        },
      }));
    } catch {
      // The next board refresh reconciles the count if the response was lost.
    }
  }
  useEffect(() => {
    const t = setTimeout(() => ready(true), 5500);
    return () => clearTimeout(t);
  }, []);
  const demo = examples;
  const reserved = !demo && board.reserved;
  const showActivity =
    demo ||
    rankedFeaturedSites(board.featuredClicks).reduce(
      (total, site) => total + site.clicks,
      0,
    ) >= 100;
  const products: Product[] = demo
    ? samples.map(([name, tagline, , cents], i) => ({
        id: "example-" + i,
        name,
        tagline,
        cents,
        slug: "",
        logo: null,
        url: "https://" + name.toLowerCase() + ".example",
        created_at: new Date(
          initial.now - (374 + i * 480) * 60000,
        ).toISOString(),
      }))
    : leaders;
  const meta = new Map(catalog.map((item) => [item.slug, item]));
  const first = products[0];
  const events = demo
    ? products.map((p, index) => ({
        id: String(p.id),
        slug: "",
        name: samples[index][0],
        cents: p.cents,
        at: p.created_at,
        spotlight: index === 0,
      }))
    : (board.activity ?? []);
  const recentActivity = demo ? undefined : events[0];
  const indexed = products.map((p, index) => ({
    p,
    index,
    key: p.slug || String(p.id),
    domain: productDomain(p.url),
    category: demo
      ? samples[index][2]
      : meta.get(p.slug)?.category || "Project",
    listed: demo
      ? p.created_at
      : (meta.get(p.slug)?.listed ?? p.listed_at ?? p.created_at),
  }));
  const paidDomains = new Set(
    leaders.map((product) => productDomain(product.url)),
  );
  const activeSlugs = new Set(leaders.map((product) => product.slug));
  const archived = catalog.filter((product) => !activeSlugs.has(product.slug));
  const archivedDomains = new Set(
    archived.map((product) => productDomain(product.url)),
  );
  const unpaidSites = rankedFeaturedSites(board.featuredClicks).filter(
    (site) =>
      !paidDomains.has(site.domain) && !archivedDomains.has(site.domain),
  );
  const directoryPicks = demo
    ? []
    : directorySpotlights
        .filter((site) =>
          !paidDomains.has(site.domain) && !archivedDomains.has(site.domain),
        )
        .map((site) => ({
          ...site,
          clicks: board.featuredClicks?.[site.domain] ?? 0,
        }));
  const archivedSites = archived.map((product) => ({
    ...product,
    domain: productDomain(product.url),
  }));
  const categories = [
    ...new Set([
      ...indexed.map((item) => item.category),
      ...(demo
        ? []
        : [...unpaidSites, ...archivedSites, ...directoryPicks].map(
            (site) => site.category,
          )),
    ]),
  ].sort();
  const starterSites = demo
    ? []
    : [
        ...unpaidSites,
        ...directoryPicks.filter((site) => site.placementCents > 0),
      ];
  const ranked = [
    ...indexed.map((item) => ({ ...item, cents: item.p.cents })),
    ...starterSites.map((site) => ({
      site,
      kind: "starter" as const,
      key: site.domain,
      domain: site.domain,
      category: site.category,
      listed: site.listed,
      cents: site.placementCents,
    })),
  ]
    .sort(
      (left, right) =>
        right.cents - left.cents ||
        Date.parse(left.listed) - Date.parse(right.listed) ||
        left.key.localeCompare(right.key),
    )
    .map((item, index) => ({ ...item, rank: index + 1 }));
  const browsing = !!(query.trim() || category || mode !== "Top bids");
  const listings = [
    ...ranked,
    ...directoryPicks
      .filter((site) => site.placementCents === 0)
      .map((site) => ({
        site,
        kind: "directory" as const,
        domain: site.domain,
        category: site.category,
        listed: site.listed,
        rank: undefined,
      })),
    ...(demo
      ? []
      : archivedSites.map((site) => ({
          site,
          kind: "archive" as const,
          domain: site.domain,
          category: site.category,
          listed: site.listed,
          rank: undefined,
        }))),
  ].filter((item) => {
    const product = "site" in item ? item.site : item.p;
    return (
      (mode !== "Featured" || featuredDomains.has(item.domain)) &&
      (!category || category === item.category) &&
      [product.name, product.tagline, item.category, product.url]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
    );
  });
  if (mode === "Newest")
    listings.sort((a, b) => Date.parse(b.listed) - Date.parse(a.listed));
  function reset() {
    search("");
    choose("");
    sort("Top bids");
  }
  const offer = demo
    ? { ...a, highest_bid_cents: first.cents, sandbox: false }
    : a;
  const enteredUrl = claimUrl.trim();
  const claimWebsite = website.safeParse(
    /^[a-z][a-z\d+.-]*:\/\//i.test(enteredUrl) ? enteredUrl : "https://" + enteredUrl,
  );
  const previewDomain = claimWebsite.success ? productDomain(claimWebsite.data) : "";
  const claimCents = listingMinimumCents + extraBid;
  const biddingUnavailable = !demo && !board.connected;
  const claimDisabled = reserved || biddingUnavailable;
  const claimCategories = [
    ...new Set([...categories, "AI", "Developer tools", "Marketing", "Productivity", "Other"]),
  ].sort((left, right) => left.localeCompare(right));
  const cta = biddingUnavailable
    ? "Bidding opens soon"
    : reserved
      ? "Reserved"
      : "List for " + money(listingMinimumCents);
  function bid(target?: BidTarget, draft?: NonNullable<typeof claimDraft>) {
    setTarget(target);
    setClaimDraft(draft ?? null);
    inspect(null);
    open(true);
  }
  function outbid(product: Product) {
    bid({
      slug: product.slug || undefined,
      name: product.name ?? "this product",
      minimum: product.cents + rankIncrement,
    });
  }
  const boardBid = (
    <div className="lbGuideBid">
      <button
        className="lbPrimary"
        aria-describedby="board-payment-note"
        disabled={claimDisabled}
        onClick={() => bid()}
      >
        <Gavel />
        {cta}
        <ArrowRight />
      </button>
      <small id="board-payment-note">
        {biddingUnavailable ? "You can browse listings now" : oneTimePaymentNote}
      </small>
    </div>
  );
  return (
    <div className="lb theme1 lbBoard">
      <PublicHeader page="leaderboard" />
      <main className="lbWrap">
        <form
          className="lbClaim"
          aria-labelledby="claim-heading"
          onSubmit={(event) => {
            event.preventDefault();
            if (!claimWebsite.success) {
              setClaimError("Enter a public HTTPS product link.");
              return;
            }
            if (claimDisabled || !amount.safeParse(claimCents).success) return;
            setClaimError("");
            bid(undefined, {
              url: claimWebsite.data,
              category: claimCategory,
              cents: claimCents,
            });
          }}
        >
          <div className="lbClaimAnimation" aria-hidden="true">
            <div className="lbClaimHalo" />
            <ClaimCrown />
            <i />
            <i />
            <i />
            <i />
          </div>
          <div className="lbClaimHeading">
            <h1 id="claim-heading">Put your product <em>on top.</em></h1>
            <p>List from {money(listingMinimumCents)}. Higher bids rank first. Older listings win ties.</p>
            <div className="lbClaimPreview" aria-label="Listing preview">
              <Crown aria-hidden="true" />
              <strong>{previewDomain || "Your product"}</strong>
              {claimCategory && <span>{claimCategory}</span>}
              <small>Preview</small>
            </div>
          </div>
          <div className="lbClaimControls">
            <label className="lbClaimUrl">
              <Globe aria-hidden="true" />
              <input
                aria-label="Product URL"
                aria-invalid={claimError ? true : undefined}
                aria-describedby={claimError ? "claim-url-error" : undefined}
                placeholder="Your product URL"
                inputMode="url"
                autoComplete="url"
                required
                maxLength={1024}
                value={claimUrl}
                onChange={(event) => {
                  setClaimUrl(event.target.value);
                  setClaimError("");
                }}
              />
            </label>
            <select
              aria-label="Product category"
              value={claimCategory}
              onChange={(event) => setClaimCategory(event.target.value)}
            >
              <option value="">Category (optional)</option>
              {claimCategories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <div className="lbClaimAmount">
              <button
                type="button"
                aria-label="Decrease bid by $1"
                disabled={extraBid === 0}
                onClick={() => setExtraBid(extraBid - rankIncrement)}
              >
                <Minus aria-hidden="true" />
              </button>
              <output aria-live="polite">{money(claimCents)}</output>
              <button
                type="button"
                aria-label="Increase bid by $1"
                disabled={!amount.safeParse(claimCents + rankIncrement).success}
                onClick={() => setExtraBid(extraBid + rankIncrement)}
              >
                <Plus aria-hidden="true" />
              </button>
            </div>
            <button
              className="lbPrimary"
              disabled={claimDisabled || !amount.safeParse(claimCents).success}
            >
              {biddingUnavailable
                ? "Bidding opens soon"
                : reserved
                  ? "Reserved"
                  : demo
                    ? "Preview bid"
                    : "Place a bid"}
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
          {claimError && <p id="claim-url-error" role="alert">{claimError}</p>}
        </form>
        {pending === "refund" && (
          <p role="status">
            This checkout could not claim the spotlight. A refund was requested
            through Dodo Payments.
          </p>
        )}
        {pending === "expired" && (
          <p role="status">
            Checkout expired. Start a new bid when you’re ready.
          </p>
        )}
        {recentActivity && (
          <div className="lbRecentActivity">
            <span className="lbRecentLabel">
              <span aria-hidden="true" />
              Recent activity
            </span>
            <span className="lbRecentEvent" aria-live="polite">
              <a href={"/p/" + recentActivity.slug}>{recentActivity.name}</a>{" "}
              {recentActivity.spotlight ? "took the paid spotlight for" : "bid"}{" "}
              <strong>{money(recentActivity.cents)}</strong>
            </span>
            <time dateTime={recentActivity.at}>
              {listedAgo(recentActivity.at, now)}
            </time>
          </div>
        )}
        <div className="lbLayout">
          <div className="lbFeed">
            <section className="lbRanking" aria-label="Ranked products">
              <div className="lbTools">
                <div className="lbViews">
                  {(demo
                    ? ["Top bids", "Newest"]
                    : ["Top bids", "Newest", "Featured"]
                  ).map((label) => (
                    <button
                      key={label}
                      aria-pressed={mode === label}
                      onClick={() => sort(label)}
                    >
                      {label === "Featured" && <Star aria-hidden="true" />}
                      {label}
                    </button>
                  ))}
                </div>
                <label className="lbFind">
                  <Search />
                  <input
                    aria-label="Search products"
                    placeholder="Search products"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  {query && (
                    <button
                      aria-label="Clear search"
                      onClick={() => search("")}
                    >
                      <X />
                    </button>
                  )}
                </label>
                <select
                  aria-label="Category"
                  value={category}
                  onChange={(e) => choose(e.target.value)}
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <ol>
                {listings.map((item) => {
                  if ("site" in item) {
                    const { site } = item;
                    const archived = item.kind === "archive" ? item.site : null;
                    const placementTarget =
                      item.kind === "starter"
                        ? {
                            starterDomain: item.site.domain,
                            name: item.site.name,
                            minimum: item.cents + rankIncrement,
                          }
                        : undefined;
                    const anchor = featuredAnchor(site.domain);
                    const destination = {
                      href: archived
                        ? "/p/" + archived.slug
                        : (site.url ?? undefined),
                      target: archived ? undefined : "_blank",
                      rel: "noopener",
                      onClick: () => {
                        if (!archived) void trackFeatured(site.domain);
                      },
                      onAuxClick: (
                        event: React.MouseEvent<HTMLAnchorElement>,
                      ) => {
                        if (!archived && event.button === 1)
                          void trackFeatured(site.domain);
                      },
                    };
                    return (
                      <li
                        key={archived?.slug ?? site.domain}
                        id={anchor}
                        value={item.rank}
                        data-rank={item.rank}
                        className={
                          item.kind === "starter"
                            ? "lbLiveRow lbUnpaidRow"
                            : "lbLiveRow lbDirectoryRow"
                        }
                      >
                        <RankDecoration rank={item.rank} />
                        <a className="lbListing" {...destination}>
                          <Rank rank={item.rank} />
                          <span className="lbProduct">
                            <span className="lbMark">
                              <Avatar product={site} />
                            </span>
                            <span className="lbCopy">
                              <span className="lbProductTitle">
                                <b>{site.name}</b>
                                <CategoryTag category={site.category} />
                                {archived?.early_backer && <EarlyBackerBadge />}
                              </span>
                              <RowLine
                                tagline={site.tagline}
                                domain={site.domain}
                                clicks={site.clicks}
                                listed={site.listed}
                                now={now}
                              />
                            </span>
                          </span>
                          {item.kind === "starter" && (
                            <span
                              className="lbPrice"
                              title="Starting placement amount"
                              aria-label={`Starting placement amount ${money(item.cents)}`}
                            >
                              {money(item.cents)}
                            </span>
                          )}
                        </a>
                        <div className="lbRowActions">
                          {placementTarget ? (
                            <RowBid
                              cents={placementTarget.minimum}
                              aria-label={`Outbid ${placementTarget.name} for ${money(placementTarget.minimum)}`}
                              disabled={claimDisabled}
                              onClick={() => bid(placementTarget)}
                            />
                          ) : (
                            <a className="lbVisit" {...destination}>
                              {archived ? "Details" : "Visit site"}{" "}
                              <ArrowRight aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  }
                  const { p, index, category, key, listed, domain, rank } = item;
                  const clicks = demo
                    ? samples[index][7]
                    : (p.clicks ?? meta.get(p.slug)?.clicks);
                  const row = (
                    <>
                      <Rank rank={rank} />
                      <span className="lbProduct">
                        <Mark product={p} index={index} demo={demo} />
                        <span className="lbCopy">
                          <span className="lbProductTitle">
                            <b>{p.name}</b>
                            <CategoryTag category={category} />
                            {p.earlyBacker && <EarlyBackerBadge />}
                          </span>
                          <RowLine
                            tagline={p.tagline}
                            domain={domain}
                            clicks={clicks}
                            listed={listed}
                            now={now}
                          />
                        </span>
                      </span>
                      <b className="lbPrice">{money(p.cents)}</b>
                    </>
                  );
                  return (
                    <li
                      key={key}
                      id={
                        !demo
                          ? featuredAnchor(domain)
                          : undefined
                      }
                      value={rank}
                      data-rank={rank}
                      className={demo ? undefined : "lbLiveRow"}
                    >
                      <RankDecoration rank={rank} />
                      {demo ? (
                        <button
                          className="lbListing"
                          onClick={() => inspect(index)}
                        >
                          {row}
                        </button>
                      ) : (
                        <a
                          className="lbListing"
                          href={"/r/" + p.id}
                          target="_blank"
                          rel="noopener sponsored"
                        >
                          {row}
                        </a>
                      )}
                      <div className="lbRowActions">
                        {amount.safeParse(p.cents + rankIncrement).success && (
                          <RowBid
                            preview={demo}
                            cents={p.cents + rankIncrement}
                            aria-label={`Outbid ${p.name} for ${money(p.cents + rankIncrement)}`}
                            disabled={reserved || (!demo && !board.connected)}
                            onClick={() => outbid(p)}
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {!listings.length && browsing && (
                <div className="lbEmpty">
                  <Search aria-hidden="true" />
                  <b>No matching products</b>
                  <button className="lbBlue" onClick={reset}>
                    Show top bids
                  </button>
                </div>
              )}
              {!browsing && !listings.length && (
                <div className="lbEmpty lbPaidEmpty">
                  <b>
                    The paid leaderboard is open
                  </b>
                  <p>
                    Be the first to put your product on the board.
                  </p>
                </div>
              )}
            </section>
          </div>
          <div role="complementary" className="lbSide">
            <section className="lbGuide">
              <div className="lbArt" aria-hidden="true">
                <div>
                  <Crown />
                </div>
                <span>2</span>
                <span>1</span>
                <span>3</span>
              </div>
              <h2>
                How to get featured
              </h2>
              <p>
                List your product for {money(listingMinimumCents)}. To move ahead of a
                specific listing, bid at least {money(rankIncrement)} more than it.
              </p>
              <ul>
                <li>
                  <Pin />
                  Permanent product listing
                </li>
                <li>
                  <Link2 />
                  Public product page with a link to your site
                </li>
                <li>
                  <MousePointerClick />
                  Live click tracking
                </li>
                <li>
                  <Newspaper />
                  Included in the weekly founder newsletter
                </li>
                {!demo && (board.earlyBackersRemaining ?? 0) > 0 && (
                  <li>
                    <EarlyBackerBadge />
                    <span>Permanent for the first 10 paid listings</span>
                  </li>
                )}
              </ul>
              {!demo && boardBid}
            </section>
            {!demo && <NewsletterSignup />}
            {showActivity && (
              <BoardActivity
                key={demo ? "examples" : a.id}
                events={events}
                featuredClicks={demo ? undefined : (board.featuredClicks ?? {})}
                now={now}
                status={
                  demo
                    ? "Examples"
                    : online
                      ? "Live"
                      : started
                        ? "Reconnecting"
                        : "Syncing"
                }
              />
            )}
            <section className="lbInfo">
              <h3>{demo ? "Example leaderboard" : "How rankings work"}</h3>
              <p>
                {demo
                  ? "These fictional products, bids and clicks show how the board fills up. Switch to the live board to see actual entries."
                  : "Each product keeps its best bid. Outbid products stay in the directory and keep their profile links."}
              </p>
            </section>
          </div>
        </div>
        <footer>
          <span>
            Bidapest ·{" "}
            {demo
              ? "Examples"
              : a.sandbox
                ? "Sandbox"
                : board.testMode
                  ? "Test mode"
                  : "SaaS leaderboard"}
          </span>
          <a href="/badges">Website badges</a>
          <a href="/terms">Listing terms</a>
        </footer>
      </main>
      {demo && detail !== null && (
        <Modal light title="Example product" close={() => inspect(null)}>
          <div className="lb lbExample theme1">
            <Mark demo index={detail} />
            <h2>
              #{detail + 1} · {products[detail].name}
            </h2>
            <p>{products[detail].tagline}</p>
            <p>{samples[detail][6]}</p>
            <small>
              {samples[detail][2]} · {price(products[detail].cents)} example bid
              · {samples[detail][7].toLocaleString("en-US")} clicks
            </small>
            <small>
              Listed {listedAgo(products[detail].created_at, now)} · Fictional
              listing with no website
            </small>
            {amount.safeParse(products[detail].cents + rankIncrement)
              .success && (
              <button
                className="lbPrimary"
                onClick={() => outbid(products[detail])}
              >
                Preview outbid for{" "}
                {money(products[detail].cents + rankIncrement)} <ArrowRight />
              </button>
            )}
          </div>
        </Modal>
      )}
      {checkout && (
        <Checkout
          prefill={
            claimDraft
              ? { url: claimDraft.url, category: claimDraft.category }
              : undefined
          }
          startingBid={claimDraft?.cents}
          previewOnly={demo}
          target={target}
          key={a.id}
          a={offer}
          buy={false}
          close={() => open(false)}
          refresh={refresh}
        />
      )}
    </div>
  );
}
