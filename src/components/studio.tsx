"use client";
import { useState, useEffect, type ReactNode } from "react";
import {
  LayoutDashboard,
  Gavel,
  ChartNoAxesCombined,
  Code2,
  FlaskConical,
  ChevronDown,
  ChevronsUpDown,
  Sun,
  Moon,
  Bell,
  PanelLeft,
  ChevronRight,
  CalendarDays,
  Plus,
  ArrowRight,
  Clock3,
  Ellipsis,
  Orbit,
  Webhook,
  Layers,
  ExternalLink,
  Check,
  X,
  Settings,
  ArrowUpRight,
  CodeXml,
} from "lucide-react";
import { type StudioData, type Auction, money, type Bid } from "@/lib/shared";
import {
  Button,
  Modal,
  Tile,
  Brand,
  Logo,
  Tick,
  remaining,
  request,
  useLive,
  ago,
  CopyText,
} from "./ui";
import { Metrics, Chart, Feed } from "./charts";
import { Builder, Widget, Embed } from "./widget";
const routes = [
  "Overview",
  "Auctions",
  "Bids & review",
  "Analytics",
  "Embed & API",
  "Webhooks",
  "Live sandbox",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Layers,
  Gavel,
  ChartNoAxesCombined,
  CodeXml,
  Webhook,
  FlaskConical,
  Settings,
];
const slug = (i: number) =>
  routes[i].toLowerCase().replace(/ & /g, "-").replace(" ", "-");
export default function Studio({
  initial,
  children,
}: {
  initial: StudioData;
  children?: ReactNode;
}) {
  const [d, set] = useState(initial),
    [page, route] = useState(0),
    [days, range] = useState(30),
    [theme, mode] = useState("dark"),
    [collapsed, collapse] = useState(false),
    [mobile, menu] = useState(false);
  const [checked, check] = useState("");
  const [modal, show] = useState(""),
    [slot, choose] = useState(""),
    [id, pick] = useState(""),
    [filter, filterBy] = useState("All bids"),
    [search, query] = useState(""),
    [error, fail] = useState(""),
    [secret, reveal] = useState(""),
    [status, byStatus] = useState("Active");
  const refresh = async () => {
    try {
      const data = await request("/api/studio");
      set(data);
      return data.now as number;
    } catch (e) {
      fail((e as Error).message);
    }
  };
  const { now, online } = useLive(refresh, undefined, initial.now);
  const active = d.auctions.filter((a) => a.status === "active");
  const pending = d.bids.filter((b) => b.review === "pending");
  const selected =
    d.auctions.find((a) => a.slot_id === slot) ||
    active.find((a) => a.showcase && !a.ends_at) ||
    active[0] ||
    d.auctions[0];
  const bid = d.bids.find((b) => b.id === id);
  const close = () => {
    show("");
    fail("");
  };
  async function mutate(op: string, body: Record<string, unknown> = {}) {
    fail("");
    try {
      const r = await request("/api/studio", { op, ...body });
      if (op === "verifyDodo")
        check("Dodo product verified · Minimum " + money(r.minimum));
      if (r.url) {
        location.assign(r.url);
        return;
      }
      await refresh();
      close();
      if (r.secret) {
        reveal(r.secret);
        show("secret");
      }
      if (op === "create") {
        choose(r.target);
        show("embed");
      }
    } catch (e) {
      fail((e as Error).message);
    }
  }
  const go = (i: number) => {
    location.hash = slug(i);
    route(i);
    close();
    menu(false);
    query("");
    filterBy("All bids");
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const sync = () => {
      route(
        Math.max(
          0,
          routes.findIndex((_, i) => slug(i) === location.hash.slice(1)),
        ),
      );
      menu(false);
    };
    sync();
    mode(document.documentElement.dataset.mode || "dark");
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const openBid = (id: string) => {
    pick(id);
    show("bid");
  };
  const open = (a: Auction, m = "auction") => {
    choose(a.slot_id);
    show(m);
  };
  const nav = (i: number) => {
    const Icon = icons[i];
    return (
      <button
        className={"nav " + (page === i ? "chosen" : "")}
        key={i}
        onClick={() => go(i)}
      >
        <Icon />
        {routes[i]}
        {i === 2 && pending.length > 0 && (
          <span className="badge">{pending.length}</span>
        )}
        {i === 6 && <ArrowUpRight className="ml-auto" />}
      </button>
    );
  };
  const date = (
    <label className="select">
      <CalendarDays />
      <select
        aria-label="Reporting period"
        value={days}
        onChange={(e) => range(+e.target.value)}
      >
        {[7, 14, 30, 90].map((n) => (
          <option key={n} value={n}>
            Last {n} days
          </option>
        ))}
      </select>
      <ChevronDown />
    </label>
  );
  function list(rows: Bid[]) {
    return (
      <div className="stream">
        {rows.map((b) => (
          <button className="feedrow" key={b.id} onClick={() => openBid(b.id)}>
            <Brand name={b.name} />
            <div className="grow min-w-0">
              <b>{b.name}</b>
              <small>
                {b.slot} · {ago(b.created_at, now)}
              </small>
            </div>
            <span className={"state " + b.review}>
              {b.winner ? "Winner" : b.review}
            </span>
            <b>{money(b.cents)}</b>
            <ChevronRight />
          </button>
        ))}
        {!rows.length && <p>No matching bids.</p>}
      </div>
    );
  }
  const table = (rows: Auction[]) => (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {[
              "Placement slot",
              "Status",
              "Highest bid",
              "Bids",
              "Term",
              "",
            ].map((v) => (
              <th key={v}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a.id} onClick={() => open(a)}>
              <td>
                <button className="flex items-center gap-3">
                  <Tile kind={a.kind} />
                  {a.name}
                </button>
              </td>
              <td>
                <span className={"state " + a.status}>
                  <i />
                  {a.status === "active" ? "Live" : a.status}
                </span>
              </td>
              <td>
                <Tick value={money(a.highest_bid_cents)} />
              </td>
              <td>{a.bid_count}</td>
              <td>
                <span className="flex gap-2 items-center">
                  <Clock3 size={14} />
                  {remaining(a.ends_at, now)}
                </span>
              </td>
              <td>
                <button
                  title="Embed slot"
                  className="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    open(a, "embed");
                  }}
                >
                  <Code2 />
                </button>
                <button title="Auction details" className="icon">
                  <Ellipsis />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="p-6">No auctions here yet.</p>}
    </div>
  );
  function form(
    op: string,
    name: string,
    placeholder: string,
    label: string,
    value = "",
  ) {
    return (
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          mutate(op, { [name]: new FormData(e.currentTarget).get(name) });
        }}
      >
        <input
          name={name}
          defaultValue={value}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        <Button>{label}</Button>
      </form>
    );
  }
  return (
    <div
      className={
        "shell " + (collapsed ? "collapseNav " : "") + (mobile ? "showNav" : "")
      }
    >
      {mobile && (
        <button
          className="mobileShade"
          aria-label="Close menu"
          onClick={() => menu(false)}
        />
      )}
      <aside>
        <button onClick={() => go(0)}>
          <Logo />
        </button>
        <button className="workspace" onClick={() => show("workspace")}>
          <span>
            <Orbit />
          </span>
          <b>{d.org}</b>
          <ChevronsUpDown />
        </button>
        <small>Studio</small>
        {[0, 1, 2, 3].map(nav)}
        <small>Developers</small>
        {[4, 5].map(nav)}
        <div className="grow" />
        {nav(6)}
        {nav(7)}
        <button className="profile" onClick={() => go(7)}>
          <span className="avatar">{d.sandbox ? "AM" : d.user[0]}</span>
          <div>
            <b>{d.user}</b>
            <small>{d.admin ? "Admin" : "Member"}</small>
          </div>
          <ChevronsUpDown />
        </button>
      </aside>
      <div className="stage">
        <header>
          <button
            title="Toggle navigation"
            className="icon"
            onClick={() =>
              window.innerWidth <= 850 ? menu(!mobile) : collapse(!collapsed)
            }
          >
            <PanelLeft />
          </button>
          <em />
          <span>Publisher Studio</span>
          <ChevronRight size={14} />
          <b>{routes[page]}</b>
          <div className="grow" />
          <div className="online">
            <i className={online ? "on" : ""} />
            {online ? "Live" : "Syncing"}
          </div>
          <em />
          <button
            className="icon"
            title="Toggle color mode"
            onClick={() => {
              const value = theme === "light" ? "dark" : "light";
              mode(value);
              localStorage.slotbidMode = value;
              document.documentElement.dataset.mode = value;
            }}
          >
            {theme === "light" ? <Moon /> : <Sun />}
          </button>
          <button
            className="icon bell"
            title="Notifications"
            onClick={() => show("notifications")}
          >
            <Bell />
            {pending.length > 0 && <i />}
          </button>
        </header>
        <main className="content">
          <div className="title">
            <h1>{routes[page]}</h1>
            <div className="row">
              {[0, 3].includes(page) && date}
              {[0, 1].includes(page) && d.admin && (
                <Button className="primary" onClick={() => show("create")}>
                  <Plus />
                  Create slot
                </Button>
              )}
            </div>
          </div>
          {page === 0 && d.rankShare && (
            <div
              className="panel pad row"
              style={{
                justifyContent: "space-between",
                flexWrap: "wrap",
                marginBottom: 16,
              }}
            >
              <b>#1 Spotlight · {d.rankShare.name}</b>
              <a
                className="btn primary"
                target="_blank"
                rel="noopener noreferrer"
                href={d.rankShare.href}
              >
                Share on X
              </a>
            </div>
          )}
          {error && !modal && <p className="error">{error}</p>}
          {(page === 0 || page === 3) && (
            <>
              <Metrics d={d} days={days} />
              <div className={"middle " + (page === 3 ? "analytics" : "")}>
                <Chart d={d} days={days} />
                {page === 0 && (
                  <Feed d={d} now={now} all={() => go(2)} open={openBid} />
                )}
              </div>
            </>
          )}
          {page === 0 && (
            <section className="panel auctionPanel">
              <div className="panelhead">
                <h2>
                  Active auctions <span className="badge">{active.length}</span>
                </h2>
                <button className="link" onClick={() => go(1)}>
                  View all <ArrowRight />
                </button>
              </div>
              {table(active.slice(0, 5))}
            </section>
          )}
          {page === 1 && (
            <section className="panel">
              <div className="panelhead">
                {["Active", "Closed", "All"].map((t) => (
                  <button
                    className={status === t ? "tab selected" : "tab"}
                    key={t}
                    onClick={() => byStatus(t)}
                  >
                    {t}
                  </button>
                ))}
                <div className="grow" />
                <input
                  placeholder="Search slots"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                />
              </div>
              {table(
                d.auctions.filter(
                  (a) =>
                    (status === "All" ||
                      (status === "Active") === (a.status === "active")) &&
                    a.name.toLowerCase().includes(search.toLowerCase()),
                ),
              )}
            </section>
          )}
          {page === 2 && (
            <section className="panel pad">
              <div className="row mb-4 wrap">
                {[
                  "All bids",
                  "Pending",
                  "Approved",
                  "Hidden",
                  "Rejected",
                  "Winners",
                ].map((t) => (
                  <button
                    className={filter === t ? "tab selected" : "tab"}
                    onClick={() => filterBy(t)}
                    key={t}
                  >
                    {t}
                  </button>
                ))}
                <div className="grow" />
                <input
                  placeholder="Search bids"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                />
              </div>
              {list(
                d.bids.filter(
                  (b) =>
                    (filter === "All bids" ||
                      (filter === "Winners"
                        ? b.winner
                        : b.review === filter.toLowerCase())) &&
                    (b.name + b.email + b.slot)
                      .toLowerCase()
                      .includes(search.toLowerCase()),
                ),
              )}
            </section>
          )}
          {page === 3 && (
            <section className="panel pad">
              <h2>Placement performance</h2>
              <div className="scroll">
                <table>
                  <thead>
                    <tr>
                      {["Slot", "Views", "Clicks", "CTR", "Revenue"].map(
                        (t) => (
                          <th key={t}>{t}</th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {d.auctions
                      .filter(
                        (a) =>
                          !a.ends_at ||
                          Date.parse(a.ends_at) > d.now - days * 86400000,
                      )
                      .map((a) => (
                        <tr key={a.id} onClick={() => open(a)}>
                          <td>{a.name}</td>
                          <td>{a.views}</td>
                          <td>{a.clicks}</td>
                          <td>
                            {((100 * a.clicks) / Math.max(a.views, 1)).toFixed(
                              2,
                            )}
                            %
                          </td>
                          <td>
                            {money(
                              a.status === "settled" ? a.highest_bid_cents : 0,
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {page === 4 && (
            <>
              <section className="panel pad stack">
                <h2>Embed a slot</h2>
                {selected ? (
                  <>
                    <select
                      value={selected.slot_id}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {d.auctions.map((a) => (
                        <option value={a.slot_id} key={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                    <Embed a={selected} />
                  </>
                ) : (
                  <p>Create a slot to generate embed code.</p>
                )}
              </section>
              <section className="panel pad stack">
                <h2>Read-only API keys</h2>
                <p>
                  Use a Bearer token with GET /api/studio to read this
                  workspace, including bidder details.
                </p>
                {form("key", "label", "Key name", "Generate key")}
                {d.keys.map((k) => (
                  <div className="row" key={k.id}>
                    {k.label}
                    <code>sb_••••{k.suffix}</code>
                    <Button onClick={() => mutate("revoke", { id: k.id })}>
                      Revoke
                    </Button>
                  </div>
                ))}
              </section>
            </>
          )}
          {page === 5 && (
            <section className="panel pad stack">
              <h2>Signed webhooks</h2>
              <p>
                Receive auction.bid_placed, auction.extended, auction.outbid and
                auction.settled. Saving rotates the signing secret. Clear the
                URL to disable delivery.
              </p>
              {form(
                "webhook",
                "url",
                "https://example.com/events",
                "Save endpoint",
                d.endpoint,
              )}
              <h2>Recent events</h2>
              {d.deliveries.map((j) => (
                <code key={j.id}>
                  {j.kind} · {j.error || (j.sent_at ? "Processed" : "Queued")} ·{" "}
                  {j.attempts} attempts
                </code>
              ))}
              {!d.deliveries.length && (
                <p>Events will appear after the next bid.</p>
              )}
            </section>
          )}
          {page === 6 && (
            <div className="sandbox">
              {d.sandbox ? (
                active.map((a) => (
                  <Widget key={a.id} a={a} now={now} refresh={refresh} />
                ))
              ) : (
                <a href="/sandbox">Open public sandbox</a>
              )}
              {d.sandbox && !active.length && (
                <p>Create a new slot to start bidding.</p>
              )}
            </div>
          )}
          {page === 7 && (
            <section className="panel pad stack">
              {children}
              <h2>Workspace</h2>
              {form("rename", "name", "Workspace name", "Save name", d.org)}
              <h2>Dodo Payments</h2>
              <p>
                {d.sandbox
                  ? "Sandbox · No money changes hands"
                  : d.dodoMode === "live_mode"
                    ? "Live checkout"
                    : d.dodoMode === "test_mode"
                      ? "Test checkout"
                      : "Set this workspace’s Dodo credentials on the server to enable checkout."}
              </p>
              <p>
                Buy Now and Spotlight use immediate checkout. Timed auctions
                email the highest bidder a 30-minute payment link at close.
              </p>
              {!d.sandbox && (
                <>
                  <small>Publisher ID</small>
                  <CopyText value={d.merchantId || ""} />
                  <small>Webhook endpoint</small>
                  <CopyText value={d.webhookUrl || ""} />
                  {d.productId && (
                    <p>
                      Timed auction product · <code>{d.productId}</code>
                    </p>
                  )}
                  <div className="row wrap">
                    {d.admin && d.dodoMode && (
                      <Button onClick={() => mutate("verifyDodo")}>
                        Verify Dodo product
                      </Button>
                    )}
                    <Button asChild>
                      <a
                        href="https://app.dodopayments.com/"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open Dodo dashboard <ArrowUpRight />
                      </a>
                    </Button>
                  </div>
                  {checked && <p role="status">{checked}</p>}
                </>
              )}
              <a className="link" href="/">
                View public spotlight <ArrowUpRight />
              </a>
              <h2>Blocked domains</h2>
              {form("block", "domain", "example.com", "Block domain")}
              {d.rules.map((v) => (
                <button
                  className="row"
                  key={v}
                  onClick={() => mutate("unblock", { domain: v })}
                >
                  {v}
                  <X size={14} />
                </button>
              ))}
              <h2>Audit trail</h2>
              {d.logs.length ? (
                d.logs.map((l, i) => (
                  <code key={i}>
                    {new Date(l.created_at).toLocaleString()} · {l.actor} ·{" "}
                    {l.action} · {l.target}
                  </code>
                ))
              ) : (
                <p>No changes recorded yet.</p>
              )}
            </section>
          )}
        </main>
      </div>
      {modal && (
        <Modal
          wide={modal === "create"}
          title={
            (
              {
                create: "Create slot",
                bid: "Bid details",
                auction: selected?.name,
                embed: "Embed slot",
                secret: "Copy your secret",
                workspace: "Workspace",
                notifications: "Pending review",
                refund: "Refund placement?",
              } as Record<string, string>
            )[modal]
          }
          close={close}
        >
          {modal === "create" && (
            <Builder save={(data) => mutate("create", { data })} />
          )}
          {modal === "workspace" && (
            <div className="stack">
              <div className="row">
                <Orbit />
                {d.org}
                <Check />
              </div>
              <Button onClick={() => go(7)}>Manage workspace</Button>
            </div>
          )}
          {modal === "notifications" && list(pending)}
          {modal === "secret" && (
            <>
              <p className="mb-3">This value is shown only once.</p>
              <CopyText value={secret} />
            </>
          )}
          {modal === "embed" && <Embed a={selected} />}
          {modal === "auction" && (
            <div className="stack">
              <div className="row">
                <Button onClick={() => show("embed")}>
                  <Code2 />
                  Embed
                </Button>
                <Button asChild>
                  <a target="_blank" href={"/slot/" + selected.slot_id}>
                    Open widget
                    <ExternalLink />
                  </a>
                </Button>
              </div>
              <p>
                Reserve {money(selected.reserve)} · Increment{" "}
                {money(selected.increment)} · {remaining(selected.ends_at, now)}
              </p>
              {list(d.bids.filter((b) => b.auction_id === selected.id))}
            </div>
          )}
          {modal === "refund" && bid && (
            <div className="stack">
              <p>
                Refund {money(bid.cents)} to {bid.name} and remove their
                placement.
              </p>
              <Button
                onClick={() => mutate("moderate", { id, action: "refund" })}
              >
                Confirm refund
              </Button>
            </div>
          )}
          {modal === "bid" && bid && (
            <div className="stack">
              <div className="row">
                <Brand name={bid.name} />
                <h2>{bid.name}</h2>
                <div className="grow" />
                <h2>{money(bid.cents)}</h2>
              </div>
              <p>
                {bid.slot} · {new Date(bid.created_at).toLocaleString()}
              </p>
              <p>{bid.email}</p>
              {bid.tagline && <p>{bid.tagline}</p>}
              {bid.logo && (
                <a
                  className="link"
                  href={bid.logo}
                  target="_blank"
                  rel="noreferrer"
                >
                  Review logo <ArrowUpRight />
                </a>
              )}
              <a
                className="link"
                href={bid.url}
                target="_blank"
                rel="noreferrer"
              >
                {bid.url} <ArrowUpRight />
              </a>
              <p>
                {bid.review} ·{" "}
                {bid.state?.replaceAll("_", " ") ||
                  (d.sandbox ? "Sandbox bid" : "No charge")}
              </p>
              {d.admin && (
                <div className="row wrap">
                  {bid.review === "pending" && (
                    <Button
                      className="primary"
                      onClick={() =>
                        mutate("moderate", { id, action: "approve" })
                      }
                    >
                      <Check />
                      Approve
                    </Button>
                  )}
                  {bid.review === "approved" &&
                    d.auctions.some(
                      (a) =>
                        a.id === bid.auction_id && a.showcase && !a.ends_at,
                    ) && (
                      <Button
                        onClick={() =>
                          mutate("moderate", { id, action: "hide" })
                        }
                      >
                        Hide listing
                      </Button>
                    )}
                  {bid.winner ||
                  (d.auctions.some(
                    (a) => a.id === bid.auction_id && a.showcase && !a.ends_at,
                  ) &&
                    ["approved", "hidden"].includes(bid.review)) ? (
                    <Button
                      disabled={!d.sandbox && bid.state !== "succeeded"}
                      onClick={() => show("refund")}
                    >
                      {bid.state === "refund_pending"
                        ? "Refund pending"
                        : "Refund"}
                    </Button>
                  ) : (
                    ["pending", "approved"].includes(bid.review) &&
                    d.auctions.some(
                      (a) =>
                        a.id === bid.auction_id &&
                        a.status === "active" &&
                        !!a.ends_at &&
                        Date.parse(a.ends_at) > now,
                    ) && (
                      <Button
                        onClick={() =>
                          mutate("moderate", { id, action: "reject" })
                        }
                      >
                        Disqualify
                      </Button>
                    )
                  )}
                </div>
              )}
            </div>
          )}
          {error && <p className="error mt-3">{error}</p>}
        </Modal>
      )}
    </div>
  );
}
