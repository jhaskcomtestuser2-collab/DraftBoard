const STEPS = [
  {
    step: "01",
    title: "Draft & design visually",
    body: "Start from 84+ templates across Docs (70+ fonts, A4 pages, /canvas embeds), Canvases (308+ elements, laser pointer, video/Figma embeds), and Databases.",
    meta: "Docs · Canvas · 84+ Templates",
  },
  {
    step: "02",
    title: "Organize & collect data",
    body: "Switch between Table, Kanban Board, Calendar & Gallery database views, auto-sync document checklists into Project Trackers, and launch custom Forms.",
    meta: "Databases · Tasks · Forms",
  },
  {
    step: "03",
    title: "Collaborate & publish live",
    body: "See instant multiplayer cursors and edits, search anything with ⌘K, assign granular workspace roles, and publish password-protected /p/[slug] web links.",
    meta: "Real-Time Sync · Clerk · MongoDB",
  },
];

export default function WorkflowSection() {
  return (
    <section className="border-b border-border bg-surface py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Workflow
          </p>
          <h2 className="mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
            From rough idea to shared specification.
          </h2>
        </div>

        <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.step} className="flex flex-col justify-between bg-background p-6 sm:p-7">
              <div>
                <p className="font-mono text-[11px] text-accent">{s.step}</p>
                <h3 className="mt-3 text-base font-semibold tracking-[-0.01em] text-foreground">
                  {s.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.6] text-muted">
                  {s.body}
                </p>
              </div>
              <p className="mt-6 border-t border-border pt-3 font-mono text-[10px] uppercase tracking-wider text-muted">
                {s.meta}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
