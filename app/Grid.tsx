import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";
import { som } from "@/lib/format";

// Each tile wears its colourway's flood colour, like the slide on top.
export default function Grid({ products }: { products: Product[] }) {
  if (!products.length) {
    return <p className="c-empty">Скоро здесь появятся вещи из первой партии.</p>;
  }
  return (
    <div className="c-grid">
      {products.map((p, i) => (
        <article key={p.slug} className="c-tile" style={{ background: p.flood }}>
          <Link href={`/product/${p.slug}`} className="c-tile__arch">
            <Image
              src={p.image}
              alt={`${p.name}${p.color ? `, ${p.color.toLowerCase()}` : ""}`}
              fill
              sizes="(max-width: 820px) 50vw, 25vw"
              priority={i < 4}
            />
          </Link>
          <div className="c-tile__meta">
            <Link href={`/product/${p.slug}`} className="c-tile__name">
              {p.name}
            </Link>
            <span>
              {p.color ? `${p.color} · ` : ""}
              {som(p.price)}
            </span>
          </div>
          <Link href={`/product/${p.slug}`} className="c-tile__add">
            Выбрать размер
          </Link>
        </article>
      ))}
    </div>
  );
}
