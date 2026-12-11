import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PRODUCT_SELECT_COLUMNS,
  groupMediaByProductId,
  mapSupabaseProductRow,
  type ProductMediaRow,
  type SupabaseProductRow,
} from "@/data/products";
import {
  ORDER_RATE_LIMIT_MAX_REQUESTS,
  ORDER_RATE_LIMIT_WINDOW_MINUTES,
  type CustomerOrderRecord,
  type RequestedOrderItemInput,
} from "@/lib/orders/types";

export const CUSTOMER_ORDER_SELECT_COLUMNS =
  "id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_postal_code, shipping_country, subtotal_amount, total_amount, status, customer_notes, created_at, updated_at";

export const ORDER_ITEM_SELECT_COLUMNS =
  "id, order_id, product_id, product_name, product_slug, sku_prefix, product_image, variant_id, variant_name, unit_price, quantity, line_total, created_at";

const ALLOWED_DB_AVAILABILITY = new Set([
  "Available",
  "Pre-Order",
  "Coming Soon",
]);

export interface RpcOrderItemPayload {
  product_id: string;
  quantity: number;
  variant_id: string;
  variant_name: string;
  product_slug: string;
  sku_prefix: string;
  product_image: string;
}

export type CatalogResolutionResult =
  | { ok: true; items: RpcOrderItemPayload[] }
  | { ok: false; status: 400 | 409 | 502; error: string };

/**
 * Resolves and validates requested items strictly against live Supabase products and media.
 * Allows Available, Pre-Order, and Coming Soon (plus legacy NULL mapped to Coming Soon);
 * rejects missing products, unknown variants, and explicitly unavailable/discontinued items.
 */
export async function resolveOrderItemsFromCatalog(
  supabase: SupabaseClient,
  requestedItems: RequestedOrderItemInput[]
): Promise<CatalogResolutionResult> {
  const uniqueProductIds = Array.from(
    new Set(requestedItems.map((item) => item.productId))
  );

  const { data: productRows, error: productError } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_COLUMNS)
    .in("id", uniqueProductIds);

  if (productError) {
    return {
      ok: false,
      status: 502,
      error: "Unable to verify products from catalog.",
    };
  }

  const rawRows = (productRows ?? []) as SupabaseProductRow[];
  const rawById = new Map<string, SupabaseProductRow>(
    rawRows.map((row) => [row.id.toLowerCase(), row])
  );

  for (const reqItem of requestedItems) {
    if (!rawById.has(reqItem.productId.toLowerCase())) {
      return {
        ok: false,
        status: 400,
        error: "One or more requested products do not exist.",
      };
    }
  }

  let mediaByProduct: Record<string, ProductMediaRow[]> = {};
  const { data: mediaRows, error: mediaError } = await supabase
    .from("product_media")
    .select(
      "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
    )
    .in("product_id", uniqueProductIds)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!mediaError && Array.isArray(mediaRows)) {
    mediaByProduct = groupMediaByProductId(mediaRows as ProductMediaRow[]);
  }

  const resolvedPayloads: RpcOrderItemPayload[] = [];

  for (const reqItem of requestedItems) {
    const rawRow = rawById.get(reqItem.productId.toLowerCase());
    if (!rawRow) {
      return {
        ok: false,
        status: 400,
        error: "One or more requested products do not exist.",
      };
    }

    if (
      rawRow.availability_status !== null &&
      rawRow.availability_status !== undefined &&
      !ALLOWED_DB_AVAILABILITY.has(rawRow.availability_status)
    ) {
      return {
        ok: false,
        status: 409,
        error: `"${rawRow.name}" is currently unavailable (${rawRow.availability_status}).`,
      };
    }

    const mapped = mapSupabaseProductRow(
      rawRow,
      mediaByProduct[rawRow.id] ?? []
    );

    if (!Number.isFinite(mapped.price) || mapped.price < 0) {
      return {
        ok: false,
        status: 409,
        error: `"${mapped.name}" does not have a valid order price.`,
      };
    }

    const matchedVariant = mapped.variants.find(
      (variant) => variant.id === reqItem.variantId
    );
    if (!matchedVariant) {
      return {
        ok: false,
        status: 400,
        error: `Selected finish "${reqItem.variantId}" is not valid for "${mapped.name}".`,
      };
    }

    const resolvedImage = (
      matchedVariant.image ??
      mapped.heroImage ??
      ""
    ).slice(0, 500);

    resolvedPayloads.push({
      product_id: mapped.id,
      quantity: reqItem.quantity,
      variant_id: matchedVariant.id,
      variant_name: matchedVariant.name.slice(0, 100),
      product_slug: mapped.slug.slice(0, 140),
      sku_prefix: mapped.skuPrefix.slice(0, 32),
      product_image: resolvedImage,
    });
  }

  return { ok: true, items: resolvedPayloads };
}

export type RateLimitResult =
  | { kind: "ok" }
  | { kind: "idempotent_hit"; existingOrder: CustomerOrderRecord }
  | { kind: "rate_limited"; retryAfterSeconds: number }
  | { kind: "error"; error: string };

/**
 * Shared Postgres-backed rate limit & idempotency pre-check.
 * Returns an already-created order immediately on idempotency replay; otherwise
 * enforces max 5 new order requests per customer in the trailing 10 minutes.
 */
export async function checkSharedOrderRateLimit(
  supabase: SupabaseClient,
  userId: string,
  idempotencyKey: string
): Promise<RateLimitResult> {
  const { data: existingOrder, error: idempError } = await supabase
    .from("orders")
    .select(CUSTOMER_ORDER_SELECT_COLUMNS)
    .eq("user_id", userId)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (idempError) {
    return {
      kind: "error",
      error: "Unable to verify order submission state.",
    };
  }

  if (existingOrder) {
    return {
      kind: "idempotent_hit",
      existingOrder: existingOrder as CustomerOrderRecord,
    };
  }

  const windowStartIso = new Date(
    Date.now() - ORDER_RATE_LIMIT_WINDOW_MINUTES * 60 * 1000
  ).toISOString();

  const { count, error: countError } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", windowStartIso);

  if (countError) {
    return {
      kind: "error",
      error: "Unable to verify order rate limit.",
    };
  }

  if ((count ?? 0) >= ORDER_RATE_LIMIT_MAX_REQUESTS) {
    return {
      kind: "rate_limited",
      retryAfterSeconds: ORDER_RATE_LIMIT_WINDOW_MINUTES * 60,
    };
  }

  return { kind: "ok" };
}
