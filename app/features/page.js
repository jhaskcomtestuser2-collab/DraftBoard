import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import {
  IconArrowRight,
  IconCanvas,
  IconCheck,
  IconDoc,
  IconHistory,
  IconLayers,
  IconLock,
  IconMessage,
  IconUsers,
  IconZap,
} from "../../components/Icons";

export const metadata = {
  title: "Features — Draftboard",
  description:
    "Explore Draftboard's A4 word editor, infinite canvas, Notion-style databases, task tracker, forms builder, and real-time collaboration engine.",
};

const FEATURE_GROUPS = [
  {
    id: "editor",
    badge: "Writing",
    title: "A crisp A4 word editor with 70+ fonts",
    description:
      "Fast enough for daily meeting notes, structured enough for multi-page product specs, RFCs, and polished exports.",
    icon: IconDoc,
    accent: "bg-accent-soft text-accent",
    items: [
      "70+ Google & system fonts with live preview and 29 sizes (8–96px)",
      "Searchable Insert Palette for blocks, /canvas embeds, and @doc backlinks",
      "Drag-to-resize images, resizable tables, page breaks, and version history",
      "Export cleanly to OOXML .docx, PDF, Markdown, HTML, TXT, or JSON",
    ],
  },
  {
    id: "canvas",
    badge: "Visual Thinking",
    title: "An infinite canvas built for live workshops",
    description:
      "Sketch architectures, run retros, embed videos or Figma files, and tidy layouts with smart alignment tools.",
    icon: IconCanvas,
    accent: "bg-amber-50 text-amber-700",
    items: [
      "308+ elements sidebar, 25 canvas templates, and dual-mode Arrow/Line tool",
      "Live YouTube, Vimeo, Loom & Figma embeds directly on the board",
      "Presenter laser pointer and sticky note voting reactions",
      "Smart Auto-Layout (Row, Column, Grid), Frame Present mode & SVG/PNG export",
    ],
  },
  {
    id: "databases",
    badge: "Structured Data",
    title: "Databases, Tasks & Forms — built right in",
    description:
      "Organize roadmaps, CRM leads, team sprints, and customer feedback without switching to another tool.",
    icon: IconLayers,
    accent: "bg-violet-50 text-violet-700",
    items: [
      "34 database templates with Table, Board (Kanban), Calendar & Gallery views",
      "7 field types, search, filter, sort, group by column & CSV import/export",
      "Multi-project Task Tracker auto-synced with Document checklists & Leads",
      "Drag-and-drop Forms & Surveys with 8 themes, /f/[slug] links & CSV export",
    ],
  },
  {
    id: "collaboration",
    badge: "Multiplayer",
    title: "Real-time sync you never have to think about",
    description:
      "Instant cursors, live edits, and exact permissions keep everyone aligned whether side-by-side or async.",
    icon: IconUsers,
    accent: "bg-emerald-50 text-emerald-700",
    items: [
      "Instant BroadcastChannel + SSE multiplayer cursors and live canvas/doc edits",
      "Threaded comments with @mentions, viewport follow & resolve states",
      "Global Command Palette (Ctrl/⌘ + K) to search every file, task & form",
      "Per-file sharing + public /p/[slug] links with password & expiry options",
    ],
  },
];

const PLATFORM_SPECS = [
  {
    icon: IconLayers,
    title: "Unified Document Graph",
    description: "Link paragraphs directly to canvas frames and cross-reference specs across your workspace.",
  },
  {
    icon: IconMessage,
    title: "Async-First Comments",
    description: "Pin feedback to exact sentences or sticky notes so reviewers never lose context.",
  },
  {
    icon: IconHistory,
    title: "Complete Version History",
    description: "Inspect every milestone snapshot and revert accidental edits safely anytime.",
  },
  {
    icon: IconLock,
    title: "Access Controls",
    description: "Workspace roles, private drafts, and SSO-ready authentication via Clerk.",
  },
  {
    icon: IconZap,
    title: "Instant Performance",
    description: "Built on modern React streaming and local-first updates so typing feels immediate.",
  },
  {
    icon: IconDoc,
    title: "Portable Exports",
    description: "Export your work cleanly to Markdown, PDF, or structured HTML with zero lock-in.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border bg-surface py-16 sm:py-22">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted">
              Platform Capabilities
            </span>
            <h1 className="mt-5 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              Docs, canvas, databases, tasks &amp; forms — engineered as one.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              Every tool your team needs to write specs, sketch diagrams, track
              projects, collect responses, and collaborate live — connected inside
              one fast workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/#editor-showcase"
                className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-medium text-white transition hover:bg-foreground/90"
              >
                Try interactive demo
                <IconArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center rounded-xl border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted"
              >
                Why we built it
              </Link>
            </div>
          </div>
        </section>

        {/* Deep Dive Groups */}
        <section className="border-b border-border py-16 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
            {FEATURE_GROUPS.map((group) => {
              const Icon = group.icon;
              return (
                <div
                  key={group.id}
                  id={group.id}
                  className="grid gap-8 rounded-3xl border border-border bg-surface p-7 card-shadow sm:p-10 lg:grid-cols-12 lg:items-center"
                >
                  <div className="lg:col-span-6">
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${group.accent}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="mt-4 text-xs font-semibold uppercase tracking-wider text-muted">
                      {group.badge}
                    </div>
                    <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                      {group.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                      {group.description}
                    </p>
                  </div>

                  <div className="lg:col-span-6">
                    <ul className="space-y-3 rounded-2xl border border-border bg-background p-5 sm:p-6">
                      {group.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm text-foreground"
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                            <IconCheck className="h-3 w-3" />
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Supporting Capabilities */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Built on reliable foundations
              </h2>
              <p className="mt-2 text-sm text-muted sm:text-base">
                The quiet details that keep collaborative work fast, secure, and
                easy to revisit months later.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {PLATFORM_SPECS.map((spec) => {
                const Icon = spec.icon;
                return (
                  <div
                    key={spec.title}
                    className="rounded-2xl border border-border bg-surface p-6 card-shadow"
                  >
                    <Icon className="h-5 w-5 text-accent" />
                    <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
                      {spec.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">
                      {spec.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
