"use client";

import { ArrowLeft, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "#f8fafc",
        color: "#0f172a",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: 460,
          width: "100%",
          padding: 28,
          background: "#ffffff",
          border: "1px solid #e2e8f0",
          borderRadius: 16,
          boxShadow: "0 8px 24px -12px rgba(15, 23, 42, 0.14)",
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 650 }}>
          Something went wrong
        </h1>
        <p style={{ margin: "0 0 20px", fontSize: 14, color: "#475569", lineHeight: 1.5 }}>
          An unexpected error occurred while loading this page. Try refreshing or return to the leaderboard.
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#0f172a",
              color: "#ffffff",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Try again
          </button>
          <a
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "9px 14px",
              borderRadius: 10,
              border: "1px solid #cbd5e1",
              background: "#ffffff",
              color: "#0f172a",
              fontSize: 13.5,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Leaderboard
          </a>
        </div>
      </div>
    </div>
  );
}
