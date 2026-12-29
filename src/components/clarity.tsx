"use client";

import { useEffect } from "react";

const CLARITY_ID = "100q13bctcx";
const PRIVATE_PREFIXES = [
  "/manage",
  "/dashboard",
  "/receipt",
  "/sandbox",
  "/checkout",
  "/slot",
];

declare global {
  interface Window {
    clarity?: ((...args: unknown[]) => void) & { q?: unknown[][] };
  }
}

export function Clarity() {
  useEffect(() => {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") return;
    const path = window.location.pathname;
    if (PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix + "/"))) {
      return;
    }
    if (document.querySelector('script[src^="https://www.clarity.ms/tag/"]')) return;
    window.clarity =
      window.clarity ||
      function (...args: unknown[]) {
        (window.clarity!.q = window.clarity!.q || []).push(args);
      };
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.clarity.ms/tag/" + CLARITY_ID;
    document.head.appendChild(script);
  }, []);

  return null;
}
