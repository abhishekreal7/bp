# Bidapest

Anyone can list a product on the [leaderboard](http://localhost:3000/) for $1 USD, regardless of the current top bid. A targeted outbid starts $1 above the selected listing. Higher amounts rank first, with older listings winning ties. There is no daily reset, guaranteed display time or automatic refund when a higher bid arrives.

[Publisher Studio](http://localhost:3000/dashboard) manages slots, embed code, bids, refunds, domain rules, API keys, signed webhooks and analytics. [The sandbox](http://localhost:3000/sandbox) contains the four timed examples.

## Local run

Use Node 22, npm and a non-root account. On Windows run npm.cmd if PowerShell blocks npm.ps1.

```sh
npm ci
npm run dev
```

Without DATABASE_URL the local bootstrap starts PostgreSQL on 127.0.0.1:55439, applies Drizzle migrations and seeds only the sandbox organization. In this mode dashboard access is open and all payments are disabled. Keep this server private. Never expose the local database or sandbox admin to the Internet. Stop the local cluster with `npm run local -- --stop`. The sandbox board is separate from the seeded brands.

```sh
npm test
npm run typecheck
npm run build
npm start
```

Run `npm run smoke` against a running local app on port 3000. The script verifies the permanent board and dashboard, creates a temporary timed placement, checks domain policy, embed, moderation, replay, receipt and click routes, refunds the sandbox purchase and removes its test records. Vitest uses local PostgreSQL, simulated provider responses with actual signature verification, and jsdom for hydration, live fallback and checkout. No test calls a production payment account.

## Cloudflare Workers deployment

In Workers Builds, select the repository root, name the Worker `bidapest`, use `npm run build:cloudflare` as the build command, and use `npm run deploy:cloudflare` as the deploy command. Use Node 22 and disable preview builds for the first deployment.

In the Worker's **Variables and Secrets**, set `DATABASE_URL` to the existing Supabase session pooler URL with TLS enabled and `APP_URL` to the Worker's HTTPS `workers.dev` origin. Preserve `SHOWCASE_ORG_ID` if the existing board uses it. The build does not run database migrations. Run `npm run db:migrate` separately if the target database has unapplied migrations.

For checkout, configure the runtime secrets below. Set `NEXT_PUBLIC_TURNSTILE_KEY` in both Workers Builds and Worker runtime variables. Register the `workers.dev` hostname in Turnstile and use it for the Dodo test webhook. Check the board and checkout on that hostname before connecting the production domain.

## Dodo Payments test checkout

The homepage collects guest bids in one form and then opens hosted Dodo Checkout. The Examples tab previews checkout, and the local Live board accepts sandbox bids without charging. After a confirmed live payment, Resend emails a single-use listing link. Apply the database migrations and configure `RESEND_API_KEY`, `MAIL_FROM`, and the Inngest worker for email delivery and retries.

1. Copy `.env.example` to `.env`. Use separate credentials and databases for development, test and production. Set `DATABASE_URL` to a PostgreSQL connection string and `APP_URL` to the public HTTPS origin without a trailing slash. Keep `SHOWCASE_ORG_ID` unchanged if an existing deployment uses it. For a new deployment, the app uses its built-in publisher key.
2. Run `npm run db:migrate` and start the app. The first public request creates the workspace and permanent slot under a database lock. Clerk is optional for the public leaderboard and guest checkout. To enable private access to `/dashboard`, add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` and set `SHOWCASE_ADMIN_ORG_ID` to the Clerk organization ID for your admins. An existing `org_…` value in `SHOWCASE_ORG_ID` still works as the default admin organization. The `db:seed` command is for demo environments only.
3. Set DODO_PAYMENTS_ENVIRONMENT to `test_mode`. Create a one-time USD [Pay What You Want product](https://docs.dodopayments.com/features/pay-what-you-want) with a $1 minimum and set DODO_SPOTLIGHT_PRODUCT_ID to its ID. Set DODO_AUCTION_PRODUCT_ID to a separate one-time USD Pay What You Want product for timed slots. Its minimum must be at or below the lowest reserve you offer. If you omit it, the same publisher’s Spotlight product applies. Disable adaptive currency conversion, discounts and regional pricing. Set DODO_PAYMENTS_API_KEY to the test API key. The server sets the product amount in cents using [Checkout Sessions](https://docs.dodopayments.com/api-reference/checkout-sessions/create). The bidder may see applicable tax in checkout.
4. In the Dodo test dashboard create a [webhook endpoint](https://docs.dodopayments.com/developer-resources/webhooks) at `https://YOUR-HOST/api/dodo` for `payment.succeeded`, `payment.failed`, `payment.cancelled`, `refund.succeeded` and `refund.failed`. Subscribe to dispute events for audit history. Put its signing key in DODO_PAYMENTS_WEBHOOK_KEY. For local provider testing use an HTTPS tunnel to a configured test instance. Register the host with Turnstile. Preserve the raw request body and the webhook-id, webhook-timestamp and webhook-signature headers.
5. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Set NEXT_PUBLIC_TURNSTILE_KEY and TURNSTILE_SECRET for the app hostname. Ensure the ingress overwrites the real client IP header. Restart the server after changing credentials and rebuild when changing NEXT_PUBLIC values.
6. Connect Inngest at `/api/inngest` using INNGEST_EVENT_KEY and INNGEST_SIGNING_KEY for checkout recovery, outbound events, emails and scheduled auction work. Set RESEND_API_KEY and MAIL_FROM with a verified sender for transactional mail. SENTRY_DSN, NEXT_PUBLIC_POSTHOG_KEY and NEXT_PUBLIC_POSTHOG_HOST are optional.
7. Visit `/` in test mode. Submit a $3 bid with a public HTTPS link, then list a different product for $1. Confirm both receipts and check that the $3 product ranks higher. Confirm the general submission still starts at $1 and the $3 row offers a $4 outbid. Redeliver the event to confirm the ledger has one capture per payment. Test a full refund and verify the rankings update after the Dodo refund succeeds.
8. Before enabling `live_mode`, confirm your own Spotlight product is approved under [Dodo's merchant policy](https://docs.dodopayments.com/miscellaneous/merchant-acceptance). Use the live product ID, API key, webhook endpoint and signing key with a clean production database. Each publisher sells their own placements under their own approved merchant account. Bidapest does not pool proceeds or forward funds.

## Payment and concurrency behavior

The spotlight uses a null deadline. A partial unique index allows one open checkout and one winner per auction. The auction row is locked during price checks, reservation, confirmed fulfillment and refunds. Public claims undergo server-side URL, domain, email and creative validation. They publish automatically on successful payment. Admins can refund a placement and block domains. Review submitted links and logos with care.

An abandoned checkout reserves the position for three minutes. The Inngest job or the next claimant checks the provider before releasing a stale reservation. A processing payment retains its reservation. A payment confirmed after a reservation was released triggers a full refund request. The signed webhook and the checkout return both fetch the payment server-side and share the same locked fulfillment path. The app checks product, currency, cart, amount, fingerprint and session ownership. Review refund failures in Dodo. The refund workflow supports full refunds.

## Publisher Studio and timed auctions

Dodo Payments is the only checkout provider. Each workspace sells its own placements. Configure secrets server-side. Studio exposes only the publisher ID, mode, timed product ID and webhook URL. In [Settings](http://localhost:3000/dashboard#settings), click **Verify Dodo product** to check the price type, currency and minimum. The same check runs when a publisher creates a paid slot.

The public workspace uses the default Dodo credentials above. Its key comes from `SHOWCASE_ORG_ID` when set and defaults to `bidapest-showcase`. Additional workspaces use their own accounts via DODO_PUBLISHERS_JSON. Keep this value in a server secret manager. Example for a second publisher in test mode

```dotenv
DODO_PUBLISHERS_JSON='{"org_second":{"apiKey":"REPLACE","webhookKey":"REPLACE","mode":"test_mode","productId":"pdt_REPLACE"}}'
```

Each additional publisher registers the URL shown in their Settings, including the `?publisher=org_second` query string, with the same event types. Use different signing keys for each endpoint. The server checks the signature and merchant ownership before processing a payment. Never rotate a workspace to a different merchant or payment environment while checkouts, refunds or disputes are outstanding. Keep test and production databases separate.

- Bidding on a timed placement records an offer at no charge. The minimum increment and soft close are enforced in a locked PostgreSQL transaction.
- Inngest runs closing and email dispatch every minute. Resend sends the leading bidder a private receipt link with a Dodo checkout button. The offer lasts 30 minutes from creation. An unpaid, failed or cancelled offer passes to the next bidder. A processing payment stays reserved while its outcome is unknown. Configure Inngest and email before enabling timed auctions.
- Buy Now reserves the placement for three minutes and starts immediate Dodo checkout. A pending reservation prevents overlapping bids. A cancelled purchase releases it. A verified purchase closes the auction. The previous bidders owe nothing.
- Payment confirmation is separate from placement approval. In Bids & review, approve the winning creative before its tracked link goes live. Disqualify unpaid bids before the deadline. Use **Refund** for a paid placement. Pending full refunds reconcile through Dodo webhooks and the scheduled reconciliation job.
- To test a short auction, set its duration to 0.05 hours, soft close to 0, and bid from two inboxes. Check that no payment happens before close. Decline the first offer at checkout and pay the second. Confirm the receipt, approval, tracked redirect, and full refund. Test Buy Now on another slot.
- The upgrade migration refuses to proceed if unresolved legacy authorizations or pending releases exist. Resolve those using the previous system before migrating and export any old account references needed for historical support. Historical transactions cannot be transferred to Dodo. The new app only refunds payments it collected through Dodo.

## Product directory and search

Run `npm run db:migrate` before starting the new app. Set APP_URL to the public HTTPS origin so canonical links, Open Graph cards, [robots.txt](http://localhost:3000/robots.txt) and the [sitemap](http://localhost:3000/sitemap.xml) use the right host. No extra archive credentials are needed.

The [directory](http://localhost:3000/directory) includes approved, paid Spotlight placements and approved, paid timed winners. The local sandbox can preview these pages with simulated purchases. Demo seed brands are excluded. Keep the local and Dodo test databases separate from production.

The database assigns a permanent `/p/[slug]` URL by website. It ignores hostname case, fragments and the root trailing slash. Different paths or query strings identify separate products. An unrelated site with the same name receives a short suffix. Repeat placements combine the highest amount paid, first listing date, outbound clicks and time at #1. Refunded placements are excluded. If no qualifying placement remains, the URL is reserved and unpublished. The migration estimates historical time at #1 using successive claim dates. Future dethronements and restorations are recorded as they happen.

Include an optional category and description in the bid form. Paid profiles link directly to the submitted website with `rel="noopener sponsored"` and track outbound clicks with a separate same-origin beacon. Click totals are best effort because browsers can block beacons. Search engines decide whether to index a page or credit a link. [Google's guidance on qualifying paid links](https://developers.google.com/search/docs/crawling-indexing/qualify-outbound-links)

## Developer notes

- App Router handlers live in `src/app/api`. The bidding engine, Dodo adapter, settlement and transactional outbox live in `src/lib`. The embeddable script lives under `packages/embed`.
- Use `npm run db:generate` for schema changes. Inspect generated SQL before running `npm run db:migrate`. The permanent spotlight migration only converts empty showcases. Existing funded timed placements retain their deadlines.
- Copy the script or iframe in Studio. Allowed embed hosts are enforced via CSP frame-ancestors. Use APP_URL for the canonical origin.
- Streaming clients use SSE with HTTP polling fallback. Disable response buffering for `/api/live`. Each connection checks the auction version periodically. Measure database load before scaling traffic.
- Bid mutations require a unique Idempotency-Key. Studio mutations use UUIDs. Read-only API keys use Authorization Bearer on GET /api/studio and expose bidder details. Keep them on a trusted server.
- Webhook consumers verify HMAC-SHA256 over `timestamp.rawBody` using the signing secret as text, the slotbid-timestamp header and the hex slotbid-signature header. Reject old timestamps and deduplicate the JSON event ID.

### Search submissions and the Monday digest

Set `INDEXNOW_KEY` and the public HTTPS `APP_URL`. Bidapest serves the ownership key at `/<key>.txt` and submits the canonical `/p/[slug]` URL when a confirmed live paid listing becomes public. The sitemap reads the same publication rules, so its entries update with publication. A receipt records successful submission, which is separate from search indexing.

Configure `RESEND_API_KEY`, `MAIL_FROM`, and Inngest. The digest runs Mondays at 09:00 UTC and sends to confirmed subscribers. Newly published, approved live paid listings are included once per issue, grouped by product. Apply the latest database migrations and sync the Inngest endpoint after deploying.
