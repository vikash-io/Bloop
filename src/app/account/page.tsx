import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { AccountClient } from "@/components/auth/AccountClient";

export const metadata: Metadata = {
  title: "Account",
  description: "Manage your ITZU customer profile and session.",
};

async function ProtectedAccountContent() {
  const { user, profile } = await requireAuthenticatedUser("/account");

  return (
    <AccountClient
      initialProfile={profile}
      userEmail={profile?.email || user.email || ""}
      userId={user.id}
    />
  );
}

export default function AccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20">
          <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
            <div className="h-10 w-48 bg-[#E8D9C5]" />
            <div className="mt-8 h-72 border border-[#DDD4C6] bg-[#FFFFFF]" />
          </div>
        </div>
      }
    >
      <ProtectedAccountContent />
    </Suspense>
  );
}
