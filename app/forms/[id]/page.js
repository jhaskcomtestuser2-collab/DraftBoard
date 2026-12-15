import { Suspense } from "react";
import FormBuilderClient from "../../../components/FormBuilderClient";

export const metadata = {
  title: "Form Builder — Draftboard",
};

async function FormLoader({ params, searchParams }) {
  const { id } = await params;
  const { tab } = await searchParams;
  return (
    <FormBuilderClient formId={id} initialTab={["preview", "responses"].includes(tab) ? tab : "builder"} />
  );
}

export default function FormBuilderPage({ params, searchParams }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading form builder…
        </div>
      }
    >
      <FormLoader params={params} searchParams={searchParams} />
    </Suspense>
  );
}
