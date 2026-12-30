"use client";
import { Pagination } from "./pagination";
import { useState, useEffect, useRef, type ComponentProps } from "react";

const AI_DISCOVERY_ENGINES = [
  {
    name: "ChatGPT",
    color: "#10A37F",
    path: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
  },
  {
    name: "Perplexity",
    color: "#1FB8CD",
    path: "M22.3977 7.0896h-2.3106V.0676l-7.5094 6.3542V.1577h-1.1554v6.1966L4.4904 0v7.0896H1.6023v10.3976h2.8882V24l6.932-6.3591v6.2005h1.1554v-6.0469l6.9318 6.1807v-6.4879h2.8882V7.0896zm-3.4657-4.531v4.531h-5.355l5.355-4.531zm-13.2862.0676 4.8691 4.4634H5.6458V2.6262zM2.7576 16.332V8.245h7.8476l-6.1149 6.1147v1.9723H2.7576zm2.8882 5.0404v-3.8852h.0001v-2.6488l5.7763-5.7764v7.0111l-5.7764 5.2993zm12.7086.0248-5.7766-5.1509V9.0618l5.7766 5.7766v6.5588zm2.8882-5.0652h-1.733v-1.9723L13.3948 8.245h7.8478v8.087z",
  },
  {
    name: "Google",
    color: "#4285F4",
    path: "M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z",
  },
  {
    name: "Gemini",
    color: "url(#lbGemGrad)",
    path: "M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81",
  },
] as const;

function AiDiscoveryPill() {
  const [index, setIndex] = useState(0);
  const [pillWidth, setPillWidth] = useState<number>();
  const itemRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % AI_DISCOVERY_ENGINES.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (itemRef.current) {
      setPillWidth(itemRef.current.offsetWidth);
    }
  }, [index]);

  const current = AI_DISCOVERY_ENGINES[index]!;
  return (
    <span
      className="lbDiscoveryPill"
      style={pillWidth ? { width: pillWidth } : undefined}
      aria-hidden="true"
    >
      <span ref={itemRef} key={current.name} className="lbDiscoveryItem">
        {current.name === "Google" ? (
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
        ) : (
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
            {current.name === "Gemini" && (
              <defs>
                <linearGradient id="lbGemGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#4285F4" />
                  <stop offset="100%" stopColor="#9B72CB" />
                </linearGradient>
              </defs>
            )}
            <path d={current.path} fill={current.color} />
          </svg>
        )}
        <span>{current.name}</span>
      </span>
    </span>
  );
}
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  CalendarDays,
  Crown,
  Gavel,
  MousePointerClick,
  Globe,
  Link2,
  Pin,
  Clock3,
  Layers,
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
  Mail,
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
import { FreeBadgeForm } from "./free-badge-form";
import { badgeSnippet } from "@/lib/badge";
import type { Board, BoardEvent, Product } from "@/lib/showcase";
import { amount, listingMinimumCents, money, rankIncrement, website } from "@/lib/shared";
import { Modal, useLive, request } from "./ui";
import { PublicHeader } from "./public-header";
import { TagPicker } from "./tag-picker";
import { splitTags } from "@/lib/shared";
import { samples } from "@/lib/showcase-samples";
import type { Rating } from "@/lib/product-reviews";
import { PLATE_STYLES, isValidPlateStyle, plateCornerImages } from "@/lib/plate-styles";
import { ClaimCrown } from "./claim-crown";
import { Checkout } from "./widget";
import { DAY_MS, listedDateFilter, listedDateWindow } from "@/lib/listed-date";

const launchListingDomains = new Set(["buyerwatch.co", "ikerala.in", "soluto.in", "deadtechguy.fun"]);

function NewListingBadge({ listed, now }: { listed: string; now: number }) {
  const age = now - Date.parse(listed);
  if (!(age >= 0 && age < 2 * DAY_MS)) return null;
  return <span className="lbNewListing" title="Listed in the last 48 hours"><Sparkles aria-hidden="true" />New</span>;
}

const price = (c: number) =>
  "$" +
  (c / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const oneTimePaymentNote = "Pay once • No subscription";
const previewPaymentNote = "No payment in preview";
const PAGE_SIZE = 100;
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

function DiamondRank() {
  return <span className="lbRankDiamond" aria-hidden="true" />;
}

const rankTiers = [
  { name: "Diamond", icon: DiamondRank },
  { name: "Platinum", icon: PlatinumShield },
  { name: "Gold", icon: Medal },
  { name: "Silver", icon: Medal },
];

function CategoryTags({ category }: { category: string }) {
  const tags = splitTags(category);
  if (!tags.length) return null;
  const normalized = tags[0].toLowerCase();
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
      <span>{tags.join(", ")}</span>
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
    <>
      <span className="lbRibbon" aria-hidden="true" />
      <span className="lbTopBadge" aria-hidden="true">
        Top
      </span>
    </>
  );
}

function ListingMeta({ slug, rating, hideRating = false, category }: {
  slug?: string;
  rating?: Rating;
  hideRating?: boolean;
  category: string;
  example?: boolean;
}) {
  const hasRatings = Boolean(rating?.count);
  const score = hasRatings ? rating!.average.toFixed(1) + " (" + rating!.count + ")" : "";
  const stars = <><Star aria-hidden="true" fill="#ffbf35" />{score}</>;
  return (
    <span className="lbListingMeta">
      {!hideRating && hasRatings && (slug ? (
        <a className="lbScore" href={"/p/" + slug + "#reviews"} aria-label={score + " · View reviews for " + slug}>
          {stars}
        </a>
      ) : <span className="lbScore">{stars}</span>)}
      <CategoryTags category={category} />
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
  rank,
  preview = false,
  ...buttonProps
}: ComponentProps<"button"> & { cents: number; rank?: number; preview?: boolean }) {
  const Icon = rank === 1 ? Crown : Gavel;
  return (
    <button
      {...buttonProps}
      type="button"
      className="lbOutbid"
      title={preview ? previewPaymentNote : oneTimePaymentNote}
    >
      <Icon aria-hidden="true" />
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
        {clicks != null && clicks > 0 && (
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

function AnnouncementArt({
  product,
}: {
  product: AnnouncementItem;
}) {
  return (
    <div className="lbAnnounceArt" aria-hidden="true">
      <div className="lbPortrait lbPortraitFirst lbPortraitBid">
        <svg viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="32" fill="#ffba2b" />
          <path
            d="M15 41L19 23L27.5 31L32 19L36.5 31L45 23L49 41H15Z"
            fill="white"
            stroke="#191923"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <rect
            x="16"
            y="43"
            width="32"
            height="6"
            rx="3"
            fill="#191923"
          />
          <circle cx="19" cy="21" r="2.6" fill="#191923" />
          <circle cx="32" cy="17" r="2.6" fill="#191923" />
          <circle cx="45" cy="21" r="2.6" fill="#191923" />
        </svg>
      </div>
      <span className="lbArtHello">{product.spotlight ? "Listed!" : "Outbid!"}</span>
      {["in", "out"].map((end) => (
        <span key={end} className={"lbArtArrow lbArtArrow-" + end}>
          <svg viewBox="0 0 88 46" fill="none" preserveAspectRatio="none">
            <path d="M0 0 Q5 46 64 46 H88" vectorEffect="non-scaling-stroke" />
          </svg>
        </span>
      ))}
      <div className="lbArtCard">
        <span className="lbAnnounceIcon lbAnnounceSwap" key={product.id}><Avatar product={product} /></span>
        <span className="lbArtPrice">{money(product.cents)}</span>
      </div>
      <svg className="lbPortrait lbPortraitLast" viewBox="0 0 64 64" fill="#191923">
        <circle cx="32" cy="32" r="32" fill="#25b77c" />
        <path d="M14 31Q6 30 10 22C14 18 10 11 19 11C28 2 36 16 44 13C57 10 61 30 48 39L41 48Q54 48 58 65H13L18 51L28 47Z" />
        <path d="M21 22C26 29 41 29 41 29L40 35C46 29 51 38 41 41L41 51Q33 55 27 51L28 46Q18 45 18 37L15 35L18 32Z" fill="white" stroke="#191923" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M22 39Q25 40 26 37M28 46L33 44M24 30L27 31" fill="none" stroke="#191923" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="24" cy="34" rx="1.2" ry="1.8" />
      </svg>
    </div>
  );
}

const SEEN_LISTINGS_KEY = "bidapestSeenListings";
const MAX_INTRO_LISTINGS = 5;
const FRESH_WINDOW_MS = 7 * 86400_000;
const INTRO_DELAY_MS = 700;
const INTRO_SLIDE_MS = 2200;

type AnnouncementItem = {
  id: string;
  name: string;
  slug: string;
  url: string | null;
  logo: string | null;
  tagline?: string;
  cents: number;
  label: string;
  spotlight: boolean;
  rank?: number;
  at?: string;
};

export type SidebarUpdate = {
  id: string;
  kind: "bid" | "newsletter" | "digest" | "editorial";
  title: string;
  sub: string;
  href: string;
  at?: string;
};

function readSeenListings(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SEEN_LISTINGS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}

function saveSeenListings(ids: Iterable<string>) {
  try {
    const list = [...new Set(ids)].slice(-80);
    window.localStorage.setItem(SEEN_LISTINGS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors (private browsing / disabled storage).
  }
}

export default function Showcase({
  initial,
  setupPending = false,
  streamUpdates = true,
  showExamples = false,
  showLocalPreview = false,
  initialQuery = "",
  initialCategory = "",
  initialListed = "",
  initialSort = "Top bids",
  ratings = {},
  hiddenRatings = [],
  plateStyles = {},
  latestUpdates = [],
  catalog = [],
}: {
  initial: Board;
  setupPending?: boolean;
  streamUpdates?: boolean;
  showExamples?: boolean;
  showLocalPreview?: boolean;
  initialQuery?: string;
  initialCategory?: string;
  initialListed?: string;
  initialSort?: "Top bids" | "Newest" | "Featured";
  ratings?: Record<string, Rating>;
  hiddenRatings?: string[];
  plateStyles?: Record<string, string>;
  latestUpdates?: SidebarUpdate[];
  catalog?: Array<
    Pick<Product, "slug" | "name" | "tagline" | "logo" | "url" | "cents"> & {
      category: string;
      listed: string;
      clicks: number;
      early_backer?: boolean;
    }
  >;
}) {
  const hiddenRatingSet = new Set(hiddenRatings);
  const rowPlateAttrs = (
    key: string,
    rank?: number,
    isLocalPreview = false,
    sampleIndex = 0,
  ): {
    "data-plate"?: string;
    style?: Record<string, string>;
  } => {
    if (rank !== undefined && rank <= 4) return {};
    const saved = plateStyles[key];
    const id =
      saved && isValidPlateStyle(saved) && saved !== "classic"
        ? saved
        : isLocalPreview
          ? PLATE_STYLES[sampleIndex % PLATE_STYLES.length].id
          : "classic";
    if (id === "classic") return {};
    const opt = PLATE_STYLES.find((s) => s.id === id);
    if (!opt) return {};
    return {
      "data-plate": id,
      style: {
        "--plate-corners": plateCornerImages(opt),
        "--plate-corner-size": `${opt.size}px`,
      },
    };
  };
  const [examples, setExamples] = useState(showExamples);
  type BidTarget = ComponentProps<typeof Checkout>["target"];
  const [target, setTarget] = useState<BidTarget>();
  const [detail, inspect] = useState<number | null>(null);
  const [claimUrl, setClaimUrl] = useState("");
  const [claimCategory, setClaimCategory] = useState("");
  const [extraBid, setExtraBid] = useState(0);
  const [claimError, setClaimError] = useState("");
  const [bannerFace, setBannerFace] = useState<"bid" | "activity">("bid");
  const [rotorPaused, setRotorPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const [tourQueue, setTourQueue] = useState<AnnouncementItem[]>([]);
  const [tourIndex, setTourIndex] = useState(0);
  const [loopIndex, setLoopIndex] = useState(0);
  const rotorHoverRef = useRef(false);
  const rotorFocusRef = useRef(false);
  const seenIdsRef = useRef<Set<string> | null>(null);
  const queuedIdsRef = useRef<Set<string>>(new Set());
  const lastFeaturedRef = useRef<{
    item: AnnouncementItem;
    stepIndex: number;
    stepCount: number;
  } | null>(null);
  useEffect(() => {
    const onVisibility = () => {
      const hidden = document.hidden;
      setTabHidden(hidden);
      if (hidden) {
        rotorHoverRef.current = false;
        setRotorPaused(rotorFocusRef.current);
      }
    };
    setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);
  const markSeen = (ids: string[]) => {
    if (!ids.length) return;
    if (seenIdsRef.current === null) {
      seenIdsRef.current = examples ? new Set() : readSeenListings();
    }
    for (const id of ids) seenIdsRef.current.add(id);
    if (!examples) saveSeenListings(seenIdsRef.current);
  };
  const flipToAnnouncement = () => {
    setBannerFace("activity");
  };
  const handleManualFlip = () => {
    rotorHoverRef.current = false;
    rotorFocusRef.current = false;
    setRotorPaused(false);
    if (tourQueue.length > 0) {
      markSeen(tourQueue.map((item) => item.id));
      setTourQueue([]);
      setTourIndex(0);
    }
    setBannerFace((face) => {
      if (face === "bid") {
        setLoopIndex(0);
        return "activity";
      }
      return "bid";
    });
  };
  const [claimDraft, setClaimDraft] = useState<{
    url: string;
    category: string;
    cents: number;
  } | null>(null);
  const [query, search] = useState(initialQuery),
    [category, choose] = useState(initialCategory),
    [listedFilter, setListedFilter] = useState(initialListed),
    [mode, sort] = useState<string>(initialSort);
  const [pending, notice] = useState("");
  useEffect(() => {
    notice(new URLSearchParams(location.search).get("checkout") || "");
  }, []);
  const [board, set] = useState(initial),
    [checkout, open] = useState(false),
    [freeOpen, setFreeOpen] = useState(false),
    [started, ready] = useState(false),
    [page, setPage] = useState(() =>
      Math.max(
        1,
        Math.floor(
          (initial.offset ?? 0) / (initial.limit ?? PAGE_SIZE),
        ) + 1,
      ),
    ),
    [loadingPage, setLoadingPage] = useState(false);
  const { auction: a, leaders } = board;
  const pageSize = board.limit ?? PAGE_SIZE;
  const currentOffset = board.offset ?? (page - 1) * pageSize;
  const totalLeaders = board.totalLeaders ?? leaders.length;
  const totalPages = Math.max(1, Math.ceil(totalLeaders / pageSize));
  const rankingRef = useRef<HTMLElement>(null);
  const seq = useRef(0),
    view = useRef(""),
    didFilterMount = useRef(false);
  const demo = examples;
  useEffect(() => {
    if (a.id && view.current !== a.id) {
      view.current = a.id;
      void request("/api/showcase/view", { id: a.id }).catch(() => { });
    }
  }, [a.id]);
  function showcaseEndpoint(
    targetPage: number,
    qText = query,
    cat = category,
    sortMode = mode,
  ) {
    const trimmed = qText.trim();
    const offset = Math.max(0, (targetPage - 1) * pageSize);
    const isDefault =
      offset === 0 && !trimmed && !cat && !listedFilter && sortMode !== "Newest";
    if (isDefault) return "/api/showcase";
    const params = new URLSearchParams({
      limit: String(pageSize),
      offset: String(offset),
      sort: sortMode === "Newest" ? "newest" : "top",
    });
    if (trimmed) params.set("q", trimmed);
    if (cat) params.set("category", cat);
    if (listedFilter) params.set("listed", listedFilter);
    return "/api/showcase?" + params.toString();
  }
  function syncUrlPage(targetPage: number) {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (targetPage <= 1) url.searchParams.delete("page");
    else url.searchParams.set("page", String(targetPage));
    if (listedFilter) url.searchParams.set("listed", listedFilter);
    else url.searchParams.delete("listed");
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  }
  async function refresh() {
    const id = ++seq.current;
    const data: Board = await request(showcaseEndpoint(page));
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
  async function goToPage(targetPage: number) {
    const clamped = Math.max(1, Math.min(totalPages, targetPage));
    if (clamped === page || loadingPage) return;
    const id = ++seq.current;
    setLoadingPage(true);
    try {
      const data: Board = await request(showcaseEndpoint(clamped));
      if (id === seq.current) {
        set((current) => ({
          ...data,
          featuredClicks: data.featuredClicks ?? current.featuredClicks,
        }));
        setPage(clamped);
        syncUrlPage(clamped);
        rankingRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      }
    } catch {
      // Keep the current page visible if the request fails.
    } finally {
      setLoadingPage(false);
    }
  }
  useEffect(() => {
    if (demo || setupPending) return;
    if (!didFilterMount.current) {
      didFilterMount.current = true;
      return;
    }
    const timer = setTimeout(() => {
      const id = ++seq.current;
      setLoadingPage(true);
      void request(showcaseEndpoint(1, query, category, mode))
        .then((data: Board) => {
          if (id === seq.current) {
            set((current) => ({
              ...data,
              featuredClicks: data.featuredClicks ?? current.featuredClicks,
            }));
            setPage(1);
            syncUrlPage(1);
          }
        })
        .catch(() => { })
        .finally(() => {
          if (id === seq.current) setLoadingPage(false);
        });
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, listedFilter, mode, demo, setupPending]);
  const { now, online } = useLive(
    refresh,
    a.slot_id,
    initial.now,
    !setupPending,
    streamUpdates,
  );
  const dateWindow = listedDateWindow(listedFilter, now);
  const today = new Date(now).toISOString().slice(0, 10);
  const customDate = /^\d/.test(listedFilter);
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
  const reserved = !demo && board.reserved;
  const showActivity =
    demo ||
    rankedFeaturedSites(board.featuredClicks).reduce(
      (total, site) => total + site.clicks,
      0,
    ) >= 100;
  const exampleProducts: Product[] = demo || showLocalPreview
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
    : [];
  const products = demo ? exampleProducts : leaders;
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
  const latest = events[0];
  const indexed = products.map((p, index) => ({
    p,
    index,
    localPreview: false,
    key: p.slug || String(p.id),
    domain: productDomain(p.url),
    category: demo
      ? samples[index][2]
      : p.category || meta.get(p.slug)?.category || "Project",
    listed: demo
      ? p.created_at
      : (p.listed_at ?? meta.get(p.slug)?.listed ?? p.created_at),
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
  const localPreview = !demo && showLocalPreview && !dateWindow
    ? exampleProducts.map((p, index) => ({
      p: { ...p, cents: listingMinimumCents },
      index,
      localPreview: true,
      key: String(p.id),
      domain: productDomain(p.url),
      category: samples[index][2],
      listed: p.created_at,
    }))
    : [];
  const categories = [
    ...new Set([
      ...(demo ? [] : (board.availableCategories ?? [])),
      ...indexed.map((item) => item.category),
      ...localPreview.map((item) => item.category),
      ...(demo
        ? []
        : [...unpaidSites, ...archivedSites, ...directoryPicks].map(
          (site) => site.category,
        )),
    ].flatMap(splitTags)),
  ].sort();
  const isFirstPage = currentOffset === 0;
  const starterSites =
    demo || !isFirstPage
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
    .map((item, index) => ({ ...item, rank: currentOffset + index + 1 }));
  const browsing = !!(query.trim() || category || listedFilter || mode !== "Top bids");
  const showReliableRank = isFirstPage && !browsing;
  const top = ranked[0];
  const rankByKey = new Map<string, number>();
  if (showReliableRank) {
    for (const r of ranked) {
      rankByKey.set(r.key, r.rank);
      if (r.domain) rankByKey.set(r.domain, r.rank);
    }
  }
  const announcementPool: AnnouncementItem[] = [];
  const seenPoolIds = new Set<string>();
  const pushAnnouncement = (item: AnnouncementItem) => {
    if (seenPoolIds.has(item.id) || announcementPool.length >= 5) return;
    seenPoolIds.add(item.id);
    announcementPool.push(item);
  };
  if (events.length > 0) {
    for (const ev of events) {
      const evProduct = products.find((p) => p.slug === ev.slug) ?? meta.get(ev.slug);
      const evDomain = productDomain(evProduct?.url ?? null);
      pushAnnouncement({
        id: ev.id,
        name: ev.name,
        slug: ev.slug,
        url: evProduct?.url ?? null,
        logo: evProduct?.logo ?? null,
        tagline: evProduct?.tagline ?? undefined,
        cents: ev.cents,
        label: ev.spotlight ? "Spotlight" : "New bid",
        spotlight: Boolean(ev.spotlight),
        rank: rankByKey.get(ev.slug) ?? (evDomain ? rankByKey.get(evDomain) : undefined),
        at: ev.at,
      });
    }
  } else if (!demo) {
    for (const site of [...unpaidSites, ...directoryPicks]) {
      pushAnnouncement({
        id: "site:" + site.domain,
        name: site.name,
        slug: "",
        url: site.url,
        logo: site.logo ?? null,
        tagline: site.tagline,
        cents: site.placementCents,
        label: site.placementCents > 0 ? "Spotlight" : "Featured",
        spotlight: true,
        rank: rankByKey.get(site.domain),
        at: site.listed,
      });
    }
  }
  const announcementById = new Map(announcementPool.map((item) => [item.id, item]));
  const isFreshItem = (item: AnnouncementItem) => {
    if (!item.at) return true;
    const ts = Date.parse(item.at);
    return Number.isFinite(ts) && now - ts <= FRESH_WINDOW_MS;
  };
  const announcementKey = announcementPool.map((item) => item.id).join("|");
  const userDraftingBid = Boolean(
    claimUrl.trim() || claimCategory || extraBid > 0,
  );
  useEffect(() => {
    if (!announcementPool.length) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (seenIdsRef.current === null) {
      seenIdsRef.current = demo ? new Set() : readSeenListings();
    }
    const unseen = announcementPool.filter(
      (item) =>
        !seenIdsRef.current!.has(item.id) &&
        !queuedIdsRef.current.has(item.id),
    );
    if (!unseen.length) return;
    if (reduced) {
      markSeen(unseen.map((item) => item.id));
      return;
    }
    const toShow = unseen.slice(0, MAX_INTRO_LISTINGS);
    const overflow = unseen.slice(MAX_INTRO_LISTINGS);
    if (overflow.length) markSeen(overflow.map((item) => item.id));
    for (const item of toShow) queuedIdsRef.current.add(item.id);
    setTourQueue((current) => [...current, ...toShow]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [announcementKey, demo]);
  useEffect(() => {
    if (!tourQueue.length || rotorPaused || checkout || tabHidden) return;
    if (bannerFace === "bid") {
      if (userDraftingBid) return;
      const timer = window.setTimeout(() => {
        if (
          !rotorHoverRef.current &&
          !rotorFocusRef.current &&
          !document.querySelector("dialog[open]")
        ) {
          flipToAnnouncement();
        }
      }, INTRO_DELAY_MS);
      return () => window.clearTimeout(timer);
    }
    const currentItem = tourQueue[Math.min(tourIndex, tourQueue.length - 1)];
    const timer = window.setTimeout(() => {
      if (currentItem) markSeen([currentItem.id]);
      if (tourIndex + 1 < tourQueue.length) {
        setTourIndex((index) => index + 1);
      } else {
        setBannerFace("bid");
        setTourQueue([]);
        setTourIndex(0);
      }
    }, INTRO_SLIDE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourQueue, tourIndex, bannerFace, rotorPaused, checkout, tabHidden, userDraftingBid]);
  useEffect(() => {
    if (
      tourQueue.length > 0 ||
      bannerFace !== "activity" ||
      announcementPool.length < 2 ||
      rotorPaused ||
      checkout ||
      tabHidden
    ) {
      return;
    }
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const timer = window.setTimeout(() => {
      setLoopIndex((index) => (index + 1) % announcementPool.length);
    }, INTRO_SLIDE_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourQueue.length, bannerFace, announcementKey, rotorPaused, checkout, tabHidden, loopIndex]);
  useEffect(() => {
    rotorHoverRef.current = false;
    setRotorPaused(rotorFocusRef.current);
  }, [bannerFace]);
  useEffect(() => {
    if (!rotorHoverRef.current) return;
    if (!document.querySelector(".lbAnnounceCta:hover, .lbClaimFront:hover")) {
      rotorHoverRef.current = false;
      setRotorPaused(rotorFocusRef.current);
    }
  }, [announcementKey]);
  const fallbackFeatured: AnnouncementItem = top && "p" in top
    ? {
      id: String(top.p.id),
      name: top.p.name ?? "Listing",
      slug: top.p.slug,
      url: top.p.url,
      logo: top.p.logo,
      tagline: top.p.tagline ?? undefined,
      cents: top.p.cents,
      label: showReliableRank ? "Rank #" + top.rank : "Featured",
      spotlight: true,
      rank: showReliableRank ? top.rank : undefined,
      at: top.listed,
    }
    : {
      id: "site:" + (top?.site ?? featuredSites[0]).domain,
      name: (top?.site ?? featuredSites[0]).name,
      slug: "",
      url: (top?.site ?? featuredSites[0]).url,
      logo: (top?.site ?? featuredSites[0]).logo ?? null,
      tagline: (top?.site ?? featuredSites[0]).tagline,
      cents: top?.cents ?? featuredSites[0].placementCents,
      label: showReliableRank && top ? "Rank #" + top.rank : "Featured",
      spotlight: true,
      rank: showReliableRank ? top?.rank : undefined,
      at: (top?.site ?? featuredSites[0]).listed,
    };
  const activeTourCount = tourQueue.length;
  const activeStepCount =
    activeTourCount > 0 ? activeTourCount : announcementPool.length;
  const activeStepIndex =
    activeTourCount > 0
      ? Math.min(tourIndex, activeTourCount - 1)
      : announcementPool.length > 0
        ? loopIndex % announcementPool.length
        : 0;
  const queuedFeatured =
    activeTourCount > 0 ? tourQueue[activeStepIndex] : undefined;
  const liveFeatured = queuedFeatured
    ? (announcementById.get(queuedFeatured.id) ?? queuedFeatured)
    : (announcementPool[activeStepIndex] ?? fallbackFeatured);
  useEffect(() => {
    if (bannerFace === "activity") {
      lastFeaturedRef.current = {
        item: liveFeatured,
        stepIndex: activeStepIndex,
        stepCount: activeStepCount,
      };
    }
  }, [bannerFace, liveFeatured, activeStepIndex, activeStepCount]);
  const featured =
    bannerFace === "bid" && lastFeaturedRef.current
      ? lastFeaturedRef.current.item
      : liveFeatured;
  const shownStepIndex =
    bannerFace === "bid" && lastFeaturedRef.current
      ? lastFeaturedRef.current.stepIndex
      : activeStepIndex;
  const shownStepCount =
    bannerFace === "bid" && lastFeaturedRef.current
      ? lastFeaturedRef.current.stepCount
      : activeStepCount;
  const featuredAgeMs = featured.at ? Math.max(0, now - Date.parse(featured.at)) : 0;
  const featuredIsToday =
    !featured.at || (Number.isFinite(featuredAgeMs) && featuredAgeMs < 86_400_000);
  const featuredIsFresh = isFreshItem(featured);
  const cornerBadge = featuredIsToday
    ? "TODAY"
    : featuredIsFresh
      ? "NEW"
      : featured.rank === 1
        ? "TOP"
        : "FEATURED";
  const cornerBadgeAria = featuredIsToday
    ? "Listed today"
    : featuredIsFresh
      ? "New listing"
      : featured.rank === 1
        ? "Top listing"
        : "Featured listing";
  const featuredDomain = productDomain(featured.url);
  const listings = [
    ...ranked,
    ...(isFirstPage
      ? localPreview.map((item, index) => ({
        ...item,
        rank: ranked.length + index + 1,
      }))
      : []),
    ...(isFirstPage
      ? directoryPicks
        .filter((site) => site.placementCents === 0)
        .map((site) => ({
          site,
          kind: "directory" as const,
          domain: site.domain,
          category: site.category,
          listed: site.listed,
          rank: undefined,
        }))
      : []),
    ...(demo || !isFirstPage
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
    const listedAt = Date.parse(item.listed);
    return (
      (mode !== "Featured" || featuredDomains.has(item.domain)) &&
      (!dateWindow || (listedAt >= dateWindow.start && listedAt < dateWindow.end)) &&
      (!category || splitTags(item.category).includes(category)) &&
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
    setListedFilter("");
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
      <p
        className="lbGuideDiscovery"
        aria-label="Get discovered by ChatGPT, Perplexity, Google, and Gemini"
      >
        <span>Get discovered by</span>
        <AiDiscoveryPill />
      </p>
    </div>
  );
  return (
    <div className="lb theme1 lbBoard">
      <PublicHeader page="leaderboard" />
      <main className="lbWrap">
        <div
          className="lbClaimRotor"
          data-face={bannerFace}
          onFocusCapture={(event) => {
            if ((event.target as Element).closest?.(".lbRotorToggle")) return;
            rotorFocusRef.current = true;
            setRotorPaused(true);
          }}
          onBlurCapture={(event) => {
            const next = event.relatedTarget as Node | null;
            if (document.querySelector("dialog[open]")) return;
            if (!event.currentTarget.contains(next)) {
              rotorFocusRef.current = false;
              setRotorPaused(rotorHoverRef.current);
            }
          }}
        >
          <button
            type="button"
            className="lbRotorToggle"
            aria-label={bannerFace === "bid" ? "Flip banner to latest listing announcement" : "Flip banner back to bid form"}
            onClick={handleManualFlip}
          >
            <span className="lbRotorPip" aria-hidden="true" />
            <span className="lbRotorPip lbRotorPip-live" aria-hidden="true" />
          </button>
          <div className="lbClaimPrism">
            <form
              className="lbClaim lbClaimFace lbClaimFront"
              aria-labelledby="claim-heading"
              aria-hidden={bannerFace !== "bid" ? true : undefined}
              inert={bannerFace !== "bid"}
              onPointerEnter={(event) => {
                if (event.pointerType !== "mouse") return;
                rotorHoverRef.current = true;
                setRotorPaused(true);
              }}
              onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return;
                rotorHoverRef.current = false;
                setRotorPaused(rotorFocusRef.current);
              }}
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
                <ClaimCrown active={bannerFace === "bid"} />
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="lbClaimHeading">
                <h1 id="claim-heading">Carve your startup <em>in stone.</em></h1>
                <p>Engrave what you built and leave your mark forever.</p>
                {(() => {
                  const estRank =
                    ranked.filter((item) => item.cents >= claimCents).length + 1;
                  return (
                    <div
                      className="lbClaimPreview"
                      data-rank-top={estRank === 1 ? "true" : undefined}
                      aria-label={`Listing preview at rank ${estRank}`}
                    >
                      <Crown aria-hidden="true" />
                      <b className="lbClaimRankNum">#{estRank}</b>
                      <i className="lbClaimDot" aria-hidden="true" />
                      <strong>{previewDomain || "Your product"}</strong>
                      {claimCategory && <span>{claimCategory}</span>}
                    </div>
                  );
                })()}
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
                <TagPicker value={claimCategory} onChange={setClaimCategory} options={claimCategories} />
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

            <section
              className="lbClaimFace lbClaimBack"
              aria-label="Latest listing announcement"
              aria-hidden={bannerFace !== "activity" ? true : undefined}
              inert={bannerFace !== "activity"}
              onPointerLeave={(event) => {
                if (event.pointerType !== "mouse") return;
                rotorHoverRef.current = false;
                setRotorPaused(rotorFocusRef.current);
              }}
            >
              <span
                className="lbAnnounceLabel"
                aria-label={cornerBadgeAria}
              >
                <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M8 1.25c.35 3.1 2.15 4.9 5.25 5.25l1.5.17v.66l-1.5.17C10.15 7.85 8.35 9.65 8 12.75L7.83 14.5h-.66L7 12.75C6.65 9.65 4.85 7.85 1.75 7.5L.25 7.33v-.66l1.5-.17C4.85 6.15 6.65 4.35 7 1.25L7.17-.5h.66L8 1.25Z"
                    fill="#fbbf24"
                  />
                </svg>
                {cornerBadge}
              </span>
              <div
                className="lbAnnounceText lbAnnounceSwap"
                key={featured.id}
              >
                <div className="lbAnnounceHeading">
                  <strong className="lbAnnounceTitle">{featured.name}</strong>
                  {featured.rank !== undefined && (
                    <span
                      className="lbAnnounceRank"
                      data-rank={featured.rank <= 3 ? featured.rank : undefined}
                      aria-label={`Ranked number ${featured.rank}`}
                    >
                      {featured.rank === 1 && <Crown aria-hidden="true" />}
                      #{featured.rank}
                    </span>
                  )}
                  <span className="lbAnnounceMeta">
                    {featured.rank === undefined && (featured.spotlight ? <Crown aria-hidden="true" /> : <Gavel aria-hidden="true" />)}
                    {featured.label}
                    <span>{money(featured.cents)}</span>
                    {shownStepCount > 1 && (
                      <span className="lbAnnounceStep" aria-label={`Listing ${shownStepIndex + 1} of ${shownStepCount}`}>
                        {shownStepIndex + 1} / {shownStepCount}
                      </span>
                    )}
                  </span>
                </div>
                {featured.tagline && <p>{featured.tagline}</p>}
                {(featured.slug || featured.url) && !demo && (
                  <div className="lbAnnounceActions">
                    <a
                      className="lbAnnounceCta"
                      href={featured.slug ? "/p/" + featured.slug : featured.url ?? undefined}
                      target={featured.slug ? undefined : "_blank"}
                      rel={featured.slug ? undefined : "noopener sponsored"}
                      tabIndex={bannerFace === "activity" ? 0 : -1}
                      onClick={() => {
                        if (!featured.slug && featuredDomain)
                          void trackFeatured(featuredDomain);
                      }}
                      onAuxClick={(event) => {
                        if (
                          !featured.slug &&
                          featuredDomain &&
                          event.button === 1
                        )
                          void trackFeatured(featuredDomain);
                      }}
                      onPointerEnter={(event) => {
                        if (event.pointerType !== "mouse") return;
                        rotorHoverRef.current = true;
                        setRotorPaused(true);
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType !== "mouse") return;
                        rotorHoverRef.current = false;
                        setRotorPaused(rotorFocusRef.current);
                      }}
                    >
                      {featured.slug ? (
                        <>View listing <ArrowRight aria-hidden="true" /></>
                      ) : (
                        <>Visit site <ArrowUpRight aria-hidden="true" /></>
                      )}
                    </a>
                    {featuredDomain && (
                      <span className="lbAnnounceDomain" title={featuredDomain}>
                        <Globe aria-hidden="true" />
                        <span>{featuredDomain}</span>
                      </span>
                    )}
                    {featured.at && Number.isFinite(Date.parse(featured.at)) && (
                      <time className="lbAnnounceAge" dateTime={featured.at}>
                        · {listedAgo(featured.at, now)}
                      </time>
                    )}
                  </div>
                )}
              </div>
              <AnnouncementArt product={featured} />
            </section>
          </div>
        </div>
        {pending === "refund" && (
          <p role="status">
            This checkout could not claim the spotlight. A refund was requested
            through our payment processor.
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
              <strong>{money(recentActivity.cents)}</strong>{" "}
              <time dateTime={recentActivity.at}>{listedAgo(recentActivity.at, now)}</time>
            </span>
          </div>
        )}
        <div className="lbLayout">
          <div className="lbFeed">
            <section
              ref={rankingRef}
              className="lbRanking"
              aria-label="Ranked products"
              data-top-bids={mode === "Top bids" ? true : undefined}
              data-local-preview={localPreview.length > 0 ? true : undefined}
            >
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
                <div className="lbListedFilter">
                  <CalendarDays aria-hidden="true" />
                  <select
                    aria-label="Listing date"
                    title="Listing dates use UTC"
                    value={customDate ? "custom" : listedFilter}
                    onChange={(e) => setListedFilter(e.target.value === "custom" ? today : e.target.value)}
                  >
                    <option value="">All time</option>
                    <option value="today">Today</option>
                    <option value="week">Last 7 days</option>
                    <option value="custom">Pick a date</option>
                  </select>
                </div>
                {customDate && (
                  <input
                    type="date"
                    className="lbListedDate"
                    aria-label="Specific listing date (UTC)"
                    max={today}
                    value={listedFilter}
                    onChange={(e) => {
                      const selected = listedDateFilter(e.target.value);
                      if (selected && selected <= today) setListedFilter(selected);
                    }}
                  />
                )}
              </div>
              <ol>
                {listings.map((item) => {
                  if ("site" in item) {
                    const { site } = item;
                    const rank = dateWindow ? undefined : item.rank;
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
                      rel: archived ? undefined : "noopener sponsored",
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
                        value={rank}
                        data-rank={rank}
                        {...rowPlateAttrs(archived?.slug || site.domain, rank)}
                        className={
                          item.kind === "starter"
                            ? "lbLiveRow lbUnpaidRow"
                            : "lbLiveRow lbDirectoryRow"
                        }
                      >
                        <RankDecoration rank={rank} />
                        <div className="lbListing">
                          <Rank rank={rank} />
                          <span className="lbProduct">
                            <span className="lbMark">
                              <Avatar product={site} />
                            </span>
                            <span className="lbCopy">
                              <a className="lbListingTarget" {...destination}>
                                <span className="lbProductTitle">
                                  <b>{site.name}</b>
                                  <NewListingBadge listed={site.listed} now={now} />
                                  {(archived?.early_backer || launchListingDomains.has(site.domain)) && (
                                    <EarlyBackerBadge launchListing={launchListingDomains.has(site.domain)} />
                                  )}
                                </span>
                                <RowLine
                                  tagline={site.tagline}
                                  domain={site.domain}
                                  clicks={site.clicks}
                                  listed={site.listed}
                                  now={now}
                                />
                              </a>
                              <ListingMeta slug={archived?.slug || site.domain}
                                rating={ratings[archived?.slug || site.domain]}
                                hideRating={hiddenRatingSet.has(archived?.slug || site.domain)}
                                category={site.category} />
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
                        </div>
                        <div className="lbRowActions">
                          {placementTarget ? (
                            <RowBid
                              rank={rank}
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
                  const { p, index, category, key, listed, domain, localPreview } = item;
                  const rank = dateWindow ? undefined : item.rank;
                  const clicks = demo || localPreview
                    ? samples[index][7]
                    : (p.clicks ?? meta.get(p.slug)?.clicks);
                  const reviewSlug = localPreview ? domain : p.slug;
                  const productCopy = (
                    <>
                      <span className="lbProductTitle">
                        <b>{p.name}</b>
                        {!demo && !localPreview && <NewListingBadge listed={listed} now={now} />}
                        {!demo && !localPreview && (p.earlyBacker || launchListingDomains.has(domain)) && (
                          <EarlyBackerBadge launchListing={launchListingDomains.has(domain)} />
                        )}
                      </span>
                      <RowLine
                        tagline={p.tagline}
                        domain={domain}
                        clicks={clicks}
                        listed={listed}
                        now={now}
                      />
                    </>
                  );
                  const row = (
                    <>
                      <Rank rank={rank} />
                      <span className="lbProduct">
                        <Mark product={p} index={index} demo={demo || localPreview} />
                        <span className="lbCopy">
                          {demo ? productCopy : (
                            <a className="lbListingTarget"
                              href={localPreview ? "/p/" + domain : "/r/" + p.id}
                              target={localPreview ? undefined : "_blank"}
                              rel={localPreview ? undefined : "noopener sponsored"}>
                              {productCopy}
                            </a>
                          )}
                          <ListingMeta slug={demo ? undefined : reviewSlug}
                            rating={ratings[reviewSlug]}
                            hideRating={hiddenRatingSet.has(reviewSlug)}
                            category={category} example={localPreview} />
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
                      {...rowPlateAttrs(reviewSlug, rank, localPreview, index)}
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
                        <div className="lbListing">{row}</div>
                      )}
                      <div className="lbRowActions">
                        {amount.safeParse(p.cents + rankIncrement).success && (
                          <RowBid
                            rank={rank}
                            preview={demo || localPreview}
                            cents={p.cents + rankIncrement}
                            aria-label={`Outbid ${p.name} for ${money(p.cents + rankIncrement)}`}
                            disabled={localPreview || reserved || (!demo && !board.connected)}
                            onClick={localPreview ? undefined : () => outbid(p)}
                          />
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
              {!demo && !setupPending && mode !== "Featured" && totalPages > 1 && (
                <Pagination
                  label="Leaderboard pages"
                  page={page}
                  totalPages={totalPages}
                  offset={currentOffset}
                  count={leaders.length}
                  total={totalLeaders}
                  loadingPage={loadingPage}
                  goToPage={goToPage}
                />
              )}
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
                <div><Crown /></div>
                <span>2</span>
                <span>1</span>
                <span>3</span>
              </div>
              <div className="lbGuideHeading">
                <h2>Claim your plaque</h2>
                <p>Top four take the stage. Every listing stays etched in silver.</p>
              </div>
              {!demo && boardBid}
              {!demo && (
                <p className="lbGuideFree">
                  <button
                    type="button"
                    className="underline lbFreeLink"
                    onClick={() => setFreeOpen(true)}
                  >
                    Or list free with a badge →
                  </button>
                </p>
              )}
              <ul>
                <li>
                  <Pin />
                  Permanent listing on a silver plate
                </li>
                <li>
                  <Link2 />
                  Product page with a backlink
                </li>
                <li>
                  <MousePointerClick />
                  Live click tracking
                </li>
                <li>
                  <Newspaper />
                  Founder newsletter updates
                </li>
                {!demo && (board.earlyBackersRemaining ?? 0) > 0 && (
                  <li>
                    <EarlyBackerBadge />
                    <span>Permanent badge for the first 10 paid plaques</span>
                  </li>
                )}
              </ul>
            </section>
            {!demo && (() => {
              const liveBidUpdates: SidebarUpdate[] = events.slice(0, 2).map((ev) => ({
                id: "ev:" + ev.id,
                kind: "bid" as const,
                title: ev.name + (ev.spotlight ? " took the spotlight" : " bid " + money(ev.cents)),
                sub: ev.spotlight ? "Spotlight · " + money(ev.cents) : "New bid",
                href: ev.slug ? "/p/" + ev.slug : "/",
                at: ev.at,
              }));
              const feed = [...liveBidUpdates, ...latestUpdates].slice(0, 4);
              if (!feed.length) return null;
              return (
                <section className="lbUpdates" aria-label="Latest updates">
                  <div className="lbUpdatesHead">
                    <h3>Latest updates</h3>
                    <a href="/founders">
                      All <ArrowRight aria-hidden="true" />
                    </a>
                  </div>
                  <ul>
                    {feed.map((item) => {
                      const Icon =
                        item.kind === "bid"
                          ? Crown
                          : item.kind === "digest"
                            ? Mail
                            : Newspaper;
                      return (
                        <li key={item.id}>
                          <a href={item.href}>
                            <span className="lbUpdateIcon" data-kind={item.kind} aria-hidden="true">
                              <Icon size={13} />
                            </span>
                            <span className="lbUpdateBody">
                              <span className="lbUpdateTitle">{item.title}</span>
                              <span className="lbUpdateMeta">
                                {item.sub}
                                {item.at && Number.isFinite(Date.parse(item.at)) && (
                                  <> · <time dateTime={item.at}>{listedAgo(item.at, now)}</time></>
                                )}
                              </span>
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })()}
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
                  : `Bid at least ${money(rankIncrement)} more to move ahead of a listing. Older listings win ties. Each product keeps its best bid and its directory page.`}
              </p>
            </section>
            {!demo && <NewsletterSignup />}
          </div>
        </div>
        <footer className="lbFooter">
          <span className="lbFooterBrand">
            © 2026 Bidapest
            {demo
              ? " · Examples"
              : a.sandbox
                ? " · Sandbox"
                : board.testMode
                  ? " · Test mode"
                  : ""}
          </span>
          <nav className="lbFooterLinks" aria-label="Footer">
            <a href="/directories">Launch list</a>
            <a href="/pricing">Pricing</a>
            <a href="/badges">Badges</a>
            <a href="/terms">Terms</a>
            <a href="/privacy">Privacy</a>
            <a href="/contact">Contact</a>
          </nav>
        </footer>
      </main>
      {freeOpen && !demo && (
        <Modal
          light
          title="List free with a badge"
          close={() => setFreeOpen(false)}
        >
          <FreeBadgeForm
            compact
            snippet={badgeSnippet("https://bidapest.lol/")}
            turnstileKey={a.turnstileKey}
          />
        </Modal>
      )}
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
          existingBids={ranked.map((item) => item.cents)}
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
