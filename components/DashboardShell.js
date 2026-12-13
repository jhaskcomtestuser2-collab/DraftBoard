"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  BrandMark,
  IconCanvas,
  IconCheck,
  IconClock,
  IconClose,
  IconDoc,
  IconLayers,
  IconList,
  IconMenu,
  IconSearch,
  IconTrash,
  IconUsers,
  IconZap,
} from "./Icons";

const SIDEBAR_LINKS = [
  { href: "/dashboard", label: "Recent files", icon: IconClock, exact: true },
  { href: "/dashboard/documents", label: "Documents", icon: IconDoc, exact: false },
  { href: "/dashboard/canvases", label: "Canvases", icon: IconCanvas, exact: false },
  { href: "/dashboard/studio", label: "Design Studio", icon: IconLayers, exact: false },
  { href: "/dashboard/tasks", label: "Tasks", icon: IconCheck, exact: false },
  { href: "/dashboard/databases", label: "Databases", icon: IconLayers, exact: false },
  { href: "/dashboard/forms", label: "Forms & Surveys", icon: IconList, exact: false },
  { href: "/dashboard/analytics", label: "Analytics", icon: IconZap, exact: false },
  { href: "/dashboard/shared", label: "Shared with you", icon: IconUsers, exact: false },
  { href: "/dashboard/workspaces", label: "Workspaces & Teams", icon: IconLayers, exact: false },
  { href: "/dashboard/trash", label: "Trash", icon: IconTrash, exact: false },
];

export default function DashboardShell({ children }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWsId, setActiveWsId] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/workspaces")
      .then((r) => (r.ok ? r.json() : { workspaces: [] }))
      .then((data) => {
        if (!active) return;
        const list = data.workspaces || [];
        setWorkspaces(list);
        const saved =
          typeof window !== "undefined"
            ? window.localStorage.getItem("draftboard:workspaceId")
            : null;
        if (saved && list.some((w) => w.id === saved)) {
          setActiveWsId(saved);
        } else if (list[0]) {
          setActiveWsId(list[0].id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleWorkspaceChange = (e) => {
    const nextId = e.target.value;
    setActiveWsId(nextId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("draftboard:workspaceId", nextId);
      window.dispatchEvent(new CustomEvent("draftboard:workspace-changed", { detail: nextId }));
    }
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <Link
          href="/"
          className="mb-4 flex items-center gap-2.5 px-2 py-1 text-foreground"
        >
          <BrandMark className="h-7 w-7" />
          <span className="text-[15px] font-semibold tracking-tight">
            Draftboard
          </span>
        </Link>

        {/* Global Search Trigger */}
        <button
          type="button"
          onClick={() =>
            window.dispatchEvent(new CustomEvent("draftboard:open-command-palette"))
          }
          className="mb-3 flex w-full items-center justify-between rounded-xl border border-border bg-background px-2.5 py-2 text-xs text-muted transition hover:border-foreground/20 hover:text-foreground"
        >
          <span className="inline-flex items-center gap-2">
            <IconSearch className="h-3.5 w-3.5" />
            Search…
          </span>
          <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[9px]">
            ⌘K
          </kbd>
        </button>

        {/* Workspace Switcher */}
        {workspaces.length > 0 && (
          <div className="mb-5">
            <select
              value={activeWsId}
              onChange={handleWorkspaceChange}
              aria-label="Switch workspace"
              className="w-full rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-semibold text-foreground outline-none focus:border-accent"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name} ({ws.role})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
          Workspace
        </div>

        <nav className="space-y-1" aria-label="Dashboard navigation">
          {SIDEBAR_LINKS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
                  active
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:bg-surface-muted hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Profile Menu */}
      <div className="border-t border-border pt-4">
        <div className="flex items-center justify-between rounded-xl px-2 py-1.5">
          <Suspense
            fallback={
              <div className="h-8 w-32 animate-pulse rounded-lg bg-surface-muted" />
            }
          >
            <div className="flex items-center gap-2.5">
              <UserButton
                showName
                appearance={{
                  elements: {
                    rootBox: "w-full",
                    userButtonBox: "flex-row-reverse gap-2.5",
                    userButtonOuterIdentifier:
                      "text-sm font-medium text-foreground truncate max-w-[140px]",
                    avatarBox: "h-8 w-8",
                  },
                }}
              />
            </div>
          </Suspense>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-surface lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-foreground/35 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-border bg-surface shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-muted hover:bg-surface-muted hover:text-foreground"
              aria-label="Close navigation"
            >
              <IconClose className="h-4 w-4" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg p-1.5 text-foreground hover:bg-surface-muted"
              aria-label="Open menu"
            >
              <IconMenu className="h-5 w-5" />
            </button>
            <BrandMark className="h-6 w-6" />
            <span className="text-sm font-semibold tracking-tight">
              Draftboard
            </span>
          </div>

          <Suspense fallback={<div className="h-7 w-7 rounded-full bg-surface-muted" />}>
            <UserButton />
          </Suspense>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
