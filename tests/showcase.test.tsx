// @vitest-environment jsdom
import { act } from "react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { it, vi, expect } from "vitest";
import Showcase from "@/components/showcase";
import { kinds, themes, type Auction } from "@/lib/shared";
import { randomUUID } from "node:crypto";
const now = Date.now();
const a: Auction = {
  name: "Bid to Showcase",
  id: randomUUID(),
  slot_id: randomUUID(),
  kind: kinds[0],
  reserve: 500,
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
  expect(ranked[0]?.getAttribute("href")).toBe("/r/" + leader.id);
  expect(ranked[1]?.getAttribute("href")).toBe("/r/" + runnerUp.id);
  expect(ranked[0]?.getAttribute("target")).toBe("_blank");
  expect(host.querySelector(".lbRowDetails")).toBeNull();
  expect(ranked[1]?.querySelector(".lbPrice")?.textContent).toBe("$5");
  expect(ranked[1]?.parentElement?.querySelector(".lbOutbid")?.textContent).toContain(
    "Outbid · $6",
  );
  expect(host.querySelector(".lbLiveRow .lbShare")).toBeNull();
  expect(
    [...host.querySelectorAll(".lbUnpaidRow .lbCopy b")].map(
      (row) => row.textContent,
    ),
  ).toEqual(["Tally", "Plausible Analytics", "Buttondown"]);
  expect(
    host.querySelector('a[href="/p/archive-example"]')?.textContent,
  ).toContain("Past bid $10");
  expect(host.querySelector("#featured-ikerala-in")?.textContent).toContain(
    "iKerala",
  );
  expect(host.textContent).not.toContain("Full directory");
});
it("falls back without SSE, validates the guest form and shows the next minimum", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("EventSource", undefined);
  let amount = 0;
  let buyerClicks = 7;
  const sent: Record<string, unknown>[] = [];
  const snapshot = () => ({
    auction: { ...a, highest_bid_cents: amount },
    featuredClicks: {
      "ikerala.in": 150,
      "buyerwatch.co": buyerClicks,
      "tally.so": 3,
    },
    leaders: [],
    reserved: false,
    connected: true,
    now: Date.now(),
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit) => {
      if (url === "/api/bids") {
        sent.push(JSON.parse(String(init.body)));
        return Response.json({ token: randomUUID() });
      }
      return Response.json(snapshot());
    }),
  );
  const host = document.createElement("div");
  document.body.append(host);
  const initial = snapshot();
  host.innerHTML = renderToString(
    <Showcase initial={initial} showExamples />,
  );
  const errors: unknown[] = [];
  let root!: ReturnType<typeof hydrateRoot>;
  const button = (label: string) =>
    Array.from(document.querySelectorAll("button")).find((b) =>
      b.textContent?.includes(label),
    )!;
  const click = async (label: string) => {
    await act(async () => button(label).click());
  };
  const fill = async (label: string, text: string) => {
    const input = Array.from(document.querySelectorAll("label"))
      .find((l) => l.textContent?.startsWith(label))!
      .querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(input, text);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  };
  try {
    await act(async () => {
      root = hydrateRoot(
        host,
        <Showcase initial={initial} showExamples />,
        {
          onRecoverableError: (e) => errors.push(e),
        },
      );
    });
    expect(errors).toEqual([]);
    expect(host.querySelectorAll(".lbActivity li")).toHaveLength(4);
    expect(host.querySelector(".lbActivity li")?.textContent).toContain(
      "Took #1 for $45",
    );
    await click("More activity");
    expect(host.querySelectorAll(".lbActivity li")).toHaveLength(7);
    await click("Show less");
    expect(host.querySelectorAll(".lbRanking li")).toHaveLength(7);
    const row = host.querySelectorAll(".lbRanking li")[1];
    expect(row.querySelector(".lbSummary")?.textContent).toContain(
      "visual workspace",
    );
    const facts = row.querySelector(".lbRowFacts")!;
    expect(facts.textContent).toContain("stacklane.example");
    expect(facts.textContent).toContain("986 clicks");
    expect(facts.querySelector("time")?.textContent).toBe("Listed 14h ago");
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>(
          '[aria-label="Outbid Stacklane for $36"]',
        )!
        .click(),
    );
    expect(
      document.querySelector<HTMLInputElement>('input[type="number"]')?.min,
    ).toBe("36");
    await act(async () =>
      document
        .querySelector<HTMLButtonElement>('[aria-label="Close"]')!
        .click(),
    );
    expect(host.querySelector(".lbShowcaseStage")).toBeNull();
    expect(host.querySelector(".lbSave")).toBeNull();
    await click("Newest");
    expect(host.querySelectorAll(".lbRanking li")).toHaveLength(7);
    await click("Live board");
    await click("Featured");
    expect(button("Featured").getAttribute("aria-pressed")).toBe("true");
    expect(host.querySelectorAll(".lbUnpaidRow")).toHaveLength(4);
    await click("Top bids");
    expect(
      Array.from(host.querySelectorAll(".lbRanking .lbUnpaidRow"), (row) => [
        row.querySelector(".lbRank")?.textContent?.trim(),
        row.querySelector(".lbPrice")?.textContent?.trim(),
        row.querySelector(".lbCopy b")?.textContent,
      ]),
    ).toEqual([
      ["1", "$24", "BuyerWatch"],
      ["2", "$18", "Tally"],
      ["3", "$14", "Plausible Analytics"],
      ["4", "$9", "Buttondown"],
    ]);
    const tally = host.querySelector("#featured-tally-so")!;
    expect(tally.querySelector(".lbOutbid")?.textContent).toBe("Outbid · $19");
    expect(tally.querySelector(".lbRowActions")?.textContent).not.toContain(
      "No payment in preview",
    );
    expect(tally.querySelector(".lbShare")).toBeNull();
    expect(host.querySelector("#illustrative-bids")?.textContent?.trim()).toBe(
      "Includes illustrative bids",
    );
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>(
          '[aria-label="Preview outbidding Tally for $19"]',
        )!
        .click(),
    );
    expect(
      document.querySelector<HTMLInputElement>('input[type="number"]')?.min,
    ).toBe("19");
    expect(document.body.textContent).toContain("Preview only");
    await fill("Product name", "Preview Tool");
    await fill("Website URL", "https://example.org");
    await fill("Tagline", "Test the outbid preview");
    await click("Review $19");
    await fill("Email address", "hello@example.org");
    await click("Continue to Checkout");
    expect(document.body.textContent).toContain("No payment was taken");
    expect(sent).toHaveLength(0);
    await act(async () =>
      document
        .querySelector<HTMLButtonElement>('[aria-label="Close"]')!
        .click(),
    );
    expect(host.querySelector(".lbActivity")).toBeNull();
    const bid = host.querySelector(".lbSide .lbGuideBid")!;
    expect(button("Bid $1 above")).toBeTruthy();
    expect(bid.querySelector("small")?.textContent).toBe("Pay once • No subscription");
    expect(bid.querySelector(".lbPrimary")?.textContent).toContain("Bid for $5");
    expect(host.querySelectorAll("#board-payment-note")).toHaveLength(1);
    buyerClicks = 97;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3600);
    });
    expect(host.querySelector(".lbTrafficTitle b")?.textContent).toBe("100");
    expect(host.querySelector(".lbTraffic li b")?.textContent).toBe(
      "BuyerWatch",
    );
    expect(
      host.querySelector<HTMLElement>(".lbTrafficTrack span")?.style.width,
    ).toBe("97%");
    expect(host.querySelectorAll(".lbRanking .lbUnpaidRow")).toHaveLength(4);
    expect(host.textContent).not.toContain("Wavekit");
    expect(host.textContent).toContain("Live");
    expect(host.querySelector(".lbShowcaseStage")).toBeNull();
    expect(host.textContent).not.toMatch(/24 hours|Time left|anti-sniping/);
    await click("Bid for $5");
    await fill("Product name", "Test Project");
    await fill("Website URL", "http://example.org");
    await fill("Tagline", "Interesting product");
    await fill("Receipt email", "hello@example.org");
    await click("Confirm $5 bid");
    expect(document.body.textContent).toContain("https:// website");
    expect(sent).toHaveLength(0);
    await fill("Website URL", "https://example.org");
    await click("Confirm $5 bid");
    expect(sent[0]).toMatchObject({
      cents: 500,
      tagline: "Interesting product",
      email: "hello@example.org",
    });
    expect(document.body.textContent).toContain("bid accepted");
    amount = 500;
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3600);
    });
    expect(host.textContent).toContain("Outbid for $6");
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
