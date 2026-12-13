import { Suspense } from "react";
import BrandLoader from "../../../components/BrandLoader";
import StudioEditorClient from "../../../components/StudioEditorClient";

async function StudioLoader({ params }) {
  const { id } = await params;
  return <StudioEditorClient designId={id} />;
}

export default function StudioDetailPage({ params }) {
  return (
    <Suspense fallback={<BrandLoader label="Loading Design Studio" />}>
      <StudioLoader params={params} />
    </Suspense>
  );
}
