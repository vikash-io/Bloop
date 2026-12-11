"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function SignupClient() {
  const router = useRouter();
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nameInvalid, setNameInvalid] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState<string | null>(null);
  const [resendNote, setResendNote] = useState<string | null>(null);

  const handleSignup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setResendNote(null);

    const cleanName = fullName.replace(/[\u0000-\u001F\u007F]/g, "").trim();
    const emailInput = emailRef.current;

    const isNameBad = cleanName.length < 2 || cleanName.length > 120;
    const isEmailBad = !emailInput || !emailInput.checkValidity() || !email.trim();
    const isPassBad = password.length < 8;

    setNameInvalid(isNameBad);
    setEmailInvalid(isEmailBad);
    setPasswordInvalid(isPassBad);

    if (isNameBad) {
      nameRef.current?.focus();
      return;
    }
    if (isEmailBad) {
      emailInput?.focus();
      return;
    }
    if (isPassBad) {
      passwordRef.current?.focus();
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase client configuration is unavailable.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = email.trim();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: cleanName },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setErrorMessage(
          "An account with this email may already exist. Try signing in or resetting your password."
        );
        return;
      }

      if (data.session) {
        router.push("/account");
        router.refresh();
        return;
      }

      setPendingConfirmationEmail(cleanEmail);
    } catch {
      setErrorMessage("Network error during registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!pendingConfirmationEmail) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setResendNote(null);

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: pendingConfirmationEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
      },
    });
    if (error) {
      setResendNote(error.message);
    } else {
      setResendNote("Verification email sent again.");
    }
  };

  return (
    <div className="bg-[#F5F1E9] py-14 text-[#17212B] sm:py-24">
      <div className="mx-auto max-w-md px-5 sm:px-8">
        <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
          ITZU Account
        </p>
        <h1
          id="main-heading"
          className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B]"
        >
          Create account
        </h1>
        <p className="mt-2 text-sm text-[#555E67]">
          Register an ITZU customer account to manage your profile and updates.
        </p>

        <div className="mt-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
          {pendingConfirmationEmail ? (
            <div aria-live="polite" className="space-y-4">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.14em] text-[#B84A1E] uppercase">
                Confirm Your Email
              </p>
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                Verification email sent
              </h2>
              <p className="text-sm leading-relaxed text-[#555E67]">
                We sent a confirmation link to{" "}
                <strong className="text-[#17212B]">{pendingConfirmationEmail}</strong>.
                Open that link to verify your email and activate your customer session.
              </p>

              <div className="border-t border-[#DDD4C6] pt-4">
                <button
                  type="button"
                  onClick={() => void handleResend()}
                  className="inline-flex min-h-11 items-center justify-center border border-[#17212B] px-5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  Resend verification email
                </button>
                {resendNote && (
                  <p className="mt-2 text-xs font-medium text-[#555E67]">{resendNote}</p>
                )}
              </div>

              <p className="pt-2 text-xs text-[#68717A]">
                Already verified?{" "}
                <Link href="/login" className="font-semibold text-[#17212B] underline">
                  Go to Sign In
                </Link>
              </p>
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

              <form onSubmit={handleSignup} noValidate className="space-y-5">
                <div className="field-group">
                  <label
                    htmlFor={nameId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    Full name
                  </label>
                  <input
                    ref={nameRef}
                    id={nameId}
                    type="text"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (nameInvalid && e.target.value.trim().length >= 2) {
                        setNameInvalid(false);
                      }
                    }}
                    aria-invalid={nameInvalid}
                    aria-describedby={nameInvalid ? nameErrorId : undefined}
                    placeholder="Alex Verma"
                    className={`field-input mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                      nameInvalid ? "user-invalid-fallback" : ""
                    }`}
                  />
                  <p
                    id={nameErrorId}
                    className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    Enter your full name (2–120 characters).
                  </p>
                </div>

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

                <div className="field-group">
                  <label
                    htmlFor={passwordId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    Password
                  </label>
                  <input
                    ref={passwordRef}
                    id={passwordId}
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordInvalid && e.target.value.length >= 8) {
                        setPasswordInvalid(false);
                      }
                    }}
                    aria-invalid={passwordInvalid}
                    aria-describedby={passwordInvalid ? passwordErrorId : undefined}
                    placeholder="Minimum 8 characters"
                    className={`field-input mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                      passwordInvalid ? "user-invalid-fallback" : ""
                    }`}
                  />
                  <p
                    id={passwordErrorId}
                    className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    Password must be at least 8 characters.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Creating account..." : "Create Account"}
                </button>
              </form>

              <p className="mt-6 border-t border-[#DDD4C6] pt-5 text-center text-sm text-[#555E67]">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-[#17212B] underline decoration-[#E87545] decoration-2 underline-offset-4 hover:text-[#B84A1E]"
                >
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
