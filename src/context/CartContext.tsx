import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartLine, Product } from '@/lib/types';

const STORAGE_KEY = 'nova-cart-v1';

interface CartContextValue {
  lines: CartLine[];
  count: number;
  subtotal: number;
  add: (product: Product, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

interface StoredLine {
  product: Product;
  quantity: number;
}

function load(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredLine[];
    return Array.isArray(parsed) ? parsed.filter((l) => l?.product?.id && l.quantity > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => load());

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(lines.map((l) => ({ product: l.product, quantity: l.quantity })))
      );
    } catch {
      // storage unavailable (private mode) — cart stays in memory for the session
    }
  }, [lines]);

  const add = useCallback((product: Product, quantity = 1) => {
    setLines((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      const current = existing ? existing.quantity : 0;
      const next = Math.min(current + quantity, product.stock);
      if (next <= current) return prev;
      return existing
        ? prev.map((l) => (l.product.id === product.id ? { ...l, quantity: next } : l))
        : [...prev, { product, quantity: next }];
    });
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((prev) =>
      quantity <= 0
        ? prev.filter((l) => l.product.id !== productId)
        : prev.map((l) =>
            l.product.id === productId
              ? { ...l, quantity: Math.min(quantity, l.product.stock) }
              : l
          )
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setLines((prev) => prev.filter((l) => l.product.id !== productId));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const count = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines]);
  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + l.quantity * Number(l.product.price), 0),
    [lines]
  );

  const value = useMemo(
    () => ({ lines, count, subtotal, add, setQuantity, remove, clear }),
    [lines, count, subtotal, add, setQuantity, remove, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
