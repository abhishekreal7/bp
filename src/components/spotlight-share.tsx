"use client";

import { Link2 } from "lucide-react";
import { useState } from "react";

export function SpotlightShare({ title, url }: { title: string; url: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "fallback">("idle");

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setStatus("fallback");
      }
    }
  }

  return (
    <>
      <button className="lbSecondary" type="button" onClick={share}>
        <Link2 aria-hidden="true" /> Share article
      </button>
      <span role="status">{status === "copied" && "Link copied"}</span>
      {status === "fallback" && (
        <input
          className="spotlightShareUrl"
          aria-label="Article URL"
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
        />
      )}
    </>
  );
}
