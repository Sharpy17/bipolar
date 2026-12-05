import Image from "next/image";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import Manifesto from "@/components/Manifesto";
import { PRODUCTS, CATEGORIES } from "@/lib/products";
import { som } from "@/lib/format";

const Arrow = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
    <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

const TILES = [
  { id: "hoodies", img: "/img/u03.jpg", pos: "50% 25%" },
  { id: "outerwear", img: "/img/u19.jpg", pos: "50% 30%" },
  { id: "bottoms", img: "/img/u10.jpg", pos: "50% 60%" },
] as const;

export default function Home() {
  const featured = PRODUCTS[0];
  const drop = PRODUCTS.slice(0, 8);

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__word" aria-hidden>
          KOLOKO
        </div>
        <div className="hero__photo">
          <Image
            src="/img/hero.webp"
            alt="Модель в чёрной оверсайз-куртке, вид со спины"
            fill
            priority
            sizes="(max-width: 760px) 100vw, 56vw"
          />
        </div>

        <div className="hero__copy">
          <h1 id="hero-title">
            <span>Носи</span>
            <span>тень.</span>
          </h1>
          <p className="hero__sub">
            Оверсайз и darkwear в эстетике Шанхая, Сеула и Токио. Каждую вещь мы проверяем руками,
            прежде чем она попадёт в Бишкек.
          </p>
          <div className="hero__ctas">
            <Link href="#drop" className="btn btn--solid">
              Смотреть дроп
              <span className="btn__disc">
                <Arrow />
              </span>
            </Link>
            <Link href="/catalog" className="btn btn--ghost">
              Весь каталог
            </Link>
          </div>
        </div>

        <p className="hero__tags">
          Дроп 01
          <br />
          Зима 2026
        </p>

        <Link href={`/product/${featured.slug}`} className="hero__new">
          <span className="hero__new-img">
            <Image src={featured.image} alt="" fill sizes="96px" style={{ objectPosition: "50% 30%" }} />
          </span>
          <span>
            <span className="hero__new-label">Новое</span>
            <span className="hero__new-name">{featured.name}</span>
            <span className="hero__new-price">{som(featured.price)}</span>
          </span>
        </Link>
      </section>


      <Manifesto />

      {/* ───────── Drop ───────── */}
      <section className="section wrap" id="drop" aria-labelledby="drop-title">
        <div className="section__head">
          <h2 id="drop-title">
            Восемь вещей
            <br />
            <span className="muted">на эту зиму.</span>
          </h2>
          <Link href="/catalog" className="link-arrow">
            Весь каталог · {PRODUCTS.length}
          </Link>
        </div>
        <div className="grid">
          {drop.map((p, i) => (
            <ProductCard key={p.slug} p={p} priority={i < 4} />
          ))}
        </div>
      </section>

      {/* ───────── Categories ───────── */}
      <section className="tiles" aria-label="Категории">
        {TILES.map((t) => {
          const label = CATEGORIES.find((c) => c.id === t.id)!.label;
          const n = PRODUCTS.filter((p) => p.category === t.id).length;
          return (
            <Link key={t.id} href={`/catalog?c=${t.id}`} className="tile">
              <Image src={t.img} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" style={{ objectPosition: t.pos }} />
              <span className="tile__label">
                {label}
                <sup>{n}</sup>
              </span>
            </Link>
          );
        })}
      </section>

      {/* ───────── Quality ───────── */}
      <section className="quality wrap" id="quality" aria-labelledby="q-title">
        <div className="quality__lead">
          <h2 id="q-title">
            Три проверки
            <br />
            <span className="muted">до твоей полки.</span>
          </h2>
          <div className="quality__img">
            <Image src="/img/cap.webp" alt="Портрет в чёрной кепке" fill sizes="(max-width: 760px) 100vw, 30vw" />
          </div>
        </div>
        <ol className="quality__steps">
          <li>
            <span className="mono">01 / Образец</span>
            <h3>Сначала одна вещь, потом партия</h3>
            <p>
              Заказываем образец и сверяем замеры с таблицей, плотность ткани, швы и фурнитуру.
              Стираем: если садится или линяет, в продажу не идёт.
            </p>
          </li>
          <li>
            <span className="mono">02 / Партия</span>
            <h3>Фото и видео до отправки</h3>
            <p>
              Перед отгрузкой из Китая проверяем выборку из партии: размеры, цвет, количество. Без
              этого оплату не отправляем.
            </p>
          </li>
          <li>
            <span className="mono">03 / Бишкек</span>
            <h3>Каждая вещь через руки</h3>
            <p>
              На приёмке осматриваем всё поштучно. Брак уходит поставщику, а не к тебе.
            </p>
          </li>
        </ol>
      </section>

      {/* ───────── Sizing ───────── */}
      <section className="sizing wrap" aria-labelledby="sz-title">
        <h2 id="sz-title">
          Азиатская сетка маломерит.{" "}
          <span className="muted">Поэтому у каждой вещи есть замеры в сантиметрах, а не только буква.</span>
        </h2>
      </section>
    </>
  );
}
