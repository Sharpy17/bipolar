"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PRODUCTS, CATEGORIES, type Category, type Product } from "@/lib/products";
import { som } from "@/lib/format";
import { useCart } from "@/lib/cart";

function Card({ p }: { p: Product }) {
  const { add } = useCart();
  const [on, setOn] = useState(false);
  const size = p.sizes.find((x) => !p.soldOut?.includes(x));
  return (
    <article className="l-item">
      <Link href={`/product/${p.slug}`} className="l-item__shot">
        <Image src={p.image} alt={p.name} fill sizes="(max-width: 820px) 50vw, 25vw" style={{ objectPosition: p.position }} />
      </Link>
      <div className="l-card__meta">
        <Link href={`/product/${p.slug}`} className="l-card__name l-wide">
          {p.name}
        </Link>
        <span className="l-card__price">{som(p.price)}</span>
        <button
          type="button"
          className={`l-add ${on ? "is-on" : ""}`}
          aria-label={`Добавить ${p.name}, размер ${size}, в корзину`}
          disabled={!size}
          onClick={() => {
            if (!size) return;
            add(p.slug, size);
            setOn(true);
          }}
        />
      </div>
    </article>
  );
}

export default function LabRest() {
  const [cat, setCat] = useState<Category | "all">("all");
  const list = cat === "all" ? PRODUCTS : PRODUCTS.filter((p) => p.category === cat);

  return (
    <>
      <section className="l-sec" id="all" aria-labelledby="all-t">
        <div className="l-sec__head">
          <h2 id="all-t" className="l-wide">
            Все вещи дропа
          </h2>
          <div className="l-chips" role="group" aria-label="Категория">
            {[{ id: "all" as const, label: "Все" }, ...CATEGORIES].map((c) => (
              <button
                key={c.id}
                type="button"
                className={cat === c.id ? "is-on" : undefined}
                aria-pressed={cat === c.id}
                onClick={() => setCat(c.id)}
              >
                {c.label}
                <span>{c.id === "all" ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === c.id).length}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="l-grid">
          {list.map((p) => (
            <Card key={p.slug} p={p} />
          ))}
        </div>
      </section>

      <section className="l-sec l-qc" id="quality" aria-labelledby="qc-t">
        <h2 id="qc-t" className="l-wide">
          Три проверки до твоей полки
        </h2>
        <div className="l-qc__cols">
          <div>
            <h3>Образец</h3>
            <p>
              Сначала заказываем одну вещь. Сверяем замеры с таблицей, плотность ткани, швы и
              фурнитуру, потом стираем. Если садится или линяет, в продажу не идёт.
            </p>
          </div>
          <div>
            <h3>Партия</h3>
            <p>
              Перед отгрузкой из Китая просим фото и видео выборки: размеры, цвет, количество. Без
              этого оплату не отправляем.
            </p>
          </div>
          <div>
            <h3>Бишкек</h3>
            <p>На приёмке осматриваем всё поштучно. Брак уходит поставщику, а не к тебе.</p>
          </div>
        </div>
      </section>

      <section className="l-sec l-ship" id="delivery" aria-labelledby="ship-t">
        <h2 id="ship-t" className="l-wide">
          Доставка и оплата
        </h2>
        <dl className="l-ship__list">
          <div>
            <dt>Курьер по Бишкеку</dt>
            <dd>{som(250)}</dd>
          </div>
          <div>
            <dt>Самовывоз</dt>
            <dd>бесплатно</dd>
          </div>
          <div>
            <dt>Регионы Кыргызстана</dt>
            <dd>{som(400)}</dd>
          </div>
          <div>
            <dt>Заказ от {som(10000)}</dt>
            <dd>доставка бесплатно</dd>
          </div>
        </dl>
        <p className="l-ship__pay">Оплата по QR, картой или наличными при получении.</p>
      </section>

      <footer className="l-foot">
        <span className="l-logo l-wide">KOLOKO</span>
        <nav aria-label="Ссылки">
          <Link href="/catalog">Каталог</Link>
          <Link href="/cart">Корзина</Link>
          <a href="https://instagram.com" rel="noopener">
            Instagram
          </a>
        </nav>
        <p>Фото-образцы: Unsplash. Цены и условия доставки пока примерные.</p>
      </footer>
    </>
  );
}
