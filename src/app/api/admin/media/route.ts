import { NextRequest, NextResponse } from "next/server";
import { verifyAdminApiSession } from "@/lib/auth/server";
import type { ProductMediaRow } from "@/data/products";

const PRODUCT_MEDIA_BUCKET = "product-media";
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MEDIA_SELECT_COLUMNS =
  "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at";

interface DetectedImageType {
  mime: "image/jpeg" | "image/png" | "image/webp" | "image/avif";
  extension: "jpg" | "png" | "webp" | "avif";
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim().slice(0, maxLength);
}

function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function detectImageFormat(bytes: Uint8Array): DetectedImageType | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { mime: "image/png", extension: "png" };
  }

  // WebP: RIFF....WEBP
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === "RIFF" && webp === "WEBP") {
    return { mime: "image/webp", extension: "webp" };
  }

  // AVIF: ISO BMFF ftyp box with avif / avis brand
  const boxType = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7]);
  if (boxType === "ftyp") {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === "avif" || brand === "avis") {
      return { mime: "image/avif", extension: "avif" };
    }
  }

  return null;
}

function isSchemaMissingError(error: { code?: string; message?: string }): boolean {
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    msg.includes("product_media") && msg.includes("does not exist") ||
    msg.includes("bucket not found")
  );
}

function formatDbError(error: { code?: string; message?: string }) {
  const msg = error.message ?? "Database or Storage operation failed.";
  if (isSchemaMissingError(error)) {
    return {
      status: 503 as const,
      error:
        "Phase 2 schema or Storage bucket is not applied yet. Review and apply supabase/phase2_product_media.sql.",
      schemaPending: true,
    };
  }
  const lower = msg.toLowerCase();
  if (
    error.code === "42501" ||
    lower.includes("row-level security") ||
    lower.includes("permission denied")
  ) {
    return {
      status: 403 as const,
      error: "Supabase RLS denied media modification for this session.",
      schemaPending: false,
    };
  }
  return {
    status: 400 as const,
    error: msg,
    schemaPending: false,
  };
}

export async function GET(request: NextRequest) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const productIdParam = sanitizeText(
    request.nextUrl.searchParams.get("productId"),
    64
  );

  let query = auth.supabase
    .from("product_media")
    .select(MEDIA_SELECT_COLUMNS)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (productIdParam) {
    if (!isValidUuid(productIdParam)) {
      return NextResponse.json(
        { ok: false, error: "Invalid productId filter." },
        { status: 400 }
      );
    }
    query = query.eq("product_id", productIdParam);
  }

  const { data, error } = await query;

  if (error) {
    if (isSchemaMissingError(error)) {
      return NextResponse.json({
        ok: true,
        tableReady: false,
        media: [] as ProductMediaRow[],
      });
    }
    const formatted = formatDbError(error);
    return NextResponse.json(
      { ok: false, error: formatted.error },
      { status: formatted.status }
    );
  }

  return NextResponse.json({
    ok: true,
    tableReady: true,
    media: (data ?? []) as ProductMediaRow[],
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

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Expected multipart/form-data upload payload." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { ok: false, error: "Select an image file to upload." },
      { status: 400 }
    );
  }

  if (fileEntry.size <= 0 || fileEntry.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { ok: false, error: "Image must be between 1 byte and 5 MB." },
      { status: 400 }
    );
  }

  const productId = sanitizeText(formData.get("productId"), 64);
  if (!isValidUuid(productId)) {
    return NextResponse.json(
      { ok: false, error: "Select a valid product." },
      { status: 400 }
    );
  }

  const replaceMediaId = sanitizeText(formData.get("replaceMediaId"), 64);
  if (replaceMediaId && !isValidUuid(replaceMediaId)) {
    return NextResponse.json(
      { ok: false, error: "Invalid replaceMediaId parameter." },
      { status: 400 }
    );
  }

  const altText = sanitizeText(formData.get("altText"), 300);
  const isPrimary = formData.get("isPrimary") === "true";

  // Verify magic bytes instead of trusting file extension or client MIME header
  const arrayBuffer = await fileEntry.arrayBuffer();
  const bytes = new Uint8Array(arrayBuffer);
  const detected = detectImageFormat(bytes);

  if (!detected) {
    return NextResponse.json(
      {
        ok: false,
        error: "Unsupported image format. Upload JPEG, PNG, WebP, or AVIF.",
      },
      { status: 400 }
    );
  }

  if (
    fileEntry.type &&
    fileEntry.type !== detected.mime &&
    !(fileEntry.type === "image/jpg" && detected.mime === "image/jpeg")
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: "File content does not match the declared MIME type.",
      },
      { status: 400 }
    );
  }

  // Confirm product exists before touching Storage
  const { data: productRow, error: productError } = await auth.supabase
    .from("products")
    .select("id")
    .eq("id", productId)
    .maybeSingle();

  if (productError || !productRow) {
    return NextResponse.json(
      { ok: false, error: "Target product was not found." },
      { status: 404 }
    );
  }

  let existingToReplace: ProductMediaRow | null = null;
  if (replaceMediaId) {
    const { data: existingRow, error: existingErr } = await auth.supabase
      .from("product_media")
      .select(MEDIA_SELECT_COLUMNS)
      .eq("id", replaceMediaId)
      .maybeSingle();

    if (existingErr) {
      const formatted = formatDbError(existingErr);
      return NextResponse.json(
        { ok: false, error: formatted.error, schemaPending: formatted.schemaPending },
        { status: formatted.status }
      );
    }

    if (!existingRow) {
      return NextResponse.json(
        { ok: false, error: "Target media entry to replace was not found." },
        { status: 404 }
      );
    }

    existingToReplace = existingRow as ProductMediaRow;
  }

  const uniqueKey = crypto.randomUUID();
  const storagePath = `products/${productId}/${Date.now()}-${uniqueKey}.${detected.extension}`;

  const { error: uploadError } = await auth.supabase.storage
    .from(PRODUCT_MEDIA_BUCKET)
    .upload(storagePath, bytes, {
      contentType: detected.mime,
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    const formatted = formatDbError({ message: uploadError.message });
    return NextResponse.json(
      { ok: false, error: formatted.error, schemaPending: formatted.schemaPending },
      { status: formatted.status }
    );
  }

  const { data: urlData } = auth.supabase.storage
    .from(PRODUCT_MEDIA_BUCKET)
    .getPublicUrl(storagePath);

  const publicUrl = urlData.publicUrl;

  if (existingToReplace) {
    const targetProductId = productId || existingToReplace.product_id;
    const nextPrimary = formData.has("isPrimary")
      ? isPrimary
      : existingToReplace.is_primary;

    // Atomic single-primary transition is enforced by DB trigger
    // `ensure_single_primary_product_media` inside the same transaction.
    const { data: updatedRow, error: updateErr } = await auth.supabase
      .from("product_media")
      .update({
        product_id: targetProductId,
        storage_path: storagePath,
        public_url: publicUrl,
        alt_text: altText || existingToReplace.alt_text,
        is_primary: nextPrimary,
      })
      .eq("id", existingToReplace.id)
      .select(MEDIA_SELECT_COLUMNS)
      .single();

    if (updateErr || !updatedRow) {
      await auth.supabase.storage
        .from(PRODUCT_MEDIA_BUCKET)
        .remove([storagePath]);
      const formatted = formatDbError(
        updateErr ?? { message: "Could not update media record." }
      );
      return NextResponse.json(
        { ok: false, error: formatted.error, schemaPending: formatted.schemaPending },
        { status: formatted.status }
      );
    }

    // Remove the replaced storage object only if no remaining row references it
    if (existingToReplace.storage_path !== storagePath) {
      const { data: stillReferenced } = await auth.supabase
        .from("product_media")
        .select("id")
        .eq("storage_path", existingToReplace.storage_path)
        .limit(1);

      if (!stillReferenced || stillReferenced.length === 0) {
        await auth.supabase.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .remove([existingToReplace.storage_path]);
      }
    }

    return NextResponse.json({
      ok: true,
      media: updatedRow as ProductMediaRow,
      replaced: true,
    });
  }

  // Compute next display_order for this product
  const { data: existingMedia } = await auth.supabase
    .from("product_media")
    .select("id, display_order")
    .eq("product_id", productId)
    .order("display_order", { ascending: false })
    .limit(1);

  const nextOrder =
    existingMedia && existingMedia.length > 0
      ? Number(existingMedia[0].display_order) + 1
      : 0;

  const shouldBePrimary =
    isPrimary || !existingMedia || existingMedia.length === 0;

  // Atomic single-primary transition is enforced by DB trigger
  // `ensure_single_primary_product_media` before index validation.
  const { data: insertedRow, error: insertError } = await auth.supabase
    .from("product_media")
    .insert({
      product_id: productId,
      storage_path: storagePath,
      public_url: publicUrl,
      alt_text: altText,
      is_primary: shouldBePrimary,
      display_order: nextOrder,
    })
    .select(MEDIA_SELECT_COLUMNS)
    .single();

  if (insertError || !insertedRow) {
    // Roll back Storage upload if metadata insert fails
    await auth.supabase.storage
      .from(PRODUCT_MEDIA_BUCKET)
      .remove([storagePath]);

    const formatted = formatDbError(
      insertError ?? { message: "Could not save media metadata." }
    );
    return NextResponse.json(
      { ok: false, error: formatted.error, schemaPending: formatted.schemaPending },
      { status: formatted.status }
    );
  }

  return NextResponse.json(
    { ok: true, media: insertedRow as ProductMediaRow },
    { status: 201 }
  );
}

interface MediaPatchBody {
  id?: unknown;
  productId?: unknown;
  altText?: unknown;
  isPrimary?: unknown;
  displayOrder?: unknown;
  orderedIds?: unknown;
}

export async function PATCH(request: NextRequest) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  let body: MediaPatchBody;
  try {
    body = (await request.json()) as MediaPatchBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  // Batch reorder mode for a product gallery
  if (Array.isArray(body.orderedIds)) {
    const productId = sanitizeText(body.productId, 64);
    if (!isValidUuid(productId)) {
      return NextResponse.json(
        { ok: false, error: "Valid productId is required when reordering." },
        { status: 400 }
      );
    }

    const orderedIds = body.orderedIds
      .map((item) => sanitizeText(item, 64))
      .filter((item) => isValidUuid(item));

    if (orderedIds.length === 0 || orderedIds.length !== body.orderedIds.length) {
      return NextResponse.json(
        { ok: false, error: "orderedIds must contain valid media UUIDs." },
        { status: 400 }
      );
    }

    for (let index = 0; index < orderedIds.length; index += 1) {
      const { error: orderErr } = await auth.supabase
        .from("product_media")
        .update({ display_order: index })
        .eq("id", orderedIds[index])
        .eq("product_id", productId);

      if (orderErr) {
        const formatted = formatDbError(orderErr);
        return NextResponse.json(
          { ok: false, error: formatted.error },
          { status: formatted.status }
        );
      }
    }

    const { data: refreshed } = await auth.supabase
      .from("product_media")
      .select(MEDIA_SELECT_COLUMNS)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });

    return NextResponse.json({
      ok: true,
      media: (refreshed ?? []) as ProductMediaRow[],
    });
  }

  const id = sanitizeText(body.id, 64);
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Valid media id is required." },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("product_media")
    .select(MEDIA_SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) {
    const formatted = formatDbError(fetchErr);
    return NextResponse.json(
      { ok: false, error: formatted.error },
      { status: formatted.status }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Media item not found." },
      { status: 404 }
    );
  }

  const currentRow = existing as ProductMediaRow;
  let targetProductId = currentRow.product_id;

  if (body.productId !== undefined) {
    const nextProductId = sanitizeText(body.productId, 64);
    if (!isValidUuid(nextProductId)) {
      return NextResponse.json(
        { ok: false, error: "Invalid productId." },
        { status: 400 }
      );
    }
    const { data: targetProduct } = await auth.supabase
      .from("products")
      .select("id")
      .eq("id", nextProductId)
      .maybeSingle();
    if (!targetProduct) {
      return NextResponse.json(
        { ok: false, error: "Target product not found." },
        { status: 404 }
      );
    }
    targetProductId = nextProductId;
  }

  const updates: {
    product_id?: string;
    alt_text?: string;
    is_primary?: boolean;
    display_order?: number;
  } = {};

  if (targetProductId !== currentRow.product_id) {
    updates.product_id = targetProductId;
    // Clear primary flag when moving to another product unless explicitly promoted
    if (currentRow.is_primary && body.isPrimary !== true) {
      updates.is_primary = false;
    }
  }

  if (body.altText !== undefined) {
    updates.alt_text = sanitizeText(body.altText, 300);
  }

  if (body.displayOrder !== undefined) {
    const orderNum = Number(body.displayOrder);
    if (!Number.isInteger(orderNum) || orderNum < 0 || orderNum > 10_000) {
      return NextResponse.json(
        { ok: false, error: "displayOrder must be a non-negative integer." },
        { status: 400 }
      );
    }
    updates.display_order = orderNum;
  }

  if (body.isPrimary === true) {
    // Atomic unsetting of prior primary row is enforced in Postgres by
    // `ensure_single_primary_product_media` within the same UPDATE transaction.
    updates.is_primary = true;
  } else if (body.isPrimary === false) {
    updates.is_primary = false;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { ok: false, error: "No valid media fields provided to update." },
      { status: 400 }
    );
  }

  const { data: updatedRow, error: updateError } = await auth.supabase
    .from("product_media")
    .update(updates)
    .eq("id", id)
    .select(MEDIA_SELECT_COLUMNS)
    .single();

  if (updateError || !updatedRow) {
    const formatted = formatDbError(
      updateError ?? { message: "Unable to update media metadata." }
    );
    return NextResponse.json(
      { ok: false, error: formatted.error },
      { status: formatted.status }
    );
  }

  return NextResponse.json({
    ok: true,
    media: updatedRow as ProductMediaRow,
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

  let id = sanitizeText(request.nextUrl.searchParams.get("id"), 64);
  if (!id) {
    try {
      const body = (await request.json()) as { id?: unknown };
      id = sanitizeText(body.id, 64);
    } catch {
      // Ignore empty body
    }
  }

  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Valid media id is required." },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchErr } = await auth.supabase
    .from("product_media")
    .select("id, product_id, storage_path, is_primary")
    .eq("id", id)
    .maybeSingle();

  if (fetchErr) {
    const formatted = formatDbError(fetchErr);
    return NextResponse.json(
      { ok: false, error: formatted.error },
      { status: formatted.status }
    );
  }

  if (!existing) {
    return NextResponse.json(
      { ok: false, error: "Media item not found." },
      { status: 404 }
    );
  }

  // Delete DB row first so live storefronts never hold broken URLs if DB deletion fails.
  const { data: deletedRow, error: dbDeleteErr } = await auth.supabase
    .from("product_media")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (dbDeleteErr) {
    const formatted = formatDbError(dbDeleteErr);
    return NextResponse.json(
      { ok: false, error: formatted.error },
      { status: formatted.status }
    );
  }

  if (!deletedRow) {
    return NextResponse.json(
      { ok: false, error: "Media item not found." },
      { status: 404 }
    );
  }

  // Only remove the Storage object if no remaining product_media row references it
  let storageWarning: string | undefined;
  const { data: sharedRefs } = await auth.supabase
    .from("product_media")
    .select("id")
    .eq("storage_path", existing.storage_path)
    .limit(1);

  if (!sharedRefs || sharedRefs.length === 0) {
    const { error: storageDeleteErr } = await auth.supabase.storage
      .from(PRODUCT_MEDIA_BUCKET)
      .remove([existing.storage_path]);

    if (
      storageDeleteErr &&
      !storageDeleteErr.message.toLowerCase().includes("not found")
    ) {
      storageWarning =
        "Media record deleted, but Storage object cleanup reported an error.";
    }
  }

  // If the deleted item was primary, promote the earliest remaining media item if any
  if (existing.is_primary) {
    const { data: nextCandidates } = await auth.supabase
      .from("product_media")
      .select("id")
      .eq("product_id", existing.product_id)
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(1);

    if (nextCandidates && nextCandidates.length > 0) {
      await auth.supabase
        .from("product_media")
        .update({ is_primary: true })
        .eq("id", nextCandidates[0].id);
    }
  }

  return NextResponse.json({
    ok: true,
    id,
    ...(storageWarning ? { warning: storageWarning } : {}),
  });
}
