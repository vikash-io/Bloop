import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { CompanyShopClient } from "@/components/pages/CompanyShopClient";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse ITZU hardware products, filter by category and finish, compare target retail pricing, and add items to your cart.",
};

async function ShopGate() {
  await requireAuthenticatedUser("/shop");
  return <CompanyShopClient />;
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20 text-[#17212B]">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <div className="h-5 w-28 bg-[#E8D9C5]" />
            <div className="mt-4 h-12 w-56 bg-[#E8D9C5]" />
          </div>
        </div>
      }
    >
      <ShopGate />
    </Suspense>
  );
}
