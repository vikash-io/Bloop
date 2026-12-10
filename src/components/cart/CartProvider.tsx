"use client";

import React, { createContext, useCallback, useContext, useSyncExternalStore } from "react";
import { BLOOP_PRODUCTS, BloopProduct, BloopProductVariant } from "@/data/products";

export interface CartItem {
  productId: string;
  productSlug: string;
  variantId: string;
  quantity: number;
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
    const product = BLOOP_PRODUCTS.find(
      (p) => p.id === candidate.productId || p.slug === candidate.productSlug
    );
    if (!product) continue;
    const variant =
      product.variants.find((v) => v.id === candidate.variantId) ??
      product.variants[0];
    const qtyNum = typeof candidate.quantity === "number" ? Math.round(candidate.quantity) : 1;
    const clampedQty = Math.max(1, Math.min(10, Number.isFinite(qtyNum) ? qtyNum : 1));
    valid.push({
      productId: product.id,
      productSlug: product.slug,
      variantId: variant.id,
      quantity: clampedQty,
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
      return (
        product.variants.find((v) => v.id === selectedId) ?? product.variants[0]
      );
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
              ? { ...i, quantity: Math.min(10, i.quantity + safeQty) }
              : i
          )
        : [
            ...current.items,
            {
              productId: product.id,
              productSlug: product.slug,
              variantId: resolvedVariant.id,
              quantity: safeQty,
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

export function resolveCartProduct(item: CartItem) {
  const product =
    BLOOP_PRODUCTS.find((p) => p.id === item.productId || p.slug === item.productSlug) ??
    BLOOP_PRODUCTS[0];
  const variant =
    product.variants.find((v) => v.id === item.variantId) ?? product.variants[0];
  return { product, variant };
}
