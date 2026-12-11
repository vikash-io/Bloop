"use client";

import React from "react";

interface StateProps {
  surface?: "ivory" | "white" | "navy";
}

export function CatalogLoadingState({ surface = "white" }: StateProps) {
  const isNavy = surface === "navy";
  const borderClass = isNavy ? "border-[#F5F1E9]/20" : "border-[#DDD4C6]";
  const cardBgClass = isNavy ? "bg-[#101820]/70" : "bg-[#F5F1E9]";
  const pulseClass = isNavy ? "bg-[#F5F1E9]/12" : "bg-[#DDD4C6]";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading ITZU products from Supabase"
      className={`grid grid-cols-1 items-center gap-8 border p-6 sm:p-10 lg:grid-cols-12 ${borderClass} ${cardBgClass}`}
    >
      <div className={`aspect-square w-full animate-pulse lg:col-span-6 ${pulseClass}`} />
      <div className="space-y-4 lg:col-span-6">
        <div className={`h-5 w-40 animate-pulse ${pulseClass}`} />
        <div className={`h-10 w-64 max-w-full animate-pulse ${pulseClass}`} />
        <div className={`h-4 w-full animate-pulse ${pulseClass}`} />
        <div className={`h-4 w-5/6 animate-pulse ${pulseClass}`} />
        <div className="mt-6 flex gap-4 pt-2">
          <div className={`h-12 w-40 animate-pulse ${pulseClass}`} />
          <div className={`h-12 w-32 animate-pulse ${pulseClass}`} />
        </div>
      </div>
    </div>
  );
}

export function CatalogEmptyState({
  surface = "white",
  onRetry,
}: StateProps & { onRetry?: () => void }) {
  const isNavy = surface === "navy";

  return (
    <div
      className={`border p-8 text-center sm:p-12 ${
        isNavy
          ? "border-[#F5F1E9]/20 bg-[#101820]/70 text-[#F5F1E9]"
          : "border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B]"
      }`}
    >
      <p
        className={`font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] uppercase ${
          isNavy ? "text-[#E87545]" : "text-[#B84A1E]"
        }`}
      >
        Catalogue Empty
      </p>
      <h3 className="font-editorial mt-2 text-2xl font-bold">
        No products available right now
      </h3>
      <p
        className={`mx-auto mt-2 max-w-md text-sm ${
          isNavy ? "text-[#E8D9C5]/80" : "text-[#555E67]"
        }`}
      >
        No product records were returned from the live ITZU catalogue. Add products to{" "}
        <code>public.products</code> in Supabase to populate this storefront.
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`mt-6 inline-flex min-h-11 items-center justify-center px-6 text-sm font-semibold transition-colors ${
            isNavy
              ? "bg-[#E87545] text-[#17212B] hover:opacity-90"
              : "bg-[#17212B] text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
          }`}
        >
          Refresh Catalogue
        </button>
      )}
    </div>
  );
}

export function CatalogErrorState({
  surface = "white",
  message,
  onRetry,
}: StateProps & { message?: string | null; onRetry?: () => void }) {
  const isNavy = surface === "navy";

  return (
    <div
      role="alert"
      className={`border p-8 sm:p-10 ${
        isNavy
          ? "border-[#FCA5A5]/40 bg-[#101820] text-[#F5F1E9]"
          : "border-[#B91C1C]/40 bg-[#FFFFFF] text-[#17212B]"
      }`}
    >
      <p
        className={`font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.14em] uppercase ${
          isNavy ? "text-[#FCA5A5]" : "text-[#B91C1C]"
        }`}
      >
        Catalogue Connection Error
      </p>
      <h3 className="font-editorial mt-2 text-2xl font-bold">
        Unable to load ITZU products
      </h3>
      <p
        className={`mt-2 max-w-xl text-sm ${
          isNavy ? "text-[#E8D9C5]/85" : "text-[#555E67]"
        }`}
      >
        {message || "Could not fetch products from Supabase."}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`mt-6 inline-flex min-h-11 items-center justify-center px-6 text-sm font-bold transition-opacity hover:opacity-90 ${
            isNavy
              ? "bg-[#E87545] text-[#17212B]"
              : "bg-[#17212B] text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
          }`}
        >
          Retry Loading Products
        </button>
      )}
    </div>
  );
}
