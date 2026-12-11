"use client";

import React, { useCallback, useId, useState } from "react";
import Link from "next/link";
import type {
  AdminOrderQueryResult,
  AdminOrderRecord,
  AdminOrderStatusCounts,
} from "@/lib/orders/admin";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  type OrderStatus,
} from "@/lib/orders/types";
import { formatInrPrice } from "@/data/products";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";

interface AdminOrdersClientProps {
  adminEmail: string;
  initialData: AdminOrderQueryResult;
}

const KPI_CARDS: ReadonlyArray<{
  key: "all" | OrderStatus;
  label: string;
  countKey: keyof AdminOrderStatusCounts;
}> = [
  { key: "all", label: "Total Orders", countKey: "total" },
  { key: "pending", label: "Pending", countKey: "pending" },
  { key: "under_review", label: "Under Review", countKey: "under_review" },
  { key: "confirmed", label: "Confirmed", countKey: "confirmed" },
  { key: "processing", label: "Processing", countKey: "processing" },
  { key: "shipped", label: "Shipped", countKey: "shipped" },
  { key: "delivered", label: "Delivered", countKey: "delivered" },
  { key: "cancelled", label: "Cancelled", countKey: "cancelled" },
];

export function AdminOrdersClient({
  adminEmail,
  initialData,
}: AdminOrdersClientProps) {
  const searchId = useId();
  const statusId = useId();
  const fromId = useId();
  const toId = useId();
  const sortId = useId();

  const [orders, setOrders] = useState<AdminOrderRecord[]>(initialData.orders);
  const [counts, setCounts] = useState<AdminOrderStatusCounts>(
    initialData.counts
  );
  const [totalCount, setTotalCount] = useState<number>(initialData.totalCount);
  const [page, setPage] = useState<number>(initialData.page);
  const [totalPages, setTotalPages] = useState<number>(initialData.totalPages);

  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialData.error ?? null
  );

  const fetchOrders = useCallback(
    async (opts: {
      q: string;
      status: "all" | OrderStatus;
      from: string;
      to: string;
      sort: "newest" | "oldest";
      targetPage: number;
    }) => {
      setLoading(true);
      setErrorMessage(null);
      try {
        const params = new URLSearchParams();
        if (opts.q.trim()) params.set("q", opts.q.trim());
        if (opts.status !== "all") params.set("status", opts.status);
        if (opts.from) params.set("from", opts.from);
        if (opts.to) params.set("to", opts.to);
        params.set("sort", opts.sort);
        params.set("page", String(opts.targetPage));
        params.set("pageSize", "15");

        const response = await fetch(`/api/admin/orders?${params.toString()}`, {
          method: "GET",
        });
        const data = (await response.json()) as {
          ok?: boolean;
          orders?: AdminOrderRecord[];
          totalCount?: number;
          page?: number;
          totalPages?: number;
          counts?: AdminOrderStatusCounts;
          error?: string;
        };

        if (!response.ok || !data.ok || !data.orders) {
          setErrorMessage(data.error ?? "Unable to load orders.");
          return;
        }

        setOrders(data.orders);
        setTotalCount(data.totalCount ?? data.orders.length);
        setPage(data.page ?? 1);
        setTotalPages(data.totalPages ?? 1);
        if (data.counts) setCounts(data.counts);
      } catch {
        setErrorMessage("Network error while loading orders.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const handleApplyFilters = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void fetchOrders({
      q: searchInput,
      status: statusFilter,
      from: fromDate,
      to: toDate,
      sort: sortOrder,
      targetPage: 1,
    });
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
    setSortOrder("newest");
    void fetchOrders({
      q: "",
      status: "all",
      from: "",
      to: "",
      sort: "newest",
      targetPage: 1,
    });
  };

  const handleQuickStatus = (nextStatus: "all" | OrderStatus) => {
    setStatusFilter(nextStatus);
    void fetchOrders({
      q: searchInput,
      status: nextStatus,
      from: fromDate,
      to: toDate,
      sort: sortOrder,
      targetPage: 1,
    });
  };

  const hasActiveFilters =
    Boolean(searchInput.trim()) ||
    statusFilter !== "all" ||
    Boolean(fromDate) ||
    Boolean(toDate) ||
    sortOrder !== "newest";

  return (
    <div className="min-h-screen bg-[#F5F1E9] pt-28 pb-24 text-[#17212B]">
      <div className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-14">
        {/* Header */}
        <header className="flex flex-col gap-6 border-b border-[#DDD4C6] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold tracking-[0.2em] uppercase">
              <Link
                href="/admin"
                className="text-[#555E67] underline underline-offset-4 hover:text-[#17212B]"
              >
                ← Admin Studio
              </Link>
              <span className="text-[#B84A1E]">Order Management</span>
              <span className="text-[#68717A]">{adminEmail}</span>
            </div>
            <h1
              id="main-heading"
              className="font-display text-4xl font-semibold tracking-tight text-[#17212B] sm:text-5xl"
            >
              ITZU Order Requests
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#555E67] sm:text-base">
              Review incoming customer order requests, coordinate manual
              confirmations, and maintain internal notes.
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() =>
              void fetchOrders({
                q: searchInput,
                status: statusFilter,
                from: fromDate,
                to: toDate,
                sort: sortOrder,
                targetPage: page,
              })
            }
            className="inline-flex min-h-11 self-start items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-5 text-xs font-semibold tracking-[0.14em] text-[#17212B] uppercase transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF] disabled:opacity-60 lg:self-auto"
          >
            {loading ? "Refreshing..." : "Refresh Orders"}
          </button>
        </header>

        {/* 8 Status KPI Cards */}
        <section
          aria-label="Order counts by status"
          className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8"
        >
          {KPI_CARDS.map((card) => {
            const selected = statusFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => handleQuickStatus(card.key)}
                className={`border p-4 text-left transition-colors ${
                  selected
                    ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                    : "border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B] hover:border-[#17212B]/40"
                }`}
              >
                <span
                  className={`block font-[family-name:var(--font-mono)] text-[10px] tracking-[0.12em] uppercase ${
                    selected ? "text-[#E87545]" : "text-[#68717A]"
                  }`}
                >
                  {card.label}
                </span>
                <span className="mt-2 block font-display text-2xl font-semibold">
                  {counts[card.countKey]}
                </span>
              </button>
            );
          })}
        </section>

        {/* Search & Filter Controls */}
        <form
          onSubmit={handleApplyFilters}
          className="mt-8 border border-[#DDD4C6] bg-[#FFFFFF] p-5 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-4">
              <label
                htmlFor={searchId}
                className="block font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.12em] text-[#555E67] uppercase"
              >
                Search order, name or email
              </label>
              <input
                id={searchId}
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="ITZ-2026... or customer@email.com"
                className="mt-1.5 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-3.5 text-sm text-[#17212B] placeholder:text-[#68717A]"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor={statusId}
                className="block font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.12em] text-[#555E67] uppercase"
              >
                Status
              </label>
              <select
                id={statusId}
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | OrderStatus)
                }
                className="mt-1.5 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-3 text-sm text-[#17212B]"
              >
                <option value="all">All statuses</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {ORDER_STATUS_META[s].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor={fromId}
                className="block font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.12em] text-[#555E67] uppercase"
              >
                From date
              </label>
              <input
                id={fromId}
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1.5 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-3 text-sm text-[#17212B]"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor={toId}
                className="block font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.12em] text-[#555E67] uppercase"
              >
                To date
              </label>
              <input
                id={toId}
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="mt-1.5 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-3 text-sm text-[#17212B]"
              />
            </div>

            <div className="lg:col-span-2">
              <label
                htmlFor={sortId}
                className="block font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.12em] text-[#555E67] uppercase"
              >
                Sort
              </label>
              <select
                id={sortId}
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value === "oldest" ? "oldest" : "newest"
                  )
                }
                className="mt-1.5 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-3 text-sm text-[#17212B]"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE2D6] pt-4">
            <p className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
              Showing {orders.length} of {totalCount} matching{" "}
              {totalCount === 1 ? "order" : "orders"}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  disabled={loading}
                  className="inline-flex min-h-10 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#555E67] hover:border-[#17212B] hover:text-[#17212B]"
                >
                  Clear Filters
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="inline-flex min-h-10 items-center bg-[#E87545] px-5 text-xs font-bold tracking-[0.12em] text-[#17212B] uppercase hover:opacity-90 disabled:opacity-60"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </form>

        {errorMessage && (
          <div
            role="alert"
            className="mt-6 border border-[#B91C1C]/40 bg-[#FFFFFF] p-5 text-sm font-medium text-[#B91C1C]"
          >
            {errorMessage}
          </div>
        )}

        {/* Orders Table / Empty State */}
        <section className="mt-6 border border-[#DDD4C6] bg-[#FFFFFF]">
          {orders.length === 0 ? (
            <div className="p-12 text-center">
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                No order requests found.
              </h2>
              <p className="mt-2 text-sm text-[#555E67]">
                {hasActiveFilters
                  ? "Try adjusting your search or filter criteria."
                  : "Submitted customer order requests will appear here."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="mt-5 inline-flex min-h-10 items-center border border-[#17212B] px-5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#DDD4C6] bg-[#FAF7F2] font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-[0.12em] text-[#555E67] uppercase">
                      <th className="px-5 py-3.5">Order Number</th>
                      <th className="px-5 py-3.5">Customer</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">Date</th>
                      <th className="px-5 py-3.5">Total</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE2D6]">
                    {orders.map((order) => (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-[#F5F1E9]/45"
                      >
                        <td className="px-5 py-4 font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                          {order.order_number}
                        </td>
                        <td className="px-5 py-4 font-medium text-[#17212B]">
                          {order.customer_name}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#555E67]">
                          {order.customer_email}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#555E67]">
                          {new Date(order.created_at).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="px-5 py-4 font-[family-name:var(--font-mono)] text-xs font-bold text-[#17212B]">
                          {formatInrPrice(Number(order.total_amount))}
                        </td>
                        <td className="px-5 py-4">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="inline-flex min-h-9 items-center border border-[#17212B] px-3.5 text-xs font-semibold text-[#17212B] transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF]"
                          >
                            View Details →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <ul className="divide-y divide-[#EAE2D6] md:hidden">
                {orders.map((order) => (
                  <li key={order.id} className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                          {order.order_number}
                        </p>
                        <p className="mt-1 font-medium text-[#17212B]">
                          {order.customer_name}
                        </p>
                        <p className="text-xs text-[#555E67]">
                          {order.customer_email}
                        </p>
                      </div>
                      <OrderStatusBadge status={order.status} />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <p className="text-xs text-[#68717A]">
                          {new Date(order.created_at).toLocaleDateString(
                            "en-IN",
                            { dateStyle: "medium" }
                          )}
                        </p>
                        <p className="font-[family-name:var(--font-mono)] text-sm font-bold text-[#17212B]">
                          {formatInrPrice(Number(order.total_amount))}
                        </p>
                      </div>
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex min-h-10 items-center border border-[#17212B] px-4 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                      >
                        View Details →
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {/* Pagination */}
        {totalPages > 1 && (
          <nav
            aria-label="Orders pagination"
            className="mt-6 flex items-center justify-between border border-[#DDD4C6] bg-[#FFFFFF] px-5 py-4"
          >
            <button
              type="button"
              disabled={loading || page <= 1}
              onClick={() =>
                void fetchOrders({
                  q: searchInput,
                  status: statusFilter,
                  from: fromDate,
                  to: toDate,
                  sort: sortOrder,
                  targetPage: page - 1,
                })
              }
              className="inline-flex min-h-10 items-center border border-[#DDD4C6] px-4 text-xs font-semibold text-[#17212B] hover:border-[#17212B] disabled:opacity-45"
            >
              ← Previous
            </button>

            <span className="font-[family-name:var(--font-mono)] text-xs text-[#555E67]">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              disabled={loading || page >= totalPages}
              onClick={() =>
                void fetchOrders({
                  q: searchInput,
                  status: statusFilter,
                  from: fromDate,
                  to: toDate,
                  sort: sortOrder,
                  targetPage: page + 1,
                })
              }
              className="inline-flex min-h-10 items-center border border-[#DDD4C6] px-4 text-xs font-semibold text-[#17212B] hover:border-[#17212B] disabled:opacity-45"
            >
              Next →
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
