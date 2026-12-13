"use client";

import { useEffect, useState } from "react";
import { IconClose } from "./Icons";

const CONFETTI_COLORS = ["#2f55ff", "#f59e0b", "#10b981", "#e11d48", "#8b5cf6"];

function getTextEffectStyle(el) {
  if (el.effect === "shadow") return { textShadow: "0 4px 14px rgba(0,0,0,0.28)" };
  if (el.effect === "neon") {
    const glow = el.color || "#2f55ff";
    return { textShadow: `0 0 10px ${glow}, 0 0 24px ${glow}` };
  }
  if (el.effect === "outline") {
    return {
      color: "transparent",
      WebkitTextStroke: `2px ${el.color || "#141413"}`,
    };
  }
  return {};
}

export default function StudioPresenterOverlay({
  open,
  onClose,
  pages = [],
  width = 1280,
  height = 720,
  initialIndex = 0,
}) {
  const [index, setIndex] = useState(initialIndex);
  const [showNotes, setShowNotes] = useState(false);
  const [blurred, setBlurred] = useState(false);
  const [curtain, setCurtain] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [countdown, setCountdown] = useState(0);
  const [confettiKey, setConfettiKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " ") {
        setIndex((i) => Math.min(pages.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        setIndex((i) => Math.max(0, i - 1));
      }
      if (e.key.toLowerCase() === "b") setBlurred((v) => !v);
      if (e.key.toLowerCase() === "c") setCurtain((v) => !v);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose, pages.length]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [countdown]);

  if (!open || pages.length === 0) return null;

  const page = pages[index] || pages[0];
  const scale = Math.min(960 / width, 540 / height);
  const mins = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const secs = String(elapsed % 60).padStart(2, "0");

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-[#0f0f0e] text-white">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold">Presenter View</span>
          <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px]">
            {index + 1} / {pages.length}
          </span>
          <span className="font-mono text-[11px] text-white/60">
            {mins}:{secs}
          </span>
          {countdown > 0 && (
            <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] text-amber-300">
              Timer {countdown}s
            </span>
          )}
        </div>

        {/* Magic Shortcuts */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setBlurred((v) => !v)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              blurred ? "bg-accent text-white" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            Blur (B)
          </button>
          <button
            type="button"
            onClick={() => setCurtain((v) => !v)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              curtain ? "bg-accent text-white" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            Curtain (C)
          </button>
          <button
            type="button"
            onClick={() => setCountdown((c) => (c > 0 ? 0 : 60))}
            className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium hover:bg-white/20"
          >
            {countdown > 0 ? "Stop timer" : "60s timer"}
          </button>
          <button
            type="button"
            onClick={() => setConfettiKey((k) => k + 1)}
            className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-medium hover:bg-white/20"
          >
            Confetti
          </button>
          <button
            type="button"
            onClick={() => setShowNotes((v) => !v)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              showNotes ? "bg-white text-black" : "bg-white/10 hover:bg-white/20"
            }`}
          >
            Notes
          </button>
          <button
            type="button"
            onClick={onClose}
            className="ml-2 rounded-lg bg-white/10 p-1.5 hover:bg-white/20"
            aria-label="Exit presentation"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-6">
        <div
          key={`${page.id}-${index}`}
          className="relative overflow-hidden rounded-xl shadow-2xl transition-all duration-500"
          style={{
            width: width * scale,
            height: height * scale,
            background: page.background || "#ffffff",
            backgroundSize: page.backgroundSize || "auto",
            filter: blurred ? "blur(18px)" : "none",
          }}
        >
          <div
            className="origin-top-left"
            style={{
              width,
              height,
              transform: `scale(${scale})`,
              position: "relative",
            }}
          >
            {(page.elements || [])
              .filter((el) => el.visible !== false)
              .map((el) => (
                <div
                  key={el.id}
                  style={{
                    position: "absolute",
                    left: el.x,
                    top: el.y,
                    width: el.width,
                    height: el.height,
                    opacity: el.opacity ?? 1,
                    transform: `rotate(${el.rotation || 0}deg)`,
                  }}
                >
                  {el.type === "text" && (
                    <div
                      className="flex h-full w-full items-center justify-center whitespace-pre-wrap p-2"
                      style={{
                        fontSize: el.fontSize || 32,
                        fontWeight: el.fontWeight || 600,
                        fontFamily: el.fontFamily || "system-ui, sans-serif",
                        color: el.color || "#141413",
                        textAlign: el.textAlign || "center",
                        letterSpacing: `${el.letterSpacing || 0}px`,
                        lineHeight: el.lineHeight || 1.2,
                        backgroundColor: el.bgPill || "transparent",
                        borderRadius: el.bgPill && el.bgPill !== "transparent" ? 16 : 0,
                        ...getTextEffectStyle(el),
                      }}
                    >
                      {el.text}
                    </div>
                  )}
                  {el.type === "shape" && (
                    <div
                      className="h-full w-full"
                      style={{
                        background: el.fill || "#ffffff",
                        border: `${el.strokeWidth || 0}px solid ${el.stroke || "transparent"}`,
                        borderRadius:
                          el.shape === "circle" ? "9999px" : `${el.borderRadius ?? 16}px`,
                      }}
                    />
                  )}
                  {el.type === "image" && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={el.src}
                      alt={el.name || ""}
                      className="h-full w-full object-cover"
                      style={{
                        borderRadius: `${el.borderRadius ?? 0}px`,
                        filter: `brightness(${el.brightness ?? 100}%) contrast(${el.contrast ?? 100}%) saturate(${el.saturate ?? 100}%) blur(${el.blur ?? 0}px) grayscale(${el.grayscale ?? 0}%)`,
                        transform: `scaleX(${el.flipH ? -1 : 1}) scaleY(${el.flipV ? -1 : 1})`,
                      }}
                    />
                  )}
                </div>
              ))}
          </div>
        </div>

        {/* Curtain Reveal Overlay */}
        {curtain && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/95 text-sm font-medium tracking-widest uppercase text-white/60">
            Screen Hidden · Press C to reveal
          </div>
        )}

        {/* Confetti Burst (pure CSS circles/squares) */}
        {confettiKey > 0 && (
          <div
            key={confettiKey}
            className="pointer-events-none fixed inset-0 overflow-hidden"
          >
            {Array.from({ length: 28 }).map((_, i) => (
              <span
                key={i}
                className="absolute top-0 h-2.5 w-2.5 rounded-sm"
                style={{
                  left: `${(i * 3.7) % 100}%`,
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  animation: `studio-confetti ${1.4 + (i % 5) * 0.22}s ease-out forwards`,
                }}
              />
            ))}
          </div>
        )}

        {/* Speaker Notes Drawer */}
        {showNotes && (
          <aside className="ml-6 h-[70vh] w-72 shrink-0 overflow-y-auto rounded-2xl border border-white/10 bg-[#1a1a19] p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-white/50">
              Speaker Notes
            </p>
            <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-white/85">
              {page.speakerNotes || "No speaker notes for this slide."}
            </p>
          </aside>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center justify-center gap-3 border-t border-white/10 py-3">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="rounded-xl bg-white/10 px-4 py-1.5 text-xs font-medium hover:bg-white/20 disabled:opacity-30"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={index >= pages.length - 1}
          onClick={() => setIndex((i) => Math.min(pages.length - 1, i + 1))}
          className="rounded-xl bg-accent px-4 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-30"
        >
          Next slide
        </button>
      </div>

      <style>{`
        @keyframes studio-confetti {
          0% { transform: translateY(-20px) rotate(0deg); opacity: 1; }
          100% { transform: translateY(100vh) rotate(540deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
