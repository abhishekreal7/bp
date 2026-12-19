import { createHash, randomBytes } from "node:crypto";
import { Resend } from "resend";
import { db, local, requireThat, sandboxId, type Tx } from "./db";
import { absolute } from "./archive";

const secret = () => randomBytes(32).toString("base64url");
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const valid = (value: string) => /^[\w-]{43}$/.test(value);
const emailReady = () =>
  Boolean(
    process.env.RESEND_API_KEY && process.env.MAIL_FROM && process.env.APP_URL,
  );

async function newsletterOrg(t: Tx) {
  const [row] = await t`select id from organizations where
    ${local ? t`id=${sandboxId}` : t`external_id=${process.env.SHOWCASE_ORG_ID ?? ""} and not sandbox`}`;
  requireThat(row, "Newsletter workspace unavailable", 503);
  return row.id;
}

export async function subscribeNewsletter(email: string) {
  requireThat(
    local || emailReady(),
    "Newsletter signup is temporarily unavailable",
    503,
  );
  await db.begin(async (t) => {
    const org = await newsletterOrg(t);
    const token = secret();
    const [subscriber] =
      await t`insert into newsletter_subscribers(email, confirmation_hash, confirmation_until, unsubscribe_token)
      values(${email},${digest(token)},now()+interval '24 hours',${secret()})
      on conflict (email) do update set confirmation_hash=excluded.confirmation_hash,confirmation_until=excluded.confirmation_until
      where (newsletter_subscribers.confirmed_at is null or newsletter_subscribers.unsubscribed_at is not null)
        and (newsletter_subscribers.confirmation_until is null or newsletter_subscribers.confirmation_until < now()+interval '23 hours 45 minutes')
      returning id`;
    if (subscriber && emailReady()) {
      await t`insert into outbox(org_id,kind,payload) values(${org},'newsletter.confirm',${t.json({ subscriber: subscriber.id, token })})`;
    }
  });
}

export async function confirmNewsletter(token: string) {
  if (!valid(token)) return false;
  const [row] = await db`update newsletter_subscribers
    set confirmed_at=now(),unsubscribed_at=null,confirmation_hash=null,confirmation_until=null
    where confirmation_hash=${digest(token)} and confirmation_until>now() returning id`;
  return !!row;
}

export async function unsubscribeNewsletter(token: string) {
  if (!valid(token)) return false;
  const [row] = await db`update newsletter_subscribers
    set unsubscribed_at=coalesce(unsubscribed_at,now()),confirmation_hash=null,confirmation_until=null
    where unsubscribe_token=${token} returning id`;
  return !!row;
}

type NewsletterJob = {
  subscriber: string;
  token?: string;
  subject?: string;
  text?: string;
};

export async function deliverNewsletter(
  t: Tx,
  id: string,
  kind: string,
  data: NewsletterJob,
) {
  const [subscriber] =
    await t`select * from newsletter_subscribers where id=${data.subscriber}`;
  if (!subscriber) return;
  const confirm = kind === "newsletter.confirm";
  if (confirm) {
    if (
      !data.token ||
      subscriber.confirmation_hash !== digest(data.token) ||
      +subscriber.confirmation_until <= Date.now()
    )
      return;
  } else if (!subscriber.confirmed_at || subscriber.unsubscribed_at) return;

  requireThat(emailReady(), "Newsletter email configuration missing", 503);
  const unsubscribe = absolute(
    "/newsletter?unsubscribe=" + subscriber.unsubscribe_token,
  );
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send(
    {
      from: process.env.MAIL_FROM!,
      to: subscriber.email,
      subject: confirm
        ? "Confirm your Bidapest newsletter subscription"
        : data.subject!,
      text: confirm
        ? "Confirm that you want the Bidapest Monday digest: " +
          absolute("/newsletter?confirm=" + data.token)
        : data.text +
          "\n\nBrowse past issues: " +
          absolute("/digest") +
          "\n\nUnsubscribe: " +
          unsubscribe,
      ...(confirm
        ? {}
        : {
            headers: {
              "List-Unsubscribe":
                "<" +
                absolute(
                  "/api/newsletter/unsubscribe?token=" +
                    subscriber.unsubscribe_token,
                ) +
                ">",
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          }),
    },
    { idempotencyKey: id },
  );
  if (error) throw Error(error.name);
}

export async function queueMondayDigest(scheduledAt: Date) {
  if (!emailReady() || local) return 0;
  // Use the scheduled week so retries cannot create a second issue.
  const monday = new Date(scheduledAt);
  monday.setUTCHours(9, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return db.begin((t) => prepareDigest(t, monday));
}

export async function prepareDigest(t: Tx, monday: Date) {
  const [issue] =
    await t`insert into newsletter_issues(monday) values(${monday})
      on conflict do nothing returning monday`;
  if (!issue) return 0;
  const subscribers =
    await t`select id from newsletter_subscribers where confirmed_at is not null and unsubscribed_at is null`;
  if (!subscribers.length) return 0;
  const candidates = await t<
    {
      id: string;
      slug: string;
      name: string;
      tagline: string | null;
      top: boolean;
    }[]
  >`
      select b.id,b.product_slug slug,b.name,b.tagline,
        s.showcase and a.ends_at is null and (b.winner or b.held_ms>0) as top
      from listing_publications l join bids b on b.id=l.bid_id
      join auctions a on a.id=b.auction_id join slots s on s.id=a.slot_id
      join payments p on p.bid_id=b.id
      where l.digested_at is null and l.published_at <= ${monday}
        and b.review='approved' and p.state='succeeded'
        and ((s.showcase and a.ends_at is null) or (b.winner and a.status='settled'))
      order by l.published_at desc,b.id`;
  if (!candidates.length) return 0;
  const products = new Map<string, (typeof candidates)[number]>();
  for (const item of candidates) {
    const existing = products.get(item.slug);
    if (!existing) products.set(item.slug, item);
    else if (item.top) existing.top = true;
  }
  const format = (items: (typeof candidates)[number][]) =>
    items
      .map(
        (p) =>
          p.name +
          (p.tagline ? " — " + p.tagline : "") +
          "\n" +
          absolute("/p/" + p.slug),
      )
      .join("\n\n");
  const top = [...products.values()].filter((p) => p.top);
  const other = [...products.values()].filter((p) => !p.top);
  const subject = top.length
    ? "Bidapest Monday Digest · New #1s"
    : "Bidapest Monday Digest · New listings";
  const text = [
    top.length ? "New #1s\n\n" + format(top) : "",
    other.length ? "More paid listings\n\n" + format(other) : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  const entries = [...top, ...other].map(({ slug, name, tagline, top }) => ({
    slug,
    name,
    tagline,
    top,
  }));
  await t`update newsletter_issues set subject=${subject},entries=${t.json(entries)} where monday=${monday}`;
  const org = await newsletterOrg(t);
  await t`insert into outbox(org_id,kind,payload)
      select ${org},'newsletter.digest',jsonb_build_object('subscriber',id,'subject',${subject}::text,'text',${text}::text)
      from newsletter_subscribers where id in ${t(subscribers.map((s) => s.id))}`;
  await t`update listing_publications set digested_at=${monday} where bid_id in ${t(candidates.map((p) => p.id))}`;
  return subscribers.length;
}

export function archivedDigests() {
  return db<
    {
      monday: Date;
      subject: string;
      entries: {
        slug: string;
        name: string;
        tagline: string | null;
        top: boolean;
      }[];
    }[]
  >`select monday,subject,entries from newsletter_issues where subject is not null and entries is not null
    order by monday desc limit 24`;
}
