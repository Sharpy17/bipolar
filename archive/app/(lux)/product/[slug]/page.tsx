import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductBuy from "@/components/ProductBuy";
import ProductCard from "@/components/ProductCard";
import { PRODUCTS, getProduct, categoryLabel } from "@/lib/products";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return { title: p ? `${p.name} · KOLOKO` : "KOLOKO" };
}

export default async function ProductPage({ params }: Props) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const more = PRODUCTS.filter((x) => x.category === p.category && x.slug !== p.slug).slice(0, 4);

  return (
    <div className="page wrap">
      <nav className="crumbs mono" aria-label="Навигация">
        <Link href="/catalog">Каталог</Link>
        <span aria-hidden>/</span>
        <Link href={`/catalog?c=${p.category}`}>{categoryLabel(p.category)}</Link>
      </nav>

      <div className="pdp">
        <div className="pdp__media">
          <Image
            src={p.image}
            alt={p.name}
            fill
            priority
            sizes="(max-width: 900px) 100vw, 55vw"
            style={{ objectPosition: p.position ?? "50% 50%" }}
          />
        </div>
        <ProductBuy p={p} />
      </div>

      {more.length > 0 && (
        <section className="section" aria-labelledby="more-title">
          <div className="section__head">
            <h2 id="more-title">С этим носят</h2>
          </div>
          <div className="grid">
            {more.map((x) => (
              <ProductCard key={x.slug} p={x} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
