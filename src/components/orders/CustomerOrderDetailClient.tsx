"use client";

import React, { useEffect, useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ORDER_STATUS_META,
  type CustomerOrderItemRecord,
  type CustomerOrderRecord,
  type OrderStatus,
} from "@/lib/orders/types";
import { formatInrPrice } from "@/data/products";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";

const PROGRESSION_STEPS: ReadonlyArray<{ status: OrderStatus; label: string }> = [
  { status: "pending", label: "Pending" },
  { status: "under_review", label: "Under Review" },
  { status: "confirmed", label: "Confirmed" },
  { status: "processing", label: "Processing" },
  { status: "shipped", label: "Shipped" },
  { status: "delivered", label: "Delivered" },
];

interface CustomerOrderDetailClientProps {
  initialOrder: CustomerOrderRecord;
  items: CustomerOrderItemRecord[];
  itemsError: boolean;
  justConfirmed: boolean;
}

export function CustomerOrderDetailClient({
  initialOrder,
  items,
  itemsError,
  justConfirmed,
}: CustomerOrderDetailClientProps) {
  const router = useRouter();
  const dialogTitleId = useId();
  const dialogDescId = useId();

  const [order, setOrder] = useState<CustomerOrderRecord>(initialOrder);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !cancelling) {
        setConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen, cancelling]);

  const statusMeta = ORDER_STATUS_META[order.status];
  const currentStepIdx = PROGRESSION_STEPS.findIndex(
    (s) => s.status === order.status
  );
  const canCancel = order.status === "pending";

  const handleConfirmCancel = async () => {
    if (cancelling || order.status !== "pending") return;
    setCancelling(true);
    setCancelError(null);
    setCancelSuccess(null);

    try {
      const response = await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        currentStatus?: OrderStatus;
        order?: Partial<CustomerOrderRecord>;
      };

      if (!response.ok || !data.ok) {
        if (response.status === 409 && data.currentStatus) {
          const nextStatus = data.currentStatus;
          setOrder((prev) => ({
            ...prev,
            status: nextStatus,
          }));
        }
        setConfirmOpen(false);
        setCancelError(
          data.error ?? "Unable to cancel this order request right now."
        );
        return;
      }

      setOrder((prev) => ({
        ...prev,
        ...(data.order ?? {}),
        status: "cancelled",
      }));
      setConfirmOpen(false);
      setCancelSuccess(
        `Order request ${order.order_number} has been permanently cancelled.`
      );
      router.refresh();
    } catch {
      setConfirmOpen(false);
      setCancelError(
        "Network error while cancelling your order request. Please try again."
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
      <div className="mx-auto max-w-5xl px-5 sm:px-8 lg:px-12">
        {justConfirmed && order.status !== "cancelled" && (
          <div
            role="status"
            className="mb-8 border border-[#15803D]/35 bg-[#FFFFFF] p-6 sm:p-8"
          >
            <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#15803D] uppercase">
              Order Request Submitted
            </p>
            <h2 className="font-editorial mt-2 text-2xl font-bold text-[#17212B] sm:text-3xl">
              Thank you — Reference {order.order_number}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#555E67]">
              Your request has been saved. No payment was charged online. Our
              team will review availability and contact you at{" "}
              <span className="font-medium text-[#17212B]">
                {order.customer_phone}
              </span>{" "}
              or{" "}
              <span className="font-medium text-[#17212B]">
                {order.customer_email}
              </span>{" "}
              to confirm your order.
            </p>
          </div>
        )}

        {cancelSuccess && (
          <div
            role="status"
            className="mb-8 border border-[#15803D]/35 bg-[#FFFFFF] p-5 text-sm font-semibold text-[#15803D]"
          >
            {cancelSuccess}
          </div>
        )}

        {cancelError && (
          <div
            role="alert"
            className="mb-8 border border-[#B91C1C]/40 bg-[#FFFFFF] p-5 text-sm font-medium text-[#B91C1C]"
          >
            {cancelError}
          </div>
        )}

        <div className="flex flex-col justify-between gap-4 border-b border-[#DDD4C6] pb-8 sm:flex-row sm:items-end">
          <div>
            <Link
              href="/orders"
              className="font-[family-name:var(--font-mono)] text-xs font-medium text-[#68717A] hover:text-[#17212B]"
            >
              ← All Order Requests
            </Link>
            <h1
              id="main-heading"
              className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl"
            >
              {order.order_number}
            </h1>
            <p className="mt-1 text-xs text-[#68717A]">
              Placed{" "}
              {new Date(order.created_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <OrderStatusBadge status={order.status} />
            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => {
                  setCancelError(null);
                  setConfirmOpen(true);
                }}
                className="inline-flex min-h-10 items-center justify-center border border-[#B91C1C] bg-[#FFFFFF] px-4 text-xs font-semibold tracking-wider text-[#B91C1C] uppercase transition-colors hover:bg-[#B91C1C] hover:text-[#FFFFFF] disabled:opacity-55"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Status Tracker */}
        <section className="mt-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <h2 className="font-editorial text-xl font-bold text-[#17212B]">
              Request Status
            </h2>
            <p className="text-xs text-[#555E67]">{statusMeta.description}</p>
          </div>

          {order.status === "cancelled" ? (
            <p className="mt-4 border border-[#B91C1C]/30 bg-[#B91C1C]/5 p-4 text-sm text-[#B91C1C]">
              This order request has been cancelled. Contact ITZU Support if you
              have any questions.
            </p>
          ) : (
            <ol className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-6">
              {PROGRESSION_STEPS.map((step, idx) => {
                const completedOrCurrent =
                  currentStepIdx >= 0 && idx <= currentStepIdx;
                return (
                  <li
                    key={step.status}
                    className={`border px-3 py-3 text-center font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase ${
                      completedOrCurrent
                        ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                        : "border-[#DDD4C6] bg-[#F5F1E9]/60 text-[#68717A]"
                    }`}
                  >
                    {step.label}
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Items List */}
          <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
              {itemsError
                ? "Requested Items"
                : `Requested Items (${items.reduce((s, i) => s + i.quantity, 0)})`}
            </h2>

            {itemsError ? (
              <div
                role="alert"
                className="mt-6 border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-5"
              >
                <p className="text-sm font-medium text-[#B91C1C]">
                  Unable to load the line items for this order right now. Please
                  refresh the page to try again.
                </p>
                <Link
                  href={`/orders/${order.id}`}
                  className="mt-4 inline-flex min-h-10 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  Retry Loading Items
                </Link>
              </div>
            ) : items.length === 0 ? (
              <p className="mt-6 text-sm text-[#555E67]">
                No line items were found for this order.
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-[#DDD4C6]">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]">
                      {item.product_image ? (
                        <Image
                          src={item.product_image}
                          alt={`${item.product_name} — ${item.variant_name}`}
                          fill
                          sizes="80px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                          ITZU
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-editorial text-lg font-bold text-[#17212B]">
                        {item.product_slug ? (
                          <Link
                            href={`/products/${item.product_slug}`}
                            className="hover:text-[#B84A1E]"
                          >
                            {item.product_name}
                          </Link>
                        ) : (
                          item.product_name
                        )}
                      </p>
                      <p className="text-xs text-[#555E67]">
                        {item.variant_name}
                        {item.sku_prefix ? ` · ${item.sku_prefix}` : ""}
                      </p>
                      <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                        {formatInrPrice(Number(item.unit_price))} × {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 font-[family-name:var(--font-mono)] text-sm font-bold text-[#17212B]">
                      {formatInrPrice(Number(item.line_total))}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <dl className="mt-6 space-y-2 border-t border-[#DDD4C6] pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#555E67]">Subtotal</dt>
                <dd className="font-[family-name:var(--font-mono)] font-semibold">
                  {formatInrPrice(Number(order.subtotal_amount))}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="font-semibold text-[#17212B]">Total</dt>
                <dd className="font-[family-name:var(--font-mono)] text-base font-bold text-[#17212B]">
                  {formatInrPrice(Number(order.total_amount))}
                </dd>
              </div>
            </dl>
          </section>

          {/* Customer Contact & Shipping Snapshot */}
          <aside className="space-y-6 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-5">
            <div>
              <h2 className="font-editorial text-xl font-bold text-[#17212B]">
                Contact &amp; Delivery
              </h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Customer
                  </dt>
                  <dd className="mt-0.5 font-medium text-[#17212B]">
                    {order.customer_name}
                  </dd>
                </div>
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Email &amp; Phone
                  </dt>
                  <dd className="mt-0.5 text-[#555E67]">
                    {order.customer_email}
                    <br />
                    {order.customer_phone}
                  </dd>
                </div>
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Shipping Address
                  </dt>
                  <dd className="mt-0.5 text-[#555E67]">
                    {order.shipping_address_line1}
                    {order.shipping_address_line2 ? (
                      <>
                        <br />
                        {order.shipping_address_line2}
                      </>
                    ) : null}
                    <br />
                    {order.shipping_city}, {order.shipping_state}{" "}
                    {order.shipping_postal_code}
                    <br />
                    {order.shipping_country}
                  </dd>
                </div>
                {order.customer_notes && (
                  <div>
                    <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                      Your Notes
                    </dt>
                    <dd className="mt-0.5 whitespace-pre-line text-[#555E67]">
                      {order.customer_notes}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="border-t border-[#DDD4C6] pt-5">
              <Link
                href="/support#contact"
                className="inline-flex min-h-10 w-full items-center justify-center border border-[#17212B] px-4 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
              >
                Need Help? Contact ITZU Support
              </Link>
            </div>
          </aside>
        </div>
      </div>

      {/* Permanent Cancellation Confirmation Dialog */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17212B]/60 p-5"
          onClick={() => {
            if (!cancelling) setConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={dialogTitleId}
            aria-describedby={dialogDescId}
            className="w-full max-w-md border border-[#17212B] bg-[#FFFFFF] p-6 sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.16em] text-[#B91C1C] uppercase">
              Confirm Cancellation
            </p>
            <h2
              id={dialogTitleId}
              className="font-editorial mt-2 text-2xl font-bold text-[#17212B]"
            >
              Cancel {order.order_number}?
            </h2>
            <p
              id={dialogDescId}
              className="mt-3 text-sm leading-relaxed text-[#555E67]"
            >
              This cancellation is permanent and cannot be undone. Once
              cancelled, this order request will not be reviewed or fulfilled.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setConfirmOpen(false)}
                className="inline-flex min-h-11 items-center justify-center border border-[#DDD4C6] bg-[#FFFFFF] px-5 text-xs font-semibold text-[#17212B] hover:border-[#17212B] disabled:opacity-55"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
                className="inline-flex min-h-11 items-center justify-center bg-[#B91C1C] px-5 text-xs font-semibold text-[#FFFFFF] hover:opacity-90 disabled:opacity-60"
              >
                {cancelling ? "Cancelling..." : "Confirm Permanent Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
