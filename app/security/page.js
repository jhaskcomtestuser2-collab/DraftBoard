import LegalLayout from "../../components/LegalLayout";

export const metadata = {
  title: "Security — Draftboard",
  description:
    "How Draftboard protects accounts, workspaces, documents, and API endpoints.",
};

const TOC = [
  { id: "auth", label: "1. Authentication" },
  { id: "access-control", label: "2. Role-based access control" },
  { id: "route-protection", label: "3. Route & API protection" },
  { id: "recovery", label: "4. Offline resilience & recovery" },
  { id: "reporting", label: "5. Reporting an issue" },
];

export default function SecurityPage() {
  return (
    <LegalLayout
      activePath="/security"
      eyebrow="Trust · Security"
      title="Security & Data Protection"
      summary="An honest overview of the controls protecting your Draftboard account, workspaces, documents, and canvases."
      toc={TOC}
    >
      <section id="auth" className="scroll-mt-24">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          1. Authentication
        </h2>
        <p className="mt-3 text-muted">
          Draftboard delegates identity, session tokens, email verification,
          password recovery, and OAuth sign-in (Google, GitHub) to{" "}
          <strong className="text-foreground">Clerk</strong>. We never store
          plaintext passwords or roll custom session cookies.
        </p>
      </section>

      <section id="access-control" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          2. Role-based access control
        </h2>
        <p className="mt-3 text-muted">
          Every document and canvas request passes through server-side access
          checks before reading or mutating MongoDB records. Workspace roles
          (`owner`, `admin`, `editor`, `viewer`) and per-file share roles
          (`editor`, `commenter`, `viewer`) are enforced directly in the API.
        </p>
      </section>

      <section id="route-protection" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          3. Route &amp; API protection
        </h2>
        <p className="mt-3 text-muted">
          Next.js middleware protects `/dashboard`, `/document`, `/canvas`,
          `/invite`, and all private `/api/*` endpoints so unauthenticated
          requests cannot access workspace data. Environment secrets (such as
          database and Clerk secret keys) are kept strictly server-side and
          excluded from Git via `.gitignore`.
        </p>
      </section>

      <section id="recovery" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          4. Offline resilience &amp; recovery
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>Document edits are cached locally in IndexedDB during network drops.</li>
          <li>Named version snapshots let editors restore previous document states anytime.</li>
          <li>Soft-delete Trash prevents accidental permanent file loss.</li>
        </ul>
      </section>

      <section id="reporting" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          5. Reporting an issue
        </h2>
        <p className="mt-3 text-muted">
          If you discover a security vulnerability, please email{" "}
          <a href="mailto:security@draftboard.app" className="font-medium text-accent hover:underline">
            security@draftboard.app
          </a>{" "}
          with reproduction steps so we can investigate promptly.
        </p>
      </section>
    </LegalLayout>
  );
}
