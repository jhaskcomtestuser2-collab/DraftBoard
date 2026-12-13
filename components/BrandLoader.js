import { BrandMark } from "./Icons";

export default function BrandLoader({
  label = "Loading workspace",
  fullScreen = true,
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center bg-background px-4 ${
        fullScreen ? "min-h-screen w-full" : "min-h-[360px] w-full rounded-2xl"
      }`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="relative flex flex-col items-center">
        {/* Subtle ambient halo */}
        <div
          className="pointer-events-none absolute -inset-6 rounded-full bg-accent/10 blur-2xl"
          aria-hidden="true"
        />

        {/* Brand mark */}
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-12px_rgba(47,85,255,0.22)]">
          <BrandMark className="h-9 w-9 animate-pulse" />
        </div>

        {/* Wordmark */}
        <p className="relative mt-4 text-sm font-semibold tracking-tight text-foreground">
          Draftboard
        </p>

        {/* Smooth indeterminate hairline bar */}
        <div className="relative mt-3 h-[3px] w-40 overflow-hidden rounded-full bg-border/80">
          <div
            className="h-full w-1/2 rounded-full bg-accent"
            style={{
              animation: "draftboard-slide 1.25s cubic-bezier(0.45, 0, 0.55, 1) infinite",
            }}
          />
        </div>

        {/* Status label */}
        <p className="relative mt-3 font-mono text-[11px] tracking-wide text-muted">
          {label}
        </p>
      </div>

      <style>{`
        @keyframes draftboard-slide {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(65%); }
          100% { transform: translateX(220%); }
        }
      `}</style>
    </div>
  );
}
