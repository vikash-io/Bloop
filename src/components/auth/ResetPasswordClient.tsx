"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function ResetPasswordClient() {
  const router = useRouter();
  const passwordId = useId();
  const confirmId = useId();
  const passwordErrorId = useId();
  const confirmErrorId = useId();

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [confirmInvalid, setConfirmInvalid] = useState(false);
  const [sessionReady, setSessionReady] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      const t = setTimeout(() => setSessionReady(false), 0);
      return () => clearTimeout(t);
    }

    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setSessionReady(Boolean(data.user));
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session?.user) {
        setSessionReady(true);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);

    const isPassBad = password.length < 8;
    const isConfirmBad = confirmPassword !== password;

    setPasswordInvalid(isPassBad);
    setConfirmInvalid(isConfirmBad);

    if (isPassBad) {
      passwordRef.current?.focus();
      return;
    }
    if (isConfirmBad) {
      confirmRef.current?.focus();
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setErrorMessage("Supabase client configuration is unavailable.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      setUpdated(true);
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F1E9] py-14 text-[#17212B] sm:py-24">
      <div className="mx-auto max-w-md px-5 sm:px-8">
        <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
          Security Update
        </p>
        <h1
          id="main-heading"
          className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B]"
        >
          Choose a new password
        </h1>

        <div className="mt-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
          {updated ? (
            <div aria-live="polite" className="space-y-4">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#15803D] uppercase">
                Password Updated
              </p>
              <p className="text-sm text-[#555E67]">
                Your ITZU password has been updated cleanly.
              </p>
              <Link
                href="/account"
                className="inline-flex min-h-11 items-center justify-center bg-[#17212B] px-6 text-xs font-semibold text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
              >
                Continue to Account →
              </Link>
            </div>
          ) : sessionReady === false ? (
            <div role="alert" className="space-y-4">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B91C1C] uppercase">
                Recovery Session Required
              </p>
              <p className="text-sm text-[#555E67]">
                This link requires a valid Supabase password recovery session. Request a
                fresh recovery link below.
              </p>
              <Link
                href="/forgot-password"
                className="inline-flex min-h-11 items-center justify-center bg-[#E87545] px-5 text-xs font-bold text-[#17212B]"
              >
                Request New Reset Link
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

              <form onSubmit={handleReset} noValidate className="space-y-5">
                <div className="field-group">
                  <label
                    htmlFor={passwordId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    New password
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

                <div className="field-group">
                  <label
                    htmlFor={confirmId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    Confirm new password
                  </label>
                  <input
                    ref={confirmRef}
                    id={confirmId}
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (confirmInvalid && e.target.value === password) {
                        setConfirmInvalid(false);
                      }
                    }}
                    aria-invalid={confirmInvalid}
                    aria-describedby={confirmInvalid ? confirmErrorId : undefined}
                    placeholder="Re-enter new password"
                    className={`field-input mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                      confirmInvalid ? "user-invalid-fallback" : ""
                    }`}
                  />
                  <p
                    id={confirmErrorId}
                    className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    Passwords must match.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || sessionReady === null}
                  className="inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] hover:opacity-90 disabled:opacity-60"
                >
                  {submitting ? "Updating..." : "Update Password"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
