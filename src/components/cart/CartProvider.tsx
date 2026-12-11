"use client";

import React, { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { BloopProduct, BloopProductVariant, mapSupabaseProductRow } from "@/data/products";

export interface CartItem {
  productId: string;
  productSlug: string;
  variantId: string;
  quantity: number;
  productName?: string;
  unitPrice?: number;
  variantName?: string;
  variantImage?: string;
  category?: string;
  availabilityStatus?: string;
}

interface StoreState {
  selectedVariantsByProduct: Record<string, string>;
  items: CartItem[];
}

const STORAGE_KEY = "bloop_cart_v2";

const DEFAULT_STATE: StoreState = {
  selectedVariantsByProduct: {
    goofy: "deep-navy",
  },
  items: [],
};

let memoryState: StoreState = DEFAULT_STATE;
const listeners = new Set<() => void>();
let hydrated = false;

function sanitizeStoredItems(rawItems: unknown): CartItem[] {
  if (!Array.isArray(rawItems)) return [];
  const valid: CartItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as Partial<CartItem>;
    if (
      typeof candidate.productId !== "string" ||
      !candidate.productId.trim() ||
      typeof candidate.productSlug !== "string" ||
      !candidate.productSlug.trim() ||
      typeof candidate.variantId !== "string" ||
      !candidate.variantId.trim()
    ) {
      continue;
    }
    const qtyNum = typeof candidate.quantity === "number" ? Math.round(candidate.quantity) : 1;
    const clampedQty = Math.max(1, Math.min(10, Number.isFinite(qtyNum) ? qtyNum : 1));
    valid.push({
      productId: candidate.productId,
      productSlug: candidate.productSlug,
      variantId: candidate.variantId,
      quantity: clampedQty,
      productName: typeof candidate.productName === "string" ? candidate.productName : undefined,
      unitPrice:
        typeof candidate.unitPrice === "number" && Number.isFinite(candidate.unitPrice)
          ? candidate.unitPrice
          : undefined,
      variantName: typeof candidate.variantName === "string" ? candidate.variantName : undefined,
      variantImage: typeof candidate.variantImage === "string" ? candidate.variantImage : undefined,
      category: typeof candidate.category === "string" ? candidate.category : undefined,
      availabilityStatus:
        typeof candidate.availabilityStatus === "string"
          ? candidate.availabilityStatus
          : undefined,
    });
  }
  return valid;
}

function readStorage(): StoreState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  if (!hydrated) {
    hydrated = true;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StoreState>;
        memoryState = {
          selectedVariantsByProduct:
            parsed.selectedVariantsByProduct && typeof parsed.selectedVariantsByProduct === "object"
              ? parsed.selectedVariantsByProduct
              : DEFAULT_STATE.selectedVariantsByProduct,
          items: sanitizeStoredItems(parsed.items),
        };
      }
    } catch {
      memoryState = DEFAULT_STATE;
    }
  }
  return memoryState;
}

function writeStorage(next: StoreState) {
  memoryState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        hydrated = false;
        readStorage();
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): StoreState {
  return readStorage();
}

function getServerSnapshot(): StoreState {
  return DEFAULT_STATE;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  getSelectedVariant: (product: BloopProduct) => BloopProductVariant;
  setSelectedVariant: (productSlug: string, variantId: string) => void;
  addToCart: (product: BloopProduct, variantId: string, quantity?: number) => void;
  updateQuantity: (productId: string, variantId: string, delta: number) => void;
  removeItem: (productId: string, variantId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const totalCount = state.items.reduce((sum, item) => sum + item.quantity, 0);

  const getSelectedVariant = useCallback(
    (product: BloopProduct): BloopProductVariant => {
      const selectedId = state.selectedVariantsByProduct[product.slug];
      return product.variants.find((v) => v.id === selectedId) ?? product.variants[0];
    },
    [state.selectedVariantsByProduct]
  );

  const setSelectedVariant = useCallback((productSlug: string, variantId: string) => {
    const current = readStorage();
    writeStorage({
      ...current,
      selectedVariantsByProduct: {
        ...current.selectedVariantsByProduct,
        [productSlug]: variantId,
      },
    });
  }, []);

  const addToCart = useCallback(
    (product: BloopProduct, variantId: string, quantity = 1) => {
      const safeQty = Math.max(1, Math.min(10, Math.round(quantity)));
      const resolvedVariant =
        product.variants.find((v) => v.id === variantId) ?? product.variants[0];
      const current = readStorage();
      const existing = current.items.find(
        (i) => i.productId === product.id && i.variantId === resolvedVariant.id
      );
      const items = existing
        ? current.items.map((i) =>
            i.productId === product.id && i.variantId === resolvedVariant.id
              ? {
                  ...i,
                  quantity: Math.min(10, i.quantity + safeQty),
                  productName: product.name,
                  unitPrice: product.price,
                  variantName: resolvedVariant.name,
                  variantImage: resolvedVariant.image,
                  category: product.category,
                  availabilityStatus: product.availabilityStatus,
                }
              : i
          )
        : [
            ...current.items,
            {
              productId: product.id,
              productSlug: product.slug,
              variantId: resolvedVariant.id,
              quantity: safeQty,
              productName: product.name,
              unitPrice: product.price,
              variantName: resolvedVariant.name,
              variantImage: resolvedVariant.image,
              category: product.category,
              availabilityStatus: product.availabilityStatus,
            },
          ];
      writeStorage({ ...current, items });
    },
    []
  );

  const updateQuantity = useCallback(
    (productId: string, variantId: string, delta: number) => {
      const current = readStorage();
      const items = current.items
        .map((i) =>
          i.productId === productId && i.variantId === variantId
            ? { ...i, quantity: Math.min(10, i.quantity + delta) }
            : i
        )
        .filter((i) => i.quantity > 0);
      writeStorage({ ...current, items });
    },
    []
  );

  const removeItem = useCallback((productId: string, variantId: string) => {
    const current = readStorage();
    writeStorage({
      ...current,
      items: current.items.filter(
        (i) => !(i.productId === productId && i.variantId === variantId)
      ),
    });
  }, []);

  const clearCart = useCallback(() => {
    const current = readStorage();
    writeStorage({ ...current, items: [] });
  }, []);

  return (
    <CartContext.Provider
      value={{
        items: state.items,
        totalCount,
        getSelectedVariant,
        setSelectedVariant,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}

export function resolveCartProduct(item: CartItem, liveProducts: BloopProduct[]) {
  const matched = liveProducts.find(
    (p) => p.id === item.productId || p.slug === item.productSlug
  );
  if (matched) {
    const variant =
      matched.variants.find((v) => v.id === item.variantId) ?? matched.variants[0];
    return { product: matched, variant };
  }

  // Fallback from stored CartItem snapshot while live catalog is loading or for archived items
  const snapshotProduct = mapSupabaseProductRow({
    id: item.productId,
    name: item.productName ?? item.productSlug,
    price: item.unitPrice ?? 0,
  });
  const snapshotVariant =
    snapshotProduct.variants.find((v) => v.id === item.variantId) ?? {
      ...snapshotProduct.variants[0],
      id: item.variantId,
      name: item.variantName ?? snapshotProduct.variants[0].name,
      image: item.variantImage ?? snapshotProduct.variants[0].image,
    };
  return { product: snapshotProduct, variant: snapshotVariant };
}
