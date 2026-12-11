"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function ForgotPasswordClient() {
  const emailId = useId();
  const emailErrorId = useId();
  const emailRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const emailInput = emailRef.current;
    if (!emailInput || !emailInput.checkValidity() || !email.trim()) {
      setEmailInvalid(true);
      emailInput?.focus();
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase client configuration is unavailable.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setSent(true);
    } catch {
      setErrorMessage("Network error while requesting password reset.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F1E9] py-14 text-[#17212B] sm:py-24">
      <div className="mx-auto max-w-md px-5 sm:px-8">
        <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
          Password Recovery
        </p>
        <h1
          id="main-heading"
          className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B]"
        >
          Reset password
        </h1>
        <p className="mt-2 text-sm text-[#555E67]">
          Enter your registered email address and we will send a password recovery link.
        </p>

        <div className="mt-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
          {sent ? (
            <div aria-live="polite" className="space-y-4">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E] uppercase">
                Recovery Link Requested
              </p>
              <p className="text-sm leading-relaxed text-[#555E67]">
                If an account exists for <strong className="text-[#17212B]">{email}</strong>,
                a password reset link has been sent. Open it to choose a new password.
              </p>
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center justify-center border border-[#17212B] px-5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
              >
                Return to Sign In
              </Link>
            </div>
          ) : (
            <>
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-5 border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-4 text-xs font-semibold text-[#B91C1C]"
                >
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="field-group">
                  <label
                    htmlFor={emailId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    Email address
                  </label>
                  <input
                    ref={emailRef}
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailInvalid && e.target.validity.valid) setEmailInvalid(false);
                    }}
                    aria-invalid={emailInvalid}
                    aria-describedby={emailInvalid ? emailErrorId : undefined}
                    placeholder="you@example.com"
                    className={`field-input mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                      emailInvalid ? "user-invalid-fallback" : ""
                    }`}
                  />
                  <p
                    id={emailErrorId}
                    className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    Enter a valid email address.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Sending link..." : "Send Reset Link"}
                </button>
              </form>

              <p className="mt-6 border-t border-[#DDD4C6] pt-5 text-center text-sm text-[#555E67]">
                Remembered your password?{" "}
                <Link href="/login" className="font-semibold text-[#17212B] underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
