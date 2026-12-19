"use client";

import { useState } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { request } from "./ui";

export function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  return (
    <section className="lbNewsletter">
      <h2>
        <Mail aria-hidden="true" /> Get the top SaaS tools every Monday
      </h2>
      <p>New #1s and paid listings from Bidapest.</p>
      {done ? (
        <p role="status">{done}</p>
      ) : (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (sending) return;
            setSending(true);
            setError("");
            try {
              const result = await request("/api/newsletter", { email });
              setDone(
                result.sandbox
                  ? "Signup saved in sandbox. Email delivery is off."
                  : "Check your email for a confirmation link.",
              );
            } catch (error) {
              setError((error as Error).message);
            } finally {
              setSending(false);
            }
          }}
        >
          <input
            type="email"
            autoComplete="email"
            required
            aria-label="Newsletter email"
            placeholder="Your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <button className="lbSecondary" disabled={sending} type="submit">
            {sending ? "Sending…" : "Subscribe"}{" "}
            <ArrowRight aria-hidden="true" />
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
