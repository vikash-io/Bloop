import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthenticatedSession } from "@/lib/auth/server";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in with Google to enter the ITZU showroom and store.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const session = await getAuthenticatedSession();
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : "/products";
  const safeNext =
    rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/products";

  if (session) {
    redirect(safeNext);
  }

  const rawError = typeof params.error === "string" ? params.error : null;

  return <LoginClient nextPath={safeNext} initialError={rawError} />;
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] bg-[#F5F1E9] py-20">
          <div className="mx-auto max-w-md px-5 sm:px-8">
            <div className="h-8 w-32 bg-[#E8D9C5]" />
            <div className="mt-6 h-80 border border-[#DDD4C6] bg-[#FFFFFF]" />
          </div>
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
