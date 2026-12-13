"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "./Icons";

export default function AcceptInviteClient({ token }) {
  const router = useRouter();
  const [status, setStatus] = useState("idle"); // idle | joining | done | error
  const [info, setInfo] = useState("");

  const accept = async () => {
    setStatus("joining");
    setInfo("");
    try {
      const res = await fetch(`/api/invitations/${token}/accept`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to accept invite");
      setStatus("done");
      setInfo(`Joined "${data.workspaceName}" as ${data.role}.`);
      setTimeout(() => router.push("/dashboard/workspaces"), 1200);
    } catch (err) {
      setStatus("error");
      setInfo(err.message);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-7 text-center canvas-shadow">
        <div className="mx-auto mb-4 flex justify-center">
          <BrandMark className="h-9 w-9" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Workspace Invitation
        </h1>
        <p className="mt-2 text-sm text-muted">
          You&apos;ve been invited to collaborate in a Draftboard workspace.
        </p>

        {info && (
          <p
            className={`mt-4 rounded-xl px-3 py-2 text-xs font-medium ${
              status === "error"
                ? "bg-rose-50 text-rose-700"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {info}
          </p>
        )}

        <button
          type="button"
          onClick={accept}
          disabled={status === "joining" || status === "done"}
          className="mt-6 w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {status === "joining"
            ? "Joining…"
            : status === "done"
              ? "Joined!"
              : "Accept invitation"}
        </button>

        <Link
          href="/dashboard"
          className="mt-4 inline-block text-xs text-muted hover:text-foreground"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
