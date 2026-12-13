"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "./Icons";

const DURATION_MS = 3500;
const STATUS_STEPS = [
  "Initializing workspace",
  "Loading editor & canvas",
  "Syncing templates & fonts",
  "Ready",
];

export default function HomeSplash() {
  const [phase, setPhase] = useState("visible"); // visible | fading | done
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const start = performance.now();
    let rafId;
    const tick = (now) => {
      const elapsed = now - start;
      const pct = Math.min(100, (elapsed / DURATION_MS) * 100);
      setProgress(pct);
      if (elapsed < DURATION_MS) {
        rafId = requestAnimationFrame(tick);
      } else {
        setPhase("fading");
      }
    };
    rafId = requestAnimationFrame(tick);

    const fadeTimer = setTimeout(() => {
      setPhase("done");
      document.body.style.overflow = prevOverflow;
    }, DURATION_MS + 420);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(fadeTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  if (phase === "done") return null;

  const stepIndex =
    progress < 30 ? 0 : progress < 65 ? 1 : progress < 95 ? 2 : 3;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background px-4 transition-opacity duration-400 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
      role="status"
      aria-live="polite"
      aria-label="Loading Draftboard"
    >
      <div className="relative flex flex-col items-center">
        {/* Ambient halo */}
        <div
          className="pointer-events-none absolute -inset-8 rounded-full bg-accent/12 blur-3xl"
          aria-hidden="true"
        />

        {/* Brand mark */}
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_40px_-14px_rgba(47,85,255,0.28)]">
          <BrandMark className="h-10 w-10" />
        </div>

        {/* Wordmark */}
        <p className="relative mt-5 text-base font-semibold tracking-tight text-foreground">
          Draftboard
        </p>
        <p className="relative mt-1 text-xs text-muted">
          Docs, Canvas, Databases, Tasks &amp; Forms
        </p>

        {/* Smooth 3.5s progress bar */}
        <div className="relative mt-5 h-[3px] w-48 overflow-hidden rounded-full bg-border">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Step label & percentage */}
        <div className="relative mt-3 flex w-48 items-center justify-between font-mono text-[10px] text-muted">
          <span>{STATUS_STEPS[stepIndex]}</span>
          <span className="tabular-nums">{Math.round(progress)}%</span>
        </div>
      </div>
    </div>
  );
}
