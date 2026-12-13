import { Suspense } from "react";
import PublicPublishClient from "../../../components/PublicPublishClient";

export const metadata = {
  title: "Published Page — Draftboard",
};

async function PublishLoader({ params }) {
  const { slug } = await params;
  return <PublicPublishClient slug={slug} />;
}

export default function PublishedPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading published page…
        </div>
      }
    >
      <PublishLoader params={params} />
    </Suspense>
  );
}
