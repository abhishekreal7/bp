import {
  pgTable,
  text,
  integer,
  timestamp,
  jsonb,
  uuid,
  primaryKey,
  index,
  unique,
  uniqueIndex,
  check,
  boolean,
  pgEnum,
  bigint,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
const id = () => uuid().primaryKey().defaultRandom();
const time = () => timestamp({ withTimezone: true }).notNull().defaultNow();
export const productReviews = pgTable("product_reviews", {
  product: text().notNull(),
  reviewer: uuid().notNull(),
  stars: integer().notNull(),
  body: text().notNull(),
  updated_at: time(),
}, (t) => [
  primaryKey({ columns: [t.product, t.reviewer] }),
  check("product_reviews_stars_check", sql`${t.stars} between 1 and 5`),
  check("product_reviews_body_check", sql`char_length(${t.body}) <= 1000`),
  index("product_reviews_recent").on(t.product, t.updated_at.desc()),
]);
export const productSettings = pgTable("product_settings", {
  product: text().primaryKey(),
  hide_ratings: boolean().notNull().default(false),
  banner_style: text(),
  tech_stack: text(),
  updated_at: time(),
});
export const organizations = pgTable("organizations", {
  id: id(),
  name: text().notNull(),
  external_id: text().unique(),
  sandbox: boolean().notNull().default(false),
  endpoint: text(),
  signing_secret: text(),
  created_at: time(),
});
const org = () =>
  uuid()
    .notNull()
    .references(() => organizations.id);
export const memberships = pgTable(
  "memberships",
  { org_id: org(), user_id: text().notNull(), role: text().notNull() },
  (t) => [
    primaryKey({ columns: [t.org_id, t.user_id] }),
    check("role_valid", sql`role in ('admin','member')`),
  ],
);
export const apiKeys = pgTable("api_keys", {
  id: id(),
  org_id: org(),
  label: text().notNull(),
  digest: text().notNull().unique(),
  suffix: text().notNull(),
  created_at: time(),
});
export const slots = pgTable(
  "slots",
  {
    id: id(),
    org_id: org(),
    name: text().notNull(),
    showcase: boolean().notNull().default(false),
    kind: text().notNull(),
    theme: text().notNull(),
    accent: text().notNull(),
    radius: integer().notNull(),
    domains: text().array().notNull(),
    created_at: time(),
  },
  (t) => [
    index("slot_org").on(t.org_id),
    index("showcase_round").on(t.org_id, t.showcase, t.created_at),
  ],
);
export const status = pgEnum("auction_state", [
  "active",
  "closing",
  "settled",
  "unsold",
  "refunded",
]);
export const auctions = pgTable(
  "auctions",
  {
    id: id(),
    slot_id: uuid()
      .notNull()
      .references(() => slots.id),
    reserve: integer().notNull(),
    increment: integer().notNull(),
    buy_now: integer(),
    soft_close: integer().notNull(),
    highest_bid_cents: integer().notNull().default(0),
    status: status().notNull().default("active"),
    version: integer().notNull().default(0),
    starts_at: time(),
    ends_at: timestamp({ withTimezone: true }).defaultNow(),
    closed_at: timestamp({ withTimezone: true }),
  },
  (t) => [
    unique("one_round_per_slot").on(t.slot_id),
    index("due").on(t.status, t.ends_at),
    check(
      "valid_terms",
      sql`reserve>=50 and increment>0 and highest_bid_cents>=0 and soft_close>=0 and (buy_now is null or buy_now>=reserve) and ends_at>=starts_at`,
    ),
  ],
);
const auction = () =>
  uuid()
    .notNull()
    .references(() => auctions.id);
export const review = pgEnum("review", [
  "hidden",
  "pending",
  "approved",
  "rejected",
  "failed",
]);
export const products = pgTable(
  "products",
  {
    slug: text().primaryKey(),
    website: text().notNull().unique(),
  },
  () => [check("clean_slug", sql`slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`)],
);
export const earlyBackers = pgTable(
  "early_backers",
  {
    org_id: org(),
    product_slug: text()
      .notNull()
      .references(() => products.slug),
    place: integer().notNull(),
    created_at: time(),
  },
  (t) => [
    primaryKey({ columns: [t.org_id, t.product_slug] }),
    unique("early_backer_place").on(t.org_id, t.place),
    check("early_backer_limit", sql`${t.place} between 1 and 10`),
  ],
);
export const bids = pgTable(
  "bids",
  {
    id: id(),
    auction_id: auction(),
    name: text().notNull(),
    product_slug: text()
      .notNull()
      .references(() => products.slug),
    category: text(),
    description: text(),
    held_since: timestamp({ withTimezone: true }),
    held_ms: bigint({ mode: "number" }).notNull().default(0),
    updated_at: time(),
    tagline: text(),
    logo: text(),
    email: text().notNull(),
    url: text().notNull(),
    cents: integer().notNull(),
    key: text().notNull(),
    fingerprint: text().notNull(),
    review: review().notNull().default("pending"),
    winner: boolean().notNull().default(false),
    buy: boolean().notNull().default(false),
    token: uuid().notNull().unique().defaultRandom(),
    manage_key: text().unique(),
    manage_until: timestamp({ withTimezone: true }),
    created_at: time(),
  },
  (t) => [
    unique("bid_once").on(t.auction_id, t.key),
    index("product_history").on(t.product_slug, t.created_at),
    index("rank").on(t.auction_id, t.cents),
    index("rank_approved")
      .on(
        t.auction_id,
        t.cents.desc(),
        t.winner.desc(),
        t.created_at.asc(),
        t.id,
      )
      .where(sql`review = 'approved'`),
    uniqueIndex("one_winner")
      .on(t.auction_id)
      .where(sql`winner`),
    index("recent").on(t.created_at),
    check("positive", sql`cents>=50`),
  ],
);
const bid = () =>
  uuid()
    .notNull()
    .references(() => bids.id);
export const checkouts = pgTable(
  "spotlight_checkouts",
  {
    session: text().primaryKey(),
    auction_id: auction(),
    key: text().notNull(),
    fingerprint: text().notNull(),
    payload: jsonb(),
    state: text().notNull(),
    created_at: time(),
    cancel_token: uuid().notNull().defaultRandom(),
  },
  (t) => [
    unique("single_checkout").on(t.auction_id, t.key),
    uniqueIndex("one_reservation")
      .on(t.auction_id)
      .where(sql`state='open'`),
  ],
);
export const payments = pgTable(
  "payments",
  {
    id: id(),
    auction_id: auction(),
    bid_id: uuid()
      .unique()
      .references(() => bids.id),
    refund_id: text(),
    submission: jsonb(),
    intent: text().unique().notNull(),
    key: text().notNull(),
    fingerprint: text().notNull(),
    cents: integer().notNull(),
    state: text().notNull(),
    confirmed_live: boolean().notNull().default(false),
    created_at: time(),
  },
  (t) => [
    unique("one_payment").on(t.auction_id, t.key),
    index("orphans").on(t.state, t.created_at),
  ],
);
export const listingPublications = pgTable("listing_publications", {
  bid_id: bid().primaryKey(),
  published_at: time(),
  digested_at: timestamp({ withTimezone: true }),
});
export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: id(),
  email: text().notNull().unique(),
  confirmation_hash: text().unique(),
  confirmation_until: timestamp({ withTimezone: true }),
  unsubscribe_token: text().notNull().unique(),
  confirmed_at: timestamp({ withTimezone: true }),
  unsubscribed_at: timestamp({ withTimezone: true }),
});
export const newsletterIssues = pgTable("newsletter_issues", {
  monday: timestamp({ withTimezone: true }).primaryKey(),
  subject: text(),
  entries: jsonb(),
});
export const founderUpdates = pgTable("founder_updates", {
  bid_id: bid().primaryKey(),
  title: text().notNull(),
  body: text().notNull(),
  updated_at: time(),
});
export const ledger = pgTable(
  "payout_ledger",
  {
    id: id(),
    org_id: org(),
    bid_id: bid(),
    kind: text().notNull(),
    cents: integer().notNull(),
    reference: text().notNull().unique(),
    created_at: time(),
  },
  (t) => [index("ledger_org").on(t.org_id)],
);
export const clicks = pgTable(
  "clicks",
  {
    id: id(),
    bid_id: bid(),
    referrer: text(),
    country: text(),
    device: text(),
    utm: jsonb(),
    created_at: time(),
  },
  (t) => [index("attribution").on(t.bid_id, t.created_at)],
);
export const featuredClicks = pgTable("featured_clicks", {
  domain: text().primaryKey(),
  count: bigint({ mode: "number" }).notNull().default(0),
});
export const badgeListings = pgTable(
  "badge_listings",
  {
    id: id(),
    slug: text().notNull().unique(),
    name: text().notNull(),
    url: text().notNull().unique(),
    domain: text().notNull().unique(),
    tagline: text().notNull(),
    category: text().notNull().default("Project"),
    logo: text(),
    email: text().notNull(),
    proof_type: text().notNull().default("badge"),
    proof_url: text(),
    verified_at: time(),
    created_at: time(),
    active: boolean().notNull().default(true),
  },
  (t) => [index("badge_active_created").on(t.active, t.created_at)],
);
export const impressions = pgTable("impressions", {
  auction_id: auction().primaryKey(),
  count: bigint({ mode: "number" }).notNull().default(0),
});
export const webhookEvents = pgTable("webhook_events", {
  id: text().primaryKey(),
  type: text().notNull(),
  created_at: time(),
});
export const audit = pgTable(
  "audit_logs",
  {
    id: id(),
    org_id: org(),
    actor: text().notNull(),
    action: text().notNull(),
    target: text().notNull(),
    key: text(),
    created_at: time(),
  },
  (t) => [
    index("history").on(t.org_id, t.created_at),
    unique("action_once").on(t.org_id, t.key),
  ],
);
export const rules = pgTable(
  "moderation_rules",
  { id: id(), org_id: org(), domain: text().notNull() },
  (t) => [unique("blocked").on(t.org_id, t.domain)],
);
export const jobs = pgTable(
  "outbox",
  {
    id: id(),
    org_id: org(),
    kind: text().notNull(),
    payload: jsonb().notNull(),
    attempts: integer().notNull().default(0),
    due_at: time(),
    sent_at: timestamp({ withTimezone: true }),
    error: text(),
  },
  (t) => [index("dispatch").on(t.sent_at, t.due_at)],
);
