import { Suspense } from "react";
import InfiniteCanvasEditor from "../../../components/InfiniteCanvasEditor";

export const metadata = {
  title: "Infinite Canvas — Draftboard",
};

async function CanvasLoader({ params }) {
  const { canvasId } = await params;
  return <InfiniteCanvasEditor canvasId={canvasId} />;
}

export default function InfiniteCanvasPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading canvas…
        </div>
      }
    >
      <CanvasLoader params={params} />
    </Suspense>
  );
}
