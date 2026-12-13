import { redirect } from "next/navigation";

export default async function LegacyCanvasRedirect({ params }) {
  const { id } = await params;
  redirect(`/canvas/${id}`);
}
