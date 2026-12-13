"use client";

import { Show, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState } from "react";
import { BrandMark, IconClose, IconMenu } from "./Icons";

const NAV_LINKS = [
  { href: "/", label: "Product" },
  { href: "/features", label: "Features" },
  { href: "/about", label: "About" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-foreground transition hover:opacity-85"
          >
            <BrandMark className="h-7 w-7" />
            <span className="text-[15px] font-semibold tracking-tight">
              Draftboard
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-surface-muted text-foreground"
                      : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          <Suspense
            fallback={
              <div className="h-9 w-36 animate-pulse rounded-lg bg-surface-muted" />
            }
          >
            <Show when="signed-out">
              <Link
                href="/sign-in"
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-foreground/90"
              >
                Get started
              </Link>
            </Show>
            <Show when="signed-in">
              <Link
                href="/dashboard"
                className="rounded-lg bg-foreground px-3.5 py-1.5 text-sm font-medium text-white shadow-xs transition hover:bg-foreground/90"
              >
                Dashboard
              </Link>
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "h-8 w-8",
                  },
                }}
              />
            </Show>
          </Suspense>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg p-2 text-foreground transition hover:bg-surface-muted md:hidden"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <IconClose /> : <IconMenu />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 pb-5 pt-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium ${
                    active
                      ? "bg-surface-muted text-foreground"
                      : "text-muted hover:bg-surface-muted/60 hover:text-foreground"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
            <Suspense fallback={null}>
              <Show when="signed-out">
                <Link
                  href="/sign-in"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-center text-sm font-medium text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-lg bg-foreground px-4 py-2.5 text-center text-sm font-medium text-white"
                >
                  Get started
                </Link>
              </Show>
              <Show when="signed-in">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="w-full rounded-lg bg-foreground px-4 py-2.5 text-center text-sm font-medium text-white"
                >
                  Open Dashboard
                </Link>
                <div className="flex items-center gap-3 px-2 py-1">
                  <UserButton />
                  <span className="text-sm font-medium text-foreground">
                    Account
                  </span>
                </div>
              </Show>
            </Suspense>
          </div>
        </div>
      )}
    </header>
  );
}
