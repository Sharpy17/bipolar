"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart";

const LINKS = [
  { href: "/catalog", label: "Каталог" },
  { href: "/#drop", label: "Дроп 01" },
  { href: "/#quality", label: "Проверка" },
  { href: "/#delivery", label: "Доставка" },
];

export default function Header() {
  const path = usePathname();
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const light = path === "/";

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={`hdr ${light ? "hdr--light" : "hdr--dark"}`}>
      <Link href="/" className="hdr__mark" aria-label="KOLOKO, на главную">
        KOLOKO<sup>®</sup>
      </Link>

      <nav className="hdr__nav" aria-label="Основное меню">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={path === l.href ? "is-on" : undefined}
            aria-current={path === l.href ? "page" : undefined}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <div className="hdr__right">
        <span className="hdr__meta mono">Бишкек · KGS</span>
        <Link href="/cart" className="btn btn--solid hdr__cart">
          Корзина <span className="hdr__count">{count}</span>
        </Link>
        <button
          className="hdr__burger"
          aria-expanded={open}
          aria-controls="mnav"
          aria-label={open ? "Закрыть меню" : "Открыть меню"}
          onClick={() => setOpen((v) => !v)}
        >
          <span />
          <span />
        </button>
      </div>

      <div id="mnav" className={`mnav ${open ? "is-open" : ""}`} hidden={!open}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
        <Link href="/cart" onClick={() => setOpen(false)}>
          Корзина ({count})
        </Link>
      </div>
    </header>
  );
}
