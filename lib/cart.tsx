"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getProduct, type Size } from "./products";

export type CartLine = { slug: string; size: Size; qty: number };

type CartCtx = {
  lines: CartLine[];
  count: number;
  total: number;
  add: (slug: string, size: Size) => void;
  setQty: (slug: string, size: Size, qty: number) => void;
  clear: () => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = "koloko-cart-v2";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      // drop lines for items that are no longer in the shop
      if (raw) setLines((JSON.parse(raw) as CartLine[]).filter((l) => getProduct(l.slug)));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(lines));
  }, [lines, ready]);

  const value = useMemo<CartCtx>(() => {
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const total = lines.reduce((s, l) => s + (getProduct(l.slug)?.price ?? 0) * l.qty, 0);
    return {
      lines,
      count,
      total,
      add: (slug, size) =>
        setLines((prev) => {
          const hit = prev.find((l) => l.slug === slug && l.size === size);
          if (hit) return prev.map((l) => (l === hit ? { ...l, qty: l.qty + 1 } : l));
          return [...prev, { slug, size, qty: 1 }];
        }),
      setQty: (slug, size, qty) =>
        setLines((prev) =>
          qty <= 0
            ? prev.filter((l) => !(l.slug === slug && l.size === size))
            : prev.map((l) => (l.slug === slug && l.size === size ? { ...l, qty } : l)),
        ),
      clear: () => setLines([]),
    };
  }, [lines]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
