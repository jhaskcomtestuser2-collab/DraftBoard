import { Suspense } from "react";
import PublicFormClient from "../../../components/PublicFormClient";

export const metadata = {
  title: "Form — Draftboard",
};

async function PublicFormLoader({ params }) {
  const { slug } = await params;
  return <PublicFormClient slug={slug} />;
}

export default function PublicFormPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading form…
        </div>
      }
    >
      <PublicFormLoader params={params} />
    </Suspense>
  );
}
