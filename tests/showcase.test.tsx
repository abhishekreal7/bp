// @vitest-environment jsdom
import { act } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { it, vi, expect } from "vitest";
import Showcase from "@/components/showcase";
import { kinds, themes, type Auction } from "@/lib/shared";
import { randomUUID } from "node:crypto";
import { DAY_MS, listedDateFilter, listedDateWindow } from "@/lib/listed-date";
const now = Date.now();
const a: Auction = {
  name: "Bid to Showcase",
  id: randomUUID(),
  slot_id: randomUUID(),
  kind: kinds[0],
  reserve: 100,
  increment: 100,
  buy_now: null,
  soft_close: 0,
  theme: themes[0],
  accent: "#457aff",
  radius: 16,
  starts_at: new Date(now).toISOString(),
  ends_at: null,
  status: "active",
  highest_bid_cents: 0,
  version: 0,
  bid_count: 0,
  sandbox: true,
  views: 0,
  clicks: 0,
  domains: [],
  showcase: true,
};
it("links live listings to their websites through click tracking and keeps archive details separate", () => {
  const host = document.createElement("div");
  const leader = {
    id: randomUUID(),
    slug: "top-product",
    name: "Top Product",
    url: "https://top.example.org",
    logo: null,
    tagline: "The leader",
    created_at: new Date(now).toISOString(),
    cents: 1000,
  };
  const runnerUp = {
    ...leader,
    id: randomUUID(),
    slug: "second",
    name: "BuyerWatch",
    url: "https://www.buyerwatch.co/",
    cents: 500,
    listed_at: new Date(now - 2 * DAY_MS).toISOString(),
  };
  const archive = {
    ...leader,
    slug: "archive-example",
    name: "Archived product",
    url: "https://archive.example.org",
    category: "Tools",
    listed: leader.created_at,
    clicks: 0,
  };
  host.innerHTML = renderToString(
    <Showcase
      initial={{
        auction: { ...a, highest_bid_cents: 1000 },
        leaders: [leader, runnerUp],
        now,
        connected: true,
        reserved: false,
      }}
      catalog={[archive]}
    />,
  );
  expect(host.querySelector(".lbShowcaseStage")).toBeNull();
  expect(host.querySelector(".lbFeed > .lbRanking:first-child")).toBeTruthy();
  const ranked = host.querySelectorAll(".lbLiveRow .lbListing");
  expect(ranked[0]?.querySelector(".lbListingTarget")?.getAttribute("href")).toBe("/r/" + leader.id);
  expect(ranked[1]?.querySelector(".lbListingTarget")?.getAttribute("href")).toBe("/r/" + runnerUp.id);
  expect(ranked[0]?.querySelector(".lbListingTarget")?.getAttribute("target")).toBe("_blank");
  expect(host.querySelector(".lbRowDetails")).toBeNull();
  expect(ranked[1]?.querySelector(".lbPrice")?.textContent).toBe("$5");
  expect(ranked[0]?.querySelector(".lbNewListing")?.textContent).toBe("New");
  expect(ranked[1]?.querySelector(".lbNewListing")).toBeNull();
  expect(
    ranked[1]?.parentElement?.querySelector(".lbOutbid")?.textContent,
  ).toContain("Outbid · $6");
  expect(host.querySelector(".lbLiveRow .lbShare")).toBeNull();
  expect(ranked[0]?.querySelector(".lbEarlyBacker")).toBeNull();
  expect(ranked[1]?.querySelector(".lbEarlyBacker")?.textContent).toContain("Early Backer");
  expect(host.querySelectorAll(".lbUnpaidRow .lbEarlyBacker")).toHaveLength(3);
  expect(
    [...host.querySelectorAll(".lbUnpaidRow .lbCopy b")].map(
      (row) => row.textContent,
    ),
  ).toEqual(["iKerala", "Soluto", "deadtechguy"]);
  expect(
    host.querySelector('a[href="/p/archive-example"]')?.textContent,
  ).toContain("Archived product");
  expect(
    host.querySelector('a[href="/p/archive-example"]')?.textContent,
  ).toContain("archive.example.org");
  expect(host.querySelector("#featured-ikerala-in")?.textContent).toContain(
    "iKerala",
  );
  expect(host.textContent).not.toContain("Full directory");
});

it("uses UTC calendar days for listing date filters", () => {
  const startOfToday = Date.UTC(2026, 11, 26);
  const endOfToday = startOfToday + DAY_MS;
  expect(listedDateWindow("today", endOfToday - 1)).toEqual({ start: startOfToday, end: endOfToday });
  expect(listedDateWindow("week", endOfToday - 1)).toEqual({ start: startOfToday - 6 * DAY_MS, end: endOfToday });
  expect(listedDateFilter("2026-02-29")).toBe("");
  expect(listedDateFilter("2024-02-29")).toBe("2024-02-29");
  expect(listedDateWindow("2024-02-29", startOfToday)).toEqual({ start: Date.UTC(2024, 1, 29), end: Date.UTC(2024, 2, 1) });
});

it("keeps the newest confirmed bid in the activity strip", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const activity = [375, 100].map((cents, index) => ({
    id: String(index),
    slug: "activity-" + index,
    name: index ? "Test listing" : "Test outbid",
    cents,
    at: new Date(now - index * 1000).toISOString(),
    spotlight: true,
  }));
  const page = (
    <Showcase initial={{ auction: a, leaders: [], activity, now, connected: true, reserved: false }} setupPending />
  );
  const host = document.createElement("div");
  document.body.append(host);
  host.innerHTML = renderToString(page);
  let root: ReturnType<typeof hydrateRoot> | undefined;
  const strip = host.querySelector(".lbRecentActivity")!;
  try {
    await act(async () => { root = hydrateRoot(host, page); });
    expect(strip.textContent).toContain("Test outbid");
    expect(strip.textContent).not.toContain("Test listing");
    await act(async () => { await vi.advanceTimersByTimeAsync(21_000); });
    expect(strip.querySelectorAll(".lbRecentEvent")).toHaveLength(1);
    expect(strip.textContent).toContain("Test outbid");
    expect(strip.querySelector("button")).toBeNull();
  } finally {
    await act(async () => root?.unmount());
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it("hydrates example mode, validates claim amount controls, and navigates numbered pages", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("EventSource", undefined);
  const fetchedUrls: string[] = [];
  const makeLeader = (idx: number) => ({
    id: `00000000-0000-4000-8000-${String(idx).padStart(12, "0")}`,
    slug: `prod-${idx}`,
    name: `Product ${idx}`,
    url: `https://prod${idx}.example.org`,
    logo: null,
    tagline: `Tagline ${idx}`,
    created_at: new Date(now).toISOString(),
    cents: 200,
    clicks: idx,
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      fetchedUrls.push(String(url));
      if (String(url).includes("offset=100")) {
        return Response.json({
          auction: a,
          featuredClicks: { "buyerwatch.co": 100 },
          leaders: [makeLeader(101)],
          totalLeaders: 101,
          hasMore: false,
          offset: 100,
          limit: 100,
          reserved: false,
          connected: true,
          now: Date.now(),
        });
      }
      return Response.json({
        auction: a,
        featuredClicks: { "buyerwatch.co": 100 },
        leaders: [makeLeader(1)],
        totalLeaders: 101,
        hasMore: true,
        offset: 0,
        limit: 100,
        reserved: false,
        connected: true,
        now: Date.now(),
      });
    }),
  );

  // Check examples mode + claim + button ($1 -> $2)
  const demoHost = document.createElement("div");
  document.body.append(demoHost);
  const initialDemo = {
    auction: a,
    featuredClicks: { "buyerwatch.co": 7 },
    leaders: [],
    reserved: false,
    connected: true,
    now,
  };
  demoHost.innerHTML = renderToString(
    <Showcase initial={initialDemo} showExamples />,
  );
  const errors: unknown[] = [];
  let root!: ReturnType<typeof hydrateRoot>;
  try {
    await act(async () => {
      root = hydrateRoot(
        demoHost,
        <Showcase initial={initialDemo} showExamples />,
        { onRecoverableError: (e) => errors.push(e) },
      );
    });
    expect(errors).toEqual([]);
    expect(demoHost.querySelectorAll(".lbRanking li")).toHaveLength(7);
    const out = demoHost.querySelector(".lbClaimAmount output")!;
    expect(out.textContent?.trim()).toBe("$1");
    await act(async () => {
      demoHost
        .querySelector<HTMLButtonElement>(
          'button[aria-label="Increase bid by $1"]',
        )!
        .click();
    });
    expect(out.textContent?.trim()).toBe("$2");
    await act(async () => root.unmount());
    demoHost.remove();

    // Check numbered pagination across pages (page 1 -> page 2 starts at rank 101)
    const pagedHost = document.createElement("div");
    document.body.append(pagedHost);
    const initialPaged = {
      auction: a,
      featuredClicks: { "buyerwatch.co": 7 },
      leaders: [makeLeader(1)],
      totalLeaders: 101,
      hasMore: true,
      offset: 0,
      limit: 100,
      reserved: false,
      connected: true,
      now,
    };
    pagedHost.innerHTML = renderToString(<Showcase initial={initialPaged} />);
    await act(async () => {
      root = hydrateRoot(pagedHost, <Showcase initial={initialPaged} />, {
        onRecoverableError: (e) => errors.push(e),
      });
    });
    expect(errors).toEqual([]);
    expect(pagedHost.querySelector(".lbPagination")).toBeTruthy();
    const page2Btn = Array.from(
      pagedHost.querySelectorAll<HTMLButtonElement>(".lbPageBtn"),
    ).find((b) => b.textContent?.trim() === "2")!;
    await act(async () => {
      page2Btn.click();
    });
    expect(
      fetchedUrls.some((u) => u.includes("limit=100") && u.includes("offset=100")),
    ).toBe(true);
    expect(pagedHost.querySelector(".lbLiveRow")?.getAttribute("data-rank")).toBe(
      "101",
    );
    expect(pagedHost.querySelectorAll(".lbUnpaidRow")).toHaveLength(0);
    await act(async () => root.unmount());
    pagedHost.remove();
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
