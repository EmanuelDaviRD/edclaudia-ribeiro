import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { CartItem, CouponInfo, Product, ProductVariant } from '../types';
import { toNumber } from '../utils/format';

const CART_STORAGE_KEY = 'edclaudia_ribeiro_cart_v1';
const COUPON_STORAGE_KEY = 'edclaudia_ribeiro_coupon_v1';

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  coupon: CouponInfo | null;
  totalItems: number;
  subtotal: number;
  discountAmount: number;
  subtotalAfterDiscount: number;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (product: Product, variant: ProductVariant, quantity?: number, openDrawer?: boolean) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<CouponInfo>;
  removeCoupon: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [coupon, setCoupon] = useState<CouponInfo | null>(() => {
    try {
      const raw = localStorage.getItem(COUPON_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (coupon) localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(coupon));
    else localStorage.removeItem(COUPON_STORAGE_KEY);
  }, [coupon]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const addItem = useCallback(
    (product: Product, variant: ProductVariant, quantity = 1, openDrawer = true) => {
      if (variant.stockQuantity <= 0) return;

      const mainImage =
        product.images.find((i) => i.isMain)?.url ||
        product.images[0]?.url ||
        '/imagens/Gemini_Generated_Image_997531ef09b97d98.jpeg';
      const basePrice = toNumber(product.basePrice);
      const unitPrice = product.promoPrice ? toNumber(product.promoPrice) : basePrice;

      setItems((prev) => {
        const idx = prev.findIndex((i) => i.variantId === variant.id);
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(updated[idx].quantity + quantity, variant.stockQuantity),
            maxStock: variant.stockQuantity,
          };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            productSlug: product.slug,
            productName: product.name,
            imageUrl: mainImage,
            variantId: variant.id,
            label: variant.label,
            unitPrice,
            basePrice,
            quantity: Math.min(quantity, variant.stockQuantity),
            maxStock: variant.stockQuantity,
          },
        ];
      });

      if (openDrawer) setIsOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((variantId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(quantity, i.maxStock) }
          : i
      )
    );
  }, []);

  const removeItem = useCallback((variantId: string) => {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setCoupon(null);
  }, []);

  const applyCoupon = useCallback(async (code: string) => {
    const validated = await api.validateCoupon(code.trim().toUpperCase());
    setCoupon(validated);
    return validated;
  }, []);

  const removeCoupon = useCallback(() => setCoupon(null), []);

  const totalItems = useMemo(() => items.reduce((acc, i) => acc + i.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((acc, i) => acc + i.unitPrice * i.quantity, 0),
    [items]
  );
  const discountAmount = useMemo(() => {
    if (!coupon) return 0;
    return Number(((subtotal * coupon.discountPercent) / 100).toFixed(2));
  }, [subtotal, coupon]);
  const subtotalAfterDiscount = useMemo(
    () => Math.max(0, Number((subtotal - discountAmount).toFixed(2))),
    [subtotal, discountAmount]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        coupon,
        totalItems,
        subtotal,
        discountAmount,
        subtotalAfterDiscount,
        openCart,
        closeCart,
        toggleCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart deve ser usado dentro de CartProvider');
  return ctx;
}
