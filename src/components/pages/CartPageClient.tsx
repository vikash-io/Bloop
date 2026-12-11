"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { resolveCartProduct, useCart } from "@/components/cart/CartProvider";
import { useCatalog } from "@/components/products/CatalogProvider";
import { formatInrPrice } from "@/data/products";

export function CartPageClient() {
  const { items, totalCount, updateQuantity, removeItem, clearCart } = useCart();
  const { products } = useCatalog();

  const subtotalAmount = items.reduce((sum, item) => {
    const { product } = resolveCartProduct(item, products);
    return sum + product.price * item.quantity;
  }, 0);

  return (
    <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
              ITZU Storefront
            </p>
            <h1
              id="main-heading"
              className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
            >
              Shopping Cart ({totalCount})
            </h1>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex min-h-10 self-start border border-[#DDD4C6] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#555E67] transition-colors hover:border-[#B91C1C] hover:text-[#B91C1C] sm:self-auto"
            >
              Clear Cart
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 border border-[#DDD4C6] bg-[#FFFFFF] p-10 text-center sm:p-16">
            <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
              Your ITZU cart is empty.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#555E67] sm:text-base">
              Browse the ITZU product catalogue or shop available finishes to add items
              to your cart.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                href="/shop"
                className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] hover:opacity-90"
              >
                Shop ITZU
              </Link>
              <Link
                href="/products"
                className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
              >
                Browse Products
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
            <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-7">
              <ul className="divide-y divide-[#DDD4C6]">
                {items.map((item) => {
                  const { product, variant } = resolveCartProduct(item, products);

                  return (
                    <li
                      key={`${item.productId}-${item.variantId}`}
                      className="flex flex-col gap-5 py-6 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="relative h-28 w-28 shrink-0 overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]">
                        {variant.image ? (
                          <Image
                            src={variant.image}
                            alt={`${product.name} — ${variant.name}`}
                            fill
                            sizes="112px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="ivory-grid flex h-full w-full items-center justify-center font-[family-name:var(--font-mono)] text-[10px] text-[#68717A] uppercase">
                            ITZU
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between gap-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#68717A] uppercase">
                              {product.category} · {product.availabilityStatus}
                            </p>
                            <h2 className="font-editorial mt-0.5 text-xl font-bold text-[#17212B]">
                              <Link
                                href={`/products/${product.slug}`}
                                className="hover:text-[#B84A1E]"
                              >
                                {product.name}
                              </Link>{" "}
                              — {variant.name}
                            </h2>
                            <p className="mt-1 font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                              {product.priceDisplay} / unit
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => removeItem(item.productId, item.variantId)}
                            className="shrink-0 text-xs font-semibold text-[#68717A] underline hover:text-[#B91C1C]"
                          >
                            Remove
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center border border-[#DDD4C6] bg-[#F5F1E9]">
                            <button
                              type="button"
                              aria-label={`Decrease quantity of ${product.name} ${variant.name}`}
                              onClick={() => updateQuantity(item.productId, item.variantId, -1)}
                              className="inline-flex h-10 w-10 items-center justify-center text-base font-semibold text-[#17212B] hover:bg-[#E8D9C5]"
                            >
                              −
                            </button>
                            <span className="inline-flex min-w-10 items-center justify-center font-[family-name:var(--font-mono)] text-sm font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase quantity of ${product.name} ${variant.name}`}
                              onClick={() => updateQuantity(item.productId, item.variantId, 1)}
                              className="inline-flex h-10 w-10 items-center justify-center text-base font-semibold text-[#17212B] hover:bg-[#E8D9C5]"
                            >
                              +
                            </button>
                          </div>

                          <p className="font-[family-name:var(--font-mono)] text-sm font-semibold text-[#17212B]">
                            {formatInrPrice(item.quantity * product.price)}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <aside className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-5">
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                Order Summary
              </h2>

              <dl className="mt-6 space-y-3 border-y border-[#DDD4C6] py-5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-[#555E67]">Total Units</dt>
                  <dd className="font-[family-name:var(--font-mono)] font-semibold">
                    {totalCount}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#555E67]">Subtotal</dt>
                  <dd className="font-[family-name:var(--font-mono)] font-bold text-[#17212B]">
                    {formatInrPrice(subtotalAmount)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#555E67]">Confirmation Method</dt>
                  <dd className="text-xs font-medium text-[#B84A1E]">
                    Manual review (No online payment)
                  </dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="mt-6 inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90"
              >
                Proceed to Order Request
              </Link>

              <div className="mt-4 flex items-center justify-between text-xs text-[#68717A]">
                <span>No payment charged online.</span>
                <Link
                  href="/orders"
                  className="font-semibold text-[#17212B] underline decoration-[#E87545] underline-offset-4 hover:text-[#B84A1E]"
                >
                  My Orders →
                </Link>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
