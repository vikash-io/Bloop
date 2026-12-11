"use client";

import React, { useState } from "react";
import {
  formatInrPrice,
  type BloopProductVariant,
  type ProductFeatureHighlight,
  type ProductSpecRow,
} from "@/data/products";

export interface PreviewGalleryItem {
  id: string;
  url: string;
  alt: string;
  label: string;
  isPrimary: boolean;
}

export interface ProductStorefrontPreviewProps {
  name: string;
  slug: string;
  skuPrefix: string;
  category: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  price: number;
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  gallery: PreviewGalleryItem[];
  variants: BloopProductVariant[];
  features: ProductFeatureHighlight[];
  specifications: ProductSpecRow[];
  inTheBox: string[];
  additionalInformation: string;
}

export function ProductStorefrontPreview({
  name,
  slug,
  skuPrefix,
  category,
  tagline,
  shortDescription,
  fullDescription,
  highlights,
  price,
  availabilityStatus,
  gallery,
  variants,
  features,
  specifications,
  inTheBox,
  additionalInformation,
}: ProductStorefrontPreviewProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [showVariantImage, setShowVariantImage] = useState(false);

  const primaryItem =
    gallery.find((item) => item.isPrimary) ?? gallery[0] ?? null;
  const clampedIdx =
    selectedIdx >= 0 && selectedIdx < gallery.length ? selectedIdx : 0;
  const activeGalleryItem = gallery[clampedIdx] ?? primaryItem;

  const activeVariant =
    variants[
      selectedVariantIdx >= 0 && selectedVariantIdx < variants.length
        ? selectedVariantIdx
        : 0
    ] ?? null;

  const displayImageUrl =
    showVariantImage && activeVariant?.image
      ? activeVariant.image
      : activeGalleryItem?.url;
  const displayImageAlt =
    showVariantImage && activeVariant
      ? activeVariant.alt || activeVariant.name
      : activeGalleryItem?.alt || name;

  const displayName = name.trim() || "Untitled ITZU Product";
  const displayPrice = formatInrPrice(Number.isFinite(price) ? price : 0);
  const cleanHighlights = highlights.map((h) => h.trim()).filter(Boolean);

  return (
    <div className="border border-[#DDD4C6] bg-[#F5F1E9] text-[#17212B]">
      {/* Preview Chrome Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD4C6] bg-[#FFFFFF] px-5 py-3">
        <div className="flex items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] text-[#B84A1E]">
          <span className="h-2 w-2 rounded-full bg-[#E87545]" />
          Live Storefront Preview
        </div>
        <span className="truncate font-[family-name:var(--font-mono)] text-[11px] text-[#68717A]">
          /products/{slug || "product"}
        </span>
      </div>

      {/* Hero Section Replica */}
      <div className="border-b border-[#DDD4C6] p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] text-[#68717A]">
          <span>ITZU Products</span>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#B84A1E]">{displayName}</span>
        </div>

        <div className="grid grid-cols-1 items-center gap-8 xl:grid-cols-12">
          <div className="xl:col-span-6">
            <div className="inline-flex flex-wrap items-center gap-2 font-[family-name:var(--font-mono)] text-[11px]">
              <span className="bg-[#E8D9C5] px-2.5 py-1 font-semibold text-[#17212B]">
                ITZU · {category.trim() || "Hardware"}
              </span>
              <span className="text-[#B84A1E]">{availabilityStatus}</span>
            </div>

            <h2 className="font-editorial mt-3 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl">
              {displayName}
            </h2>
            <p className="mt-2 text-base font-semibold text-[#B84A1E]">
              {tagline.trim() || "ITZU Hardware Edition"}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[#555E67]">
              {shortDescription.trim() ||
                "Add a short description to preview how this item introduces itself on the storefront."}
            </p>

            <p className="mt-4 font-[family-name:var(--font-mono)] text-sm font-semibold text-[#17212B]">
              Price: {displayPrice}
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <span className="inline-flex min-h-10 items-center justify-center bg-[#E87545] px-5 text-xs font-bold text-[#17212B]">
                Configure &amp; Add to Cart
              </span>
              <span className="inline-flex min-h-10 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-5 text-xs font-semibold text-[#17212B]">
                Inspect Gallery
              </span>
            </div>
          </div>

          <div className="xl:col-span-6">
            <figure>
              <div className="relative aspect-square w-full overflow-hidden border border-[#DDD4C6] bg-[#E8D9C5]">
                {primaryItem?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={primaryItem.url}
                    alt={primaryItem.alt || displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <span className="font-[family-name:var(--font-mono)] text-[11px] uppercase tracking-[0.16em] text-[#B84A1E]">
                      ITZU // {skuPrefix}
                    </span>
                    <p className="font-editorial mt-2 text-2xl font-bold text-[#17212B]">
                      {displayName}
                    </p>
                    <p className="mt-2 font-[family-name:var(--font-mono)] text-[11px] text-[#68717A]">
                      Upload primary image to preview
                    </p>
                  </div>
                )}
              </div>
              <figcaption className="mt-2.5 flex justify-between font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-[#68717A]">
                <span>{`${skuPrefix} // LIVE PREVIEW`}</span>
                <span>ITZU HARDWARE</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>

      {/* Interactive Gallery + Purchase Summary Replica */}
      <div className="border-b border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
        <p className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-[0.16em] text-[#B84A1E]">
          Product Gallery ({gallery.length})
        </p>
        <h3 className="font-editorial mt-1.5 text-2xl font-bold tracking-[-0.02em] text-[#17212B]">
          Every angle of {displayName}
        </h3>

        <div className="mt-5 grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]">
              {displayImageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={displayImageUrl}
                  alt={displayImageAlt || displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="ivory-grid flex h-full w-full flex-col items-center justify-center p-6 text-center">
                  <span className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                    {skuPrefix}
                  </span>
                  <p className="font-editorial mt-1.5 text-xl font-bold text-[#17212B]">
                    No gallery images yet
                  </p>
                </div>
              )}
            </div>

            {gallery.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {gallery.map((item, idx) => {
                  const isActive = !showVariantImage && idx === clampedIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setShowVariantImage(false);
                        setSelectedIdx(idx);
                      }}
                      className={`border p-1.5 text-left transition-colors ${
                        isActive
                          ? "border-[#17212B] bg-[#F5F1E9]"
                          : "border-[#DDD4C6] bg-[#FFFFFF] hover:border-[#E87545]"
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8D9C5]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.url}
                          alt={item.alt || item.label}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <span className="mt-1 block truncate text-[10px] font-semibold text-[#17212B]">
                        {item.isPrimary ? "Primary" : item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border border-[#DDD4C6] bg-[#F5F1E9] p-5 xl:col-span-5">
            <p className="font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.14em] text-[#B84A1E]">
              ITZU // {skuPrefix}
            </p>
            <p className="font-editorial mt-1.5 text-2xl font-bold text-[#17212B]">
              {displayName}
            </p>
            <div className="mt-4 border-y border-[#DDD4C6] py-3">
              <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-[#68717A]">
                Catalogue Price
              </p>
              <p className="font-editorial mt-0.5 text-xl font-bold text-[#17212B]">
                {displayPrice}
              </p>
              <p className="mt-0.5 text-[11px] text-[#68717A]">
                Status: {availabilityStatus}
              </p>
            </div>

            {variants.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.12em] text-[#68717A]">
                  Select Finish —{" "}
                  <span className="font-semibold text-[#17212B]">
                    {activeVariant?.name}
                  </span>
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {variants.map((variant, vIdx) => {
                    const isSelected = vIdx === selectedVariantIdx;
                    return (
                      <button
                        key={`${variant.id}-${vIdx}`}
                        type="button"
                        onClick={() => {
                          setSelectedVariantIdx(vIdx);
                          setShowVariantImage(true);
                        }}
                        className={`flex min-h-8 items-center gap-1.5 border px-2 py-1 text-left text-[10px] font-semibold ${
                          isSelected
                            ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                            : "border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/40"
                          style={{ backgroundColor: variant.swatchHex }}
                        />
                        <span className="truncate">{variant.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {inTheBox.filter((line) => line.trim()).length > 0 && (
              <div className="mt-4 border-t border-[#DDD4C6] pt-4">
                <p className="font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-[#68717A]">
                  Included Contents
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-[#555E67]">
                  {inTheBox
                    .filter((line) => line.trim())
                    .map((line, i) => (
                      <li key={`${line}-${i}`} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E87545]"
                        />
                        <span>{line}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Description, Highlights, Features, Specs & Additional Info */}
      <div className="space-y-6 p-6 sm:p-8">
        {(fullDescription.trim() || cleanHighlights.length > 0) && (
          <div className="grid gap-4 border-b border-[#DDD4C6] pb-6">
            {fullDescription.trim() && (
              <div>
                <p className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-[0.16em] text-[#B84A1E]">
                  Full Overview
                </p>
                <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#555E67]">
                  {fullDescription
                    .trim()
                    .split(/\n{2,}/)
                    .map((para, pIdx) => (
                      <p key={pIdx}>{para}</p>
                    ))}
                </div>
              </div>
            )}

            {cleanHighlights.length > 0 && (
              <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-4">
                <p className="font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.14em] text-[#B84A1E]">
                  Product Highlights
                </p>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#17212B]">
                  {cleanHighlights.map((highlight, idx) => (
                    <li key={`${highlight}-${idx}`} className="flex gap-2">
                      <span className="font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[#B84A1E]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {features.filter((f) => f.title.trim() || f.summary.trim()).length > 0 && (
          <div>
            <p className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-[0.16em] text-[#B84A1E]">
              Capabilities &amp; Features
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {features
                .filter((f) => f.title.trim() || f.summary.trim())
                .map((feature, idx) => (
                  <div
                    key={`${feature.index}-${idx}`}
                    className="border border-[#DDD4C6] bg-[#FFFFFF] p-4"
                  >
                    <p className="font-[family-name:var(--font-mono)] text-[10px] font-semibold text-[#B84A1E]">
                      {feature.index || String(idx + 1).padStart(2, "0")}
                    </p>
                    <p className="font-editorial mt-1 text-base font-bold text-[#17212B]">
                      {feature.title || "Untitled feature"}
                    </p>
                    {feature.summary && (
                      <p className="mt-1 text-xs leading-relaxed text-[#555E67]">
                        {feature.summary}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          </div>
        )}

        <div>
          <p className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-[0.16em] text-[#B84A1E]">
            Technical Summary
          </p>
          <h4 className="font-editorial mt-1 text-xl font-bold text-[#17212B]">
            {displayName} Specifications
          </h4>
          <dl className="mt-3 divide-y divide-[#DDD4C6] border-y border-[#DDD4C6] bg-[#FFFFFF] px-4">
            {specifications
              .filter((spec) => spec.label.trim() || spec.value.trim())
              .map((spec, idx) => (
                <div
                  key={`${spec.label}-${idx}`}
                  className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-12 sm:gap-3"
                >
                  <dt className="font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase tracking-wider text-[#68717A] sm:col-span-4">
                    {spec.label || "Spec"}
                  </dt>
                  <dd className="text-xs font-medium text-[#17212B] sm:col-span-8">
                    {spec.value || "—"}
                  </dd>
                </div>
              ))}
          </dl>
        </div>

        {additionalInformation.trim() && (
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-4">
            <p className="font-[family-name:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.14em] text-[#B84A1E]">
              Additional Information
            </p>
            <div className="mt-2 space-y-2 text-xs leading-relaxed text-[#555E67]">
              {additionalInformation
                .trim()
                .split(/\n{2,}/)
                .map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
