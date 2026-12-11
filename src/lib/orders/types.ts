export const ORDER_STATUSES = [
  "pending",
  "under_review",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const MAX_QUANTITY_PER_VARIANT = 10;
export const MAX_ORDER_ITEMS = 50;
export const ORDER_RATE_LIMIT_MAX_REQUESTS = 5;
export const ORDER_RATE_LIMIT_WINDOW_MINUTES = 10;

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; description: string }
> = {
  pending: {
    label: "Pending Review",
    description: "Order request received and queued for manual review.",
  },
  under_review: {
    label: "Under Review",
    description: "ITZU team is verifying availability and delivery details.",
  },
  confirmed: {
    label: "Confirmed",
    description: "Order request confirmed with customer.",
  },
  processing: {
    label: "Processing",
    description: "Preparing unit and packaging.",
  },
  shipped: {
    label: "Shipped",
    description: "Dispatched for delivery.",
  },
  delivered: {
    label: "Delivered",
    description: "Delivered to customer.",
  },
  cancelled: {
    label: "Cancelled",
    description: "Order request cancelled.",
  },
};

export interface CustomerOrderItemRecord {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  sku_prefix: string;
  product_image: string;
  variant_id: string;
  variant_name: string;
  unit_price: number | string;
  quantity: number;
  line_total: number | string;
  created_at: string;
}

export interface CustomerOrderRecord {
  id: string;
  order_number: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address_line1: string;
  shipping_address_line2: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postal_code: string;
  shipping_country: string;
  subtotal_amount: number | string;
  total_amount: number | string;
  status: OrderStatus;
  customer_notes: string;
  created_at: string;
  updated_at: string;
  items?: CustomerOrderItemRecord[];
}

export interface RequestedOrderItemInput {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface NormalizedOrderSubmission {
  idempotencyKey: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressLine1: string;
  shippingAddressLine2: string;
  shippingCity: string;
  shippingState: string;
  shippingPostalCode: string;
  shippingCountry: string;
  customerNotes: string;
  items: RequestedOrderItemInput[];
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d\s().-]{7,24}$/;
const POSTAL_PATTERN = /^[A-Za-z0-9\s-]{3,20}$/;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value.trim());
}

export function sanitizeSingleLine(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLen);
}

export function sanitizeMultiline(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

export function parseOrderSubmissionPayload(
  raw: unknown,
  lockedAccountEmail: string
):
  | { ok: true; data: NormalizedOrderSubmission }
  | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const body = raw as Record<string, unknown>;

  const normalizedAccountEmail = sanitizeSingleLine(lockedAccountEmail, 254);
  if (
    !normalizedAccountEmail ||
    normalizedAccountEmail.length < 3 ||
    !EMAIL_PATTERN.test(normalizedAccountEmail)
  ) {
    return {
      ok: false,
      error: "Authenticated account email is missing or invalid.",
    };
  }

  // Reject attempts to submit an email different from the authenticated account email.
  if (body.customerEmail !== undefined && body.customerEmail !== null) {
    const suppliedEmail = sanitizeSingleLine(body.customerEmail, 254);
    if (
      suppliedEmail &&
      suppliedEmail.toLowerCase() !== normalizedAccountEmail.toLowerCase()
    ) {
      return {
        ok: false,
        error: "Customer email must match your signed-in account email.",
      };
    }
  }

  const rawIdempotencyKey =
    typeof body.idempotencyKey === "string" ? body.idempotencyKey.trim() : "";
  if (!isValidUuid(rawIdempotencyKey)) {
    return {
      ok: false,
      error: "A valid UUID idempotencyKey is required.",
    };
  }

  const customerName = sanitizeSingleLine(body.customerName, 121);
  if (customerName.length < 1 || customerName.length > 120) {
    return {
      ok: false,
      error: "Customer name must be between 1 and 120 characters.",
    };
  }

  const customerPhone = sanitizeSingleLine(body.customerPhone, 25);
  const phoneDigits = customerPhone.replace(/\D/g, "");
  if (
    customerPhone.length < 7 ||
    customerPhone.length > 24 ||
    !PHONE_PATTERN.test(customerPhone) ||
    phoneDigits.length < 7
  ) {
    return {
      ok: false,
      error: "Please provide a valid phone number (7–24 characters).",
    };
  }

  const shippingAddressLine1 = sanitizeSingleLine(
    body.shippingAddressLine1,
    241
  );
  if (shippingAddressLine1.length < 1 || shippingAddressLine1.length > 240) {
    return {
      ok: false,
      error: "Address line 1 must be between 1 and 240 characters.",
    };
  }

  const shippingAddressLine2 = sanitizeSingleLine(
    body.shippingAddressLine2,
    240
  );

  const shippingCity = sanitizeSingleLine(body.shippingCity, 101);
  if (shippingCity.length < 1 || shippingCity.length > 100) {
    return {
      ok: false,
      error: "City must be between 1 and 100 characters.",
    };
  }

  const shippingState = sanitizeSingleLine(body.shippingState, 101);
  if (shippingState.length < 1 || shippingState.length > 100) {
    return {
      ok: false,
      error: "State / region must be between 1 and 100 characters.",
    };
  }

  const shippingPostalCode = sanitizeSingleLine(body.shippingPostalCode, 21);
  if (
    shippingPostalCode.length < 3 ||
    shippingPostalCode.length > 20 ||
    !POSTAL_PATTERN.test(shippingPostalCode)
  ) {
    return {
      ok: false,
      error: "Postal code must be between 3 and 20 valid characters.",
    };
  }

  const rawCountry = sanitizeSingleLine(body.shippingCountry, 81);
  const shippingCountry = rawCountry || "India";
  if (shippingCountry.length > 80) {
    return {
      ok: false,
      error: "Country must be 80 characters or fewer.",
    };
  }

  const customerNotes = sanitizeMultiline(body.customerNotes, 1000);

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { ok: false, error: "Order must include at least one item." };
  }
  if (body.items.length > MAX_ORDER_ITEMS) {
    return {
      ok: false,
      error: `Order cannot contain more than ${MAX_ORDER_ITEMS} line items.`,
    };
  }

  const mergedMap = new Map<string, RequestedOrderItemInput>();

  for (const entry of body.items) {
    if (!entry || typeof entry !== "object") {
      return { ok: false, error: "Each order item must be an object." };
    }
    const item = entry as Record<string, unknown>;
    const rawProductId =
      typeof item.productId === "string" ? item.productId.trim() : "";
    if (!isValidUuid(rawProductId)) {
      return { ok: false, error: "Each order item requires a valid productId." };
    }

    const rawVariantId = sanitizeSingleLine(item.variantId, 60) || "standard";
    if (!rawVariantId || rawVariantId.length > 60) {
      return { ok: false, error: "Invalid variantId specified." };
    }

    if (
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > MAX_QUANTITY_PER_VARIANT
    ) {
      return {
        ok: false,
        error: `Quantity for each item must be an integer between 1 and ${MAX_QUANTITY_PER_VARIANT}.`,
      };
    }

    const key = `${rawProductId.toLowerCase()}::${rawVariantId}`;
    const existing = mergedMap.get(key);
    const combinedQty = (existing?.quantity ?? 0) + item.quantity;
    if (combinedQty > MAX_QUANTITY_PER_VARIANT) {
      return {
        ok: false,
        error: `Combined quantity for any product variant cannot exceed ${MAX_QUANTITY_PER_VARIANT} units.`,
      };
    }

    mergedMap.set(key, {
      productId: rawProductId.toLowerCase(),
      variantId: rawVariantId,
      quantity: combinedQty,
    });
  }

  return {
    ok: true,
    data: {
      idempotencyKey: rawIdempotencyKey.toLowerCase(),
      customerName,
      customerEmail: normalizedAccountEmail,
      customerPhone,
      shippingAddressLine1,
      shippingAddressLine2,
      shippingCity,
      shippingState,
      shippingPostalCode,
      shippingCountry,
      customerNotes,
      items: Array.from(mergedMap.values()),
    },
  };
}
