import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PRODUCT_SELECT_COLUMNS,
  groupMediaByProductId,
  mapSupabaseProductRow,
  type BloopProduct,
  type ProductMediaRow,
  type SupabaseProductRow,
} from "@/data/products";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function loadAdminProductsAndMedia(supabase: SupabaseClient): Promise<{
  products: BloopProduct[];
  media: ProductMediaRow[];
  mediaTableReady: boolean;
}> {
  let media: ProductMediaRow[] = [];
  let mediaTableReady = false;

  const { data: mediaRows, error: mediaError } = await supabase
    .from("product_media")
    .select(
      "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
    )
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!mediaError && Array.isArray(mediaRows)) {
    media = mediaRows as ProductMediaRow[];
    mediaTableReady = true;
  }

  const mediaByProduct = groupMediaByProductId(media);

  const { data: productRows } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_COLUMNS)
    .order("name", { ascending: true });

  const products = ((productRows ?? []) as SupabaseProductRow[]).map((row) =>
    mapSupabaseProductRow(row, mediaByProduct[row.id] ?? [])
  );

  return { products, media, mediaTableReady };
}

export async function loadAdminProductEditorData(
  supabase: SupabaseClient,
  productId: string
): Promise<{
  product: BloopProduct | null;
  media: ProductMediaRow[];
  mediaTableReady: boolean;
}> {
  if (!UUID_PATTERN.test(productId)) {
    return { product: null, media: [], mediaTableReady: false };
  }

  const { data: productRow, error: productError } = await supabase
    .from("products")
    .select(PRODUCT_SELECT_COLUMNS)
    .eq("id", productId)
    .maybeSingle();

  if (productError || !productRow) {
    return { product: null, media: [], mediaTableReady: false };
  }

  let media: ProductMediaRow[] = [];
  let mediaTableReady = false;

  const { data: mediaRows, error: mediaError } = await supabase
    .from("product_media")
    .select(
      "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
    )
    .eq("product_id", productId)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (!mediaError && Array.isArray(mediaRows)) {
    media = mediaRows as ProductMediaRow[];
    mediaTableReady = true;
  }

  return {
    product: mapSupabaseProductRow(productRow as SupabaseProductRow, media),
    media,
    mediaTableReady,
  };
}
