"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  ChartNoAxesCombined,
  TrendingUp,
  MousePointer2,
  Wallet,
  Percent,
  ChevronDown,
  Activity,
  ArrowRight,
  Layers,
} from "lucide-react";
import { money, type StudioData, type Auction } from "@/lib/shared";
import { Brand, ago, Tick } from "./ui";
const day = 86400000;
const sum = (a: number[]) => a.reduce((n, v) => n + v, 0);
const pct = (v: number) => v.toFixed(1) + "%";
function points(vals: number[], max: number, height: number, width: number) {
  return vals.map((v, i) => [
    (i * width) / (vals.length - 1),
    height - (v / max) * height,
  ]);
}
function curve(p: number[][]) {
  return p.reduce((d, [x, y], i) => {
    if (!i) return "M" + x + " " + y;
    const [x0, y0] = p[i - 1],
      x1 = (x - x0) * 0.36;
    return (
      d +
      " C" +
      (x0 + x1) +
      " " +
      y0 +
      " " +
      (x - x1) +
      " " +
      y +
      " " +
      x +
      " " +
      y
    );
  }, "");
}
function Spark({
  data,
  color,
  id,
}: {
  data: number[];
  color: string;
  id: string;
}) {
  const min = Math.min(...data) * 0.999;
  const p = curve(
    points(
      data.map((v) => v - min),
      Math.max(0.01, Math.max(...data) - min),
      30,
      100,
    ),
  );
  return (
    <svg className="spark" viewBox="-2 -3 104 43" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".27" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={p + " L100 40H0Z"} fill={"url(#" + id + ")"} />
      <path
        d={p}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
const sold = (a: Auction) => a.status === "settled";
const end = (a: Auction) => (a.ends_at ? Date.parse(a.ends_at) : Infinity);
export function Metrics({ d, days }: { d: StudioData; days: number }) {
  const [cpc, set] = useState(false);
  const calc = (t: number, period: number) => {
    const closed = d.auctions.filter(
      (a) => end(a) <= t && end(a) > t - period * day,
    );
    const won = closed.filter(sold);
    const active = d.auctions.filter(
      (a) => Date.parse(a.starts_at) <= t && end(a) > t,
    );
    const volume = sum(
      active.map((a) =>
        t === d.now
          ? a.highest_bid_cents
          : Math.max(
              0,
              ...d.bids
                .filter(
                  (b) =>
                    b.auction_id === a.id &&
                    Date.parse(b.created_at) <= t &&
                    b.review !== "rejected",
                )
                .map((b) => b.cents),
            ),
      ),
    );
    return [
      volume,
      sum(won.map((a) => 100 * (a.highest_bid_cents / a.reserve - 1))) /
        (won.length || 1),
      (won.length / (closed.length || 1)) * 100,
      (sum(won.map((a) => a.highest_bid_cents)) * (cpc ? 1 : 1000)) /
        Math.max(1, sum(won.map((a) => (cpc ? a.clicks : a.views)))),
    ];
  };
  const current = calc(d.now, days),
    prev = calc(d.now - days * day, days);
  const series = Array.from({ length: 19 }, (_, i) =>
    calc(d.now - ((18 - i) * days * day) / 18, Math.max(3, days / 4)),
  );
  return (
    <div className="metrics">
      {[
        "Active volume",
        "Avg. bid lift",
        "Sell-through rate",
        cpc ? "Effective CPC" : "Effective CPM",
      ].map((name, i) => {
        const Icon = [Wallet, TrendingUp, Percent, MousePointer2][i],
          delta = prev[i] ? (current[i] / prev[i] - 1) * 100 : 0,
          Arrow = delta < 0 ? ArrowDownRight : ArrowUpRight;
        return (
          <div key={name} className="metric panel">
            <div className="label">
              <Icon />
              {i === 3 ? (
                <button
                  className="flex items-center gap-1"
                  onClick={() => set(!cpc)}
                  title="Switch between CPM and CPC"
                >
                  {name}
                  <ChevronDown size={13} />
                </button>
              ) : (
                name
              )}
            </div>
            <strong>
              <Tick
                value={
                  i === 0 || i === 3
                    ? money(Math.round(current[i]))
                    : pct(current[i])
                }
              />
            </strong>
            <div
              className={"diff " + (delta < 0 ? "neg" : "")}
              title={"Compared with " + days + " days ago"}
            >
              <Arrow />
              {pct(Math.abs(delta))}
            </div>
            <Spark
              id={"s" + i}
              color={["#528aff", "#a785ff", "#38d5a5", "#ffa35d"][i]}
              data={series.map((r) => r[i])}
            />
          </div>
        );
      })}
    </div>
  );
}
export function Chart({ d, days }: { d: StudioData; days: number }) {
  const [type, setType] = useState("Bid volume"),
    [hover, setHover] = useState<number | null>(null);
  const n = days === 90 ? 30 : days,
    unit = (days / n) * day;
  const series = Array.from({ length: 2 * n + 2 }, (_, i) => {
    const t = d.now - (2 * n + 1 - i) * unit;
    const rows = d.bids.filter(
      (b) =>
        Date.parse(b.created_at) > t - unit && Date.parse(b.created_at) <= t,
    );
    return type === "Bid count"
      ? rows.length
      : type === "Revenue"
        ? sum(
            d.auctions
              .filter((a) => sold(a) && end(a) > t - unit && end(a) <= t)
              .map((a) => a.highest_bid_cents),
          )
        : sum(rows.map((b) => b.cents));
  });
  const count = type === "Bid count";
  const fmt = (v: number) =>
    count ? String(Math.round(v)) : money(Math.round(v));
  const smooth = series.map((v, i) =>
    i < 2 ? v : (v * 3 + series[i - 1] * 2 + series[i - 2]) / 6,
  );
  const step = Math.pow(10, Math.floor(Math.log10(Math.max(1, ...smooth) / 4)));
  const max = Math.max(
    4,
    (Math.ceil((Math.max(...smooth) / 4 / step) * 5) * step * 4) / 5,
  );
  const current = smooth.slice(-n),
    prev = smooth.slice(2, n + 2);
  const p = points(current, max, 180, 600),
    q = points(prev, max, 180, 600);
  const date = (i: number) =>
    new Date(d.now - (n - 1 - i) * unit).toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
    });
  return (
    <section className="panel chart">
      <div className="flex justify-between items-start">
        <div>
          <h2>{type}</h2>
          <strong>{fmt(sum(series.slice(-n)))}</strong>
        </div>
        <label className="select small">
          <select
            aria-label="Chart metric"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            {["Bid volume", "Bid count", "Revenue"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <ChevronDown />
        </label>
      </div>
      <div className="plot" title="Weighted moving average">
        {[4, 3, 2, 1, 0].map((i) => {
          const v = (max * i) / 4;
          return (
            <div
              className="gridline"
              key={i}
              style={{ top: (4 - i) * 25 + "%" }}
            >
              <span>
                {!count && v >= 100000
                  ? "$" + (v / 100000).toFixed(v % 100000 ? 1 : 0) + "k"
                  : fmt(v)}
              </span>
            </div>
          );
        })}
        <svg viewBox="0 0 600 180" preserveAspectRatio="none">
          <defs>
            <linearGradient id="blue" x2="0" y2="1">
              <stop stopColor="#387aff" stopOpacity=".35" />
              <stop offset="1" stopColor="#306dfa" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path
            d={curve(q)}
            stroke="var(--quiet)"
            strokeDasharray="5 5"
            strokeWidth="1.6"
            fill="none"
          />
          <path d={curve(p) + " L600 180H0Z"} fill="url(#blue)" />
          <path
            d={curve(p)}
            fill="none"
            stroke="#518aff"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div
          className="cross"
          onMouseLeave={() => setHover(null)}
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setHover(Math.round(((e.clientX - r.left) / r.width) * (n - 1)));
          }}
        >
          {p.map(([x, y], i) => (
            <div key={i} className="plotlabel" style={{ left: x / 6 + "%" }}>
              {[0, 1, 2, 3, 4, 5, 6]
                .map((k) => Math.round((k * (n - 1)) / 6))
                .includes(i) && <span>{date(i)}</span>}
              {i === (hover ?? n - 1) && (
                <>
                  <i style={{ top: y / 1.8 + "%" }} />
                  {hover !== null && (
                    <div
                      className="tip"
                      style={{
                        right: i > n / 2 ? 6 : "auto",
                        left: i <= n / 2 ? 6 : "auto",
                      }}
                    >
                      {date(i)}
                      <b>{fmt(series[i + n + 2])}</b>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="legend">
        <span />
        Selected period
        <i />
        Previous period
      </div>
    </section>
  );
}
export function Feed({
  d,
  now,
  all,
  open,
}: {
  d: StudioData;
  now: number;
  all: () => void;
  open: (id: string) => void;
}) {
  return (
    <section className="panel feed">
      <div className="flex items-center justify-between">
        <h2>Live bids</h2>
        <button className="link" onClick={all}>
          View all <ArrowRight />
        </button>
      </div>
      {d.bids.slice(0, 5).map((b) => (
        <button key={b.id} className="feedrow" onClick={() => open(b.id)}>
          <Brand name={b.name} />
          <div className="grow min-w-0">
            <b>{b.name}</b>
            <small>{b.slot}</small>
          </div>
          <div className="text-right">
            <b>{money(b.cents)}</b>
            <small>{ago(b.created_at, now)}</small>
          </div>
        </button>
      ))}
      {!d.bids.length && <p>No bids yet</p>}
    </section>
  );
}
