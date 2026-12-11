import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { CartPageClient } from "@/components/pages/CartPageClient";

export const metadata: Metadata = {
  title: "Cart",
  description:
    "Review your selected ITZU companion finishes, adjust quantities, check target retail estimates, and reserve for launch.",
};

async function CartGate() {
  await requireAuthenticatedUser("/cart");
  return <CartPageClient />;
}

export default function CartPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20 text-[#17212B]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <div className="h-5 w-28 bg-[#E8D9C5]" />
            <div className="mt-4 h-12 w-48 bg-[#E8D9C5]" />
          </div>
        </div>
      }
    >
      <CartGate />
    </Suspense>
  );
}
