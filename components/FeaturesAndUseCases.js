import Link from "next/link";
import { IconArrowRight } from "./Icons";

const CAPABILITIES = [
  {
    index: "01",
    title: "Tiptap A4 Word Editor",
    detail: "70+ Google & system fonts, 29 sizes (8–96px), custom Text Style & Insert palettes, drag-to-resize images, find & replace, and PDF / DOCX / Markdown exports.",
  },
  {
    index: "02",
    title: "Infinite Canvas",
    detail: "308+ elements sidebar, YouTube/Vimeo/Loom/Figma embeds, live presenter laser pointer, sticky emoji voting, smart auto-layout, dual-mode arrows, and SVG/PNG export.",
  },
  {
    index: "03",
    title: "Databases (34 Templates)",
    detail: "Notion-style tables with 7 field types (Text, Number, Status, Select, Date, Checkbox, Person), Table/Board/Calendar/Gallery views, filters, grouping & CSV sync.",
  },
  {
    index: "04",
    title: "Tasks & Project Tracker",
    detail: "Auto-syncs checklists from Documents, supports multiple project trackers, Project Leads, team workload breakdown, Board/List views, and overdue alerts.",
  },
  {
    index: "05",
    title: "Forms & Surveys",
    detail: "Drag-and-drop builder with 8 background themes, public /f/[slug] share links, automatic MongoDB responses table, and one-click CSV export.",
  },
  {
    index: "06",
    title: "Real-Time Sync & ⌘K Search",
    detail: "Instant BroadcastChannel + SSE multiplayer cursors & edits, global Command Palette (Ctrl/⌘ + K), version history, offline IndexedDB cache, and /p/[slug] publish links.",
  },
  {
    index: "07",
    title: "Workspaces & Teams",
    detail: "Personal and organizational workspaces, email/link invites, teams, folders, pins/favorites, custom #tags, ownership transfer, and one-click Empty Trash.",
  },
  {
    index: "08",
    title: "Per-File Access Control",
    detail: "Share any document or canvas by email with owner, editor, commenter, or viewer roles enforced at the API level — plus optional password & expiry on public links.",
  },
  {
    index: "09",
    title: "Threaded Comments & Mentions",
    detail: "Attach comments to documents or canvas objects, tag teammates with @mentions, follow another user's viewport, and resolve discussions cleanly.",
  },
];

const USE_CASES = [
  {
    team: "Product",
    summary: "Keep PRDs, launch checklists, and user journey boards side by side.",
  },
  {
    team: "Design",
    summary: "Cluster research notes on canvas and turn critiques directly into briefs.",
  },
  {
    team: "Engineering",
    summary: "Write RFCs with structured tables and link architecture diagrams in context.",
  },
  {
    team: "Operations",
    summary: "Organize folders across teams with explicit access controls and clean exports.",
  },
];

export default function FeaturesAndUseCases() {
  return (
    <section id="use-cases" className="scroll-mt-16 bg-background py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              Capabilities
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.03em] text-foreground">
              Everything shipped, nothing bloated.
            </h2>
          </div>
          <Link
            href="/features"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition hover:decoration-foreground"
          >
            Full feature reference
            <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Hairline Editorial Grid */}
        <div className="mt-10 grid overflow-hidden rounded-xl border border-border bg-border gap-px sm:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((item) => (
            <div key={item.index} className="bg-surface p-6 sm:p-7">
              <p className="font-mono text-[11px] text-muted">{item.index}</p>
              <h3 className="mt-3 text-base font-semibold tracking-[-0.01em] text-foreground">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-[1.6] text-muted">
                {item.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Use Cases Row */}
        <div className="mt-20 border-t border-border pt-14">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Use cases
          </p>
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {USE_CASES.map((u) => (
              <div key={u.team} className="border-t border-foreground/15 pt-4">
                <h3 className="text-sm font-semibold text-foreground">{u.team}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {u.summary}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Quiet, Confident Bottom CTA */}
        <div className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-border pt-12 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-foreground">
              Start writing and diagramming in one place.
            </h2>
            <p className="mt-1 text-sm text-muted">
              Sign in with Clerk and create your personal or organization workspace.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 rounded-lg bg-foreground px-5 py-2.5 text-sm font-medium text-white transition hover:bg-foreground/88"
            >
              Get started
              <IconArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/about"
              className="rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-surface-muted/70"
            >
              About
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
