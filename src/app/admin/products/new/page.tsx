import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdminSession } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { ProductEditorClient } from "@/components/admin/ProductEditorClient";

export const metadata: Metadata = {
  title: "New Product — ITZU Admin",
  description: "Create and publish a new ITZU catalog product with media gallery.",
  robots: { index: false, follow: false },
};

async function NewProductGate() {
  const result = await requireAdminSession("/admin/products/new");

  if (!result.authorized) {
    return (
      <AdminAccessDenied
        email={result.session.user.email}
        role={result.session.profile?.role}
      />
    );
  }

  let mediaTableReady = false;
  const supabase = await createSupabaseServerClient();

  if (supabase) {
    const { error: mediaError } = await supabase
      .from("product_media")
      .select("id", { head: true, count: "exact" });
    mediaTableReady = !mediaError;
  }

  return (
    <ProductEditorClient
      mode="create"
      mediaTableReady={mediaTableReady}
    />
  );
}

export default function NewAdminProductPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#F5F1E9] pt-32 pb-24 text-[#17212B]">
          <div className="mx-auto max-w-6xl px-6">
            <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-8 sm:p-10">
              <span className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B84A1E]">
                ITZU Product Studio
              </span>
              <h1 className="font-editorial mt-3 text-3xl font-bold tracking-[-0.03em] text-[#17212B]">
                Loading product editor...
              </h1>
            </div>
          </div>
        </main>
      }
    >
      <NewProductGate />
    </Suspense>
  );
}
