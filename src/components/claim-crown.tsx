"use client";

import { useEffect, useRef } from "react";

export function ClaimCrown() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !window.matchMedia) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let cancelled = false;

    void import("./claim-crown-scene")
      .then(({ mountClaimCrown }) => {
        if (!cancelled) dispose = mountClaimCrown(canvas, motion);
      })
      .catch(() => {
        // The static artwork remains visible when WebGL is unavailable.
      });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return <canvas className="lbClaimCrownCanvas" ref={canvasRef} aria-hidden="true" />;
}
