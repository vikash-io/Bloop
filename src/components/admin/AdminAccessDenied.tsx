import Link from "next/link";

interface AdminAccessDeniedProps {
  email?: string | null;
  role?: string | null;
}

export function AdminAccessDenied({ email, role }: AdminAccessDeniedProps) {
  return (
    <main className="min-h-screen bg-[#F5F1E9] pt-36 pb-24 text-[#17212B]">
      <div className="mx-auto max-w-2xl px-6">
        <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-8 sm:p-10">
          <span className="inline-flex items-center gap-2 border border-[#B84A1E]/30 bg-[#E87545]/10 px-3 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B84A1E]">
            HTTP 403 · Access Restricted
          </span>
          <h1 className="font-editorial mt-4 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl">
            Administrator access required
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#555E67] sm:text-base">
            You are signed in as{" "}
            <strong className="text-[#17212B]">
              {email ?? "a customer account"}
            </strong>{" "}
            with role{" "}
            <code className="bg-[#F5F1E9] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-xs text-[#17212B]">
              {role ?? "customer"}
            </code>
            . Admin privileges are verified strictly on the server via{" "}
            <code className="font-[family-name:var(--font-mono)] text-xs">
              public.profiles
            </code>{" "}
            and cannot be enabled from the browser.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center justify-center bg-[#17212B] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
            >
              Return to Account
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center border border-[#DDD4C6] bg-[#FFFFFF] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B] transition-colors hover:border-[#17212B]"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
