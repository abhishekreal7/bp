"use client";

import { useEffect, useRef } from "react";

export function ClaimCrown({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<ReturnType<typeof import("./claim-crown-scene").mountClaimCrown>>(null);
  const activeRef = useRef(active);

  useEffect(() => {
    activeRef.current = active;
    sceneRef.current?.setActive(active);
  }, [active]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !window.matchMedia) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;

    void import("./claim-crown-scene")
      .then(({ mountClaimCrown }) => {
        if (cancelled) return;
        const scene = mountClaimCrown(canvas, motion);
        scene.setActive(activeRef.current);
        sceneRef.current = scene;
      })
      .catch(() => {
        // The static artwork remains visible when WebGL is unavailable.
      });

    return () => {
      cancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  return <canvas className="lbClaimCrownCanvas" ref={canvasRef} aria-hidden="true" />;
}
