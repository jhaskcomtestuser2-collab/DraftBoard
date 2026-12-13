import { Suspense } from "react";
import FormBuilderClient from "../../../components/FormBuilderClient";

export const metadata = {
  title: "Form Builder — Draftboard",
};

async function FormLoader({ params }) {
  const { id } = await params;
  return <FormBuilderClient formId={id} />;
}

export default function FormBuilderPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading form builder…
        </div>
      }
    >
      <FormLoader params={params} />
    </Suspense>
  );
}
