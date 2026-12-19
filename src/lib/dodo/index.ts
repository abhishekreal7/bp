import DodoPayments from "dodopayments";
import { z } from "zod";
import { requireThat, Problem } from "../db";
import { showcaseOwner } from "../showcase-owner";
const credentials = z.object({
  apiKey: z.string().min(1),
  webhookKey: z.string().min(1),
  mode: z.enum(["test_mode", "live_mode"]),
  productId: z.string().min(1),
  spotlightProductId: z.string().optional(),
});
// Only the configured owner can use the default merchant account. Never
// substitute platform credentials when another publisher is unconfigured.
export function merchant(owner = showcaseOwner()) {
  if (!owner || !process.env.APP_URL) return;
  const primary = owner === showcaseOwner();
  let raw: unknown;
  if (primary)
    raw = {
      apiKey: process.env.DODO_PAYMENTS_API_KEY,
      webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_KEY,
      mode: process.env.DODO_PAYMENTS_ENVIRONMENT,
      productId:
        process.env.DODO_AUCTION_PRODUCT_ID ||
        process.env.DODO_SPOTLIGHT_PRODUCT_ID,
      spotlightProductId: process.env.DODO_SPOTLIGHT_PRODUCT_ID,
    };
  else {
    const map = JSON.parse(process.env.DODO_PUBLISHERS_JSON || "{}");
    if (!Object.hasOwn(map, owner)) return;
    raw = map[owner];
  }
  const result = credentials.safeParse(raw);
  if (result.success) return result.data;
}
export function dodoReady() {
  const config = merchant();
  return !!config?.spotlightProductId && !spotlightCheckoutPaused(config.mode);
}
export function spotlightCheckoutPaused(mode: string) {
  return mode === "live_mode" && process.env.DODO_LIVE_BIDS_PAUSED === "1";
}
const clients = new Map<string, { config: string; client: DodoPayments }>();
export function dodo(owner = showcaseOwner()) {
  const m = merchant(owner);
  requireThat(
    owner && m,
    "Dodo Payments is not configured for this publisher",
    503,
  );
  const config = JSON.stringify(m),
    cached = clients.get(owner);
  if (cached?.config === config) return cached.client;
  const client = new DodoPayments({
    bearerToken: m.apiKey,
    webhookKey: m.webhookKey,
    environment: m.mode,
    maxRetries: 1,
    timeout: 10000,
  });
  clients.set(owner, { client, config });
  return client;
}
export async function checkProduct(
  owner: string,
  reserve?: number,
  productId?: string,
) {
  const m = merchant(owner);
  requireThat(
    m,
    "Configure Dodo Payments in Settings before creating a paid slot",
    409,
  );
  const product = await dodo(owner)
    .products.retrieve(productId ?? m.productId)
    .catch(() => {
      throw new Problem(
        "Could not verify your Dodo product. Check your API key, product ID and mode.",
        502,
      );
    });
  const price = product.price;
  requireThat(
    !product.is_recurring &&
      price.type === "one_time_price" &&
      price.currency === "USD" &&
      price.pay_what_you_want &&
      !price.discount_bps &&
      !price.purchasing_power_parity,
    "Choose a one-time USD Pay What You Want product without discounts or regional pricing",
    409,
  );
  requireThat(
    reserve === undefined || reserve >= price.price,
    "The reserve must meet your Dodo product minimum of $" +
      (price.price / 100).toFixed(2),
    409,
  );
  return price.price;
}
export function refundDodo(owner: string, id: string) {
  return dodo(owner).refunds.create(
    { payment_id: id, reason: "Bidapest placement refund" },
    { headers: { "Idempotency-Key": "slotbid-refund-" + id } },
  );
}
