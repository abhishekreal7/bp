import { describe, expect, it } from "vitest";
import {
  htmlHasBidapestBadge,
  isValidXPostUrl,
  makeBadgeSlug,
  normalizeBadgeUrl,
  normalizeDomain,
} from "@/lib/badge-verify";

describe("badge verification helpers", () => {
  it("normalizes domains, URLs, and slugs", () => {
    expect(normalizeDomain("https://WWW.AcmeTool.com/app")).toBe("acmetool.com");
    expect(normalizeBadgeUrl("https://AcmeTool.com/#top")).toBe(
      "https://acmetool.com",
    );
    expect(makeBadgeSlug("my-cool.app")).toBe("my-cool-app");
  });

  it("detects valid Bidapest anchor links and rejects unrelated or spoofed hosts", () => {
    expect(
      htmlHasBidapestBadge(
        `<footer><a href="https://bidapest.lol/">Featured on Bidapest</a></footer>`,
        "https://acmetool.com",
      ),
    ).toBe(true);
    expect(
      htmlHasBidapestBadge(
        `<a href='https://www.bidapest.lol/directory'>Bidapest</a>`,
        "https://acmetool.com",
      ),
    ).toBe(true);
    expect(
      htmlHasBidapestBadge(
        `<a href="https://bidapest.lol.evil.example/">Spoof</a>`,
        "https://acmetool.com",
      ),
    ).toBe(false);
    expect(
      htmlHasBidapestBadge(
        `<p>Plain text mentioning bidapest.lol with no link</p>`,
        "https://acmetool.com",
      ),
    ).toBe(false);
  });

  it("validates X/Twitter status URLs", () => {
    expect(isValidXPostUrl("https://x.com/founder/status/1234567890")).toBe(true);
    expect(isValidXPostUrl("https://twitter.com/founder/status/999")).toBe(true);
    expect(isValidXPostUrl("https://x.com/founder")).toBe(false);
    expect(isValidXPostUrl("https://x.com.evil.example/a/status/123")).toBe(false);
    expect(isValidXPostUrl("http://x.com/founder/status/123")).toBe(false);
  });
});
