"use client";
import { TagPicker } from "./tag-picker";
import { BannerPicker } from "./banner-picker";
import { useState, useEffect, useRef } from "react";
import {
  type Auction,
  type Config,
  listingMinimumCents,
  minimum,
  money,
  kinds,
  themes,
  names,
  bidInput,
  creative,
} from "@/lib/shared";
import {
  Button,
  Modal,
  Tick,
  Tile,
  remaining,
  useLive,
  request,
  CopyText,
} from "./ui";
import { Avatar } from "./avatar";
import {
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Crown,
  ArrowRight,
  Check,
} from "lucide-react";
export function PublicWidget({ initial }: { initial: Auction }) {
  const [a, set] = useState(initial);
  const refresh = async (view = false) => {
    const r = await request("/api/slot/" + a.slot_id + (view ? "?view" : ""));
    set(r.auction);
    return r.now as number;
  };
  const { now } = useLive(() => refresh(), a.slot_id);
  useEffect(() => {
    void refresh(true);
  }, []);
  return <Widget a={a} now={now} refresh={() => refresh()} />;
}
export function Embed({ a }: { a: Auction }) {
  const src = location.origin + "/slot/" + a.slot_id;
  return (
    <div className="stack">
      <p>Paste this script where the placement should appear.</p>
      <CopyText
        value={
          '<script async src="' +
          location.origin +
          '/embed.js" data-slot-id="' +
          a.slot_id +
          '"></script>'
        }
      />
      <p>Iframe fallback</p>
      <CopyText
        value={
          '<iframe title="Placement" src="' +
          src +
          '" width="100%" height="520" style="border:0"></iframe>'
        }
      />
      <a className="link" href={src} target="_blank">
        Open widget <ArrowUpRight />
      </a>
    </div>
  );
}
export function Builder({ save }: { save: (c: Config) => Promise<void> }) {
  const [c, set] = useState<Config>({
    name: names[0],
    kind: kinds[0],
    theme: themes[0],
    radius: 14,
    accent: "#496fff",
    domains: [],
    increment: 2500,
    reserve: 50000,
    buy_now: 150000,
    duration: 24,
    soft_close: 120,
  });
  const [time, clock] = useState(Date.now()),
    [busy, wait] = useState(false),
    [domains, allow] = useState("");
  useEffect(() => {
    const t = setInterval(() => clock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const update = (patch: Partial<Config>) => set({ ...c, ...patch });
  const [start] = useState(Date.now);
  const num = (
    k: "increment" | "reserve" | "buy_now" | "duration" | "soft_close",
    label: string,
    scale = 100,
  ) => (
    <label>
      {label}
      <input
        type="number"
        required={k !== "buy_now"}
        min={k === "soft_close" ? 0 : scale === 100 ? 0.5 : 0.05}
        step={k === "soft_close" ? 1 : 0.01}
        defaultValue={(c[k] || 0) / scale}
        onChange={(e) =>
          update({
            [k]: e.target.value
              ? Math.round(+e.target.value * scale * 100) / 100
              : null,
          })
        }
      />
    </label>
  );
  return (
    <form
      className="builder"
      onSubmit={async (e) => {
        e.preventDefault();
        wait(true);
        await save({
          ...c,
          domains: domains
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        });
        wait(false);
      }}
    >
      <div className="fields">
        <label className="full">
          Placement name
          <input
            required
            value={c.name}
            onChange={(e) => update({ name: e.target.value })}
          />
        </label>
        <label>
          Type
          <select
            value={c.kind}
            onChange={(e) =>
              update({
                kind: e.target.value as Config["kind"],
                name: names[e.target.selectedIndex],
              })
            }
          >
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        {num("duration", "Duration (hours)", 1)}
        {num("reserve", "Reserve ($)")}
        {num("increment", "Min. increment ($)")}
        {num("buy_now", "Buy now ($)")}
        {num("soft_close", "Soft close (seconds)", 1)}
        <label className="full">
          Allowed domains
          <input
            placeholder="example.com, site.com · blank for any"
            value={domains}
            onChange={(e) => allow(e.target.value)}
          />
        </label>
        <label className="full">
          Theme
          <select
            value={c.theme}
            onChange={(e) =>
              update({
                theme: e.target.value as Config["theme"],
                accent: ["#496fff", "#7054eb", "#222222"][
                  e.target.selectedIndex
                ],
              })
            }
          >
            {themes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Accent
          <input
            type="color"
            value={c.accent}
            onChange={(e) => update({ accent: e.target.value })}
          />
        </label>
        <label>
          Radius · {c.radius}px
          <input
            type="range"
            min="0"
            max="32"
            value={c.radius}
            onChange={(e) => update({ radius: +e.target.value })}
          />
        </label>
      </div>
      <div className="preview stack">
        <small>Live preview</small>
        <Widget
          a={{
            ...c,
            id: "",
            slot_id: "",
            starts_at: "",
            ends_at: new Date(
              start + (c.duration || 0) * 3600000,
            ).toISOString(),
            status: "active",
            version: 0,
            highest_bid_cents: 0,
            bid_count: 0,
            sandbox: true,
            clicks: 0,
            views: 0,
          }}
          now={time}
          refresh={() => {}}
        />
        <Button className="primary" disabled={busy}>
          Create slot
        </Button>
      </div>
    </form>
  );
}
export function Widget({
  a,
  now,
  refresh,
}: {
  a: Auction;
  now: number;
  refresh: () => void;
}) {
  const [checkout, set] = useState<"buy" | "bid" | null>(null);
  const time = remaining(a.ends_at, now),
    active = a.status === "active" && time !== "Ended";
  const color = a.accent;
  const lum = [1, 3, 5].reduce(
    (s, k, i) =>
      s + parseInt(color.slice(k, k + 2), 16) * [0.299, 0.587, 0.114][i],
    0,
  );
  return (
    <article
      className={"widget stack theme" + themes.indexOf(a.theme)}
      style={{ borderRadius: a.radius }}
    >
      <div className="row">
        <Tile kind={a.kind} />
        <h2>{a.name}</h2>
      </div>
      <div className="flex justify-between gap-2">
        <div>
          <small>{a.highest_bid_cents ? "Highest bid" : "Reserve"}</small>
          <strong>
            <Tick value={money(a.highest_bid_cents || a.reserve)} />
          </strong>
        </div>
        <div className="text-right">
          <small>{a.bid_count} bids</small>
          <b className="row">
            {a.ends_at && <Clock3 size={15} />}
            <span suppressHydrationWarning>{!a.ends_at ? null : time}</span>
          </b>
        </div>
      </div>
      {a.leader && (
        <div>
          <Tick
            value={a.leader + (a.status === "settled" ? " won" : " leads")}
          />
        </div>
      )}
      <small className="row">
        <ShieldCheck size={16} />
        {!a.ends_at
          ? "Pinned until outbid"
          : a.soft_close
            ? "Anti-sniping · +" + a.soft_close + "s"
            : "Fixed close"}{" "}
        · +{money(a.increment)} min.
      </small>
      {active ? (
        <div className="row wrap">
          {(!a.buy_now || minimum(a) < a.buy_now) && (
            <Button
              type="button"
              disabled={!a.id}
              className="grow"
              onClick={() => {
                if (a.showcase && !a.ends_at && window.top !== window)
                  window.open("/", "_blank", "noopener");
                else set("bid");
              }}
              style={{
                background: color,
                color: lum > 160 ? "black" : "white",
                borderRadius: a.radius / 2,
              }}
            >
              Place bid
            </Button>
          )}
          {a.buy_now && (
            <Button
              type="button"
              disabled={!a.id}
              onClick={() => {
                if (window.top !== window && !a.sandbox)
                  window.open("/slot/" + a.slot_id, "_blank", "noopener");
                else set("buy");
              }}
              style={{ borderRadius: a.radius / 2 }}
            >
              Buy {money(a.buy_now)}
            </Button>
          )}
        </div>
      ) : a.winner_id ? (
        <Button asChild>
          <a href={"/r/" + a.winner_id} target="_blank" rel="noreferrer sponsored">
            Visit {a.leader} <ArrowUpRight />
          </a>
        </Button>
      ) : (
        <p>
          {a.status === "closing"
            ? "Awaiting winner payment"
            : "Auction closed"}
        </p>
      )}
      {checkout && (
        <Checkout
          a={a}
          buy={checkout === "buy"}
          close={() => set(null)}
          refresh={refresh}
        />
      )}
    </article>
  );
}
export function Checkout({
  prefill,
  startingBid,
  existingBids,
  target,
  previewOnly = false,
  a,
  buy,
  close,
  refresh,
}: {
  a: Auction;
  prefill?: Partial<{
    name: string;
    url: string;
    tagline: string;
    logo: string;
    description: string;
    category: string;
  }>;
  startingBid?: number;
  existingBids?: number[];
  target?: { slug?: string; starterDomain?: string; name: string; minimum: number };
  previewOnly?: boolean;
  buy: boolean;
  close: () => void;
  refresh: () => void;
}) {
  const permanent = a.showcase && a.ends_at === null;
  const minimumBid = target?.minimum ?? (permanent ? listingMinimumCents : minimum(a));
  const [data, set] = useState({
    name: "",
    email: "",
    url: "",
    category: "",
    bannerStyle: "default",
    description: "",
    tagline: "",
    logo: "",
    ...prefill,
    cents: buy ? a.buy_now! : Math.max(minimumBid, startingBid ?? minimumBid),
    id: a.id,
    buy,
  });
  const guest = permanent && !previewOnly;
  const showPreview = previewOnly || (!!target && !guest);
  const leadsAtThisPrice = data.cents > a.highest_bid_cents;
  const estimatedRank =
    permanent && existingBids
      ? existingBids.filter((cents) => cents >= data.cents).length + 1
      : undefined;
  const [ready, setReady] = useState(false);
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const lastFetchedUrl = useRef("");
  const [previewLogo, setPreviewLogo] = useState("");
  useEffect(() => {
    if (!a.showcase || previewOnly) return;
    const raw = data.url.trim();
    if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}/i.test(raw)) return;
    if (lastFetchedUrl.current === raw) return;
    if (data.tagline.trim() && data.name.trim()) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      lastFetchedUrl.current = raw;
      setFetchingMeta(true);
      try {
        const res = await fetch(
          "/api/preview?url=" + encodeURIComponent(raw),
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const meta = (await res.json()) as {
          name?: string;
          tagline?: string;
          description?: string;
        };
        set((current) => ({
          ...current,
          name: current.name.trim() ? current.name : (meta.name || "").slice(0, 60),
          tagline: current.tagline.trim()
            ? current.tagline
            : (meta.tagline || "").slice(0, 80),
          description: current.description.trim()
            ? current.description
            : (meta.description || "").slice(0, 1600),
        }));
      } catch {
        // Silent fallback if a website blocks fetching or times out.
      } finally {
        if (!controller.signal.aborted) setFetchingMeta(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [a.showcase, previewOnly, data.url, data.tagline, data.name]);
  useEffect(() => {
    if (!showPreview) return;
    const id = setTimeout(
      () => setPreviewLogo(/^https:\/\//i.test(data.logo) ? data.logo : ""),
      350,
    );
    return () => clearTimeout(id);
  }, [data.logo, showPreview]);
  const previewSlug =
    data.name
      .normalize("NFKD")
      .toLowerCase()
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "your-product";
  const [step, next] = useState(1),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [token, done] = useState("");
  const submission = () => ({
    ...data,
    targetSlug: target?.slug,
    targetStarterDomain: target?.starterDomain,
    category: data.category.trim() || undefined,
    bannerStyle:
      data.bannerStyle && data.bannerStyle !== "default"
        ? data.bannerStyle
        : undefined,
    description: data.description.trim() || undefined,
    tagline: a.showcase ? data.tagline : undefined,
    logo: a.showcase ? data.logo.trim() || undefined : undefined,
  });
  const key = useRef(""),
    challenge = useRef("");
  const verification = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);
  const submitted = useRef("");
  useEffect(() => {
    if (step !== (guest ? 1 : 2) || a.sandbox || previewOnly) return;
    challenge.current = "";
    let stopped = false;
    const unavailable = () => {
      if (stopped) return;
      challenge.current = "";
      fail("Verification couldn’t load. Please reopen the form and try again.");
    };
    if (!a.turnstileKey) return unavailable();
    const render = () => {
      if (stopped || !verification.current) return;
      try {
        widgetId.current = (window as any).turnstile.render(
          verification.current,
          {
            sitekey: a.turnstileKey,
            callback: (v: string) => (challenge.current = v),
            "expired-callback": () => (challenge.current = ""),
            "error-callback": unavailable,
          },
        );
      } catch {
        unavailable();
      }
    };
    if ((window as any).turnstile) render();
    else {
      const s = document.createElement("script");
      s.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.onload = render;
      s.onerror = unavailable;
      document.body.appendChild(s);
    }
    return () => {
      stopped = true;
      if (widgetId.current !== undefined)
        (window as any).turnstile?.remove(widgetId.current);
      widgetId.current = undefined;
      challenge.current = "";
    };
  }, [step, a.sandbox, a.turnstileKey, previewOnly, guest]);
  async function confirm() {
    fail("");
    wait(true);
    try {
      if (!bidInput.safeParse(submission()).success)
        throw Error("Enter a valid email address.");
      if (previewOnly && !a.sandbox) {
        setReady(true);
        return;
      }
      const send = (phase: string) =>
        request(
          "/api/bids",
          { ...submission(), phase, challenge: challenge.current },
          key.current,
        );
      if (!a.sandbox && !challenge.current)
        throw Error("Complete bot verification");
      const result = await send(a.sandbox ? "commit" : "prepare");
      if (result.refunded)
        throw Error("This payment was returned. Please start a new checkout.");
      if (result.expired || result.busy) {
        key.current = crypto.randomUUID();
        refresh();
        throw Error(
          result.busy
            ? "Another bidder is checking out. Try again shortly."
            : "Checkout expired. Please try again.",
        );
      }
      if (result.url) {
        window.location.assign(result.url);
        return;
      }
      if (!result.token)
        throw Error(
          "Check your email for payment confirmation before retrying.",
        );
      done(result.token);
      next(3);
      refresh();
    } catch (e) {
      fail((e as Error).message);
      if (!a.sandbox) {
        challenge.current = "";
        if (widgetId.current !== undefined)
          (window as any).turnstile?.reset(widgetId.current);
      }
    } finally {
      wait(false);
    }
  }
  return (
    <Modal
      light={showPreview || !!prefill || guest}
      title={
        step === 3
          ? "Confirmation"
          : guest
            ? target
              ? "Outbid " + target.name
              : "Bid to Showcase"
            : (buy ? "Buy now" : a.showcase ? "Bid to Showcase" : "Place bid") +
              " · " +
              step +
              " of 2"
      }
      close={() => {
        if (!busy) close();
      }}
    >
      {showPreview && step < 3 && (
        <div className="claimPreview">
          <div className="progressSteps">
            <i />
            <i className={step === 2 ? "filled" : ""} />
          </div>
          <div className="previewPanel">
            <div className="directoryLine">
              <span className="crown">
                <Crown />{" "}
                {estimatedRank !== undefined
                  ? estimatedRank === 1
                    ? "Claims #1 Spotlight"
                    : `Claims #${estimatedRank}`
                  : target
                    ? "Outbid " + target.name
                    : "Leaderboard listing"}
              </span>
              <small>
                {previewOnly
                  ? "Preview only"
                  : step === 1
                    ? "Live preview"
                    : "Order summary"}
              </small>
            </div>
            <div className="previewItem">
              <div className="avatarFrame">
                <Avatar
                  product={{ name: data.name.trim() || "", logo: previewLogo }}
                />
              </div>
              <div>
                <h3>{data.name.trim() || "Your product"}</h3>
                <p>{data.tagline.trim() || "Your one-line pitch goes here"}</p>
                <small>
                  {data.url.replace(/^https?:\/\//i, "") || "yourwebsite.com"}
                </small>
              </div>
            </div>
            {step === 2 && (
              <div className="included">
                <p>
                  <Check />
                  Leaderboard rank based on your paid bid
                </p>
                <p>
                  <Check />
                  Archive page <code>/p/{previewSlug}</code>
                </p>
                <p>
                  <Check />
                  Website visits with outbound click tracking
                </p>
                <div className="directoryLine">
                  One-time bid <b>{money(data.cents)}</b>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {step === 1 ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const v = guest
              ? bidInput.safeExtend(creative.shape).safeParse(submission())
              : a.showcase
                ? bidInput
                    .omit({ email: true })
                    .extend(creative.shape)
                    .safeParse(submission())
                : bidInput.safeParse(submission());
            if (!v.success) {
              const issue = v.error.issues[0];
              return fail(
                (
                  {
                    url: "Use a public https:// website URL.",
                    logo: "Use a public https:// logo URL.",
                    name: "Enter a product name with 2–60 characters.",
                    tagline: "Enter a one-line tagline of up to 80 characters.",
                    email: "Enter a valid email address.",
                  } as Record<string, string>
                )[String(issue.path[0])] || issue.message,
              );
            }
            fail("");
            if (guest) {
              const fields = JSON.stringify(v.data);
              if (submitted.current !== fields) {
                key.current = crypto.randomUUID();
                submitted.current = fields;
              }
              void confirm();
              return;
            }
            key.current = crypto.randomUUID();
            next(2);
          }}
        >
          {a.showcase ? (
            <>
              {estimatedRank !== undefined && (
                <div
                  role="status"
                  aria-live="polite"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    alignSelf: "flex-start",
                    padding: "6px 12px",
                    borderRadius: 999,
                    fontSize: 13,
                    fontWeight: 650,
                    letterSpacing: "-0.015em",
                    background: estimatedRank === 1 ? "#fff8e1" : "#eff4ff",
                    border:
                      estimatedRank === 1
                        ? "1px solid #f2d37a"
                        : "1px solid #c9d9ff",
                    color: estimatedRank === 1 ? "#7a5400" : "#1f4bd8",
                  }}
                >
                  <Crown size={14} aria-hidden="true" />
                  <span>
                    {estimatedRank === 1
                      ? "Claims #1 Spotlight"
                      : `Claims #${estimatedRank} on leaderboard`}
                  </span>
                </div>
              )}
              <label>
                Product name
                <input
                  autoFocus
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Your product"
                  value={data.name}
                  onChange={(e) => set({ ...data, name: e.target.value })}
                />
              </label>
              <label>
                Website URL
                <input
                  required
                  type="url"
                  placeholder="https://example.com"
                  value={data.url}
                  onChange={(e) => set({ ...data, url: e.target.value })}
                />
              </label>
              <label>
                Tagline{" "}
                <span className="float-right">
                  {fetchingMeta ? "Fetching…" : `${data.tagline.length}/80`}
                </span>
                <input
                  required
                  maxLength={80}
                  placeholder="What does your product do?"
                  value={data.tagline}
                  onChange={(e) => set({ ...data, tagline: e.target.value })}
                />
              </label>
              {guest ? (
                <label>
                  Receipt email
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={data.email}
                    onChange={(e) => set({ ...data, email: e.target.value })}
                  />
                </label>
              ) : (
                <label>
                  Logo URL
                  <input
                    type="url"
                    placeholder="https://example.com/logo.png"
                    value={data.logo}
                    onChange={(e) => set({ ...data, logo: e.target.value })}
                  />
                </label>
              )}
            </>
          ) : (
            (["name", "email", "url"] as const).map((f, i) => (
              <label key={f}>
                {["Advertiser name", "Email address", "Destination URL"][i]}
                <input
                  required
                  type={f === "name" ? "text" : f}
                  value={data[f]}
                  onChange={(e) => set({ ...data, [f]: e.target.value })}
                />
              </label>
            ))
          )}
          <details className="archiveFields">
            <summary>
              Directory details <span>Optional</span>
            </summary>
            {guest && (
              <label>
                Logo URL
                <input
                  type="url"
                  placeholder="https://example.com/logo.png"
                  value={data.logo}
                  onChange={(e) => set({ ...data, logo: e.target.value })}
                />
              </label>
            )}
            <TagPicker value={data.category} onChange={category => set({ ...data, category })} />
            {a.showcase && (
              <BannerPicker
                value={data.bannerStyle}
                onChange={(bannerStyle) => set({ ...data, bannerStyle })}
              />
            )}
            <label>
              Description
              <textarea
                rows={4}
                maxLength={1600}
                placeholder="Who is it for and what does it do?"
                value={data.description}
                onChange={(e) => set({ ...data, description: e.target.value })}
              />
            </label>
          </details>
          <label>
            Bid amount ($) · minimum {money(minimumBid)}
            <input
              type="number"
              step=".01"
              min={minimumBid / 100}
              disabled={buy}
              required
              defaultValue={data.cents / 100}
              onChange={(e) =>
                set({ ...data, cents: Math.round(+e.target.value * 100) })
              }
            />
          </label>
          {guest ? (
            <>
              {!a.sandbox && <div ref={verification} />}
              <small>
                {a.sandbox
                  ? "Sandbox bid. No payment or email is sent. "
                  : "Includes the next Monday founder digest. We’ll email a private link after payment. Applicable tax is shown at checkout. "}
                By continuing, you agree to the{" "}
                <a
                  className="underline"
                  href="/terms"
                  target="_blank"
                  rel="noopener"
                >
                  listing terms
                </a>
                .
              </small>
              <Button className="primary" disabled={busy}>
                {busy
                  ? "Confirming…"
                  : a.sandbox
                    ? `Confirm ${money(data.cents)} bid`
                    : `Pay ${money(data.cents)}`}
              </Button>
            </>
          ) : (
            <Button className="primary">Review {money(data.cents)}</Button>
          )}
        </form>
      ) : step === 2 ? (
        <div className="stack">
          {!previewOnly && (
            <>
              <h2>
                {money(data.cents)} · {a.name}
              </h2>
              <p>{data.name}</p>
            </>
          )}
          {a.showcase ? (
            <label>
              Email address
              <input
                type="email"
                required
                autoComplete="email"
                disabled={busy}
                onChange={(e) => {
                  setReady(false);
                  fail("");
                  set({ ...data, email: e.target.value });
                  key.current = crypto.randomUUID();
                }}
                value={data.email}
                placeholder="you@example.com"
              />
            </label>
          ) : (
            <p>{data.email}</p>
          )}
          {!previewOnly && (
            <>
              <p>{data.url}</p>
              <p>
                Paid, approved placements stay in the public{" "}
                <a
                  className="underline"
                  href="/directory"
                  target="_blank"
                  rel="noopener"
                >
                  product directory
                </a>{" "}
                after they’re outbid.
              </p>
              {a.sandbox ? (
                <p>
                  Sandbox auction. No card or payment required. Use fictional
                  contact details.
                </p>
              ) : (
                <>
                  {permanent ? (
                    <p>
                      You will be charged {money(data.cents)} plus any
                      applicable tax at checkout via Whop. Checkout is reserved
                      for three minutes. Your rank is based on your confirmed
                      bid.{" "}
                      {target && !leadsAtThisPrice
                        ? "This amount leaves the current #1 in place. "
                        : "If you take #1, you hold it until outbid. "}
                      There is no refund when someone outbids you.
                    </p>
                  ) : (
                    <p>
                      {buy
                        ? "Pay " +
                          money(data.cents) +
                          " plus applicable tax at checkout. Your purchase is confirmed after payment."
                        : "No charge today. If you lead at close, we’ll email a checkout link. You’ll have 30 minutes to pay before the next bidder gets the offer."}
                    </p>
                  )}
                  <div ref={verification} />
                </>
              )}
            </>
          )}
          {previewOnly && (
            <p role="status" className="previewNote">
              {ready
                ? "Checkout preview ready. No payment was taken and no bid was submitted."
                : "Preview only · No payment will be taken."}
            </p>
          )}
          <div className="row">
            <Button
              disabled={busy}
              onClick={() => {
                fail("");
                setReady(false);
                next(1);
              }}
            >
              Back
            </Button>
            <Button
              disabled={busy}
              className="primary grow"
              onClick={() => {
                if (!previewOnly) return confirm();
                if (!bidInput.safeParse(submission()).success)
                  return fail("Enter a valid email address.");
                fail("");
                setReady(true);
              }}
            >
              {busy ? (
                "Confirming…"
              ) : previewOnly ? (
                <>
                  Continue to Checkout <ArrowRight size={16} />
                </>
              ) : (permanent || buy) && !a.sandbox ? (
                "Continue to Checkout"
              ) : buy ? (
                "Confirm purchase"
              ) : (
                "Confirm bid"
              )}
            </Button>
          </div>
          {previewOnly && a.sandbox && (
            <Button disabled={busy} onClick={confirm}>
              Confirm bid in sandbox
            </Button>
          )}
        </div>
      ) : (
        <div className="stack">
          <CheckCircle2 />
          <h2>
            {money(data.cents)} {buy ? "purchase confirmed" : "bid accepted"}
          </h2>
          <p>
            {a.sandbox
              ? "Sandbox · No charges"
              : permanent || buy
                ? "Payment confirmed"
                : "Bid recorded · No payment due yet"}
            {permanent
              ? target
                ? " · View your rank on the leaderboard."
                : " · Pinned until outbid."
              : " · Placement subject to review."}
          </p>
          <Button asChild>
            <a href={"/receipt/" + token} target="_blank">
              View receipt
            </a>
          </Button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
