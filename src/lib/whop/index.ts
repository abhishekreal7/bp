import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { Problem, requireThat } from "../db";
import { showcaseOwner } from "../showcase-owner";

const WHOP_API_BASE = "https://api.whop.com/api/v1";

const whopConfigSchema = z.object({
  apiKey: z.string().min(1),
  companyId: z.string().regex(/^biz_[A-Za-z0-9]+$/),
  webhookSecret: z.string().min(1),
  productId: z.string().regex(/^prod_[A-Za-z0-9]+$/).optional(),
});

export type WhopConfig = z.infer<typeof whopConfigSchema>;

export function whopConfig(owner = showcaseOwner()): WhopConfig | undefined {
  if (!owner || !process.env.APP_URL || owner !== showcaseOwner()) return;
  const parsed = whopConfigSchema.safeParse({
    apiKey: process.env.WHOP_API_KEY?.trim(),
    companyId: process.env.WHOP_COMPANY_ID?.trim(),
    webhookSecret: process.env.WHOP_WEBHOOK_SECRET?.trim(),
    productId: process.env.WHOP_PRODUCT_ID?.trim() || undefined,
  });
  if (parsed.success) return parsed.data;
}

export function whopCheckoutPaused() {
  return process.env.WHOP_LIVE_BIDS_PAUSED === "1";
}

export function whopReady(owner = showcaseOwner()) {
  return !!whopConfig(owner)?.productId && !whopCheckoutPaused();
}

export function whopPreferred(owner = showcaseOwner()) {
  if (owner !== showcaseOwner() || process.env.PAYMENT_PROVIDER === "dodo") return false;
  // Missing credentials or a pause must not switch an existing store to Dodo.
  return process.env.PAYMENT_PROVIDER === "whop" || !!process.env.WHOP_API_KEY;
}

type MoneyLike =
  | number
  | string
  | { amount?: number | string | null; currency?: string | null }
  | null
  | undefined;

export function whopAmountToCents(value: MoneyLike): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.round(value * 100) : null;
  }
  if (typeof value === "string") {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n * 100) : null;
  }
  if (typeof value === "object" && "amount" in value) {
    return whopAmountToCents(value.amount);
  }
  return null;
}

export type WhopPayment = {
  id: string;
  account_id?: string | null;
  product_id?: string | null;
  variant_id?: string | null;
  line_items?: { product_id?: string; variant_id?: string; quantity?: number; discount_amount?: MoneyLike }[];
  status?: string | null;
  substatus?: string | null;
  currency?: string | null;
  subtotal?: MoneyLike;
  total?: MoneyLike;
  usd_total?: MoneyLike;
  refunded_amount?: MoneyLike;
  auto_refunded?: boolean | null;
  checkout_configuration_id?: string | null;
  checkout_configuration?: { id?: string | null } | null;
  metadata?: Record<string, unknown> | null;
};

async function whopFetch<T>(
  owner: string,
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const cfg = whopConfig(owner);
  requireThat(cfg, "Whop is not configured for this publisher", 503);
  const res = await fetch(WHOP_API_BASE + path, {
    ...init,
    headers: {
      Authorization: "Bearer " + cfg.apiKey,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    console.error("Whop API error", res.status, path.split("?")[0]);
    throw new Problem("Whop payment request failed. Please retry.", 502);
  }
  return (await res.json()) as T;
}

export async function createWhopCheckout(
  owner: string,
  input: {
    amountCents: number;
    title: string;
    description: string;
    metadata: Record<string, string>;
    redirectUrl: string;
  },
) {
  const cfg = whopConfig(owner);
  requireThat(cfg, "Whop is not configured for this publisher", 503);
  requireThat(cfg.productId, "Missing WHOP_PRODUCT_ID", 503);

  const requestId = input.metadata.claim_token + "-" + input.metadata.fingerprint;
  const variant = await whopFetch<{ id?: string }>(owner, "/variants", {
    method: "POST",
    headers: { "Idempotency-Key": "variant-" + requestId },
    body: JSON.stringify({
      account_id: cfg.companyId,
      product_id: cfg.productId,
      title: input.title.slice(0, 80),
      description: input.description.slice(0, 240),
      billing_type: "one_time",
      currency: "usd",
      initial_price: Number((input.amountCents / 100).toFixed(2)),
      visibility: "hidden",
      unlimited_stock: false,
      stock: 1,
      allow_multiple_quantity: false,
    }),
  });
  requireThat(variant.id, "Whop did not return a variant ID", 502);

  const created = await whopFetch<{
    id?: string;
    purchase_url?: string;
    url?: string;
  }>(owner, "/checkout_configurations", {
    method: "POST",
    headers: { "Idempotency-Key": "checkout-" + requestId },
    body: JSON.stringify({
      account_id: cfg.companyId,
      variant_id: variant.id,
      mode: "payment",
      redirect_url: input.redirectUrl,
      metadata: input.metadata,
    }),
  });
  const id = created.id;
  const url = created.purchase_url || created.url;
  requireThat(id && url, "Whop did not return a checkout URL", 502);
  return { id, url, variantId: variant.id };
}

export async function retrieveWhopPayment(
  owner: string,
  paymentId: string,
): Promise<WhopPayment> {
  return whopFetch<WhopPayment>(
    owner,
    "/payments/" + encodeURIComponent(paymentId),
  );
}

export async function findWhopPaymentForCheckout(
  owner: string,
  sessionId: string,
  claimToken: string,
  variantId?: string,
): Promise<WhopPayment | null> {
  const cfg = whopConfig(owner);
  requireThat(cfg, "Whop is not configured for this publisher", 503);
  const params = new URLSearchParams({
    account_id: cfg.companyId,
    first: "25",
  });
  if (variantId) params.set("variant_id", variantId);
  const res = await whopFetch<{ data?: WhopPayment[] }>(
    owner,
    "/payments?" + params.toString(),
  );
  const list = Array.isArray(res?.data) ? res.data : [];
  const matches = list.filter(p => whopSessionMatches(p, sessionId, claimToken));
  return matches.find(isWhopPaymentPaid) ?? matches.find(p => !isWhopPaymentFailed(p)) ?? matches[0] ?? null;
}

export function whopSessionMatches(p: WhopPayment, session: string, token: string) {
  const ids = [p.checkout_configuration_id, p.checkout_configuration?.id, p.metadata?.session].filter(Boolean);
  const claim = p.metadata?.claim_token;
  return (ids.length > 0 || claim === token) &&
    ids.every(id => id === session) && (claim == null || claim === token);
}

export function whopAmountMatches(p: WhopPayment, cents: number) {
  const currency = p.currency?.toLowerCase();
  if (!currency) return false;
  if (currency !== "usd") {
    const usd = whopAmountToCents(p.usd_total);
    return usd !== null && Math.abs(usd - cents) <= 1;
  }
  const total = whopAmountToCents(p.total);
  const amount = p.subtotal ?? p.total ?? p.usd_total;
  if (amount && typeof amount === "object" && amount.currency && amount.currency.toLowerCase() !== currency) return false;
  return whopAmountToCents(amount) === cents && (total === null || total >= cents) &&
    !p.line_items?.some(item => (whopAmountToCents(item.discount_amount) ?? 0) > 0);
}

export function isWhopPaymentPaid(p: WhopPayment | null | undefined) {
  if (!p) return false;
  return p.status === "paid" && (!p.substatus || p.substatus === "succeeded" || isWhopPaymentRefunded(p));
}

export function isWhopPaymentFailed(p: WhopPayment | null | undefined) {
  if (!p) return false;
  return (
    p.status === "void" ||
    p.status === "uncollectible" ||
    p.status === "failed" ||
    p.status === "cancelled" ||
    p.status === "canceled" ||
    p.substatus === "failed" ||
    p.substatus === "cancelled" ||
    p.substatus === "canceled"
  );
}

export function isWhopPaymentRefunded(p: WhopPayment | null | undefined) {
  if (!p) return false;
  if (p.auto_refunded || ["refunded", "auto_refunded", "partially_refunded"].includes(p.substatus ?? "")) return true;
  const refunded = whopAmountToCents(p.refunded_amount);
  return refunded !== null && refunded > 0;
}

export async function refundWhopPayment(owner: string, paymentId: string) {
  const result = await whopFetch<WhopPayment & { refund_id?: string }>(
    owner,
    "/payments/" + encodeURIComponent(paymentId) + "/refund",
    { method: "POST", headers: { "Idempotency-Key": "refund-" + paymentId }, body: JSON.stringify({}) },
  );
  requireThat(result.id === paymentId && !isWhopPaymentFailed(result), "Whop refund failed", 502);
  return result;
}

export function whopFullyRefunded(p: WhopPayment) {
  const total = whopAmountToCents(p.total);
  return !!p.auto_refunded || p.substatus === "refunded" || p.substatus === "auto_refunded" || (total !== null && total > 0 &&
    (whopAmountToCents(p.refunded_amount) ?? 0) >= total);
}

function constantTimeEquals(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

// Whop follows Standard Webhooks headers (webhook-id, webhook-timestamp, webhook-signature).
// Note: Whop ws_... secrets are signed with raw UTF-8 bytes rather than base64-decoded bytes.
export function verifyWhopWebhookSignature(
  rawBody: string,
  headers: Headers,
  secret: string,
  toleranceSeconds = 300,
): boolean {
  const webhookId = headers.get("webhook-id");
  const webhookTimestamp = headers.get("webhook-timestamp");
  const webhookSignature = headers.get("webhook-signature");
  if (!webhookId || !webhookTimestamp || !webhookSignature || !secret) {
    return false;
  }
  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - ts) > toleranceSeconds) return false;

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const candidateSecrets: (Buffer | string)[] = [secret];
  if (secret.startsWith("whsec_")) {
    try {
      candidateSecrets.push(Buffer.from(secret.slice(6), "base64"));
    } catch {
      // Keep raw secret only.
    }
  }
  const providedSigs = webhookSignature
    .split(" ")
    .map((entry) => entry.trim())
    .filter((entry) => entry.startsWith("v1,"))
    .map((entry) => entry.slice(3));
  if (!providedSigs.length) return false;

  for (const key of candidateSecrets) {
    const expected = createHmac("sha256", key)
      .update(signedContent, "utf8")
      .digest("base64");
    for (const provided of providedSigs) {
      if (constantTimeEquals(expected, provided)) return true;
    }
  }
  return false;
}
