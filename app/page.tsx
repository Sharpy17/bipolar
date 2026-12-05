import Slider from "./Slider";
import Grid from "./Grid";
import SiteFooter from "@/components/SiteFooter";
import { PRODUCTS } from "@/lib/products";

export default function Home() {
  return (
    <main>
      <h1 className="c-sr">KOLOKO: оверсайз и darkwear в Бишкеке</h1>
      {PRODUCTS.length > 0 && <Slider />}

      <section className="c-sec" id="drop" aria-labelledby="c-drop-t">
        <h2 id="c-drop-t">Весь дроп</h2>
        <Grid products={PRODUCTS} />
      </section>

      <SiteFooter />
    </main>
  );
}
