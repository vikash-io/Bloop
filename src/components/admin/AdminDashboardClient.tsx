"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { BloopProduct, ProductMediaRow } from "@/data/products";
import { formatInrPrice, groupMediaByProductId, mapSupabaseProductRow } from "@/data/products";
import type { UserProfile } from "@/lib/auth/server";
import { COMPANY_PHILOSOPHY_PILLARS, BLOOP_FAQS } from "@/data/bloop";
import { AdminMediaManager } from "@/components/admin/AdminMediaManager";
import type { AdminOrderStatusCounts } from "@/lib/orders/admin";
import { ORDER_STATUSES, ORDER_STATUS_META } from "@/lib/orders/types";

export interface AdminSupportRow {
  id: string;
  name?: string | null;
  email?: string | null;
  product_slug?: string | null;
  topic?: string | null;
  message?: string | null;
  created_at?: string | null;
}

interface AdminDashboardClientProps {
  adminProfile: UserProfile;
  initialTab?: AdminSectionId;
  initialProducts: BloopProduct[];
  initialMedia: ProductMediaRow[];
  mediaTableReady: boolean;
  initialProfiles: UserProfile[];
  profilesRlsReadable: boolean;
  initialSupportRequests: AdminSupportRow[];
  supportRlsReadable: boolean;
  initialOrderCounts: AdminOrderStatusCounts;
}

export type AdminSectionId =
  | "overview"
  | "products"
  | "media"
  | "categories"
  | "orders"
  | "customers"
  | "support"
  | "homepage"
  | "about"
  | "settings";

const ADMIN_SECTIONS: ReadonlyArray<{
  id: AdminSectionId;
  code: string;
  label: string;
  summary: string;
}> = [
  {
    id: "overview",
    code: "01",
    label: "Overview",
    summary: "Store telemetry, security posture, and connected tables",
  },
  {
    id: "products",
    code: "02",
    label: "Products",
    summary: "Create, update, publish status, and delete catalog items",
  },
  {
    id: "media",
    code: "03",
    label: "Media",
    summary: "Product studio renders and angle gallery mapping",
  },
  {
    id: "categories",
    code: "04",
    label: "Categories & Specs",
    summary: "Hardware architecture and specification groups",
  },
  {
    id: "orders",
    code: "05",
    label: "Orders",
    summary: "Order lifecycle states and checkout readiness",
  },
  {
    id: "customers",
    code: "06",
    label: "Customers",
    summary: "Profiles table, roles, and access governance",
  },
  {
    id: "support",
    code: "07",
    label: "Support",
    summary: "Customer support queue from public.support_requests",
  },
  {
    id: "homepage",
    code: "08",
    label: "Homepage Content",
    summary: "Hero showcase, banners, and featured product slots",
  },
  {
    id: "about",
    code: "09",
    label: "About & FAQs",
    summary: "ITZU company story pillars and FAQ governance",
  },
  {
    id: "settings",
    code: "10",
    label: "Store Settings",
    summary: "Currency, Supabase URL allowlists, and auth config",
  },
];

export function AdminDashboardClient({
  adminProfile,
  initialProducts,
  initialTab = "overview",
  initialMedia,
  mediaTableReady,
  initialProfiles,
  profilesRlsReadable,
  initialSupportRequests,
  supportRlsReadable,
  initialOrderCounts,
}: AdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<AdminSectionId>(initialTab);
  const [products, setProducts] = useState<BloopProduct[]>(initialProducts);
  const [mediaItems, setMediaItems] = useState<ProductMediaRow[]>(initialMedia);
  const [loadingProducts, setLoadingProducts] = useState(false);

  const handleMediaSync = (nextMedia: ProductMediaRow[]) => {
    setMediaItems(nextMedia);
    const grouped = groupMediaByProductId(nextMedia);
    setProducts((prev) =>
      prev.map((prod) =>
        mapSupabaseProductRow(
          { id: prod.id, name: prod.name, price: prod.price },
          grouped[prod.id] ?? []
        )
      )
    );
  };

  // Visual Products catalog filter & safe deletion state
  const [productSearch, setProductSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return products;
    return products.filter(
      (prod) =>
        prod.name.toLowerCase().includes(query) ||
        prod.slug.toLowerCase().includes(query) ||
        prod.category.toLowerCase().includes(query)
    );
  }, [products, productSearch]);

  const mediaCountByProduct = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of mediaItems) {
      counts[item.product_id] = (counts[item.product_id] ?? 0) + 1;
    }
    return counts;
  }, [mediaItems]);

  // Feedback banner
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rlsNotice, setRlsNotice] = useState(false);

  const refreshProducts = async () => {
    setLoadingProducts(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/admin/products", { method: "GET" });
      const data = (await response.json()) as {
        ok?: boolean;
        products?: BloopProduct[];
        error?: string;
      };
      if (!response.ok || !data.ok || !data.products) {
        setErrorMessage(data.error ?? "Unable to refresh products.");
      } else {
        setProducts(data.products);
        setStatusMessage("Catalog synced with Supabase public.products.");
      }
    } catch {
      setErrorMessage("Network error while fetching products.");
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleDeleteProduct = async (product: BloopProduct) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setRlsNotice(false);
    setDeletingId(product.id);
    try {
      const response = await fetch(
        `/api/admin/products?id=${encodeURIComponent(product.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        rlsBlocked?: boolean;
      };
      if (!response.ok || !data.ok) {
        setErrorMessage(data.error ?? "Could not delete product.");
        if (data.rlsBlocked) setRlsNotice(true);
        return;
      }
      setProducts((prev) => prev.filter((item) => item.id !== product.id));
      setMediaItems((prev) => prev.filter((item) => item.product_id !== product.id));
      setConfirmDeleteId(null);
      setStatusMessage(`Removed "${product.name}" and cleaned up orphaned media.`);
    } catch {
      setErrorMessage("Network error while deleting product.");
    } finally {
      setDeletingId(null);
    }
  };

  const currentMeta =
    ADMIN_SECTIONS.find((section) => section.id === activeTab) ??
    ADMIN_SECTIONS[0];

  return (
    <div className="min-h-screen bg-[#F5F1E9] pt-28 pb-24 text-[#17212B]">
      <div className="mx-auto max-w-[1440px] px-6 md:px-12 lg:px-16">
        {/* Top Studio Bar */}
        <header className="mb-10 flex flex-col gap-6 border-b border-[#DDD4C6] pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em]">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#B84A1E]/25 bg-[#E87545]/10 px-3 py-1 text-[#B84A1E]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#B84A1E]" />
                Server-Verified Admin
              </span>
              <span className="text-[#555E67]">
                {adminProfile.full_name} · {adminProfile.email}
              </span>
            </div>
            <h1 className="font-display text-4xl font-semibold tracking-tight text-[#17212B] sm:text-5xl">
              ITZU Operations Studio
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#555E67] sm:text-base">
              {currentMeta.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/admin/orders"
              className="inline-flex h-11 items-center rounded-full bg-[#E87545] px-5 text-xs font-bold uppercase tracking-[0.14em] text-[#17212B] transition-opacity hover:opacity-90"
            >
              Order Requests ({initialOrderCounts.total})
            </Link>
            <Link
              href="/account"
              className="inline-flex h-11 items-center rounded-full border border-[#17212B]/15 bg-white px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B] transition-colors hover:bg-[#E8D9C5]/40"
            >
              My Account
            </Link>
            <Link
              href="/shop"
              className="inline-flex h-11 items-center rounded-full bg-[#17212B] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#B84A1E]"
            >
              View Live Storefront
            </Link>
          </div>
        </header>

        {/* Global Status / Error Notices */}
        {statusMessage && (
          <div
            role="status"
            className="mb-6 rounded-2xl border border-emerald-700/20 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950"
          >
            {statusMessage}
          </div>
        )}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 rounded-2xl border border-[#B84A1E]/30 bg-[#E87545]/10 px-5 py-4 text-sm text-[#17212B]"
          >
            <p className="font-medium text-[#B84A1E]">{errorMessage}</p>
            {rlsNotice && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#555E67]">
                Review <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[#17212B]">supabase/admin_rls.sql</code> and apply the additive admin policies when ready to enable catalog mutations.
              </p>
            )}
          </div>
        )}

        {/* Responsive Workspace Grid */}
        <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:items-start">
          {/* Sidebar Navigation (Mobile horizontal pills, Desktop sticky rail) */}
          <nav
            aria-label="Admin sections"
            role="tablist"
            className="flex gap-2 overflow-x-auto pb-2 lg:sticky lg:top-28 lg:flex-col lg:overflow-visible lg:pb-0"
          >
            {ADMIN_SECTIONS.map((section) => {
              const isSelected = activeTab === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(section.id)}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] transition-all lg:w-full ${
                    isSelected
                      ? "border-[#17212B] bg-[#17212B] text-white shadow-sm"
                      : "border-[#DDD4C6] bg-white text-[#555E67] hover:border-[#17212B]/30 hover:text-[#17212B]"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className={`font-mono text-[10px] ${
                        isSelected ? "text-[#E87545]" : "text-[#B84A1E]"
                      }`}
                    >
                      {section.code}
                    </span>
                    <span>{section.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Active Workspace Panel */}
          <section
            role="tabpanel"
            aria-label={currentMeta.label}
            className="min-w-0 space-y-6"
          >
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-3xl border border-[#DDD4C6] bg-white p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#555E67]">
                      Live Catalog Products
                    </p>
                    <p className="mt-3 font-display text-4xl font-semibold text-[#17212B]">
                      {products.length}
                    </p>
                    <p className="mt-2 text-xs text-[#555E67]">
                      Fetched from <code className="font-mono">public.products</code>
                    </p>
                  </div>

                  <div className="rounded-3xl border border-[#DDD4C6] bg-white p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#555E67]">
                      Customer Profiles
                    </p>
                    <p className="mt-3 font-display text-4xl font-semibold text-[#17212B]">
                      {profilesRlsReadable ? initialProfiles.length : "RLS Protected"}
                    </p>
                    <p className="mt-2 text-xs text-[#555E67]">
                      {profilesRlsReadable
                        ? "Active rows in public.profiles"
                        : "Self-only RLS active until admin_rls.sql"}
                    </p>
                  </div>

                  <div className="rounded-3xl border border-[#DDD4C6] bg-white p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#555E67]">
                      Support Queue
                    </p>
                    <p className="mt-3 font-display text-4xl font-semibold text-[#17212B]">
                      {supportRlsReadable
                        ? initialSupportRequests.length
                        : "Write-Only"}
                    </p>
                    <p className="mt-2 text-xs text-[#555E67]">
                      {supportRlsReadable
                        ? "Requests in public.support_requests"
                        : "Admin SELECT policy ready in admin_rls.sql"}
                    </p>
                  </div>

                  <div className="rounded-3xl border border-[#DDD4C6] bg-white p-6">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#555E67]">
                      Media Assets
                    </p>
                    <p className="mt-3 font-display text-4xl font-semibold text-[#17212B]">
                      {mediaTableReady ? mediaItems.length : "Pending"}
                    </p>
                    <p className="mt-2 text-xs text-[#555E67]">
                      {mediaTableReady
                        ? "Images in public.product_media"
                        : "Apply phase2_product_media.sql"}
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                        Architecture Status
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                        Modular Operations Readiness
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("products")}
                      className="inline-flex h-10 items-center rounded-full border border-[#17212B]/15 px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B] hover:bg-[#F5F1E9]"
                    >
                      Manage Products
                    </button>
                  </div>

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    <div className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/60 p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B]">
                        Verified Live Capabilities
                      </p>
                      <ul className="mt-3 space-y-2 text-sm text-[#555E67]">
                        <li>• Server-side admin authorization via <code className="font-mono text-xs">verifyAdminApiSession()</code></li>
                        <li>• Trigger-protected <code className="font-mono text-xs">public.profiles.role</code> column</li>
                        <li>• Live catalog read from <code className="font-mono text-xs">public.products</code></li>
                        <li>• Modular product CRUD API ready at <code className="font-mono text-xs">/api/admin/products</code></li>
                      </ul>
                    </div>

                    <div className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/60 p-5">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B]">
                        Optional Schema Extensions Ready for Review
                      </p>
                      <p className="mt-3 text-sm leading-relaxed text-[#555E67]">
                        Apply the Phase 1 minimal RLS migration in{" "}
                        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-[#17212B]">
                          supabase/admin_rls.sql
                        </code>{" "}
                        after review to activate admin product CRUD, customer directory reads, and support queue reads cleanly without touching future commerce tables.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "products" && (
              <div className="space-y-6">
                {/* Visual Product Management Header */}
                <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-7 sm:p-8">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
                    <div>
                      <span className="font-[family-name:var(--font-mono)] text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                        Catalog Studio · public.products
                      </span>
                      <h2 className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B]">
                        Product Management
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#555E67]">
                        Open any product in the full-page ITZU Product Studio to manage
                        gallery uploads, pricing, technical specifications, and live
                        storefront preview.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={refreshProducts}
                        disabled={loadingProducts}
                        className="inline-flex min-h-11 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B] transition-colors hover:border-[#17212B] disabled:opacity-60"
                      >
                        {loadingProducts ? "Syncing..." : "Sync Supabase"}
                      </button>
                      <Link
                        href="/admin/products/new"
                        className="inline-flex min-h-11 items-center gap-2 bg-[#17212B] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                      >
                        + Add Product
                      </Link>
                    </div>
                  </div>

                  {/* Catalog Telemetry & Quick Search */}
                  <div className="mt-6 flex flex-col gap-4 border-t border-[#EAE2D6] pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-6 text-xs text-[#555E67]">
                      <span>
                        <strong className="font-semibold text-[#17212B]">
                          {products.length}
                        </strong>{" "}
                        {products.length === 1 ? "published product" : "published products"}
                      </span>
                      <span>
                        <strong className="font-semibold text-[#17212B]">
                          {mediaItems.length}
                        </strong>{" "}
                        Supabase media {mediaItems.length === 1 ? "asset" : "assets"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-600" />
                        Live on <code className="font-mono">/products</code> &{" "}
                        <code className="font-mono">/shop</code>
                      </span>
                    </div>

                    {products.length > 0 && (
                      <div className="w-full sm:w-72">
                        <label htmlFor="admin-product-search" className="sr-only">
                          Filter catalog products
                        </label>
                        <input
                          id="admin-product-search"
                          type="search"
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          placeholder="Filter by name, slug, or category..."
                          className="h-10 w-full border border-[#DDD4C6] bg-[#F5F1E9]/45 px-3.5 text-xs text-[#17212B] outline-none transition-colors placeholder:text-[#7D858E] focus:border-[#17212B] focus:bg-[#FFFFFF]"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Visual Product Cards */}
                {products.length === 0 ? (
                  <div className="border border-dashed border-[#DDD4C6] bg-[#FFFFFF] p-12 text-center">
                    <p className="font-editorial text-2xl font-semibold text-[#17212B]">
                      No products in catalog yet
                    </p>
                    <p className="mx-auto mt-2 max-w-md text-sm text-[#555E67]">
                      Create your first ITZU product using the full-page studio to upload
                      gallery renders, configure specifications, and publish to Supabase.
                    </p>
                    <Link
                      href="/admin/products/new"
                      className="mt-6 inline-flex min-h-11 items-center bg-[#17212B] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                    >
                      + Create First Product
                    </Link>
                  </div>
                ) : filteredProducts.length === 0 ? (
                  <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-10 text-center">
                    <p className="text-sm text-[#555E67]">
                      No products match &ldquo;{productSearch}&rdquo;.
                    </p>
                    <button
                      type="button"
                      onClick={() => setProductSearch("")}
                      className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#B84A1E] underline-offset-4 hover:underline"
                    >
                      Clear filter
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-6 xl:grid-cols-2">
                    {filteredProducts.map((product) => {
                      const uploadedCount = mediaCountByProduct[product.id] ?? 0;
                      const isConfirmingDelete = confirmDeleteId === product.id;

                      return (
                        <article
                          key={product.id}
                          className="flex flex-col border border-[#DDD4C6] bg-[#FFFFFF] transition-colors hover:border-[#17212B]/35"
                        >
                          <div className="grid gap-0 sm:grid-cols-[210px_1fr]">
                            {/* Thumbnail Stage */}
                            <Link
                              href={`/admin/products/${product.id}`}
                              className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-[#EAE2D6] bg-[#F5F1E9] sm:aspect-auto sm:min-h-[215px] sm:border-r sm:border-b-0"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={product.heroImage}
                                alt={product.heroAlt || product.name}
                                className="h-full w-full object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
                              />
                              <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                                <span className="border border-[#17212B]/15 bg-[#FFFFFF]/92 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#17212B]">
                                  {uploadedCount > 0
                                    ? `${uploadedCount} live photo${uploadedCount === 1 ? "" : "s"}`
                                    : "Fallback visual"}
                                </span>
                              </div>
                            </Link>

                            {/* Product Copy & Status */}
                            <div className="flex flex-col justify-between p-6">
                              <div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B84A1E]">
                                    {product.category}
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 border border-emerald-700/20 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-800">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                                    Published · {product.availabilityStatus}
                                  </span>
                                </div>

                                <h3 className="font-editorial mt-2.5 text-2xl font-bold tracking-[-0.02em] text-[#17212B]">
                                  {product.name}
                                </h3>
                                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#555E67]">
                                  {product.tagline}
                                </p>
                              </div>

                              <div className="mt-5 flex flex-wrap items-baseline justify-between gap-3 border-t border-[#EAE2D6] pt-4">
                                <div>
                                  <span className="block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.14em] text-[#68717A]">
                                    Storefront Price
                                  </span>
                                  <span className="font-editorial text-xl font-bold text-[#17212B]">
                                    {formatInrPrice(product.price)}
                                  </span>
                                </div>
                                <div className="text-right">
                                  <span className="block font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-[#68717A]">
                                    /products/{product.slug}
                                  </span>
                                  <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#7D858E]">
                                    {product.id.slice(0, 8)}...
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Card Action Footer */}
                          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE2D6] bg-[#FAF7F2] px-6 py-4">
                            {isConfirmingDelete ? (
                              <div className="flex w-full flex-wrap items-center justify-between gap-3">
                                <span className="text-xs font-medium text-[#B84A1E]">
                                  Delete &ldquo;{product.name}&rdquo; and any product-owned media?
                                </span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(product)}
                                    disabled={deletingId === product.id}
                                    className="inline-flex min-h-9 items-center bg-[#B84A1E] px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#FFFFFF] transition-colors hover:bg-[#17212B] disabled:opacity-60"
                                  >
                                    {deletingId === product.id
                                      ? "Deleting..."
                                      : "Confirm Delete"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    disabled={deletingId === product.id}
                                    className="inline-flex min-h-9 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#555E67] hover:border-[#17212B] hover:text-[#17212B]"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <Link
                                    href={`/admin/products/${product.id}`}
                                    className="inline-flex min-h-10 items-center bg-[#17212B] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                                  >
                                    Edit Product
                                  </Link>
                                  <Link
                                    href={`/products/${product.slug}`}
                                    className="inline-flex min-h-10 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#17212B] transition-colors hover:border-[#17212B]"
                                  >
                                    View Live
                                  </Link>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(product.id)}
                                  className="inline-flex min-h-10 items-center border border-[#B84A1E]/30 bg-[#FFFFFF] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#B84A1E] transition-colors hover:bg-[#E87545]/10"
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === "media" && (
              <AdminMediaManager
                products={products}
                initialMedia={mediaItems}
                initialTableReady={mediaTableReady}
                onMediaSync={handleMediaSync}
              />
            )}

            {activeTab === "categories" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                  Hardware Taxonomy
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                  Categories & Confirmed Specs
                </h2>
                <div className="mt-6 space-y-4">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-xl font-semibold text-[#17212B]">
                          {product.name}
                        </h3>
                        <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#17212B]">
                          {product.category}
                        </span>
                      </div>
                      <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {product.specifications.map((spec) => (
                          <div
                            key={spec.label}
                            className="rounded-xl border border-[#DDD4C6]/80 bg-white px-3.5 py-2.5"
                          >
                            <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#555E67]">
                              {spec.label}
                            </dt>
                            <dd className="mt-1 text-xs font-medium text-[#17212B]">
                              {spec.value}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "orders" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                      Manual Confirmation Order Pipeline
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                      Orders &amp; Status Workflow
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#555E67]">
                      Review incoming customer order requests, inspect saved product snapshots, update confirmation statuses, and record internal admin notes.
                    </p>
                  </div>
                  <Link
                    href="/admin/orders"
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-[#17212B] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                  >
                    Open Order Management →
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/55 p-4">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#68717A]">
                      Total Orders
                    </span>
                    <span className="mt-1 block font-display text-2xl font-semibold text-[#17212B]">
                      {initialOrderCounts.total}
                    </span>
                  </div>
                  {ORDER_STATUSES.map((status) => (
                    <div
                      key={status}
                      className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/55 p-4"
                    >
                      <span className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#68717A]">
                        {ORDER_STATUS_META[status].label}
                      </span>
                      <span className="mt-1 block font-display text-2xl font-semibold text-[#17212B]">
                        {initialOrderCounts[status]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "customers" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                  Customer Governance
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                  Profiles & Role Isolation
                </h2>
                <p className="mt-2 text-sm text-[#555E67]">
                  Every signup triggers <code className="font-mono text-xs">handle_new_user</code> with <code className="font-mono text-xs">role = &apos;customer&apos;</code> and trigger <code className="font-mono text-xs">protect_profile_role</code> blocks client role escalation.
                </p>

                <div className="mt-6 space-y-3">
                  {initialProfiles.map((member) => (
                    <div
                      key={member.id}
                      className="flex flex-col justify-between gap-2 rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 px-5 py-4 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="font-medium text-[#17212B]">
                          {member.full_name}
                        </p>
                        <p className="text-xs text-[#555E67]">{member.email}</p>
                      </div>
                      <span className="inline-flex w-fit rounded-full border border-[#17212B]/15 bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#17212B]">
                        {member.role}
                      </span>
                    </div>
                  ))}
                  {!profilesRlsReadable && (
                    <p className="rounded-2xl border border-dashed border-[#DDD4C6] p-5 text-xs text-[#555E67]">
                      Only your own admin profile is shown because <code className="font-mono">public.profiles</code> currently restricts <code className="font-mono">SELECT</code> strictly to <code className="font-mono">auth.uid() = id</code>. Apply the <code className="font-mono">Admins can view all profiles</code> policy in <code className="font-mono">supabase/admin_rls.sql</code> when ready.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "support" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                  Customer Support Queue
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                  Support Requests
                </h2>
                {!supportRlsReadable ? (
                  <p className="mt-3 rounded-2xl border border-dashed border-[#DDD4C6] bg-[#F5F1E9]/50 p-6 text-sm text-[#555E67]">
                    <code className="font-mono text-xs">public.support_requests</code>{" "}
                    is currently write-only for security. Review and apply the{" "}
                    <code className="font-mono text-xs">Admins can read support requests</code>{" "}
                    policy in <code className="font-mono text-xs">supabase/admin_rls.sql</code>{" "}
                    to inspect incoming tickets here.
                  </p>
                ) : initialSupportRequests.length === 0 ? (
                  <p className="mt-4 text-sm text-[#555E67]">
                    No support requests submitted yet.
                  </p>
                ) : (
                  <div className="mt-6 space-y-3">
                    {initialSupportRequests.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium text-[#17212B]">
                            {ticket.name ?? "Customer"} · {ticket.email ?? "No email"}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#555E67]">
                            <span className="rounded-full border border-[#DDD4C6] bg-white px-2.5 py-0.5 font-mono text-[11px] text-[#17212B]">
                              {ticket.product_slug || "general"}
                            </span>
                            {ticket.topic && (
                              <span className="font-medium text-[#B84A1E]">
                                {ticket.topic}
                              </span>
                            )}
                          </div>
                        </div>
                        {ticket.message && (
                          <p className="mt-2 text-sm leading-relaxed text-[#555E67]">
                            {ticket.message}
                          </p>
                        )}
                        {ticket.created_at && (
                          <p className="mt-2 font-mono text-[11px] text-[#68717A]">
                            Submitted:{" "}
                            {new Date(ticket.created_at).toLocaleString("en-IN", {
                              dateStyle: "medium",
                              timeStyle: "short",
                              timeZone: "UTC",
                            })}{" "}
                            UTC
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "homepage" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                  Editorial & Merchandising Slots
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                  Homepage Structure
                </h2>
                <div className="mt-6 grid gap-4 md:grid-cols-2">
                  {[
                    {
                      slot: "Hero Showcase",
                      status: "Live · Warm Ivory Showroom",
                      detail: "Showcases ITZU hardware identity & primary CTA.",
                    },
                    {
                      slot: "Featured Product Grid",
                      status: `Live · ${products.length} Supabase row(s)`,
                      detail: "Automatically hydrated from public.products.",
                    },
                    {
                      slot: "Launch Banner & Announcements",
                      status: "Ready for site_content table",
                      detail: "Defined in supabase/admin_rls.sql (public.site_content).",
                    },
                    {
                      slot: "Intro Session Experience",
                      status: "Live · sessionStorage once per tab",
                      detail: "Uninterrupted Studio Aperture intro + Google Sign-In flow.",
                    },
                  ].map((item) => (
                    <div
                      key={item.slot}
                      className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 p-5"
                    >
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B84A1E]">
                        {item.status}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#17212B]">
                        {item.slot}
                      </h3>
                      <p className="mt-1.5 text-sm text-[#555E67]">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "about" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                  Brand Philosophy & FAQs
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                  About Copy & FAQ Inventory
                </h2>
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#555E67]">
                      Design Pillars ({COMPANY_PHILOSOPHY_PILLARS.length})
                    </h3>
                    <ul className="mt-3 space-y-2.5 text-sm text-[#17212B]">
                      {COMPANY_PHILOSOPHY_PILLARS.map((pillar) => (
                        <li
                          key={pillar.index}
                          className="rounded-xl border border-[#DDD4C6] bg-[#F5F1E9]/45 px-4 py-3"
                        >
                          <span className="font-mono text-xs text-[#B84A1E]">
                            {pillar.index}
                          </span>{" "}
                          {pillar.title}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#555E67]">
                      Support FAQs ({BLOOP_FAQS.length})
                    </h3>
                    <ul className="mt-3 space-y-2.5 text-sm text-[#17212B]">
                      {BLOOP_FAQS.map((faq) => (
                        <li
                          key={faq.question}
                          className="rounded-xl border border-[#DDD4C6] bg-[#F5F1E9]/45 px-4 py-3"
                        >
                          {faq.question}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "settings" && (
              <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
                  Environment & Store Configuration
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
                  Storefront & Auth Checklist
                </h2>
                <dl className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 p-5">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]">
                      Display Currency
                    </dt>
                    <dd className="mt-1.5 font-medium text-[#17212B]">
                      INR (₹) — formatted via <code className="font-mono text-xs">formatInrPrice()</code>
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 p-5">
                    <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]">
                      Supabase Redirect URLs Required
                    </dt>
                    <dd className="mt-1.5 text-sm text-[#17212B]">
                      Ensure <code className="font-mono text-xs">http://localhost:3000/auth/callback</code> and{" "}
                      <code className="font-mono text-xs">http://localhost:3000/auth/confirm</code> (plus production domain) are allowlisted in Supabase Auth URL Configuration.
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
