import { Suspense } from "react";
import WritingWorkspace from "../../../components/WritingWorkspace";

export const metadata = {
  title: "Document Editor — Draftboard",
};

async function DocumentLoader({ params, searchParams }) {
  const { documentId } = await params;
  const other = (await searchParams)?.canvas;
  const initialCompanion = typeof other === "string" && /^[a-f0-9]{24}$/i.test(other) && other !== documentId ? other : null;
  return <WritingWorkspace primary="document" id={documentId} initialCompanion={initialCompanion} />;
}

export default function WordDocumentPage({ params, searchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#efede8] text-sm text-muted">
          Loading document…
        </div>
      }
    >
      <DocumentLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
