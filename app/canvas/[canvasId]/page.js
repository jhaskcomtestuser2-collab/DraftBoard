import { Suspense } from "react";
import WritingWorkspace from "../../../components/WritingWorkspace";

export const metadata = {
  title: "Infinite Canvas — Draftboard",
};

async function CanvasLoader({ params, searchParams }) {
  const { canvasId } = await params;
  const other = (await searchParams)?.document;
  const initialCompanion = typeof other === "string" && /^[a-f0-9]{24}$/i.test(other) && other !== canvasId ? other : null;
  return <WritingWorkspace primary="canvas" id={canvasId} initialCompanion={initialCompanion} />;
}

export default function InfiniteCanvasPage({ params, searchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading canvas…
        </div>
      }
    >
      <CanvasLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
