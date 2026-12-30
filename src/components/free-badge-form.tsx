"use client";
import { TagPicker } from "./tag-picker";

import { useState, useRef, useEffect } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { CopyText } from "@/components/ui";

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => string;
      reset: (id?: string) => void;
      remove?: (id?: string) => void;
    };
  }
}

const categories = [
  "AI",
  "Analytics",
  "Design",
  "Developer tools",
  "Marketing",
  "Newsletter",
  "Productivity",
  "Project",
  "Other",
];

export function FreeBadgeForm({
  snippet,
  turnstileKey,
  compact = false,
}: {
  snippet: string;
  turnstileKey?: string;
  compact?: boolean;
}) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [tagline, setTagline] = useState("");
  const [category, setCategory] = useState("");
  const [email, setEmail] = useState("");
  const [challenge, setChallenge] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<{
    name: string;
    domain: string;
  } | null>(null);
  const widgetRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!turnstileKey || !widgetRef.current) return;
    let cancelled = false;
    let existingScript: Element | null = null;
    const mount = () => {
      if (cancelled || !widgetRef.current || !window.turnstile) return;
      if (widgetId.current !== undefined) return;
      widgetId.current = window.turnstile.render(widgetRef.current, {
        sitekey: turnstileKey,
        callback: (token) => setChallenge(token),
        "expired-callback": () => setChallenge(""),
        "error-callback": () => setChallenge(""),
      });
    };
    if (window.turnstile) {
      mount();
    } else {
      existingScript = document.querySelector(
        'script[src^="https://challenges.cloudflare.com/turnstile/"]',
      );
      if (!existingScript) {
        const script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        script.onload = mount;
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener("load", mount);
      }
    }
    return () => {
      cancelled = true;
      if (existingScript) {
        existingScript.removeEventListener("load", mount);
      }
      if (widgetId.current !== undefined && window.turnstile?.remove) {
        try {
          window.turnstile.remove(widgetId.current);
        } catch {}
        widgetId.current = undefined;
      }
    };
  }, [turnstileKey]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaved(null);
    if (turnstileKey && !challenge) {
      setError("Please complete the verification check first.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/free-badge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "badge",
          name,
          url,
          tagline,
          category: category || "Project",
          email,
          challenge: turnstileKey ? challenge : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Could not submit listing. Please try again.");
        if (widgetId.current !== undefined && window.turnstile) {
          window.turnstile.reset(widgetId.current);
          setChallenge("");
        }
        return;
      }
      setSaved({
        name: data.listing.name,
        domain: data.listing.domain,
      });
      setName("");
      setUrl("");
      setTagline("");
      setEmail("");
      if (widgetId.current !== undefined && window.turnstile) {
        window.turnstile.reset(widgetId.current);
        setChallenge("");
      }
    } catch {
      setError("Network error while verifying. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className={
        compact
          ? "freeBadgeSection freeBadgeCompact"
          : "featureCode freeBadgeSection"
      }
    >
      {!compact && (
        <div className="freeBadgeHead">
          <div>
            <h2>List free with a badge</h2>
            <p>
              Add the Bidapest badge to your website&apos;s homepage and get a
              free community listing in our directory. Paid bids ($1+) always
              rank above free badge listings.
            </p>
          </div>
        </div>
      )}

      <p className="freeBadgeHint">
        Free listings always rank below paid listings, with no bid amount shown.
      </p>

      <div className="freeBadgeStep">
        <h3>1. Add this badge to your homepage</h3>
        <div
          className="freeBadgePreview"
          aria-label="Badge preview"
          dangerouslySetInnerHTML={{ __html: snippet }}
        />
        <CopyText value={snippet} />
      </div>

      <form className="freeBadgeForm" onSubmit={onSubmit}>
        <h3>2. Verify & publish your free listing</h3>
        <div className="freeBadgeGrid">
          <label>
            Product name
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              placeholder="Acme Tool"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Website URL (HTTPS)
            <input
              type="url"
              required
              maxLength={1024}
              placeholder="https://acmetool.com"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
          <label className="freeBadgeFull">
            Short tagline
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              placeholder="What does your product do in one line?"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
            />
          </label>
          <label>
            Category / Tags
            <TagPicker value={category} onChange={setCategory} options={categories} />
          </label>
          <label>
            Email (private, never shown)
            <input
              type="email"
              required
              maxLength={254}
              placeholder="you@acmetool.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        </div>

        {turnstileKey && <div ref={widgetRef} className="freeBadgeCaptcha" />}

        {error && (
          <p className="freeBadgeError" role="alert">
            {error}
          </p>
        )}

        {saved && (
          <div className="freeBadgeSuccess" role="status">
            <CheckCircle2 aria-hidden="true" />
            <div>
              <strong>
                {`${saved.name} (${saved.domain}) is verified and listed free!`}
              </strong>
              <span>
                View it in the{" "}
                <a className="underline" href="/directory#community-badges">
                  community directory
                </a>
                . Want a top #1–#4 spotlight?{" "}
                <a className="underline" href="/">
                  Bid from $1 →
                </a>
              </span>
            </div>
          </div>
        )}

        <div className="freeBadgeActions">
          <button type="submit" className="lbPrimary" disabled={submitting}>
            <ShieldCheck aria-hidden="true" />
            {submitting
              ? "Checking your homepage…"
              : "Verify badge & list free"}
            <ArrowRight aria-hidden="true" />
          </button>
          <small>
            We check your homepage HTML for a link to bidapest.lol.
          </small>
        </div>
      </form>
    </section>
  );
}
