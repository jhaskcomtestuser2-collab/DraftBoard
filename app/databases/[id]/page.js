import { Suspense } from "react";
import BrandLoader from "../../../components/BrandLoader";
import DatabaseEditorClient from "../../../components/DatabaseEditorClient";

async function DatabaseLoader({ params }) {
  const { id } = await params;
  return <DatabaseEditorClient databaseId={id} />;
}

export default function DatabaseDetailPage({ params }) {
  return (
    <Suspense fallback={<BrandLoader label="Loading database" />}>
      <DatabaseLoader params={params} />
    </Suspense>
  );
}
