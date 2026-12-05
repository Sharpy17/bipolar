import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/products";
import { som } from "@/lib/format";

export default function ProductCard({ p, priority }: { p: Product; priority?: boolean }) {
  const allOut = p.soldOut && p.soldOut.length === p.sizes.length;
  return (
    <Link href={`/product/${p.slug}`} className="card">
      <div className="card__media">
        <Image
          src={p.image}
          alt={p.name}
          fill
          sizes="(max-width: 760px) 50vw, (max-width: 1100px) 33vw, 25vw"
          style={{ objectPosition: p.position ?? "50% 50%" }}
          priority={priority}
        />
        <span className="card__code mono">{p.code}</span>
      </div>
      <div className="card__meta">
        <h3>{p.name}</h3>
        <span className="card__price">{allOut ? "Нет в наличии" : som(p.price)}</span>
      </div>
      <p className="card__sizes mono">
        {p.sizes.map((s) => (
          <span key={s} className={p.soldOut?.includes(s) ? "is-out" : undefined}>
            {s}
          </span>
        ))}
      </p>
    </Link>
  );
}
