import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import { IconArrowRight, IconCanvas, IconDoc, IconUsers } from "../../components/Icons";

export const metadata = {
  title: "About — Draftboard",
  description:
    "Why we built Draftboard: a calmer workspace uniting docs, infinite canvases, databases, tasks, and forms.",
};

const PRINCIPLES = [
  {
    icon: IconDoc,
    title: "Clarity over clutter",
    description:
      "Tools should step out of the way so your team's thinking takes center stage. Every control earns its pixel.",
  },
  {
    icon: IconCanvas,
    title: "Visual & verbal belong together",
    description:
      "Some ideas read best as paragraphs; others click instantly as a diagram. You shouldn't need two apps for one decision.",
  },
  {
    icon: IconUsers,
    title: "Multiplayer by default",
    description:
      "Whether collaborating live during a kickoff or leaving async notes overnight, presence and context should feel effortless.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-surface py-16 sm:py-22">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <span className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted">
              About Draftboard
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              We believe great ideas deserve one home.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Modern teams spend too much time jumping between a document editor,
              whiteboard, database, task tracker, and form builder. Draftboard
              brings all five together in one fast, real-time workspace — with
              84+ templates and zero clutter.
            </p>
          </div>
        </section>

        {/* Mission & Principles */}
        <section id="mission" className="border-b border-border py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  Our mission
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  Help product, design, and engineering teams move from messy
                  first thoughts to crisp shared alignment — without losing speed
                  or context along the way.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
                {[
                  { value: "5-in-1", label: "Docs, canvas, DBs, tasks & forms" },
                  { value: "84+", label: "Ready-to-use templates" },
                  { value: "308+", label: "Canvas elements & 70+ fonts" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-2xl border border-border bg-surface p-5 card-shadow"
                  >
                    <p className="text-2xl font-semibold tracking-tight text-foreground">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-xs text-muted">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <div id="principles" className="mt-16">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Design principles
              </h2>
              <div className="mt-6 grid gap-5 md:grid-cols-3">
                {PRINCIPLES.map((p) => {
                  const Icon = p.icon;
                  return (
                    <div
                      key={p.title}
                      className="rounded-2xl border border-border bg-surface p-6 card-shadow"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                        {p.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {p.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Contact / CTA */}
        <section id="contact" className="py-16 sm:py-20">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Want to see Draftboard in action?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted sm:text-base">
              Explore the interactive editor and canvas previews on our landing
              page, or reach out anytime at{" "}
              <a
                href="mailto:hello@draftboard.app"
                className="font-medium text-accent hover:underline"
              >
                hello@draftboard.app
              </a>
              .
            </p>
            <div className="mt-7 flex items-center justify-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-white transition hover:bg-foreground/90"
              >
                Back to landing page
                <IconArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/features"
                className="inline-flex items-center rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted"
              >
                View features
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
