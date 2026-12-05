import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import ProductBuy from "@/components/ProductBuy";
import Grid from "../../Grid";
import { PRODUCTS, getProduct, colorways } from "@/lib/products";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = getProduct((await params).slug);
  return { title: p ? `${p.name}${p.color ? `, ${p.color.toLowerCase()}` : ""} · KOLOKO` : "KOLOKO" };
}

export default async function ProductPage({ params }: Props) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const family = colorways(p);
  const more = PRODUCTS.filter((x) => x.family !== p.family).slice(0, 4);

  return (
    <>
      <SiteHeader tint={p.flood} />
      <main>
        <section className="pd" style={{ background: p.flood }}>
          <div className="pd-media">
            <div className="pd-arch">
              <Image
                src={p.image}
                alt={`${p.name}${p.color ? `, ${p.color.toLowerCase()}` : ""}`}
                fill
                priority
                sizes="(max-width: 900px) 90vw, 46vw"
              />
            </div>
          </div>
          <ProductBuy p={p} family={family} />
        </section>

        {more.length > 0 && (
          <section className="c-sec" aria-labelledby="more-t">
            <h2 id="more-t">Ещё из дропа</h2>
            <Grid products={more} />
          </section>
        )}
        <SiteFooter />
      </main>
    </>
  );
}
