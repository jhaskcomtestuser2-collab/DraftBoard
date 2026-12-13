import { Suspense } from "react";
import WordEditorClient from "../../../components/WordEditorClient";

export const metadata = {
  title: "Document Editor — Draftboard",
};

async function DocumentLoader({ params }) {
  const { documentId } = await params;
  return <WordEditorClient documentId={documentId} />;
}

export default function WordDocumentPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#efede8] text-sm text-muted">
          Loading document…
        </div>
      }
    >
      <DocumentLoader params={params} />
    </Suspense>
  );
}
