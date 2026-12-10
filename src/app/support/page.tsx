import type { Metadata } from "next";
import { SupportClient } from "@/components/pages/SupportClient";

export const metadata: Metadata = {
  title: "Support",
  description:
    "Setup instructions, Bluetooth & Wi-Fi connectivity guides, USB-C charging details, FAQs, and Goofy support contact.",
};

export default function SupportPage() {
  return <SupportClient />;
}
