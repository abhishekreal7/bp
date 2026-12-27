import { z } from "zod";
import { BANNER_STYLE_IDS } from "./banner-styles";
export const kinds = [
  "SaaS Directory",
  "Newsletter",
  "Job Board",
  "Demo Day",
] as const;
export const names = [
  "SaaS Directory Top Pin",
  "Newsletter Sponsor Slot",
  "Job Board Spotlight",
  "Demo Day Pitch Slot",
];
export const themes = [
  "Linear Dark",
  "Pearl Light",
  "Editorial Minimal",
] as const;
export const domain = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/,
    "Enter domains like example.com",
  );
export const amount = z.number().int().min(50).max(99999999);
export const config = z
  .object({
    name: z.string().trim().min(2).max(64),
    kind: z.enum(kinds),
    theme: z.enum(themes),
    accent: z.string().regex(/^#[0-9a-f]{6}$/i),
    radius: z.number().int().min(0).max(32),
    domains: z.array(domain).max(30),
    reserve: amount,
    increment: amount,
    buy_now: amount.nullable(),
    duration: z.number().min(0.05).max(120),
    soft_close: z.number().int().min(0).max(3600),
  })
  .refine(
    (v) => !v.buy_now || v.buy_now > v.reserve,
    "Buy now must exceed reserve",
  );
export type Config = z.infer<typeof config>;
export const website = z
  .url({ protocol: /^https$/ })
  .max(1024)
  .refine((v) => {
    try {
      const u = new URL(v);
      return (
        !u.username &&
        !u.password &&
        !u.port &&
        domain.safeParse(u.hostname).success
      );
    } catch {
      return false;
    }
  }, "Use a public HTTPS link");
export const creative = z.object({
  tagline: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[^\r\n]+$/),
  logo: website.optional(),
});
export const listingMinimumCents = 100;
export const rankIncrement = 100;
export const splitTags = (value: string) => value.split(",").map(tag => tag.trim()).filter(Boolean);
export const listingTags = z.string().max(124).regex(/^[^\r\n]+$/)
  .transform(value => value.split(",").map(tag => tag.trim()))
  .pipe(z.array(z.string().min(1).max(40)).min(1).max(3))
  .refine(tags => new Set(tags.map(tag => tag.toLowerCase())).size === tags.length, "Choose distinct tags")
  .transform(tags => tags.join(", "));

export const bidInput = z.object({
  targetSlug: z.string().regex(/^[a-z0-9-]{1,67}$/).optional(),
  targetStarterDomain: domain.optional(),
  id: z.uuid(),
  email: z.email().trim().toLowerCase().max(254),
  name: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[^\r\n]+$/),
  url: website,
  ...creative.partial().shape,
  category: listingTags.optional(),
  bannerStyle: z.enum(BANNER_STYLE_IDS).optional(),
  description: z.string().trim().min(1).max(1600).optional(),
  buy: z.boolean(),
  cents: amount,
}).refine(
  (bid) => !(bid.targetSlug && bid.targetStarterDomain),
  "Choose one listing to outbid",
);
export type BidInput = z.infer<typeof bidInput>;
export const money = (c: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: c % 100 ? 2 : 0,
  }).format(c / 100);
export type Auction = Omit<Config, "duration"> & {
  turnstileKey?: string;
  id: string;
  slot_id: string;
  starts_at: string;
  ends_at: string | null;
  highest_bid_cents: number;
  status: string;
  version: number;
  bid_count: number;
  leader?: string;
  winner_id?: string;
  sandbox: boolean;
  views: number;
  clicks: number;
  showcase?: boolean;
};
export type Bid = {
  tagline?: string;
  logo?: string;
  id: string;
  auction_id: string;
  name: string;
  email: string;
  url: string;
  cents: number;
  review: string;
  created_at: string;
  winner: boolean;
  state: string | null;
  slot: string;
};
export type StudioData = {
  rankShare?: { name: string; href: string };
  dodoMode?: string;
  org: string;
  user: string;
  admin: boolean;
  sandbox: boolean;
  merchantId?: string;
  webhookUrl?: string;
  productId?: string;
  auctions: Auction[];
  bids: Bid[];
  now: number;
  keys: { id: string; label: string; suffix: string }[];
  endpoint: string;
  logs: { actor: string; action: string; target: string; created_at: string }[];
  rules: string[];
  deliveries: {
    id: string;
    kind: string;
    error: string;
    sent_at: string;
    attempts: number;
  }[];
};
export function minimum(a: Auction) {
  return a.highest_bid_cents ? a.highest_bid_cents + a.increment : a.reserve;
}
