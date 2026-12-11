import type { Metadata } from "next";
import { ResetPasswordClient } from "@/components/auth/ResetPasswordClient";

export const metadata: Metadata = {
  title: "Update Password",
  description: "Set a new password for your ITZU account.",
};

export default function ResetPasswordPage() {
  return <ResetPasswordClient />;
}
