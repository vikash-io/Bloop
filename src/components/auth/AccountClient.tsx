"use client";

import React, { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { UserProfile } from "@/lib/auth/server";
import { useAuth } from "@/components/auth/AuthProvider";

interface AccountClientProps {
  initialProfile: UserProfile | null;
  userEmail: string;
  userId: string;
}

export function AccountClient({
  initialProfile,
  userEmail,
  userId,
}: AccountClientProps) {
  const router = useRouter();
  const { signOut, refreshAuth } = useAuth();
  const nameId = useId();
  const nameErrorId = useId();
  const nameRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);
  const [fullName, setFullName] = useState(initialProfile?.full_name ?? "");
  const [nameInvalid, setNameInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSaveName = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveMessage(null);
    setErrorMessage(null);

    const cleaned = fullName.replace(/[\u0000-\u001F\u007F]/g, "").trim();
    if (!cleaned || cleaned.length > 120) {
      setNameInvalid(true);
      nameRef.current?.focus();
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: cleaned }),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        profile?: UserProfile;
        error?: string;
      };

      if (!response.ok || !result.ok || !result.profile) {
        setErrorMessage(result.error ?? "Unable to update profile.");
        return;
      }

      setProfile(result.profile);
      setFullName(result.profile.full_name);
      setSaveMessage("Profile saved.");
      await refreshAuth();
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await signOut();
    router.push("/login");
    router.refresh();
  };

  const displayRole = profile?.role ?? "customer";

  return (
    <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
      <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-[#DDD4C6] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
              ITZU Customer Account
            </p>
            <h1
              id="main-heading"
              className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
            >
              {profile?.full_name?.trim() || "Your Account"}
            </h1>
            <p className="mt-2 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
              {userEmail} · ROLE:{" "}
              <span className="font-semibold text-[#17212B] uppercase">
                {displayRole}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {displayRole === "admin" && (
              <Link
                href="/admin"
                className="inline-flex min-h-11 items-center justify-center bg-[#17212B] px-5 text-xs font-semibold text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
              >
                Open Admin Console →
              </Link>
            )}
            <button
              type="button"
              disabled={loggingOut}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-11 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-5 text-xs font-semibold text-[#17212B] transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF] disabled:opacity-60"
            >
              {loggingOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 md:col-span-7">
            <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
              Profile Details
            </h2>
            <p className="mt-1 text-sm text-[#555E67]">
              Update your display name. Account role and email permissions are managed
              server-side.
            </p>

            {errorMessage && (
              <div
                role="alert"
                className="mt-5 border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-4 text-xs font-semibold text-[#B91C1C]"
              >
                {errorMessage}
              </div>
            )}

            {saveMessage && (
              <div
                aria-live="polite"
                className="mt-5 border border-[#15803D]/35 bg-[#15803D]/5 p-4 text-xs font-semibold text-[#15803D]"
              >
                {saveMessage}
              </div>
            )}

            <form onSubmit={handleSaveName} noValidate className="mt-6 space-y-5">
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
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (nameInvalid && e.target.value.trim()) setNameInvalid(false);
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
                  Please enter a name between 1 and 120 characters.
                </p>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#17212B]">
                  Email address
                </span>
                <p className="mt-2 flex min-h-11 items-center border border-[#DDD4C6] bg-[#F5F1E9]/60 px-4 text-sm text-[#555E67]">
                  {userEmail}
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-11 items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] hover:opacity-90 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
            </form>
          </div>

          <aside className="space-y-6 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 md:col-span-5">
            <h2 className="font-editorial text-xl font-bold text-[#17212B]">
              Session &amp; Security
            </h2>
            <dl className="space-y-3 border-y border-[#DDD4C6] py-4 text-xs">
              <div>
                <dt className="font-[family-name:var(--font-mono)] text-[#68717A] uppercase">
                  User ID
                </dt>
                <dd className="mt-1 break-all font-[family-name:var(--font-mono)] text-[#17212B]">
                  {userId}
                </dd>
              </div>
              <div>
                <dt className="font-[family-name:var(--font-mono)] text-[#68717A] uppercase">
                  Account Role
                </dt>
                <dd className="mt-1 font-semibold text-[#B84A1E] uppercase">
                  {displayRole}
                </dd>
              </div>
              {profile?.created_at && (
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[#68717A] uppercase">
                    Member Since
                  </dt>
                  <dd className="mt-1 text-[#17212B]">
                    {new Date(profile.created_at).toLocaleDateString()}
                  </dd>
                </div>
              )}
            </dl>

            <div className="space-y-2.5 text-sm">
              <Link
                href="/orders"
                className="block font-semibold text-[#17212B] underline decoration-[#E87545] decoration-2 underline-offset-4 hover:text-[#B84A1E]"
              >
                My Order Requests →
              </Link>
              <Link
                href="/reset-password"
                className="block font-semibold text-[#17212B] underline decoration-[#E87545] decoration-2 underline-offset-4 hover:text-[#B84A1E]"
              >
                Change password →
              </Link>
              <Link href="/shop" className="block text-[#555E67] hover:text-[#17212B]">
                Return to ITZU Shop →
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
