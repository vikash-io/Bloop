import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { CheckoutClient } from "@/components/orders/CheckoutClient";

export const metadata: Metadata = {
  title: "Order Request Checkout",
  description: "Submit your ITZU order request for manual review and confirmation.",
};

async function ProtectedCheckoutContent() {
  const { user, profile } = await requireAuthenticatedUser("/checkout");
  const accountEmail = (user.email ?? profile?.email ?? "").trim();

  return (
    <CheckoutClient
      initialName={profile?.full_name ?? ""}
      accountEmail={accountEmail}
    />
  );
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <div className="h-10 w-64 bg-[#E8D9C5]" />
            <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="h-96 border border-[#DDD4C6] bg-[#FFFFFF] lg:col-span-7" />
              <div className="h-72 border border-[#DDD4C6] bg-[#FFFFFF] lg:col-span-5" />
            </div>
          </div>
        </div>
      }
    >
      <ProtectedCheckoutContent />
    </Suspense>
  );
}
