"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  BloopProduct,
  PRODUCT_SELECT_COLUMNS,
  ProductMediaRow,
  SupabaseProductRow,
  groupMediaByProductId,
  mapSupabaseProductRow,
} from "@/data/products";

export type CatalogStatus = "loading" | "ready" | "empty" | "error";

interface CatalogContextValue {
  products: BloopProduct[];
  status: CatalogStatus;
  errorMessage: string | null;
  refreshCatalog: () => Promise<void>;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<BloopProduct[]>([]);
  const [status, setStatus] = useState<CatalogStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setStatus("loading");
    setErrorMessage(null);

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setProducts([]);
      setStatus("error");
      setErrorMessage(
        "Supabase public configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
      );
      return;
    }

    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_SELECT_COLUMNS)
      .order("name", { ascending: true });

    if (error) {
      setProducts([]);
      setStatus("error");
      setErrorMessage(error.message || "Failed to load products from Supabase.");
      return;
    }

    const rows = (data ?? []) as SupabaseProductRow[];
    if (rows.length === 0) {
      setProducts([]);
      setStatus("empty");
      return;
    }

    // Fetch uploaded Supabase media metadata when public.product_media is available.
    // Pre-migration missing-table errors fall back gracefully to local baseline renders.
    let mediaByProduct: Record<string, ProductMediaRow[]> = {};
    const { data: mediaData, error: mediaError } = await supabase
      .from("product_media")
      .select(
        "id, product_id, storage_path, public_url, alt_text, is_primary, display_order, created_at"
      )
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (!mediaError && Array.isArray(mediaData)) {
      mediaByProduct = groupMediaByProductId(mediaData as ProductMediaRow[]);
    }

    setProducts(
      rows.map((row) =>
        mapSupabaseProductRow(row, mediaByProduct[row.id] ?? [])
      )
    );
    setStatus("ready");
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadProducts();
    }, 0);
    return () => clearTimeout(t);
  }, [loadProducts]);

  return (
    <CatalogContext.Provider
      value={{
        products,
        status,
        errorMessage,
        refreshCatalog: loadProducts,
      }}
    >
      {children}
    </CatalogContext.Provider>
  );
}

export function useCatalog() {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error("useCatalog must be used within CatalogProvider");
  }
  return ctx;
}
