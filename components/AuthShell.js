import Link from "next/link";
import { BrandMark, IconCanvas, IconCheck, IconDoc, IconUsers } from "./Icons";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      {/* Left Brand Showcase Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-10 lg:col-span-5 lg:flex">
        <div
          className="pointer-events-none absolute inset-0 dot-grid opacity-55 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_80%)]"
          aria-hidden="true"
        />

        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5 text-foreground">
            <BrandMark className="h-8 w-8" />
            <span className="text-base font-semibold tracking-tight">Draftboard</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-sm">
          <span className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted">
            Secured by Clerk
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">{subtitle}</p>

          <ul className="mt-8 space-y-3 text-sm text-foreground">
            {[
              { icon: IconDoc, text: "Structured word documents with live comments" },
              { icon: IconCanvas, text: "Infinite visual canvas with smart connectors" },
              { icon: IconUsers, text: "Real-time multiplayer sync across your team" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>{item.text}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-muted">
          <IconCheck className="h-3.5 w-3.5 text-emerald-600" />
          Email, Google &amp; GitHub sign-in supported
        </div>
      </div>

      {/* Right Clerk Component Panel */}
      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-6 lg:col-span-7">
        <div className="mb-6 lg:hidden">
          <Link href="/" className="inline-flex items-center gap-2.5 text-foreground">
            <BrandMark className="h-8 w-8" />
            <span className="text-base font-semibold tracking-tight">Draftboard</span>
          </Link>
        </div>

        <div className="w-full max-w-md flex flex-col items-center">
          {children}
        </div>

        <p className="mt-8 text-xs text-muted">
          <Link href="/" className="transition hover:text-foreground">
            ← Back to Draftboard
          </Link>
        </p>
      </div>
    </div>
  );
}
