import LegalLayout from "../../components/LegalLayout";

export const metadata = {
  title: "Privacy Policy — Draftboard",
  description:
    "How Draftboard collects, stores, secures, and lets you export or delete your account, document, and canvas data.",
};

const TOC = [
  { id: "overview", label: "1. Overview" },
  { id: "data-collected", label: "2. Information we collect" },
  { id: "how-we-use", label: "3. How we use data" },
  { id: "storage", label: "4. Storage & offline cache" },
  { id: "sharing", label: "5. Sharing & permissions" },
  { id: "retention", label: "6. Retention, trash & deletion" },
  { id: "your-rights", label: "7. Your rights & exports" },
  { id: "contact", label: "8. Contact" },
];

export default function PrivacyPage() {
  return (
    <LegalLayout
      activePath="/privacy"
      eyebrow="Legal · Privacy"
      title="Privacy Policy"
      summary="This policy explains accurately what data Draftboard handles when you sign in with Clerk, create documents or canvases, and collaborate with your team."
      toc={TOC}
    >
      <section id="overview" className="scroll-mt-24">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          1. Overview
        </h2>
        <p className="mt-3 text-muted">
          Draftboard is a collaborative workspace uniting a document editor and
          an infinite canvas. We collect only the information required to
          authenticate your account, save your content, enforce workspace and
          file permissions, and deliver real-time collaboration features. We do
          not sell your personal data or serve third-party advertising inside
          your workspace.
        </p>
      </section>

      <section id="data-collected" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          2. Information we collect
        </h2>
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-[#f8f7f4] text-xs font-semibold uppercase tracking-wider text-muted">
              <tr>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Examples</th>
                <th className="px-4 py-3">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-muted">
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Account</td>
                <td className="px-4 py-3">Name, email address, profile avatar, user ID</td>
                <td className="px-4 py-3">Clerk authentication</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Workspace content</td>
                <td className="px-4 py-3">Document titles/HTML, canvas shapes/notes/images, version snapshots</td>
                <td className="px-4 py-3">User-created in editors</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Collaboration</td>
                <td className="px-4 py-3">Comments, replies, @mentions, workspace memberships, share roles</td>
                <td className="px-4 py-3">Workspace &amp; share settings</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-medium text-foreground">Live presence</td>
                <td className="px-4 py-3">Short-lived active status, cursor/viewport coordinates</td>
                <td className="px-4 py-3">Ephemeral in-memory heartbeat</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section id="how-we-use" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          3. How we use data
        </h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>Authenticate sessions and protect private routes and API endpoints.</li>
          <li>Store, autosave, and restore your documents, canvases, folders, and version snapshots.</li>
          <li>Enforce owner, admin, editor, commenter, and viewer permissions accurately.</li>
          <li>Deliver comments, mentions, and live presence updates to authorized collaborators.</li>
        </ul>
      </section>

      <section id="storage" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          4. Storage &amp; offline cache
        </h2>
        <p className="mt-3 text-muted">
          Workspace records (documents, canvases, folders, comments, and named
          version snapshots) are stored in MongoDB. To protect your work during
          temporary disconnects, the document editor also caches a local copy in
          your browser&apos;s <strong className="text-foreground">IndexedDB</strong>.
          You can clear this cache anytime via your browser site-data settings.
        </p>
      </section>

      <section id="sharing" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          5. Sharing &amp; permissions
        </h2>
        <p className="mt-3 text-muted">
          Files you create are private to you (and members of the workspace they
          belong to) unless you explicitly share them by email or invite link.
          You control whether collaborators receive <strong className="text-foreground">editor</strong>,{" "}
          <strong className="text-foreground">commenter</strong>, or{" "}
          <strong className="text-foreground">viewer</strong> access, and you can
          revoke access at any time from the Share dialog.
        </p>
      </section>

      <section id="retention" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          6. Retention, trash &amp; deletion
        </h2>
        <p className="mt-3 text-muted">
          Deleting a document or canvas moves it to <strong className="text-foreground">Trash</strong>{" "}
          (soft-delete) so you can restore it if deleted by mistake. Choosing{" "}
          <strong className="text-foreground">Delete forever</strong> inside Trash
          permanently removes the record from MongoDB.
        </p>
      </section>

      <section id="your-rights" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          7. Your rights &amp; exports
        </h2>
        <p className="mt-3 text-muted">
          You keep full portability over your work. Documents can be exported to{" "}
          <strong className="text-foreground">.docx</strong>,{" "}
          <strong className="text-foreground">PDF</strong>,{" "}
          <strong className="text-foreground">.md</strong>, and{" "}
          <strong className="text-foreground">.html</strong>; canvases can be
          exported to <strong className="text-foreground">SVG</strong> and{" "}
          <strong className="text-foreground">PNG</strong>.
        </p>
      </section>

      <section id="contact" className="scroll-mt-24 border-t border-border pt-8">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
          8. Contact
        </h2>
        <p className="mt-3 text-muted">
          Questions about this Privacy Policy? Reach us at{" "}
          <a href="mailto:privacy@draftboard.app" className="font-medium text-accent hover:underline">
            privacy@draftboard.app
          </a>
          .
        </p>
      </section>
    </LegalLayout>
  );
}
