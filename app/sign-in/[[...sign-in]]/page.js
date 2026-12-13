import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import AuthShell from "../../../components/AuthShell";

export const metadata = {
  title: "Sign in — Draftboard",
  description: "Sign in to your Draftboard workspace.",
};

function AuthFallback() {
  return (
    <div className="h-[460px] w-full max-w-sm animate-pulse rounded-2xl border border-border bg-surface p-6" />
  );
}

export default function SignInPage() {
  return (
    <AuthShell
      title="Welcome back to your workspace."
      subtitle="Pick up your documents, canvas boards, and live team threads right where you left off."
    >
      <Suspense fallback={<AuthFallback />}>
        <SignIn
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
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
