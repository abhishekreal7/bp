"use client";
import { useEffect, useState, useRef } from "react";
// Treat a successful snapshot as a heartbeat even when a proxy buffers SSE.
export function useLive(
  refresh: () => Promise<number | void>,
  slot?: string,
  initial = 0,
  enabled = true,
  streamUpdates = true,
) {
  const ref = useRef(refresh);
  ref.current = refresh;
  const [online, set] = useState(false),
    [now, clock] = useState(initial);
  useEffect(() => {
    if (!enabled) return;
    let stopped = false,
      offset = 0,
      last = 0,
      lastEvent = 0,
      inflight = 0,
      queued = false;
    function beat(server: number) {
      last = Date.now();
      offset = server - last;
      set(true);
      clock(server);
    }
    async function sync() {
      if (stopped) return;
      if (inflight && Date.now() - inflight < 8000) {
        queued = true;
        return;
      }
      const start = (inflight = Date.now());
      try {
        const time = await ref.current();
        if (!stopped && start === inflight && time) beat(time);
      } catch {
        if (!stopped && Date.now() - last > 9000) set(false);
      } finally {
        if (inflight === start) {
          inflight = 0;
          if (queued) {
            queued = false;
            void sync();
          }
        }
      }
    }
    void sync();
    const src =
      streamUpdates && typeof EventSource !== "undefined"
        ? new EventSource("/api/live" + (slot ? "?slot=" + slot : ""))
        : null;
    src?.addEventListener("clock", (e) => {
      lastEvent = Date.now();
      beat(Number(e.data));
    });
    src?.addEventListener("change", () => {
      lastEvent = Date.now();
      void sync();
    });
    if (src)
      src.onerror = () => {
        lastEvent = 0;
        void sync();
      };
    const timer = setInterval(() => {
      clock(Date.now() + offset);
      if (Date.now() - last > 25000) set(false);
    }, 1000);
    let n = 0;
    const poll = setInterval(() => {
      if (Date.now() - lastEvent > 18000 || ++n % 6 === 0) void sync();
    }, 3500);
    window.addEventListener("online", sync);
    return () => {
      stopped = true;
      clearInterval(timer);
      clearInterval(poll);
      src?.close();
      window.removeEventListener("online", sync);
    };
  }, [slot, enabled, streamUpdates]);
  return { now, online };
}
