import { Suspense } from "react";
import AcceptInviteClient from "../../../components/AcceptInviteClient";

export const metadata = {
  title: "Accept Invitation — Draftboard",
};

async function InviteLoader({ params }) {
  const { token } = await params;
  return <AcceptInviteClient token={token} />;
}

export default function InvitePage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
          Loading invitation…
        </div>
      }
    >
      <InviteLoader params={params} />
    </Suspense>
  );
}
