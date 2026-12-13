"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { IconCanvas, IconDoc } from "./Icons";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" },
];

const BAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-amber-500",
  "bg-violet-600",
  "bg-rose-500",
  "bg-cyan-600",
  "bg-slate-600",
  "bg-indigo-600",
];

function formatRelative(dateStr) {
  const diffMin = Math.round((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

function ResponseAreaChart({ data = [] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.count));
  const width = 520;
  const height = 160;
  const padX = 16;
  const padY = 18;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = useMemo(() => {
    if (data.length === 0) return [];
    return data.map((d, i) => {
      const x =
        data.length === 1
          ? width / 2
          : padX + (i / (data.length - 1)) * innerW;
      const y = height - padY - (d.count / maxVal) * innerH;
      return { x, y, ...d };
    });
  }, [data, innerH, innerW, maxVal]);

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
          height - padY
        } L ${points[0].x.toFixed(1)} ${height - padY} Z`
      : "";

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible"
        role="img"
        aria-label="Form response trend chart"
      >
        <defs>
          <linearGradient id="respFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2f55ff" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2f55ff" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((t) => {
          const y = height - padY - t * innerH;
          return (
            <line
              key={t}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="currentColor"
              className="text-border"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
          );
        })}
        {areaPath && <path d={areaPath} fill="url(#respFill)" />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="#2f55ff"
            strokeWidth="2.2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {points.map((p) => (
          <g key={p.date}>
            <circle cx={p.x} cy={p.y} r="3" fill="#2f55ff" />
            <title>
              {p.label}: {p.count} responses
            </title>
          </g>
        ))}
      </svg>
      <div className="mt-1 flex justify-between px-2 font-mono text-[10px] text-muted">
        <span>{data[0]?.label || ""}</span>
        <span>{data[Math.floor(data.length / 2)]?.label || ""}</span>
        <span>{data[data.length - 1]?.label || ""}</span>
      </div>
    </div>
  );
}

export default function AnalyticsClient() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/analytics?days=${days}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || "Unable to load analytics");
        return json;
      })
      .then((json) => {
        if (active) {
          setData(json);
          setError("");
        }
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [days]);

  const maxVelocity = useMemo(() => {
    if (!data?.taskVelocity?.length) return 1;
    return Math.max(
      1,
      ...data.taskVelocity.map((d) => Math.max(d.created, d.completed))
    );
  }, [data]);

  const totalDbStatus = useMemo(() => {
    if (!data?.databaseBreakdown?.length) return 0;
    return data.databaseBreakdown.reduce((sum, item) => sum + item.count, 0);
  }, [data]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6 sm:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Analytics
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
            Workspace Analytics
          </h1>
          <p className="mt-1 text-sm text-muted">
            Live task velocity, overdue rate, database status breakdowns, form trends, and workspace activity.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-border bg-surface p-0.5 text-xs">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => {
                if (r.days !== days) {
                  setLoading(true);
                  setDays(r.days);
                }
              }}
              className={`rounded-lg px-3 py-1.5 font-medium transition-all ${
                days === r.days
                  ? "bg-foreground text-surface shadow-xs"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading || !data ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : (
        <>
          {/* KPI Summary Row */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Task completion
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                {data.summary.completionRate}%
              </p>
              <p className="mt-1 text-xs text-muted">
                {data.taskStatus.done} of {data.summary.totalTasks} tasks done
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Overdue rate
              </p>
              <p
                className={`mt-2 text-2xl font-bold tabular-nums ${
                  data.summary.overdueCount > 0
                    ? "text-rose-600"
                    : "text-foreground"
                }`}
              >
                {data.summary.overdueRate}%
              </p>
              <p className="mt-1 text-xs text-muted">
                {data.summary.overdueCount} overdue tasks
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Form responses
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                {data.summary.totalResponses}
              </p>
              <p className="mt-1 text-xs text-muted">
                Across {data.summary.totalForms} forms
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Active content
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                {data.summary.totalFiles + data.summary.totalDatabases}
              </p>
              <p className="mt-1 text-xs text-muted">
                {data.summary.docsCount} docs · {data.summary.canvasesCount} canvases · {data.summary.totalDatabases} DBs
              </p>
            </div>
          </section>

          {/* Charts Row: Task Velocity + Form Response Trends */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Task Velocity Bar Chart */}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Task velocity
                  </h2>
                  <p className="text-xs text-muted">
                    Created vs completed over the last {days} days
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                    Created
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    Done
                  </span>
                </div>
              </div>

              <div className="flex h-44 items-end gap-1 pt-2">
                {data.taskVelocity.map((day) => {
                  const createdH = (day.created / maxVelocity) * 100;
                  const doneH = (day.completed / maxVelocity) * 100;
                  return (
                    <div
                      key={day.date}
                      title={`${day.label} — Created: ${day.created}, Done: ${day.completed}`}
                      className="flex h-full flex-1 items-end justify-center gap-0.5"
                    >
                      <div
                        className="w-full max-w-[10px] rounded-t bg-slate-300/90 transition-all"
                        style={{ height: `${Math.max(day.created > 0 ? 8 : 2, createdH)}%` }}
                      />
                      <div
                        className="w-full max-w-[10px] rounded-t bg-emerald-600 transition-all"
                        style={{ height: `${Math.max(day.completed > 0 ? 8 : 2, doneH)}%` }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex justify-between font-mono text-[10px] text-muted">
                <span>{data.taskVelocity[0]?.label || ""}</span>
                <span>
                  {data.taskVelocity[Math.floor(data.taskVelocity.length / 2)]
                    ?.label || ""}
                </span>
                <span>
                  {data.taskVelocity[data.taskVelocity.length - 1]?.label || ""}
                </span>
              </div>
            </div>

            {/* Form Response Trends */}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Form response trends
                  </h2>
                  <p className="text-xs text-muted">
                    Daily submissions over the last {days} days
                  </p>
                </div>
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-medium text-accent">
                  {data.summary.totalResponses} total
                </span>
              </div>
              <ResponseAreaChart data={data.responseTrends} />
            </div>
          </section>

          {/* Breakdown Row: Task Status + Database Status */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Task Status Breakdown */}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h2 className="text-sm font-semibold text-foreground">
                Task status &amp; overdue rate
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Distribution across Todo, In Progress, Done, and Overdue
              </p>

              {/* Stacked Progress Bar */}
              <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-muted">
                {data.summary.totalTasks > 0 && (
                  <>
                    <div
                      className="bg-emerald-600"
                      style={{
                        width: `${(data.taskStatus.done / data.summary.totalTasks) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-amber-500"
                      style={{
                        width: `${(data.taskStatus.inProgress / data.summary.totalTasks) * 100}%`,
                      }}
                    />
                    <div
                      className="bg-slate-400"
                      style={{
                        width: `${(data.taskStatus.todo / data.summary.totalTasks) * 100}%`,
                      }}
                    />
                  </>
                )}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Todo", val: data.taskStatus.todo, dot: "bg-slate-400" },
                  { label: "In Progress", val: data.taskStatus.inProgress, dot: "bg-amber-500" },
                  { label: "Done", val: data.taskStatus.done, dot: "bg-emerald-600" },
                  { label: "Overdue", val: data.taskStatus.overdue, dot: "bg-rose-500" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-xl border border-border/80 bg-background/60 p-3"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span className={`h-2 w-2 rounded-full ${s.dot}`} />
                      {s.label}
                    </div>
                    <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
                      {s.val}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Database Status Breakdown */}
            <div className="rounded-2xl border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Database status breakdowns
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Aggregated across {data.summary.totalDatabases} databases ({data.summary.totalDbRows} rows)
                  </p>
                </div>
                <Link
                  href="/dashboard/databases"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Open DBs
                </Link>
              </div>

              {data.databaseBreakdown.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-border bg-background/50 px-4 py-8 text-center text-xs text-muted">
                  No status or select values found in your databases yet.
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {data.databaseBreakdown.map((item, idx) => {
                    const pct = totalDbStatus
                      ? Math.round((item.count / totalDbStatus) * 100)
                      : 0;
                    return (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-foreground">
                            {item.label}
                          </span>
                          <span className="font-mono text-[11px] text-muted">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className={`h-full rounded-full ${BAR_COLORS[idx % BAR_COLORS.length]}`}
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Activity Row: Most Active Files & Workspaces */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-border bg-surface p-5 lg:col-span-7">
              <h2 className="text-sm font-semibold text-foreground">
                Most active files
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Recently updated documents and canvases
              </p>

              {data.activeFiles.length === 0 ? (
                <p className="mt-4 text-xs text-muted">No files yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-border/70">
                  {data.activeFiles.map((file) => {
                    const isCanvas = file.type === "canvas";
                    return (
                      <li key={file.id}>
                        <Link
                          href={file.href}
                          className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:text-accent"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                                isCanvas
                                  ? "border-amber-500/20 bg-amber-500/10 text-amber-600"
                                  : "border-blue-500/20 bg-blue-500/10 text-blue-600"
                              }`}
                            >
                              {isCanvas ? (
                                <IconCanvas className="h-3.5 w-3.5" />
                              ) : (
                                <IconDoc className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <span className="truncate text-xs font-medium text-foreground">
                              {file.title}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-muted">
                            {formatRelative(file.updatedAt)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    Most active workspaces
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Ranked by active documents &amp; canvases
                  </p>
                </div>
                <Link
                  href="/dashboard/workspaces"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Manage
                </Link>
              </div>

              {data.activeWorkspaces.length === 0 ? (
                <p className="mt-4 text-xs text-muted">No workspaces yet.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {data.activeWorkspaces.map((ws) => (
                    <li
                      key={ws.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {ws.name}
                        </p>
                        <p className="text-[11px] text-muted">
                          {ws.isPersonal ? "Personal" : "Organization"} ·{" "}
                          {ws.memberCount}{" "}
                          {ws.memberCount === 1 ? "member" : "members"}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] font-medium text-foreground">
                        {ws.fileCount} files
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
