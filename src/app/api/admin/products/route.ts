import { NextRequest, NextResponse } from "next/server";
import { verifyAdminApiSession } from "@/lib/auth/server";
import {
  PRODUCT_SELECT_COLUMNS,
  deriveProductSlug,
  groupMediaByProductId,
  mapSupabaseProductRow,
  type BloopProductVariant,
  type ProductFeatureHighlight,
  type ProductMediaRow,
  type ProductSpecRow,
  type SupabaseProductRow,
} from "@/data/products";

interface ProductMutationBody {
  id?: unknown;
  name?: unknown;
  price?: unknown;
  slug?: unknown;
  skuPrefix?: unknown;
  category?: unknown;
  availabilityStatus?: unknown;
  tagline?: unknown;
  shortDescription?: unknown;
  fullDescription?: unknown;
  highlights?: unknown;
  features?: unknown;
  inTheBox?: unknown;
  specifications?: unknown;
  additionalInformation?: unknown;
  variants?: unknown;
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}

function sanitizeMultilineText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

function parsePrice(value: unknown): number | null {
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(num) || num < 0 || num > 10_000_000) {
    return null;
  }

  return Math.round(num);
}

function sanitizeAvailabilityStatus(
  value: unknown
): "Available" | "Coming Soon" | "Pre-Order" | null {
  if (
    value === "Available" ||
    value === "Coming Soon" ||
    value === "Pre-Order"
  ) {
    return value;
  }
  return null;
}

function sanitizeStringArray(value: unknown, maxItems = 30, maxLen = 240): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map((item) => sanitizeText(item, maxLen))
    .filter(Boolean);
}

function sanitizeFeaturesArray(value: unknown): ProductFeatureHighlight[] {
  if (!Array.isArray(value)) return [];
  const results: ProductFeatureHighlight[] = [];
  for (const raw of value.slice(0, 20)) {
    if (!raw || typeof raw !== "object") continue;
    const obj = raw as Record<string, unknown>;
    const title = sanitizeText(obj.title, 120);
    const summary = sanitizeMultilineText(obj.summary, 400);
    if (!title && !summary) continue;
    const index =
      sanitizeText(obj.index, 8) || String(results.length + 1).padStart(2, "0");
    results.push({ index, title, summary });
  }
  return results;
}

function sanitizeSpecificationsArray(value: unknown): ProductSpecRow[] {
  if (!Array.isArray(value)) return [];
  const results: ProductSpecRow[] = [];
  for (const raw of value.slice(0, 40)) {
    if (!raw || typeof raw !== "object") continue;
    const obj = raw as Record<string, unknown>;
    const label = sanitizeText(obj.label, 120);
    const val = sanitizeText(obj.value, 300);
    if (!label && !val) continue;
    results.push({ label, value: val });
  }
  return results;
}

function sanitizeVariantsArray(
  value: unknown,
  fallbackName: string
): BloopProductVariant[] {
  if (!Array.isArray(value)) return [];
  const results: BloopProductVariant[] = [];
  for (const raw of value.slice(0, 20)) {
    if (!raw || typeof raw !== "object") continue;
    const obj = raw as Record<string, unknown>;
    const name = sanitizeText(obj.name, 100);
    if (!name) continue;
    const shortName = sanitizeText(obj.shortName, 40) || name.slice(0, 40);
    const idSlug =
      sanitizeText(obj.id, 60)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-+|-+$/g, "") ||
      `finish-${results.length + 1}`;
    const tone: "warm" | "dark" | "cool" =
      obj.tone === "dark" || obj.tone === "cool" ? obj.tone : "warm";
    const finishNote = sanitizeText(obj.finishNote, 240);
    const rawHex = sanitizeText(obj.swatchHex, 16);
    const swatchHex = /^#[0-9a-fA-F]{3,8}$/.test(rawHex) ? rawHex : "#17212B";
    const rawImage = sanitizeText(obj.image, 500);
    const safeImage =
      rawImage &&
      (rawImage.startsWith("/") ||
        rawImage.startsWith("https://") ||
        rawImage.startsWith("http://"))
        ? rawImage
        : undefined;
    const alt = sanitizeText(obj.alt, 240) || `${fallbackName} in ${name}`;

    results.push({
      id: idSlug,
      name,
      shortName,
      tone,
      finishNote,
      swatchHex,
      ...(safeImage ? { image: safeImage } : {}),
      alt,
    });
  }
  return results;
}

function formatSupabaseWriteError(error: { code?: string; message?: string }) {
  const message = error.message ?? "Database operation failed.";
  const isRlsDenied =
    error.code === "42501" ||
    message.toLowerCase().includes("row-level security") ||
    message.toLowerCase().includes("permission denied");

  if (isRlsDenied) {
    return {
      status: 403 as const,
      error:
        "Supabase RLS currently restricts product writes to read-only. Apply supabase/admin_rls.sql after review to enable admin writes.",
      rlsBlocked: true,
    };
  }

  if (error.code === "23505" && message.toLowerCase().includes("slug")) {
    return {
      status: 409 as const,
      error: "A product with that URL slug already exists. Choose a unique slug.",
      rlsBlocked: false,
    };
  }

  return {
    status: 400 as const,
    error: message,
    rlsBlocked: false,
  };
}

export async function GET() {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { data, error } = await auth.supabase
    .from("products")
    .select(PRODUCT_SELECT_COLUMNS)
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json(
      { ok: false, error: "Could not load products from Supabase." },
      { status: 500 }
    );
  }

  const rows = (data ?? []) as SupabaseProductRow[];
  let mediaByProduct: Record<string, ProductMediaRow[]> = {};
  const { data: mediaData, error: mediaError } = await auth.supabase
    .from("product_media")
    .select(
      "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
    )
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!mediaError && Array.isArray(mediaData)) {
    mediaByProduct = groupMediaByProductId(mediaData as ProductMediaRow[]);
  }

  return NextResponse.json({
    ok: true,
    products: rows.map((row) =>
      mapSupabaseProductRow(row, mediaByProduct[row.id] ?? [])
    ),
    rawRows: rows,
  });
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  let body: ProductMutationBody;
  try {
    body = (await request.json()) as ProductMutationBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const name = sanitizeText(body.name, 140);
  const price = parsePrice(body.price);

  if (!name) {
    return NextResponse.json(
      { ok: false, error: "Product name is required." },
      { status: 400 }
    );
  }

  if (price === null) {
    return NextResponse.json(
      { ok: false, error: "Enter a valid non-negative price in INR." },
      { status: 400 }
    );
  }

  const slug = deriveProductSlug(name, sanitizeText(body.slug, 140));
  const availabilityStatus =
    sanitizeAvailabilityStatus(body.availabilityStatus) ?? "Available";

  const insertPayload: Record<string, unknown> = {
    name,
    price,
    slug,
    availability_status: availabilityStatus,
  };

  if (body.skuPrefix !== undefined) {
    insertPayload.sku_prefix = sanitizeText(body.skuPrefix, 32) || null;
  }
  if (body.category !== undefined) {
    insertPayload.category = sanitizeText(body.category, 80) || null;
  }
  if (body.tagline !== undefined) {
    insertPayload.tagline = sanitizeText(body.tagline, 200) || null;
  }
  if (body.shortDescription !== undefined) {
    insertPayload.short_description =
      sanitizeMultilineText(body.shortDescription, 600) || null;
  }
  if (body.fullDescription !== undefined) {
    insertPayload.full_description = sanitizeMultilineText(
      body.fullDescription,
      4000
    );
  }
  if (body.highlights !== undefined) {
    insertPayload.highlights = sanitizeStringArray(body.highlights);
  }
  if (body.features !== undefined) {
    insertPayload.features = sanitizeFeaturesArray(body.features);
  }
  if (body.inTheBox !== undefined) {
    insertPayload.in_the_box = sanitizeStringArray(body.inTheBox, 30, 200);
  }
  if (body.specifications !== undefined) {
    insertPayload.specifications = sanitizeSpecificationsArray(body.specifications);
  }
  if (body.additionalInformation !== undefined) {
    insertPayload.additional_information = sanitizeMultilineText(
      body.additionalInformation,
      2000
    );
  }
  if (body.variants !== undefined) {
    insertPayload.variants = sanitizeVariantsArray(body.variants, name);
  }

  const { data, error } = await auth.supabase
    .from("products")
    .insert(insertPayload)
    .select(PRODUCT_SELECT_COLUMNS)
    .single();

  if (error) {
    const formatted = formatSupabaseWriteError(error);
    return NextResponse.json(
      {
        ok: false,
        error: formatted.error,
        rlsBlocked: formatted.rlsBlocked,
      },
      { status: formatted.status }
    );
  }

  const row = data as SupabaseProductRow;
  return NextResponse.json(
    { ok: true, product: mapSupabaseProductRow(row), rawRow: row },
    { status: 201 }
  );
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  let body: ProductMutationBody;
  try {
    body = (await request.json()) as ProductMutationBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const id = sanitizeText(body.id, 128);
  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Product id is required." },
      { status: 400 }
    );
  }

  const updates: Record<string, unknown> = {};
  let referenceName = "ITZU Product";

  if (body.name !== undefined) {
    const name = sanitizeText(body.name, 140);
    if (!name) {
      return NextResponse.json(
        { ok: false, error: "Product name cannot be empty." },
        { status: 400 }
      );
    }
    updates.name = name;
    referenceName = name;
  }

  if (body.price !== undefined) {
    const price = parsePrice(body.price);
    if (price === null) {
      return NextResponse.json(
        { ok: false, error: "Enter a valid non-negative price in INR." },
        { status: 400 }
      );
    }
    updates.price = price;
  }

  if (body.slug !== undefined) {
    const cleanSlug = sanitizeText(body.slug, 140);
    if (cleanSlug) {
      updates.slug = deriveProductSlug(referenceName, cleanSlug);
    } else if (typeof updates.name === "string") {
      updates.slug = deriveProductSlug(updates.name);
    }
  }

  if (body.skuPrefix !== undefined) {
    updates.sku_prefix = sanitizeText(body.skuPrefix, 32) || null;
  }

  if (body.category !== undefined) {
    updates.category = sanitizeText(body.category, 80) || null;
  }

  if (body.availabilityStatus !== undefined) {
    const validStatus = sanitizeAvailabilityStatus(body.availabilityStatus);
    if (!validStatus) {
      return NextResponse.json(
        { ok: false, error: "Invalid availability status." },
        { status: 400 }
      );
    }
    updates.availability_status = validStatus;
  }

  if (body.tagline !== undefined) {
    updates.tagline = sanitizeText(body.tagline, 200) || null;
  }

  if (body.shortDescription !== undefined) {
    updates.short_description =
      sanitizeMultilineText(body.shortDescription, 600) || null;
  }

  if (body.fullDescription !== undefined) {
    updates.full_description = sanitizeMultilineText(body.fullDescription, 4000);
  }

  if (body.highlights !== undefined) {
    updates.highlights = sanitizeStringArray(body.highlights);
  }

  if (body.features !== undefined) {
    updates.features = sanitizeFeaturesArray(body.features);
  }

  if (body.inTheBox !== undefined) {
    updates.in_the_box = sanitizeStringArray(body.inTheBox, 30, 200);
  }

  if (body.specifications !== undefined) {
    updates.specifications = sanitizeSpecificationsArray(body.specifications);
  }

  if (body.additionalInformation !== undefined) {
    updates.additional_information = sanitizeMultilineText(
      body.additionalInformation,
      2000
    );
  }

  if (body.variants !== undefined) {
    updates.variants = sanitizeVariantsArray(body.variants, referenceName);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { ok: false, error: "Provide at least one product field to update." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("products")
    .update(updates)
    .eq("id", id)
    .select(PRODUCT_SELECT_COLUMNS)
    .maybeSingle();

  if (error) {
    const formatted = formatSupabaseWriteError(error);
    return NextResponse.json(
      {
        ok: false,
        error: formatted.error,
        rlsBlocked: formatted.rlsBlocked,
      },
      { status: formatted.status }
    );
  }

  if (!data) {
    return NextResponse.json(
      { ok: false, error: "Product not found or write permission denied." },
      { status: 404 }
    );
  }

  const row = data as SupabaseProductRow;
  let productMedia: ProductMediaRow[] = [];
  const { data: mediaData, error: mediaError } = await auth.supabase
    .from("product_media")
    .select(
      "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
    )
    .eq("product_id", row.id)
    .order("is_primary", { ascending: false })
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!mediaError && Array.isArray(mediaData)) {
    productMedia = mediaData as ProductMediaRow[];
  }

  return NextResponse.json({
    ok: true,
    product: mapSupabaseProductRow(row, productMedia),
    rawRow: row,
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  let id = sanitizeText(request.nextUrl.searchParams.get("id"), 128);
  if (!id) {
    try {
      const body = (await request.json()) as ProductMutationBody;
      id = sanitizeText(body.id, 128);
    } catch {
      // Ignore empty body
    }
  }

  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Product id is required." },
      { status: 400 }
    );
  }

  // Collect Storage paths owned strictly by this product before ON DELETE CASCADE runs.
  let ownedStoragePaths: string[] = [];
  const { data: ownedMediaRows, error: ownedMediaErr } = await auth.supabase
    .from("product_media")
    .select("storage_path")
    .eq("product_id", id);

  if (ownedMediaErr) {
    const msg = (ownedMediaErr.message ?? "").toLowerCase();
    const tableMissing =
      ownedMediaErr.code === "PGRST205" ||
      ownedMediaErr.code === "42P01" ||
      (msg.includes("product_media") && msg.includes("does not exist"));

    if (!tableMissing) {
      const formatted = formatSupabaseWriteError(ownedMediaErr);
      return NextResponse.json(
        {
          ok: false,
          error: formatted.error,
          rlsBlocked: formatted.rlsBlocked,
        },
        { status: formatted.status }
      );
    }
  } else if (Array.isArray(ownedMediaRows)) {
    ownedStoragePaths = Array.from(
      new Set(
        ownedMediaRows
          .map((row) =>
            typeof row.storage_path === "string" ? row.storage_path.trim() : ""
          )
          .filter(Boolean)
      )
    );
  }

  const { data: deletedProduct, error } = await auth.supabase
    .from("products")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    const formatted = formatSupabaseWriteError(error);
    return NextResponse.json(
      {
        ok: false,
        error: formatted.error,
        rlsBlocked: formatted.rlsBlocked,
      },
      { status: formatted.status }
    );
  }

  if (!deletedProduct) {
    return NextResponse.json(
      { ok: false, error: "Product not found or write permission denied." },
      { status: 404 }
    );
  }

  // Safely clean up orphaned Storage objects only after confirming DB deletion
  // and verifying zero remaining product_media rows reference any of those paths.
  let storageCleanupWarning: string | undefined;
  if (ownedStoragePaths.length > 0) {
    const { data: stillReferenced } = await auth.supabase
      .from("product_media")
      .select("storage_path")
      .in("storage_path", ownedStoragePaths);

    const referencedSet = new Set(
      (stillReferenced ?? []).map((row) => row.storage_path)
    );
    const safeToRemove = ownedStoragePaths.filter(
      (storagePath) => !referencedSet.has(storagePath)
    );

    if (safeToRemove.length > 0) {
      const { error: storageErr } = await auth.supabase.storage
        .from("product-media")
        .remove(safeToRemove);

      if (storageErr && !storageErr.message.toLowerCase().includes("not found")) {
        storageCleanupWarning =
          "Product deleted, but one or more Storage files could not be removed.";
      }
    }
  }

  return NextResponse.json({
    ok: true,
    id,
    removedMediaCount: ownedStoragePaths.length,
    ...(storageCleanupWarning ? { warning: storageCleanupWarning } : {}),
  });
}
