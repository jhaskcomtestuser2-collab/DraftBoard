import LegalLayout from "../../components/LegalLayout";

export const metadata = {
  title: "Terms of Service — Draftboard",
  description:
    "Terms governing use of Draftboard's document editor, infinite canvas, workspaces, and collaboration tools.",
};

const TOC = [
  { id: "acceptance", label: "1. Acceptance of terms" },
  { id: "accounts", label: "2. Accounts & security" },
  { id: "ownership", label: "3. Your content & ownership" },
  { id: "collaboration", label: "4. Workspaces & sharing" },
  { id: "acceptable-use", label: "5. Acceptable use" },
  { id: "availability", label: "6. Availability & changes" },
  { id: "termination", label: "7. Termination & export" },
];

export default function TermsPage() {
  return (
    <LegalLayout
      activePath="/terms"
      eyebrow="Legal · Terms"
      title="Terms of Service"
      summary="Clear, straightforward terms describing your rights and responsibilities when using Draftboard."
      toc={TOC}
    >
      <section id="acceptance" className="scroll-mt-24">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          1. Acceptance of terms
        </h2>
        <p className="mt-3 text-muted">
          By creating an account or accessing Draftboard, you agree to these
          Terms of Service and our Privacy Policy. If you use Draftboard on
          behalf of an organization, you confirm you are authorized to accept
          these terms for that organization.
        </p>
      </section>

      <section id="accounts" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          2. Accounts &amp; security
        </h2>
        <p className="mt-3 text-muted">
          Authentication and session management are provided by Clerk. You are
          responsible for keeping your login credentials secure and for any
          activity performed through your account.
        </p>
      </section>

      <section id="ownership" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          3. Your content &amp; ownership
        </h2>
        <p className="mt-3 text-muted">
          You retain full ownership of all documents, canvas diagrams, images,
          and comments you create inside Draftboard. We claim no intellectual
          property rights over your work; we process it strictly to provide the
          editor, storage, collaboration, and export features you request.
        </p>
      </section>

      <section id="collaboration" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          4. Workspaces &amp; sharing
        </h2>
        <p className="mt-3 text-muted">
          Workspace owners and admins manage member invitations, roles, teams,
          and ownership transfers. When you share a specific document or canvas,
          recipients receive the access level you assign (editor, commenter, or
          viewer) until you update or revoke it.
        </p>
      </section>

      <section id="acceptable-use" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          5. Acceptable use
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>Do not use Draftboard to distribute malware, spam, or unlawful content.</li>
          <li>Do not attempt to bypass authentication, role checks, or access another user&apos;s files.</li>
          <li>Do not overload APIs or interfere with workspace availability for other users.</li>
        </ul>
      </section>

      <section id="availability" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          6. Availability &amp; changes
        </h2>
        <p className="mt-3 text-muted">
          We continuously improve Draftboard and may update features, templates,
          or these terms over time. Material updates will be reflected in the
          &ldquo;Last updated&rdquo; date above.
        </p>
      </section>

      <section id="termination" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          7. Termination &amp; export
        </h2>
        <p className="mt-3 text-muted">
          You may stop using Draftboard at any time and export your documents
          (`.docx`, PDF, `.md`, `.html`) and canvases (`SVG`, `PNG`) before
          deleting your files permanently from Trash.
        </p>
      </section>
    </LegalLayout>
  );
}
