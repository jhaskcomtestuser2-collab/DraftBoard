import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import AuthShell from "../../../components/AuthShell";

export const metadata = {
  title: "Sign up — Draftboard",
  description: "Create your Draftboard workspace.",
};

function AuthFallback() {
  return (
    <div className="h-[520px] w-full max-w-sm animate-pulse rounded-2xl border border-border bg-surface p-6" />
  );
}

export default function SignUpPage() {
  return (
    <AuthShell
      title="Create your Draftboard workspace."
      subtitle="Start writing specs, sketching flows on an infinite canvas, and collaborating in real time."
    >
      <Suspense fallback={<AuthFallback />}>
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          appearance={{
            elements: {
              rootBox: "w-full flex justify-center",
              card: "shadow-sm border border-border rounded-2xl",
            },
          }}
        />
      </Suspense>
    </AuthShell>
  );
}
