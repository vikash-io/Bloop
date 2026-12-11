import type { Metadata } from "next";
import { ForgotPasswordClient } from "@/components/auth/ForgotPasswordClient";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password reset email for your ITZU account.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
