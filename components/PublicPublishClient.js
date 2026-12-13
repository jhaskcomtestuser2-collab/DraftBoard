"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandMark, IconLock } from "./Icons";

export default function PublicPublishClient({ slug }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [meta, setMeta] = useState({ title: "", type: "document" });
  const [page, setPage] = useState(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/p/${slug}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Page unavailable");
        return d;
      })
      .then((d) => {
        if (!active) return;
        if (d.requiresPassword) {
          setRequiresPassword(true);
          setMeta({ title: d.title, type: d.type });
        } else {
          setPage(d.page);
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [slug]);

  const unlock = async (e) => {
    e.preventDefault();
    setError("");
    const res = await fetch(`/api/p/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Incorrect password");
      return;
    }
    setRequiresPassword(false);
    setPage(d.page);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Loading published page…
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <form
          onSubmit={unlock}
          className="w-full max-w-sm rounded-2xl border border-border bg-surface p-7 text-center canvas-shadow"
        >
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <IconLock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold text-foreground">
            {meta.title || "Protected Page"}
          </h1>
          <p className="mt-1 text-xs text-muted">
            Enter the password to view this published {meta.type}.
          </p>
          {error && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
              {error}
            </p>
          )}
          <input
            type="password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="mt-4 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button
            type="submit"
            className="mt-3 w-full rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-white hover:bg-foreground/90"
          >
            Unlock page
          </button>
        </form>
      </div>
    );
  }

  if (!page) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6 text-center">
        <div className="max-w-sm rounded-2xl border border-border bg-surface p-8">
          <p className="text-base font-semibold text-foreground">
            {error || "Page not found"}
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-xs font-medium text-accent hover:underline"
          >
            Go to Draftboard →
          </Link>
        </div>
      </div>
    );
  }

  const objects =
    page.type === "canvas"
      ? Array.isArray(page.content?.objects)
        ? page.content.objects
        : []
      : [];
  const edges =
    page.type === "canvas"
      ? Array.isArray(page.content?.edges)
        ? page.content.edges
        : []
      : [];

  return (
    <div className="min-h-screen bg-[#f5f4f0]">
      <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <BrandMark className="h-5 w-5" />
          Draftboard
        </Link>
        <span className="truncate px-3 text-xs font-medium text-muted">
          {page.title} · Read-only
        </span>
        <Link
          href="/sign-up"
          className="rounded-md bg-foreground px-2.5 py-1 text-[11px] font-medium text-white"
        >
          Create your own
        </Link>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {page.type === "document" ? (
          <article className="mx-auto max-w-[210mm] rounded-xl border border-border bg-surface p-8 shadow-sm sm:p-14">
            <h1 className="mb-6 text-3xl font-semibold tracking-tight text-foreground">
              {page.title}
            </h1>
            <div
              className="tiptap"
              dangerouslySetInnerHTML={{
                __html: typeof page.content === "string" ? page.content : "",
              }}
            />
          </article>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-border bg-[#fafaf8] dot-grid p-4 shadow-sm">
            <h1 className="mb-3 px-2 text-lg font-semibold text-foreground">
              {page.title}
            </h1>
            <svg viewBox="0 0 960 540" className="h-[540px] w-full">
              {edges.map((e) => {
                const a = objects.find((o) => o.id === e.from);
                const b = objects.find((o) => o.id === e.to);
                if (!a || !b) return null;
                return (
                  <line
                    key={e.id}
                    x1={a.x + (a.width || 120) / 2}
                    y1={a.y + (a.height || 80) / 2}
                    x2={b.x + (b.width || 120) / 2}
                    y2={b.y + (b.height || 80) / 2}
                    stroke="#64748b"
                    strokeWidth="2"
                  />
                );
              })}
              {objects.map((o) => {
                if (o.type === "path" || o.type === "image") return null;
                return (
                  <g key={o.id}>
                    <rect
                      x={o.x}
                      y={o.y}
                      width={o.width || 140}
                      height={o.height || 80}
                      rx="10"
                      fill={o.fill === "transparent" ? "#f3f1ec" : o.fill || "#fef3c7"}
                      stroke={o.stroke === "transparent" ? "#94a3b8" : o.stroke || "#94a3b8"}
                      strokeWidth="1.5"
                    />
                    {o.text && (
                      <text
                        x={o.x + (o.width || 140) / 2}
                        y={o.y + (o.height || 80) / 2}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="13"
                        fill="#141413"
                      >
                        {String(o.text).slice(0, 28)}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </main>
    </div>
  );
}
