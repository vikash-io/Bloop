"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BloopProduct } from "@/data/products";
import { useCart } from "@/components/cart/CartProvider";
import { useCatalog } from "@/components/products/CatalogProvider";
import {
  CatalogEmptyState,
  CatalogErrorState,
  CatalogLoadingState,
} from "@/components/products/CatalogStates";

type ToneFilter = "all" | "warm" | "dark" | "cool";

function ShopProductCard({
  product,
  toneFilter,
  onAdded,
}: {
  product: BloopProduct;
  toneFilter: ToneFilter;
  onAdded: (label: string) => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const { getSelectedVariant, setSelectedVariant, addToCart } = useCart();

  const matchingVariants = useMemo(() => {
    if (toneFilter === "all") return product.variants;
    const filtered = product.variants.filter((v) => v.tone === toneFilter);
    return filtered.length > 0 ? filtered : product.variants;
  }, [product.variants, toneFilter]);

  const activeVariant =
    matchingVariants.find((v) => v.id === getSelectedVariant(product).id) ??
    matchingVariants[0];

  const handleAdd = () => {
    setSelectedVariant(product.slug, activeVariant.id);
    addToCart(product, activeVariant.id, 1);
    onAdded(`${product.name} — ${activeVariant.name}`);
  };

  return (
    <article className="grid grid-cols-1 gap-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
      <div className="lg:col-span-5">
        <div className="editorial-frame relative aspect-square w-full overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]">
          {activeVariant.image ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeVariant.image}
                initial={shouldReduceMotion ? false : { opacity: 0.55, scale: 1.03 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0.55, scale: 0.98 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full w-full"
              >
                <Image
                  src={activeVariant.image}
                  alt={activeVariant.alt}
                  fill
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-8 text-center">
              <span className="font-[family-name:var(--font-mono)] text-xs text-[#B84A1E]">
                ITZU // {product.skuPrefix}
              </span>
              <p className="font-editorial mt-3 text-3xl font-bold text-[#17212B]">
                {product.name}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="lg:col-span-7">
        <div className="flex flex-wrap items-center gap-3 font-[family-name:var(--font-mono)] text-xs">
          <span className="bg-[#E8D9C5] px-2.5 py-1 font-semibold text-[#17212B]">
            {product.category}
          </span>
          <span className="border border-[#B84A1E]/40 px-2.5 py-1 font-semibold text-[#B84A1E]">
            {product.availabilityStatus}
          </span>
          <span className="text-[#68717A]">{product.skuPrefix}</span>
        </div>

        <div className="mt-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
          <h2 className="font-editorial text-3xl font-bold text-[#17212B]">
            {product.name}
          </h2>
          <p className="font-[family-name:var(--font-mono)] text-base font-semibold text-[#17212B]">
            {product.priceDisplay}
          </p>
        </div>

        <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67] sm:text-base">
          {product.shortDescription}
        </p>

        {/* Product Variant Selector */}
        {matchingVariants.length > 0 && (
          <div className="mt-6">
            <p className="mb-2.5 font-[family-name:var(--font-mono)] text-xs text-[#68717A] uppercase">
              Finish — <span className="font-semibold text-[#17212B]">{activeVariant.name}</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              {matchingVariants.map((variant) => {
                const selected = variant.id === activeVariant.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedVariant(product.slug, variant.id)}
                    className={`inline-flex min-h-11 items-center gap-2 border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                        : "border-[#DDD4C6] bg-[#F5F1E9] text-[#17212B] hover:border-[#E87545]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full border border-white/40"
                      style={{ backgroundColor: variant.swatchHex }}
                    />
                    <span>{variant.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap gap-3 border-t border-[#DDD4C6] pt-6">
          <button
            type="button"
            onClick={handleAdd}
            className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90"
          >
            Add to Cart
          </button>
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] transition-colors hover:bg-[#17212B] hover:text-[#FFFFFF]"
          >
            Explore Product Details
          </Link>
        </div>
      </div>
    </article>
  );
}

export function CompanyShopClient() {
  const { products, status, errorMessage, refreshCatalog } = useCatalog();
  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products]
  );

  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [toneFilter, setToneFilter] = useState<ToneFilter>("all");
  const [lastAdded, setLastAdded] = useState<string | null>(null);

  const visibleProducts = useMemo(() => {
    if (selectedCategory === "all") return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  return (
    <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-6 border-b border-[#DDD4C6] pb-8 lg:flex-row lg:items-end">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
              ITZU Store
            </p>
            <h1
              id="main-heading"
              className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
            >
              Shop ITZU
            </h1>
            <p className="prose-pretty mt-3 max-w-xl text-base text-[#555E67]">
              Company-wide storefront connected directly to ITZU&apos;s live hardware
              catalogue.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter by product category"
              className="flex flex-wrap border border-[#DDD4C6] bg-[#FFFFFF]"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={`min-h-10 px-3.5 py-2 text-xs font-semibold ${
                  selectedCategory === "all"
                    ? "bg-[#17212B] text-[#FFFFFF]"
                    : "text-[#555E67] hover:text-[#17212B]"
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-10 px-3.5 py-2 text-xs font-semibold ${
                    selectedCategory === cat
                      ? "bg-[#17212B] text-[#FFFFFF]"
                      : "text-[#555E67] hover:text-[#17212B]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <label className="inline-flex min-h-10 items-center gap-2 border border-[#DDD4C6] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#17212B] transition-colors focus-within:border-[#17212B]">
              <span className="text-[#68717A]">Finish Tone:</span>
              <select
                value={toneFilter}
                onChange={(e) => setToneFilter(e.target.value as ToneFilter)}
                className="bg-transparent font-semibold text-[#17212B] outline-none"
              >
                <option value="all">All Tones</option>
                <option value="warm">Warm</option>
                <option value="dark">Dark</option>
                <option value="cool">Cool</option>
              </select>
            </label>
          </div>
        </div>

        <div aria-live="polite" className="mt-4 min-h-6">
          {lastAdded && (
            <div className="flex items-center justify-between border border-[#17212B] bg-[#FFFFFF] px-4 py-3 text-sm">
              <span>
                Added <strong>{lastAdded}</strong> to your ITZU cart.
              </span>
              <Link
                href="/cart"
                className="font-semibold text-[#B84A1E] underline hover:text-[#17212B]"
              >
                View Cart →
              </Link>
            </div>
          )}
        </div>

        <div className="mt-8 space-y-8">
          {status === "loading" && <CatalogLoadingState surface="ivory" />}
          {status === "error" && (
            <CatalogErrorState
              surface="ivory"
              message={errorMessage}
              onRetry={() => void refreshCatalog()}
            />
          )}
          {status === "empty" && (
            <CatalogEmptyState
              surface="ivory"
              onRetry={() => void refreshCatalog()}
            />
          )}
          {status === "ready" &&
            visibleProducts.map((product) => (
              <ShopProductCard
                key={product.id}
                product={product}
                toneFilter={toneFilter}
                onAdded={setLastAdded}
              />
            ))}
        </div>
      </div>
    </div>
  );
}
