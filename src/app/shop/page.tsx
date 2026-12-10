import type { Metadata } from "next";
import { CompanyShopClient } from "@/components/pages/CompanyShopClient";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Browse BLOOP hardware products, filter by category and finish, compare target retail pricing, and add items to your cart.",
};

export default function ShopPage() {
  return <CompanyShopClient />;
}
