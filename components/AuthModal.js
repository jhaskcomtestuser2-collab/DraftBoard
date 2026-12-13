"use client";

import { useEffect, useState } from "react";
import { BrandMark, IconCheck, IconClose } from "./Icons";

export default function AuthModal({ open, mode = "signup", onClose, onSwitchMode }) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleClose = () => {
    setSubmitted(false);
    onClose();
  };

  const handleSwitchMode = (nextMode) => {
    setSubmitted(false);
    onSwitchMode(nextMode);
  };

  useEffect(() => {
    if (!open) return;
    const handleKey = (e) => {
      if (e.key === "Escape") {
        setSubmitted(false);
        onClose();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const isSignIn = mode === "signin";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-7 canvas-shadow"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted transition hover:bg-surface-muted hover:text-foreground"
          aria-label="Close dialog"
        >
          <IconClose className="h-4 w-4" />
        </button>

        <div className="mb-6 flex items-center gap-2.5">
          <BrandMark className="h-8 w-8" />
          <span className="text-base font-semibold tracking-tight text-foreground">
            Draftboard
          </span>
        </div>

        {submitted ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <IconCheck className="h-6 w-6" />
            </div>
            <h3 id="auth-modal-title" className="text-xl font-semibold tracking-tight">
              {isSignIn ? "Check your inbox" : "Your workspace is ready"}
            </h3>
            <p className="mt-2 text-sm text-muted">
              {isSignIn
                ? `We sent a sign-in link to ${email}. (Preview mode — auth backend not connected yet.)`
                : `Welcome${name ? `, ${name}` : ""}! We reserved a draft workspace for ${email}. (Preview mode.)`}
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-6 w-full rounded-xl bg-foreground px-4 py-2.5 text-sm font-medium text-white transition hover:bg-foreground/90"
            >
              Back to preview
            </button>
          </div>
        ) : (
          <>
            <h3 id="auth-modal-title" className="text-2xl font-semibold tracking-tight">
              {isSignIn ? "Welcome back" : "Create your workspace"}
            </h3>
            <p className="mt-1.5 text-sm text-muted">
              {isSignIn
                ? "Sign in to pick up where your team left off."
                : "Docs, canvases, and live collaboration — free for teams up to 5."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {!isSignIn && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-foreground">
                    Full name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-3 focus:ring-accent/15"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Work email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-3 focus:ring-accent/15"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-accent-hover"
              >
                {isSignIn ? "Continue with email" : "Get started free"}
              </button>
            </form>

            <div className="mt-5 border-t border-border pt-4 text-center text-xs text-muted">
              {isSignIn ? (
                <>
                  New to Draftboard?{" "}
                  <button
                    type="button"
                    onClick={() => handleSwitchMode("signup")}
                    className="font-medium text-accent hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => handleSwitchMode("signin")}
                    className="font-medium text-accent hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
