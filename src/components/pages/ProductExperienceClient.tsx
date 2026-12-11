"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BloopProduct } from "@/data/products";
import { useCart } from "@/components/cart/CartProvider";
import { GoofyInteractiveDemos } from "@/components/pages/GoofyInteractiveDemos";
import { KineticHeadingMask, RevealSection } from "@/components/ui/MotionPrimitives";

export function ProductExperienceClient({ product }: { product: BloopProduct }) {
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const { getSelectedVariant, setSelectedVariant, addToCart } = useCart();

  const selectedVariant = getSelectedVariant(product);
  const [angleIndex, setAngleIndex] = useState(0);
  const [showVariantImage, setShowVariantImage] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState<string | null>(null);

  const activeAngle = product.gallery[angleIndex] ?? product.gallery[0];
  const displayImage = showVariantImage
    ? selectedVariant.image ?? product.heroImage
    : activeAngle?.image ?? product.heroImage;
  const displayAlt = showVariantImage
    ? selectedVariant.alt
    : activeAngle?.alt ?? product.heroAlt;
  const displayCaption = showVariantImage
    ? `${selectedVariant.name} — ${selectedVariant.finishNote}`
    : activeAngle?.caption ?? `${product.name} studio concept`;

  const handleAdd = () => {
    addToCart(product, selectedVariant.id, quantity);
    setAddedNotice(
      `Added ${quantity} × ${product.name} (${selectedVariant.name}) to your ITZU cart.`
    );
  };

  const handleBuyNow = () => {
    addToCart(product, selectedVariant.id, quantity);
    router.push("/cart");
  };

  return (
    <div className="bg-[#F5F1E9] text-[#17212B]">
      {/* 1. Cinematic Product Hero (Retaining ITZU brand context) */}
      <section className="border-b border-[#DDD4C6] py-12 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-6 flex flex-wrap items-center gap-2 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
            <Link href="/products" className="hover:text-[#17212B]">
              ITZU Products
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#B84A1E]">{product.name}</span>
          </div>

          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-3 font-[family-name:var(--font-mono)] text-xs">
                <span className="bg-[#E8D9C5] px-2.5 py-1 font-semibold text-[#17212B]">
                  ITZU · {product.category}
                </span>
                <span className="text-[#B84A1E]">{product.availabilityStatus}</span>
              </div>

              <h1
                id="main-heading"
                className="font-editorial mt-4 font-bold tracking-[-0.035em] text-[#17212B]"
                style={{
                  fontSize: "clamp(2.75rem, 1.9rem + 3.6vw, 4.75rem)",
                  lineHeight: 0.96,
                }}
              >
                <KineticHeadingMask>{product.name}</KineticHeadingMask>
              </h1>
              <p className="mt-3 text-xl font-semibold text-[#B84A1E]">
                {product.tagline}
              </p>
              <p className="prose-pretty mt-4 max-w-lg text-base leading-relaxed text-[#555E67] sm:text-lg">
                {product.shortDescription}
              </p>

              <p className="mt-4 font-[family-name:var(--font-mono)] text-sm font-semibold text-[#17212B]">
                Price: {product.priceDisplay}
              </p>

              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  href="#purchase"
                  className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] hover:opacity-90"
                >
                  Configure &amp; Add to Cart
                </a>
                <a
                  href="#gallery"
                  className="inline-flex min-h-12 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-7 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  Inspect Gallery
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <figure>
                <div className="editorial-frame relative aspect-square w-full overflow-hidden border border-[#DDD4C6] bg-[#E8D9C5]">
                  {product.heroImage ? (
                    <Image
                      src={product.heroImage}
                      alt={product.heroAlt}
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-8 text-center">
                      <span className="font-[family-name:var(--font-mono)] text-xs tracking-[0.16em] text-[#B84A1E] uppercase">
                        ITZU // {product.skuPrefix}
                      </span>
                      <p className="font-editorial mt-3 text-4xl font-bold text-[#17212B]">
                        {product.name}
                      </p>
                    </div>
                  )}
                </div>
                <figcaption className="mt-3 flex justify-between font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                  <span>{`${product.skuPrefix} // LIVE CATALOGUE`}</span>
                  <span>ITZU HARDWARE</span>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Interactive Goofy Feature Demonstrations */}
      {product.interactiveExperienceKey === "goofy" && <GoofyInteractiveDemos />}

      {/* 3. Multi-Angle Gallery & Purchase Controls */}
      <section
        id="gallery"
        className="border-t border-[#DDD4C6] bg-[#FFFFFF] py-20 sm:py-24"
        aria-labelledby="product-gallery-heading"
      >
        <div id="purchase" className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                Product Gallery
              </p>
              <h2
                id="product-gallery-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B]"
              >
                Every angle of {product.name}
              </h2>

              <figure className="mt-6">
                <div className="editorial-frame relative aspect-[4/3] w-full overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]">
                  {displayImage ? (
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={displayImage}
                        initial={
                          shouldReduceMotion ? false : { opacity: 0.55, scale: 1.03 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          shouldReduceMotion ? undefined : { opacity: 0.55, scale: 0.98 }
                        }
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="relative h-full w-full"
                      >
                        <Image
                          src={displayImage}
                          alt={displayAlt}
                          fill
                          sizes="(max-width: 1024px) 100vw, 58vw"
                          className="object-cover"
                        />
                      </motion.div>
                    </AnimatePresence>
                  ) : (
                    <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-8 text-center">
                      <span className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                        {product.skuPrefix}
                      </span>
                      <p className="font-editorial mt-2 text-2xl font-bold text-[#17212B]">
                        {product.name}
                      </p>
                    </div>
                  )}
                </div>
                <figcaption className="mt-3 flex flex-wrap justify-between gap-2 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                  <span>{displayCaption}</span>
                  <span>ITZU CATALOGUE</span>
                </figcaption>
              </figure>

              {product.gallery.length > 0 && (
                <div
                  role="group"
                  aria-label="Gallery angles"
                  className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4"
                >
                  {product.gallery.map((angle, idx) => {
                    const selected = !showVariantImage && idx === angleIndex;
                    return (
                      <button
                        key={angle.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setShowVariantImage(false);
                          setAngleIndex(idx);
                        }}
                        className={`border p-2 text-left transition-colors ${
                          selected
                            ? "border-[#17212B] bg-[#F5F1E9]"
                            : "border-[#DDD4C6] bg-[#FFFFFF] hover:border-[#E87545]"
                        }`}
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8D9C5]">
                          <Image
                            src={angle.image}
                            alt={angle.label}
                            fill
                            sizes="180px"
                            className="object-cover"
                          />
                        </div>
                        <span className="mt-2 block text-xs font-semibold text-[#17212B]">
                          {angle.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Pricing & Purchase Panel */}
            <div className="border border-[#DDD4C6] bg-[#F5F1E9] p-6 sm:p-9 lg:col-span-5">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.14em] text-[#B84A1E] uppercase">
                ITZU // {product.skuPrefix}
              </p>
              <h3 className="font-editorial mt-2 text-3xl font-bold text-[#17212B]">
                {product.name}
              </h3>

              <div className="mt-5 border-y border-[#DDD4C6] py-4">
                <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] text-[#68717A] uppercase">
                  Catalogue Price
                </p>
                <p className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                  {product.priceDisplay}
                </p>
                <p className="mt-1 text-xs text-[#68717A]">
                  Status: {product.availabilityStatus}
                </p>
              </div>

              <fieldset className="mt-6">
                <legend className="mb-3 font-[family-name:var(--font-mono)] text-xs tracking-[0.12em] text-[#68717A] uppercase">
                  Select Finish —{" "}
                  <span className="font-semibold text-[#17212B]">
                    {selectedVariant.name}
                  </span>
                </legend>
                <div className="grid grid-cols-2 gap-2.5">
                  {product.variants.map((variant) => {
                    const selected = variant.id === selectedVariant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => {
                          setSelectedVariant(product.slug, variant.id);
                          setShowVariantImage(true);
                        }}
                        className={`flex min-h-11 items-center gap-2 border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          selected
                            ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                            : "border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B] hover:border-[#E87545]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/40"
                          style={{ backgroundColor: variant.swatchHex }}
                        />
                        <span className="truncate">{variant.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="mt-6 flex items-center justify-between">
                <span className="font-[family-name:var(--font-mono)] text-xs tracking-[0.12em] text-[#68717A] uppercase">
                  Quantity
                </span>
                <div className="flex items-center border border-[#DDD4C6] bg-[#FFFFFF]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-11 w-11 items-center justify-center text-base font-semibold hover:bg-[#E8D9C5]"
                  >
                    −
                  </button>
                  <span
                    aria-live="polite"
                    className="inline-flex min-w-10 items-center justify-center font-[family-name:var(--font-mono)] text-sm font-semibold"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                    className="inline-flex h-11 w-11 items-center justify-center text-base font-semibold hover:bg-[#E8D9C5]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="inline-flex min-h-12 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-5 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-5 text-sm font-bold text-[#17212B] hover:opacity-90"
                >
                  Buy Now
                </button>
              </div>

              <div aria-live="polite" className="mt-3 min-h-5">
                {addedNotice && (
                  <p className="text-xs font-medium text-[#17212B]">
                    {addedNotice}{" "}
                    <Link href="/cart" className="font-semibold text-[#B84A1E] underline">
                      View Cart →
                    </Link>
                  </p>
                )}
              </div>

              <div className="mt-7 border-t border-[#DDD4C6] pt-5">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.12em] text-[#68717A] uppercase">
                  Included Contents
                </p>
                <ul className="mt-3 space-y-2 text-sm text-[#555E67]">
                  {product.inTheBox.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E87545]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Full Description, Product Highlights & Features */}
      {(product.fullDescription ||
        product.highlights.length > 0 ||
        product.features.length > 0) && (
        <section className="border-t border-[#DDD4C6] bg-[#F5F1E9] py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            {(product.fullDescription || product.highlights.length > 0) && (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
                {product.fullDescription && (
                  <div
                    className={
                      product.highlights.length > 0
                        ? "lg:col-span-7"
                        : "lg:col-span-12"
                    }
                  >
                    <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                      Full Overview
                    </p>
                    <h2 className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B]">
                      Inside {product.name}
                    </h2>
                    <div className="mt-5 space-y-4 text-base leading-relaxed text-[#555E67]">
                      {product.fullDescription
                        .split(/\n{2,}/)
                        .map((paragraph, pIdx) => (
                          <p key={pIdx}>{paragraph}</p>
                        ))}
                    </div>
                  </div>
                )}

                {product.highlights.length > 0 && (
                  <div
                    className={
                      product.fullDescription
                        ? "border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-5"
                        : "border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-12"
                    }
                  >
                    <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                      Product Highlights
                    </p>
                    <ul className="mt-4 space-y-3 text-sm leading-relaxed text-[#17212B]">
                      {product.highlights.map((highlight, hIdx) => (
                        <li
                          key={`${highlight}-${hIdx}`}
                          className="flex items-start gap-3"
                        >
                          <span className="mt-0.5 font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                            {String(hIdx + 1).padStart(2, "0")}
                          </span>
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {product.features.length > 0 && (
              <div
                className={
                  product.fullDescription || product.highlights.length > 0
                    ? "mt-16 border-t border-[#DDD4C6] pt-14"
                    : ""
                }
              >
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                  Capabilities &amp; Features
                </p>
                <h2 className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B]">
                  Designed for everyday use
                </h2>
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {product.features.map((feature, idx) => (
                    <div
                      key={`${feature.index}-${idx}`}
                      className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-7"
                    >
                      <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                        {feature.index || String(idx + 1).padStart(2, "0")}
                      </span>
                      <h3 className="font-editorial mt-2 text-xl font-bold text-[#17212B]">
                        {feature.title}
                      </h3>
                      {feature.summary && (
                        <p className="mt-2 text-sm leading-relaxed text-[#555E67]">
                          {feature.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Specifications Table & Additional Information */}
      <section className="border-t border-[#DDD4C6] bg-[#FFFFFF] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <RevealSection>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
              Technical Summary
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B]">
              {product.name} Specifications
            </h2>

            <dl className="mt-8 divide-y divide-[#DDD4C6] border-y border-[#DDD4C6] bg-[#F5F1E9]/45 px-6">
              {product.specifications.map((spec, idx) => (
                <div
                  key={`${spec.label}-${idx}`}
                  className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-12 sm:gap-4"
                >
                  <dt className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-wider text-[#68717A] uppercase sm:col-span-4">
                    {spec.label}
                  </dt>
                  <dd className="text-sm font-medium text-[#17212B] sm:col-span-8">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>

            {product.additionalInformation && (
              <div className="mt-10 border border-[#DDD4C6] bg-[#F5F1E9] p-6 sm:p-8">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                  Additional Information
                </p>
                <div className="mt-3 space-y-3 text-sm leading-relaxed text-[#555E67]">
                  {product.additionalInformation
                    .split(/\n{2,}/)
                    .map((line, lIdx) => (
                      <p key={lIdx}>{line}</p>
                    ))}
                </div>
              </div>
            )}
          </RevealSection>
        </div>
      </section>
    </div>
  );
}
