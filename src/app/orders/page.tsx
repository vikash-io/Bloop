import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  CUSTOMER_ORDER_SELECT_COLUMNS,
  ORDER_ITEM_SELECT_COLUMNS,
} from "@/lib/orders/server";
import type {
  CustomerOrderItemRecord,
  CustomerOrderRecord,
} from "@/lib/orders/types";
import { formatInrPrice } from "@/data/products";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";

export const metadata: Metadata = {
  title: "My Orders",
  description: "Track your ITZU order requests and review confirmation status.",
};

async function ProtectedOrdersContent() {
  const { user } = await requireAuthenticatedUser("/orders");
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    return (
      <div className="bg-[#F5F1E9] py-16 text-[#17212B]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
          <div className="border border-[#B91C1C]/40 bg-[#FFFFFF] p-8">
            <h1 id="main-heading" className="font-editorial text-2xl font-bold">
              Orders temporarily unavailable
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              Unable to connect to the order service right now.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const { data: orderRows, error: ordersError } = await supabase
    .from("orders")
    .select(CUSTOMER_ORDER_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (ordersError) {
    return (
      <div className="bg-[#F5F1E9] py-16 text-[#17212B]">
        <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
          <div role="alert" className="border border-[#B91C1C]/40 bg-[#FFFFFF] p-8">
            <h1 id="main-heading" className="font-editorial text-2xl font-bold">
              Unable to load order history
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              Please refresh the page to try again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const orders = (orderRows ?? []) as CustomerOrderRecord[];
  const itemsByOrderId = new Map<string, CustomerOrderItemRecord[]>();

  if (orders.length > 0) {
    const orderIds = orders.map((order) => order.id);
    const { data: itemRows } = await supabase
      .from("order_items")
      .select(ORDER_ITEM_SELECT_COLUMNS)
      .in("order_id", orderIds)
      .order("created_at", { ascending: true });

    for (const row of (itemRows ?? []) as CustomerOrderItemRecord[]) {
      const existing = itemsByOrderId.get(row.order_id) ?? [];
      existing.push(row);
      itemsByOrderId.set(row.order_id, existing);
    }
  }

  return (
    <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-[#DDD4C6] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
              ITZU Customer Orders
            </p>
            <h1
              id="main-heading"
              className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
            >
              Order History
            </h1>
            <p className="mt-2 text-sm text-[#555E67] sm:text-base">
              Review your submitted order requests and manual confirmation status.
            </p>
          </div>

          <Link
            href="/shop"
            className="inline-flex min-h-11 self-start items-center justify-center bg-[#E87545] px-6 text-xs font-bold tracking-wider text-[#17212B] uppercase hover:opacity-90 sm:self-auto"
          >
            Shop Products
          </Link>
        </div>

        {orders.length === 0 ? (
          <div className="mt-10 border border-[#DDD4C6] bg-[#FFFFFF] p-10 text-center sm:p-16">
            <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
              No order requests yet.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#555E67] sm:text-base">
              When you submit an order request from your cart, it will appear
              here with its reference number and live confirmation status.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                href="/shop"
                className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] hover:opacity-90"
              >
                Explore Shop
              </Link>
              <Link
                href="/cart"
                className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
              >
                View Cart
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-10 space-y-5">
            {orders.map((order) => {
              const items = itemsByOrderId.get(order.id) ?? [];
              const unitCount = items.reduce((sum, i) => sum + i.quantity, 0);
              const totalNumber = Number(order.total_amount);

              return (
                <article
                  key={order.id}
                  className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 transition-colors hover:border-[#17212B]/40 sm:p-7"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-[#EAE2D6] pb-5 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                        {order.order_number}
                      </p>
                      <p className="mt-1 text-xs text-[#68717A]">
                        Submitted{" "}
                        {new Date(order.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </div>
                    <OrderStatusBadge status={order.status} />
                  </div>

                  <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="space-y-1.5">
                      <p className="text-sm font-medium text-[#17212B]">
                        {items.length > 0
                          ? items
                              .map(
                                (item) =>
                                  `${item.product_name} (${item.variant_name}) × ${item.quantity}`
                              )
                              .join(" · ")
                          : "Order items snapshot"}
                      </p>
                      <p className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                        {unitCount} {unitCount === 1 ? "unit" : "units"} ·{" "}
                        {order.shipping_city}, {order.shipping_state}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-5 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <span className="block font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                          Total
                        </span>
                        <span className="font-[family-name:var(--font-mono)] text-base font-bold text-[#17212B]">
                          {formatInrPrice(totalNumber)}
                        </span>
                      </div>

                      <Link
                        href={`/orders/${order.id}`}
                        className="inline-flex min-h-10 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#17212B] transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF]"
                      >
                        View Details →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[75vh] bg-[#F5F1E9] py-20">
          <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
            <div className="h-10 w-56 bg-[#E8D9C5]" />
            <div className="mt-10 h-44 border border-[#DDD4C6] bg-[#FFFFFF]" />
          </div>
        </div>
      }
    >
      <ProtectedOrdersContent />
    </Suspense>
  );
}
