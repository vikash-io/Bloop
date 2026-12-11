"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resolveCartProduct, useCart } from "@/components/cart/CartProvider";
import { useCatalog } from "@/components/products/CatalogProvider";
import { formatInrPrice } from "@/data/products";

interface CheckoutClientProps {
  initialName: string;
  accountEmail: string;
}

const IDEMPOTENCY_STORAGE_KEY = "itzu_checkout_idempotency_v1";
const UUID_V4_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function resolveOrCreateIdempotencyKey(signature: string): string {
  if (typeof window !== "undefined" && signature) {
    try {
      const raw = window.sessionStorage.getItem(IDEMPOTENCY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          signature?: unknown;
          key?: unknown;
        };
        if (
          parsed.signature === signature &&
          typeof parsed.key === "string" &&
          UUID_V4_PATTERN.test(parsed.key)
        ) {
          return parsed.key;
        }
      }
      const nextKey = generateUuidV4();
      window.sessionStorage.setItem(
        IDEMPOTENCY_STORAGE_KEY,
        JSON.stringify({ signature, key: nextKey })
      );
      return nextKey;
    } catch {
      // Ignore unavailable or restricted sessionStorage.
    }
  }
  return generateUuidV4();
}

function clearStoredIdempotencyKey(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(IDEMPOTENCY_STORAGE_KEY);
  } catch {
    // Ignore unavailable or restricted sessionStorage.
  }
}

export function CheckoutClient({
  initialName,
  accountEmail,
}: CheckoutClientProps) {
  const router = useRouter();
  const { items, totalCount, clearCart } = useCart();
  const {
    products,
    status: catalogStatus,
    errorMessage: catalogError,
    refreshCatalog,
  } = useCatalog();

  const nameId = useId();
  const phoneId = useId();
  const line1Id = useId();
  const line2Id = useId();
  const cityId = useId();
  const stateId = useId();
  const postalId = useId();
  const countryId = useId();
  const notesId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const line1Ref = useRef<HTMLInputElement>(null);
  const cityRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef<HTMLInputElement>(null);
  const postalRef = useRef<HTMLInputElement>(null);

  const [customerName, setCustomerName] = useState(initialName);
  const [customerPhone, setCustomerPhone] = useState("");
  const [shippingAddressLine1, setShippingAddressLine1] = useState("");
  const [shippingAddressLine2, setShippingAddressLine2] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingPostalCode, setShippingPostalCode] = useState("");
  const [shippingCountry, setShippingCountry] = useState("India");
  const [customerNotes, setCustomerNotes] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Stable idempotency key per cart-item signature so retries never double-order.
  const cartSignature = useMemo(
    () =>
      items
        .map((i) => `${i.productId}:${i.variantId}:${i.quantity}`)
        .sort()
        .join("|"),
    [items]
  );

  useEffect(() => {
    if (!cartSignature) return;
    resolveOrCreateIdempotencyKey(cartSignature);
  }, [cartSignature]);

  // Reconcile cart items strictly against live server catalog when ready.
  const resolvedLines = useMemo(() => {
    return items.map((item) => {
      const liveProduct = products.find(
        (p) => p.id === item.productId || p.slug === item.productSlug
      );
      const { product, variant } = resolveCartProduct(item, products);
      const isCatalogReady = catalogStatus === "ready";
      const missingInLiveCatalog = isCatalogReady && !liveProduct;
      const isValidVariant =
        !liveProduct || liveProduct.variants.some((v) => v.id === item.variantId);
      const lineTotal = product.price * item.quantity;

      return {
        item,
        product,
        variant,
        lineTotal,
        missingInLiveCatalog,
        isValidVariant,
        isLiveVerified: Boolean(liveProduct),
      };
    });
  }, [items, products, catalogStatus]);

  const subtotalAmount = useMemo(
    () => resolvedLines.reduce((sum, line) => sum + line.lineTotal, 0),
    [resolvedLines]
  );

  const hasUnavailableLine = resolvedLines.some(
    (line) => line.missingInLiveCatalog || !line.isValidVariant
  );

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (items.length === 0) {
      setSubmitError("Your cart is empty.");
      return;
    }

    if (catalogStatus !== "ready") {
      setSubmitError(
        "Please wait for live product pricing to finish loading before submitting."
      );
      return;
    }

    if (hasUnavailableLine) {
      setSubmitError(
        "One or more items in your cart are unavailable or invalid. Please update your cart first."
      );
      return;
    }

    const errors: Record<string, string> = {};
    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, "");
    const trimmedLine1 = shippingAddressLine1.trim();
    const trimmedCity = shippingCity.trim();
    const trimmedState = shippingState.trim();
    const trimmedPostal = shippingPostalCode.trim();
    const trimmedCountry = shippingCountry.trim() || "India";

    if (!trimmedName || trimmedName.length > 120) {
      errors.customerName = "Please enter your full name (1–120 characters).";
    }
    if (
      trimmedPhone.length < 7 ||
      trimmedPhone.length > 24 ||
      !/^[+\d\s().-]{7,24}$/.test(trimmedPhone) ||
      phoneDigits.length < 7
    ) {
      errors.customerPhone = "Please enter a valid contact phone number.";
    }
    if (!trimmedLine1 || trimmedLine1.length > 240) {
      errors.shippingAddressLine1 = "Please enter your street address.";
    }
    if (!trimmedCity || trimmedCity.length > 100) {
      errors.shippingCity = "Please enter your city.";
    }
    if (!trimmedState || trimmedState.length > 100) {
      errors.shippingState = "Please enter your state or region.";
    }
    if (
      trimmedPostal.length < 3 ||
      trimmedPostal.length > 20 ||
      !/^[A-Za-z0-9\s-]{3,20}$/.test(trimmedPostal)
    ) {
      errors.shippingPostalCode = "Please enter a valid postal / PIN code.";
    }
    if (trimmedCountry.length > 80) {
      errors.shippingCountry = "Country must be 80 characters or fewer.";
    }

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      if (errors.customerName) nameRef.current?.focus();
      else if (errors.customerPhone) phoneRef.current?.focus();
      else if (errors.shippingAddressLine1) line1Ref.current?.focus();
      else if (errors.shippingCity) cityRef.current?.focus();
      else if (errors.shippingState) stateRef.current?.focus();
      else if (errors.shippingPostalCode) postalRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const idempotencyKey = resolveOrCreateIdempotencyKey(cartSignature);
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idempotencyKey,
          customerName: trimmedName,
          customerEmail: accountEmail,
          customerPhone: trimmedPhone,
          shippingAddressLine1: trimmedLine1,
          shippingAddressLine2: shippingAddressLine2.trim(),
          shippingCity: trimmedCity,
          shippingState: trimmedState,
          shippingPostalCode: trimmedPostal,
          shippingCountry: trimmedCountry,
          customerNotes: customerNotes.trim(),
          items: items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: item.quantity,
          })),
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        order?: { id: string };
      };

      if (!response.ok || !data.ok || !data.order?.id) {
        setSubmitError(
          data.error ?? "Unable to submit your order request right now."
        );
        return;
      }

      clearStoredIdempotencyKey();
      clearCart();
      router.push(`/orders/${data.order.id}?confirmed=1`);
      router.refresh();
    } catch {
      setSubmitError(
        "Network error while submitting your order request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
        <div className="mx-auto max-w-4xl px-5 sm:px-8 lg:px-12">
          <div className="border border-[#DDD4C6] bg-[#FFFFFF] p-10 text-center sm:p-16">
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
              ITZU Order Request
            </p>
            <h1
              id="main-heading"
              className="font-editorial mt-3 text-3xl font-bold text-[#17212B] sm:text-4xl"
            >
              Your cart is empty.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#555E67] sm:text-base">
              Add an ITZU product to your cart before submitting an order
              request.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <Link
                href="/shop"
                className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] hover:opacity-90"
              >
                Shop ITZU
              </Link>
              <Link
                href="/orders"
                className="inline-flex min-h-12 items-center justify-center border border-[#17212B] px-7 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
              >
                View My Orders
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F1E9] py-12 text-[#17212B] sm:py-20">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-4 border-b border-[#DDD4C6] pb-8 sm:flex-row sm:items-end">
          <div>
            <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
              ITZU Order Request · No Online Payment
            </p>
            <h1
              id="main-heading"
              className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
            >
              Confirm Your Request
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#555E67] sm:text-base">
              Submit your contact and delivery details. Our team will review
              your request and reach out to confirm before fulfillment.
            </p>
          </div>
          <Link
            href="/cart"
            className="inline-flex min-h-10 self-start border border-[#DDD4C6] bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#17212B] transition-colors hover:border-[#17212B] sm:self-auto"
          >
            ← Back to Cart
          </Link>
        </div>

        {catalogStatus === "error" && (
          <div
            role="alert"
            className="mt-8 flex flex-col justify-between gap-4 border border-[#B91C1C]/40 bg-[#FFFFFF] p-5 sm:flex-row sm:items-center"
          >
            <p className="text-sm font-medium text-[#B91C1C]">
              {catalogError ?? "Unable to load live product pricing from Supabase."}
            </p>
            <button
              type="button"
              onClick={() => void refreshCatalog()}
              className="inline-flex min-h-10 shrink-0 items-center justify-center border border-[#17212B] px-4 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
            >
              Retry Catalog
            </button>
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          {/* Contact & Shipping Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-8 border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-7"
          >
            {submitError && (
              <div
                role="alert"
                className="border border-[#B91C1C]/40 bg-[#B91C1C]/5 p-4 text-sm font-medium text-[#B91C1C]"
              >
                {submitError}
              </div>
            )}

            <section className="space-y-5">
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                1. Contact Information
              </h2>

              <div>
                <label
                  htmlFor={nameId}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Full name
                </label>
                <input
                  ref={nameRef}
                  id={nameId}
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.customerName)}
                  aria-describedby={
                    fieldErrors.customerName ? `${nameId}-error` : undefined
                  }
                  placeholder="Alex Verma"
                  className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                />
                {fieldErrors.customerName && (
                  <p
                    id={`${nameId}-error`}
                    className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    {fieldErrors.customerName}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#17212B]">
                  Account email (locked to signed-in account)
                </span>
                <p className="mt-2 flex min-h-11 items-center border border-[#DDD4C6] bg-[#F5F1E9]/70 px-4 font-[family-name:var(--font-mono)] text-xs text-[#555E67]">
                  {accountEmail}
                </p>
              </div>

              <div>
                <label
                  htmlFor={phoneId}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Phone number
                </label>
                <input
                  ref={phoneRef}
                  id={phoneId}
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.customerPhone)}
                  aria-describedby={
                    fieldErrors.customerPhone ? `${phoneId}-error` : undefined
                  }
                  placeholder="+91 98765 43210"
                  className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                />
                {fieldErrors.customerPhone && (
                  <p
                    id={`${phoneId}-error`}
                    className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    {fieldErrors.customerPhone}
                  </p>
                )}
              </div>
            </section>

            <section className="space-y-5 border-t border-[#DDD4C6] pt-8">
              <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
                2. Delivery Address
              </h2>

              <div>
                <label
                  htmlFor={line1Id}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Address line 1
                </label>
                <input
                  ref={line1Ref}
                  id={line1Id}
                  type="text"
                  required
                  value={shippingAddressLine1}
                  onChange={(e) => setShippingAddressLine1(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.shippingAddressLine1)}
                  aria-describedby={
                    fieldErrors.shippingAddressLine1
                      ? `${line1Id}-error`
                      : undefined
                  }
                  placeholder="House / Flat no., Building, Street"
                  className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                />
                {fieldErrors.shippingAddressLine1 && (
                  <p
                    id={`${line1Id}-error`}
                    className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                  >
                    {fieldErrors.shippingAddressLine1}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor={line2Id}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Address line 2 (optional)
                </label>
                <input
                  id={line2Id}
                  type="text"
                  value={shippingAddressLine2}
                  onChange={(e) => setShippingAddressLine2(e.target.value)}
                  placeholder="Landmark, Apartment, Floor"
                  className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={cityId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    City
                  </label>
                  <input
                    ref={cityRef}
                    id={cityId}
                    type="text"
                    required
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.shippingCity)}
                    aria-describedby={
                      fieldErrors.shippingCity ? `${cityId}-error` : undefined
                    }
                    placeholder="Bengaluru"
                    className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                  />
                  {fieldErrors.shippingCity && (
                    <p
                      id={`${cityId}-error`}
                      className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      {fieldErrors.shippingCity}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={stateId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    State / Region
                  </label>
                  <input
                    ref={stateRef}
                    id={stateId}
                    type="text"
                    required
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.shippingState)}
                    aria-describedby={
                      fieldErrors.shippingState ? `${stateId}-error` : undefined
                    }
                    placeholder="Karnataka"
                    className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                  />
                  {fieldErrors.shippingState && (
                    <p
                      id={`${stateId}-error`}
                      className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      {fieldErrors.shippingState}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={postalId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    Postal / PIN code
                  </label>
                  <input
                    ref={postalRef}
                    id={postalId}
                    type="text"
                    required
                    value={shippingPostalCode}
                    onChange={(e) => setShippingPostalCode(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.shippingPostalCode)}
                    aria-describedby={
                      fieldErrors.shippingPostalCode
                        ? `${postalId}-error`
                        : undefined
                    }
                    placeholder="560001"
                    className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                  />
                  {fieldErrors.shippingPostalCode && (
                    <p
                      id={`${postalId}-error`}
                      className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      {fieldErrors.shippingPostalCode}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor={countryId}
                    className="block text-sm font-semibold text-[#17212B]"
                  >
                    Country
                  </label>
                  <input
                    id={countryId}
                    type="text"
                    required
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
                    aria-invalid={Boolean(fieldErrors.shippingCountry)}
                    aria-describedby={
                      fieldErrors.shippingCountry
                        ? `${countryId}-error`
                        : undefined
                    }
                    className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B]"
                  />
                  {fieldErrors.shippingCountry && (
                    <p
                      id={`${countryId}-error`}
                      className="mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      {fieldErrors.shippingCountry}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor={notesId}
                  className="block text-sm font-semibold text-[#17212B]"
                >
                  Delivery or order notes (optional)
                </label>
                <textarea
                  id={notesId}
                  rows={3}
                  maxLength={1000}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder="Preferred contact time or delivery instructions..."
                  className="mt-2 w-full border border-[#C7BEB0] bg-[#F5F1E9] p-4 text-sm text-[#17212B] placeholder:text-[#68717A]"
                />
              </div>
            </section>

            <button
              type="submit"
              disabled={
                submitting ||
                catalogStatus === "loading" ||
                catalogStatus === "error" ||
                hasUnavailableLine
              }
              className="inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? "Submitting Order Request..." : "Submit Order Request"}
            </button>
          </form>

          {/* Server-Verified Order Summary */}
          <aside className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8 lg:col-span-5">
            <h2 className="font-editorial text-2xl font-bold text-[#17212B]">
              Order Summary ({totalCount})
            </h2>

            {catalogStatus === "loading" ? (
              <p className="mt-4 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                Verifying live catalog prices...
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-[#DDD4C6]">
                {resolvedLines.map((line) => (
                  <li
                    key={`${line.item.productId}-${line.item.variantId}`}
                    className="flex gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden border border-[#DDD4C6] bg-[#F5F1E9]">
                      {line.variant.image ? (
                        <Image
                          src={line.variant.image}
                          alt={`${line.product.name} — ${line.variant.name}`}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                          ITZU
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-editorial text-base font-bold text-[#17212B]">
                        {line.product.name}
                      </p>
                      <p className="text-xs text-[#555E67]">
                        {line.variant.name} · Qty {line.item.quantity}
                      </p>
                      {(line.missingInLiveCatalog || !line.isValidVariant) && (
                        <p className="mt-1 text-xs font-semibold text-[#B91C1C]">
                          No longer available — remove from cart to continue.
                        </p>
                      )}
                    </div>
                    <p className="shrink-0 font-[family-name:var(--font-mono)] text-xs font-semibold text-[#17212B]">
                      {formatInrPrice(line.lineTotal)}
                    </p>
                  </li>
                ))}
              </ul>
            )}

            <dl className="mt-6 space-y-3 border-y border-[#DDD4C6] py-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#555E67]">Subtotal</dt>
                <dd className="font-[family-name:var(--font-mono)] font-semibold text-[#17212B]">
                  {formatInrPrice(subtotalAmount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#555E67]">Estimated Total</dt>
                <dd className="font-[family-name:var(--font-mono)] font-bold text-[#17212B]">
                  {formatInrPrice(subtotalAmount)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#555E67]">Confirmation Method</dt>
                <dd className="text-xs font-medium text-[#B84A1E]">
                  Manual review (No payment charged)
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-[#68717A]">
              Final unit prices and totals are calculated strictly on the
              server from live Supabase catalog records upon submission.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
