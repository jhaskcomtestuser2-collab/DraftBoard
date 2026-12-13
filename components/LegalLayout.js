import Link from "next/link";
import Footer from "./Footer";
import Navbar from "./Navbar";

const LEGAL_LINKS = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/security", label: "Security" },
];

export default function LegalLayout({
  activePath,
  eyebrow,
  title,
  updated = "December 12, 2026",
  summary,
  toc = [],
  children,
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        {/* Header */}
        <section className="border-b border-border bg-surface py-14 sm:py-18">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                {eyebrow}
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-foreground sm:text-5xl">
                {title}
              </h1>
              <p className="mt-4 text-base leading-[1.65] text-muted">
                {summary}
              </p>
              <p className="mt-5 font-mono text-[11px] text-muted">
                Last updated: {updated}
              </p>
            </div>

            {/* Sibling legal nav tabs */}
            <div className="mt-8 flex flex-wrap gap-2">
              {LEGAL_LINKS.map((item) => {
                const active = activePath === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? "bg-foreground text-white"
                        : "border border-border bg-background text-muted hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Body + Sticky Table of Contents */}
        <section className="py-14 sm:py-18">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            {toc.length > 0 && (
              <aside className="hidden lg:col-span-3 lg:block">
                <div className="sticky top-24">
                  <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    On this page
                  </p>
                  <nav className="space-y-1.5 border-l border-border pl-3.5 text-xs">
                    {toc.map((item) => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        className="block py-0.5 text-muted transition hover:text-foreground"
                      >
                        {item.label}
                      </a>
                    ))}
                  </nav>
                </div>
              </aside>
            )}

            <article className="space-y-10 text-[15px] leading-[1.75] text-foreground/90 lg:col-span-9">
              {children}
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
