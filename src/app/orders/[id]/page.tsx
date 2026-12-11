import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CUSTOMER_ORDER_SELECT_COLUMNS,
  ORDER_ITEM_SELECT_COLUMNS,
} from "@/lib/orders/server";
import {
  isValidUuid,
  type CustomerOrderItemRecord,
  type CustomerOrderRecord,
} from "@/lib/orders/types";
import { CustomerOrderDetailClient } from "@/components/orders/CustomerOrderDetailClient";

export const metadata: Metadata = {
  title: "Order Details",
  description: "View your ITZU order request details, items, and status.",
};

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ confirmed?: string }>;
}

async function ProtectedOrderDetailContent({
  params,
  searchParams,
}: OrderDetailPageProps) {
  const { id } = await params;
  const sp = searchParams ? await searchParams : undefined;
  const justConfirmed = sp?.confirmed === "1";

  const { user } = await requireAuthenticatedUser(`/orders/${id}`);

  if (!isValidUuid(id)) {
    return (
      <div className="bg-[#F5F1E9] py-16 text-[#17212B]">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-10 text-center">
            <h1 id="main-heading" className="font-editorial text-3xl font-bold">
              Order not found.
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              This order reference is invalid or unavailable.
            </p>
            <Link
              href="/orders"
              className="mt-6 inline-flex min-h-11 items-center justify-center bg-[#17212B] px-6 text-xs font-semibold text-[#FFFFFF]"
            >
              Back to Order History
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <div className="bg-[#F5F1E9] py-16 text-[#17212B]">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
          <div className="border border-[#B91C1C]/40 bg-[#FFFFFF] p-8">
            <h1 id="main-heading" className="font-editorial text-2xl font-bold">
              Order service unavailable
            </h1>
          </div>
        </div>
      </div>
    );
  }

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select(CUSTOMER_ORDER_SELECT_COLUMNS)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (orderError || !orderRow) {
    return (
      <div className="bg-[#F5F1E9] py-16 text-[#17212B]">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-10 text-center">
            <h1 id="main-heading" className="font-editorial text-3xl font-bold">
              Order not found.
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              We could not find this order in your account.
            </p>
            <Link
              href="/orders"
              className="mt-6 inline-flex min-h-11 items-center justify-center bg-[#17212B] px-6 text-xs font-semibold text-[#FFFFFF]"
            >
              Back to Order History
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const order = orderRow as CustomerOrderRecord;
  const { data: itemRows, error: itemsError } = await supabase
    .from("order_items")
    .select(ORDER_ITEM_SELECT_COLUMNS)
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  const items = itemsError
    ? []
    : ((itemRows ?? []) as CustomerOrderItemRecord[]);

  return (
    <CustomerOrderDetailClient
      initialOrder={order}
      items={items}
      itemsError={Boolean(itemsError)}
      justConfirmed={justConfirmed}
    />
  );
}

export default function OrderDetailPage(props: OrderDetailPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20">
          <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
            <div className="h-10 w-64 bg-[#E8D9C5]" />
            <div className="mt-8 h-64 border border-[#DDD4C6] bg-[#FFFFFF]" />
          </div>
        </div>
      }
    >
      <ProtectedOrderDetailContent {...props} />
    </Suspense>
  );
}
