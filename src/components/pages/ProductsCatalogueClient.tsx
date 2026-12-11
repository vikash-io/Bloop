"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { useCatalog } from "@/components/products/CatalogProvider";
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogLoadingState,
} from "@/components/products/CatalogStates";

export function ProductsCatalogueClient() {
  const { products, status, errorMessage, refreshCatalog } = useCatalog();

  if (status === "loading") {
    return <CatalogLoadingState surface="white" />;
  }

  if (status === "error") {
    return (
      <CatalogErrorState
        surface="white"
        message={errorMessage}
        onRetry={() => void refreshCatalog()}
      />
    );
  }

  if (status === "empty") {
    return (
      <CatalogEmptyState
        surface="white"
        onRetry={() => void refreshCatalog()}
      />
    );
  }

  return (
    <div className="space-y-10">
      {products.map((product) => (
        <article
          key={product.id}
          className="grid grid-cols-1 items-center gap-10 border border-[#DDD4C6] bg-[#F5F1E9] p-6 sm:p-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-6">
            <div className="editorial-frame relative aspect-square w-full overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF]">
              {product.heroImage ? (
                <Image
                  src={product.heroImage}
                  alt={product.heroAlt}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              ) : (
                <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-8 text-center">
                  <span className="font-[family-name:var(--font-mono)] text-xs tracking-[0.16em] text-[#B84A1E] uppercase">
                    ITZU // {product.skuPrefix}
                  </span>
                  <p className="font-editorial mt-3 text-3xl font-bold text-[#17212B]">
                    {product.name}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3 font-[family-name:var(--font-mono)] text-xs">
              <span className="bg-[#E8D9C5] px-2.5 py-1 font-semibold text-[#17212B]">
                {product.category}
              </span>
              <span className="border border-[#B84A1E]/40 px-2.5 py-1 font-semibold text-[#B84A1E]">
                Status: {product.availabilityStatus}
              </span>
            </div>

            <h2 className="font-editorial mt-4 text-3xl font-bold text-[#17212B] sm:text-5xl">
              {product.name}
            </h2>
            <p className="prose-pretty mt-4 text-base leading-relaxed text-[#555E67]">
              {product.shortDescription}
            </p>

            <p className="mt-5 font-[family-name:var(--font-mono)] text-sm font-semibold text-[#17212B]">
              Price: {product.priceDisplay}
            </p>

            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                href={`/products/${product.slug}`}
                className="inline-flex min-h-12 items-center justify-center bg-[#17212B] px-7 text-sm font-semibold text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
              >
                Explore Product
              </Link>
              <Link
                href="/shop"
                className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] hover:opacity-90"
              >
                Shop Now
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
