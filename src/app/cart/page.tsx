import type { Metadata } from "next";
import { CartPageClient } from "@/components/pages/CartPageClient";

export const metadata: Metadata = {
  title: "Cart",
  description:
    "Review your selected Goofy companion finishes, adjust quantities, check target retail estimates, and reserve for launch.",
};

export default function CartPage() {
  return <CartPageClient />;
}
