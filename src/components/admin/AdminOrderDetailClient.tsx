"use client";

import React, { useId, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  AdminOrderRecord,
  AdminOrderWithItems,
} from "@/lib/orders/admin";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  type OrderStatus,
} from "@/lib/orders/types";
import { formatInrPrice } from "@/data/products";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";

interface AdminOrderDetailClientProps {
  initialOrder: AdminOrderWithItems;
  itemsLoadError: boolean;
}

export function AdminOrderDetailClient({
  initialOrder,
  itemsLoadError,
}: AdminOrderDetailClientProps) {
  const router = useRouter();
  const statusSelectId = useId();
  const adminNotesId = useId();

  const [order, setOrder] = useState<AdminOrderWithItems>(initialOrder);
  const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(
    initialOrder.status
  );
  const [adminNotes, setAdminNotes] = useState<string>(
    initialOrder.admin_notes ?? ""
  );
  const [confirmingStatusChange, setConfirmingStatusChange] = useState(false);
  const [conflictDetected, setConflictDetected] = useState(false);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hasChanges =
    selectedStatus !== order.status ||
    adminNotes.trim() !== (order.admin_notes ?? "").trim();

  const statusChanged = selectedStatus !== order.status;

  const persistUpdate = async () => {
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);
    setConflictDetected(false);
    try {
      const response = await fetch(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: selectedStatus,
          adminNotes,
          expectedUpdatedAt: order.updated_at,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        order?: AdminOrderRecord;
        error?: string;
      };

      if (!response.ok || !data.ok || !data.order) {
        if (response.status === 409) {
          setConflictDetected(true);
          setConfirmingStatusChange(false);
        }
        setErrorMessage(data.error ?? "Unable to update order.");
        return;
      }

      setOrder((prev) => ({
        ...prev,
        ...data.order,
      }));
      setSelectedStatus(data.order.status);
      setAdminNotes(data.order.admin_notes ?? "");
      setConfirmingStatusChange(false);
      setSuccessMessage("Order status and internal notes saved.");
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving order update.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (statusChanged && !confirmingStatusChange) {
      setConfirmingStatusChange(true);
      return;
    }

    void persistUpdate();
  };

  return (
    <div className="min-h-screen bg-[#F5F1E9] pt-28 pb-24 text-[#17212B]">
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-12">
        {/* Header */}
        <header className="flex flex-col justify-between gap-4 border-b border-[#DDD4C6] pb-8 sm:flex-row sm:items-end">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-3 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
              <Link
                href="/admin/orders"
                className="font-semibold text-[#555E67] underline underline-offset-4 hover:text-[#17212B]"
              >
                ← Back to Orders
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#B84A1E]">
                {order.order_number}
              </span>
            </div>
            <h1
              id="main-heading"
              className="font-display text-3xl font-semibold tracking-tight text-[#17212B] sm:text-4xl"
            >
              {order.order_number}
            </h1>
            <p className="mt-1.5 text-xs text-[#555E67]">
              Created{" "}
              {new Date(order.created_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              · Last updated{" "}
              {new Date(order.updated_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>

          <OrderStatusBadge status={order.status} />
        </header>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Snapshots & Customer Details */}
          <div className="space-y-8 lg:col-span-7">
            {/* Ordered Products (Saved Snapshots) */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                Ordered Item Snapshots (
                {order.items.reduce((s, i) => s + i.quantity, 0)})
              </h2>
              <p className="mt-1 text-xs text-[#68717A]">
                Historical product names, finishes, and prices captured at order
                submission.
              </p>

              {itemsLoadError ? (
                <div
                  role="alert"
                  className="mt-5 border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-4 text-sm text-[#B91C1C]"
                >
                  Unable to load line items for this order. Refresh to retry.
                </div>
              ) : order.items.length === 0 ? (
                <p className="mt-5 text-sm text-[#555E67]">
                  No line items recorded.
                </p>
              ) : (
                <ul className="mt-6 divide-y divide-[#DDD4C6]">
                  {order.items.map((item) => (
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
                          {item.product_name}
                        </p>
                        <p className="text-xs text-[#555E67]">
                          {item.variant_name}
                          {item.sku_prefix ? ` · ${item.sku_prefix}` : ""}
                        </p>
                        <p className="mt-1 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                          {formatInrPrice(Number(item.unit_price))} ×{" "}
                          {item.quantity}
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
                  <dt className="font-semibold text-[#17212B]">Order Total</dt>
                  <dd className="font-[family-name:var(--font-mono)] text-base font-bold text-[#17212B]">
                    {formatInrPrice(Number(order.total_amount))}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Customer Contact & Shipping Address */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                Customer Contact &amp; Delivery Snapshot
              </h2>

              <dl className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Customer Name
                  </dt>
                  <dd className="mt-1 font-medium text-[#17212B]">
                    {order.customer_name}
                  </dd>
                </div>

                <div>
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Contact Details
                  </dt>
                  <dd className="mt-1 space-y-1 text-sm">
                    <div>
                      <a
                        href={`mailto:${order.customer_email}`}
                        className="font-medium text-[#B84A1E] underline underline-offset-4 hover:text-[#17212B]"
                      >
                        {order.customer_email}
                      </a>
                    </div>
                    <div>
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="font-[family-name:var(--font-mono)] text-xs text-[#17212B] underline underline-offset-4 hover:text-[#B84A1E]"
                      >
                        {order.customer_phone}
                      </a>
                    </div>
                  </dd>
                </div>

                <div className="sm:col-span-2">
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Shipping Address
                  </dt>
                  <dd className="mt-1 text-sm leading-relaxed text-[#555E67]">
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

                <div className="sm:col-span-2">
                  <dt className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                    Customer Notes (Submitted by Customer)
                  </dt>
                  <dd className="mt-1.5 border border-[#EAE2D6] bg-[#FAF7F2] p-3.5 text-sm whitespace-pre-line text-[#555E67]">
                    {order.customer_notes?.trim()
                      ? order.customer_notes
                      : "No customer notes provided."}
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Right Column: Status & Internal Admin Notes */}
          <aside className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-5">
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
              Admin Controls
            </p>
            <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
              Status &amp; Internal Notes
            </h2>

            {successMessage && (
              <div
                role="status"
                className="mt-5 border border-[#15803D]/35 bg-[#15803D]/5 p-4 text-xs font-semibold text-[#15803D]"
              >
                {successMessage}
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="mt-5 border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-4 text-xs font-semibold text-[#B91C1C]"
              >
                <p>{errorMessage}</p>
                {conflictDetected && (
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mt-3 inline-flex min-h-9 items-center border border-[#17212B] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                  >
                    Reload Latest Order
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSaveSubmit} className="mt-6 space-y-6">
              <div>
                <label
                  htmlFor={statusSelectId}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Order status
                </label>
                <select
                  id={statusSelectId}
                  value={selectedStatus}
                  onChange={(e) => {
                    setSelectedStatus(e.target.value as OrderStatus);
                    setConfirmingStatusChange(false);
                  }}
                  className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-3.5 text-sm text-[#17212B]"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_META[s].label} ({s})
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-[#68717A]">
                  {ORDER_STATUS_META[selectedStatus].description}
                </p>
              </div>

              <div>
                <label
                  htmlFor={adminNotesId}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Internal admin notes
                </label>
                <p className="mt-0.5 text-xs text-[#68717A]">
                  Private to ITZU admins — never exposed to customers.
                </p>
                <textarea
                  id={adminNotesId}
                  rows={5}
                  maxLength={1000}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Call log, verification notes, or manual dispatch reference..."
                  className="mt-2 w-full border border-[#C7BEB0] bg-[#F5F1E9] p-3.5 text-sm text-[#17212B] placeholder:text-[#68717A]"
                />
                <p className="mt-1 text-right font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                  {adminNotes.length}/1000
                </p>
              </div>

              {confirmingStatusChange ? (
                <div className="border border-[#B84A1E]/40 bg-[#E87545]/10 p-4">
                  <p className="text-xs font-semibold text-[#17212B]">
                    Confirm changing order status from{" "}
                    <span className="font-mono text-[#B84A1E]">
                      {order.status}
                    </span>{" "}
                    to{" "}
                    <span className="font-mono text-[#B84A1E]">
                      {selectedStatus}
                    </span>
                    ?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-h-10 items-center bg-[#17212B] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#B84A1E] disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Confirm & Save"}
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setConfirmingStatusChange(false)}
                      className="inline-flex min-h-10 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#555E67] hover:border-[#17212B] hover:text-[#17212B]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={saving || !hasChanges}
                  className="inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving
                    ? "Saving Update..."
                    : statusChanged
                      ? "Review & Update Status"
                      : "Save Internal Notes"}
                </button>
              )}
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
