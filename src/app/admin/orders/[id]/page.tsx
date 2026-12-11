import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdminSession } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ADMIN_ORDER_SELECT_COLUMNS,
  type AdminOrderRecord,
} from "@/lib/orders/admin";
import { ORDER_ITEM_SELECT_COLUMNS } from "@/lib/orders/server";
import { isValidUuid, type CustomerOrderItemRecord } from "@/lib/orders/types";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { AdminOrderDetailClient } from "@/components/admin/AdminOrderDetailClient";

export const metadata: Metadata = {
  title: "Admin Order Details | ITZU",
  description: "Inspect order snapshots and manage confirmation status.",
};

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

async function AdminOrderDetailGate({ params }: AdminOrderDetailPageProps) {
  const { id } = await params;
  const result = await requireAdminSession(`/admin/orders/${id}`);

  if (!result.authorized) {
    return (
      <AdminAccessDenied
        email={result.session.user.email}
        role={result.session.profile?.role}
      />
    );
  }

  if (!isValidUuid(id)) {
    return (
      <main className="min-h-screen bg-[#F5F1E9] pt-36 pb-24 text-[#17212B]">
        <div className="mx-auto max-w-2xl px-6">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-8 text-center">
            <h1 id="main-heading" className="font-display text-2xl font-semibold">
              Order not found
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              Invalid order identifier.
            </p>
            <Link
              href="/admin/orders"
              className="mt-6 inline-flex min-h-10 items-center bg-[#17212B] px-5 text-xs font-semibold text-[#FFFFFF]"
            >
              Back to Orders
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <main className="min-h-screen bg-[#F5F1E9] pt-36 pb-24 text-[#17212B]">
        <div className="mx-auto max-w-2xl px-6">
          <div className="border border-[#B91C1C]/40 bg-[#FFFFFF] p-8">
            <h1 id="main-heading" className="font-display text-2xl font-semibold">
              Supabase client unavailable
            </h1>
          </div>
        </div>
      </main>
    );
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select(ADMIN_ORDER_SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (orderError || !orderRow) {
    return (
      <main className="min-h-screen bg-[#F5F1E9] pt-36 pb-24 text-[#17212B]">
        <div className="mx-auto max-w-2xl px-6">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-8 text-center">
            <h1 id="main-heading" className="font-display text-2xl font-semibold">
              Order not found
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              No matching order record exists.
            </p>
            <Link
              href="/admin/orders"
              className="mt-6 inline-flex min-h-10 items-center bg-[#17212B] px-5 text-xs font-semibold text-[#FFFFFF]"
            >
              Back to Orders
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const { data: itemRows, error: itemsError } = await supabase
    .from("order_items")
    .select(ORDER_ITEM_SELECT_COLUMNS)
    .eq("order_id", id)
    .order("created_at", { ascending: true });

  return (
    <AdminOrderDetailClient
      initialOrder={{
        ...(orderRow as AdminOrderRecord),
        items: itemsError ? [] : ((itemRows ?? []) as CustomerOrderItemRecord[]),
      }}
      itemsLoadError={Boolean(itemsError)}
    />
  );
}

export default function AdminOrderDetailPage(props: AdminOrderDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F1E9] pt-24 text-sm font-medium text-[#555E67]">
          Verifying administrator session...
        </div>
      }
    >
      <AdminOrderDetailGate {...props} />
    </Suspense>
  );
}
