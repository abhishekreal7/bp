"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ReviewForm({ slug, initialStars = 0, initialBody = "" }: {
  slug: string; initialStars?: number; initialBody?: string;
}) {
  const router = useRouter();
  const [stars, setStars] = useState(initialStars);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(initialBody);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!stars || pending) return;
    setPending(true);
    setMessage("");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, stars, body }),
      });
      if (!res.ok) {
        setMessage(res.status === 429 ? "Too many attempts. Try again in a minute." : "Couldn’t save your review. Please try again.");
        return;
      }
      setMessage("Your rating was saved.");
      router.refresh();
    } catch {
      setMessage("Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <form onSubmit={submit}>
      <div className="reviewStars" role="group" aria-label="Your rating" onMouseLeave={() => setHover(0)}>
        {[1,2,3,4,5].map(n => (
          <button type="button" key={n} aria-label={n + (n === 1 ? " star" : " stars")}
            aria-pressed={stars === n} disabled={pending} onMouseEnter={() => setHover(n)}
            onClick={() => { setStars(n); setMessage(""); }}>
            <Star aria-hidden="true" fill={(hover || stars) >= n ? "#ffc342" : "none"} />
          </button>
        ))}
        <span>{(hover || stars) ? (hover || stars) + " / 5" : "Select a rating"}</span>
      </div>
      <textarea aria-label="Your review (optional)" placeholder="What was your experience? (optional)"
        maxLength={1000} rows={3} value={body} disabled={pending}
        onChange={event => { setBody(event.target.value); setMessage(""); }} />
      <div className="reviewSubmit">
        <button className="lbPrimary" disabled={!stars || pending}>
          {pending ? "Saving…" : initialStars ? "Update review" : "Post review"}
        </button>
        <span role="status">{message || "Reviews are public. You can edit yours in this browser."}</span>
      </div>
    </form>
  );
}
