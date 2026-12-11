"use client";

import React from "react";
import Link from "next/link";
import { useCatalog } from "@/components/products/CatalogProvider";
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogLoadingState,
} from "@/components/products/CatalogStates";
import { ProductExperienceClient } from "@/components/pages/ProductExperienceClient";

export function ProductExperienceLoader({ slug }: { slug: string }) {
  const { products, status, errorMessage, refreshCatalog } = useCatalog();

  if (status === "loading") {
    return (
      <div className="bg-[#F5F1E9] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <CatalogLoadingState surface="ivory" />
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="bg-[#F5F1E9] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <CatalogErrorState
            surface="ivory"
            message={errorMessage}
            onRetry={() => void refreshCatalog()}
          />
        </div>
      </div>
    );
  }

  if (status === "empty") {
    return (
      <div className="bg-[#F5F1E9] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <CatalogEmptyState
            surface="ivory"
            onRetry={() => void refreshCatalog()}
          />
        </div>
      </div>
    );
  }

  const product = products.find((p) => p.slug === slug);

  if (!product) {
    return (
      <div className="bg-[#F5F1E9] py-20 text-[#17212B]">
        <div className="mx-auto max-w-3xl px-5 text-center sm:px-8">
          <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
            ITZU Catalogue
          </p>
          <h1
            id="main-heading"
            className="font-editorial mt-3 text-3xl font-bold sm:text-5xl"
          >
            Product not found
          </h1>
          <p className="mt-4 text-base text-[#555E67]">
            No product matching &ldquo;{slug}&rdquo; is currently listed in our Supabase
            catalogue.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              href="/products"
              className="inline-flex min-h-12 items-center justify-center bg-[#17212B] px-7 text-sm font-semibold text-[#FFFFFF] hover:bg-[#E87545] hover:text-[#17212B]"
            >
              Browse All Products
            </Link>
            <Link
              href="/shop"
              className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] hover:bg-[#FFFFFF]"
            >
              Visit Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <ProductExperienceClient product={product} />;
}
