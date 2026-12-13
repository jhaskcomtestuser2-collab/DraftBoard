import { redirect } from "next/navigation";

export default async function LegacyDocumentRedirect({ params }) {
  const { id } = await params;
  redirect(`/document/${id}`);
}
