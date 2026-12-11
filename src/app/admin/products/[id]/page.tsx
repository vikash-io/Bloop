import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdminSession } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadAdminProductEditorData } from "@/lib/admin/products";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { ProductEditorClient } from "@/components/admin/ProductEditorClient";

export const metadata: Metadata = {
  title: "Edit Product — ITZU Admin",
  description: "Edit ITZU product details, imagery, and live storefront preview.",
  robots: { index: false, follow: false },
};

interface EditAdminProductPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ created?: string }>;
}

async function EditProductGate({
  params,
  searchParams,
}: EditAdminProductPageProps) {
  const { id } = await params;
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const justCreated = resolvedSearchParams?.created === "1";

  const result = await requireAdminSession(`/admin/products/${id}`);

  if (!result.authorized) {
    return (
      <AdminAccessDenied
        email={result.session.user.email}
        role={result.session.profile?.role}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const editorData = supabase
    ? await loadAdminProductEditorData(supabase, id)
    : { product: null, media: [], mediaTableReady: false };

  if (!editorData.product) {
    return (
      <main className="min-h-screen bg-[#F5F1E9] pt-36 pb-24 text-[#17212B]">
        <div className="mx-auto max-w-2xl px-6">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-8 sm:p-10">
            <span className="inline-flex items-center gap-2 border border-[#B84A1E]/30 bg-[#E87545]/10 px-3 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-[0.18em] text-[#B84A1E]">
              Catalog Record Not Found
            </span>
            <h1 className="font-editorial mt-4 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl">
              Product could not be loaded
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#555E67] sm:text-base">
              No matching record was returned from{" "}
              <code className="bg-[#F5F1E9] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-xs text-[#17212B]">
                public.products
              </code>{" "}
              for ID{" "}
              <code className="bg-[#F5F1E9] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-xs text-[#17212B]">
                {id}
              </code>
              . It may have been deleted or the URL may be incorrect.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/admin?tab=products"
                className="inline-flex min-h-11 items-center justify-center bg-[#17212B] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
              >
                Back to Products
              </Link>
              <Link
                href="/admin/products/new"
                className="inline-flex min-h-11 items-center justify-center border border-[#DDD4C6] bg-[#FFFFFF] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B] transition-colors hover:border-[#17212B]"
              >
                Add New Product
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <ProductEditorClient
      mode="edit"
      initialProduct={editorData.product}
      initialMedia={editorData.media}
      mediaTableReady={editorData.mediaTableReady}
      justCreated={justCreated}
    />
  );
}

export default function EditAdminProductPage({
  params,
  searchParams,
}: EditAdminProductPageProps) {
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
                Loading product record...
              </h1>
            </div>
          </div>
        </main>
      }
    >
      <EditProductGate params={params} searchParams={searchParams} />
    </Suspense>
  );
}
