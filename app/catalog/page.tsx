import type { Metadata } from "next";
import Grid from "../Grid";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { PRODUCTS } from "@/lib/products";

export const metadata: Metadata = { title: "Каталог · KOLOKO" };

export default function CatalogPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="c-sec c-sec--first" aria-labelledby="cat-t">
          <h1 id="cat-t" className="c-h1">
            Каталог
          </h1>
          <Grid products={PRODUCTS} />
        </section>
        <SiteFooter />
      </main>
    </>
  );
}
