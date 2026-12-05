"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PRODUCTS, type Product } from "@/lib/products";
import { som } from "@/lib/format";
import { useCart } from "@/lib/cart";

function Item({ p, i }: { p: Product; i: number }) {
  const { add } = useCart();
  const [on, setOn] = useState(false);
  const size = p.sizes.find((x) => !p.soldOut?.includes(x));
  return (
    <article className="pl-item">
      <Link href={`/product/${p.slug}`} className="pl-item__shot">
        <Image
          src={p.image}
          alt={p.name}
          fill
          sizes="(max-width: 720px) 50vw, 25vw"
          style={{ objectPosition: p.position }}
          priority={i < 4}
        />
      </Link>
      <Link href={`/product/${p.slug}`} className="pl-item__name">
        {p.name}
      </Link>
      <div className="pl-item__row">
        <span className="pl-item__price">{som(p.price)}</span>
        <button
          type="button"
          className={`pl-add ${on ? "is-on" : ""}`}
          disabled={!size}
          aria-label={`Добавить ${p.name}, размер ${size}, в корзину`}
          onClick={() => {
            if (!size) return;
            add(p.slug, size);
            setOn(true);
          }}
        >
          {on ? "В корзине" : "В корзину"}
        </button>
      </div>
    </article>
  );
}

export default function Drop() {
  return (
    <section className="pl-drop" id="drop" aria-labelledby="pl-drop-t">
      <div className="pl-head">
        <h2 id="pl-drop-t">Дроп 01, зима</h2>
        <p>Двенадцать вещей. Размеры азиатские, поэтому у каждой есть замеры в сантиметрах.</p>
      </div>
      <div className="pl-grid">
        {PRODUCTS.map((p, i) => (
          <Item key={p.slug} p={p} i={i} />
        ))}
      </div>
    </section>
  );
}
