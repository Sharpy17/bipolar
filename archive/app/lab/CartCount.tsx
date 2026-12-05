"use client";

import Link from "next/link";
import { useCart } from "@/lib/cart";

export default function CartCount() {
  const { count } = useCart();
  return (
    <Link href="/cart" className="l-cart l-wide">
      Корзина ({count})
    </Link>
  );
}
