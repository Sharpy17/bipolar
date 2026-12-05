"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

// Header for inner pages. The home slider draws its own over the colour.
export default function SiteHeader({ tint }: { tint?: string }) {
  const { count } = useCart();
  return (
    <header className="c-head" style={tint ? { background: tint } : undefined}>
      <Link href="/" className="c-logo" aria-label="KOLOKO, на главную">
        KOLOKO
      </Link>
      <nav className="c-head__nav" aria-label="Магазин">
        <Link href="/catalog">Каталог</Link>
        <Link href="/cart">Корзина ({count})</Link>
      </nav>
    </header>
  );
}
