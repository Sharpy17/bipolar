"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import type { Product, Size } from "@/lib/products";
import { som } from "@/lib/format";

export default function ProductBuy({ p, family }: { p: Product; family: Product[] }) {
  const { add } = useCart();
  const [size, setSize] = useState<Size | null>(null);
  const [added, setAdded] = useState(false);
  const [warn, setWarn] = useState(false);

  const onAdd = () => {
    if (!size) return setWarn(true);
    add(p.slug, size);
    setAdded(true);
  };

  return (
    <div className="pd-buy">
      <h1 className="pd-name">{p.name}</h1>
      <p className="pd-price">{som(p.price)}</p>

      {family.length > 1 && (
        <div className="pd-block">
          <p className="pd-label">
            Цвет: <b>{p.color}</b>
          </p>
          <div className="pd-swatches">
            {family.map((c) => (
              <Link
                key={c.slug}
                href={`/product/${c.slug}`}
                className={c.slug === p.slug ? "is-on" : undefined}
                aria-current={c.slug === p.slug ? "page" : undefined}
                aria-label={c.color}
                scroll={false}
              >
                <Image src={c.image} alt="" width={64} height={64} />
              </Link>
            ))}
          </div>
        </div>
      )}

      <fieldset className="pd-block">
        <legend className="pd-label">
          Размер{warn && !size ? <span className="pd-warn"> · выбери размер</span> : null}
        </legend>
        <div className="pd-sizes">
          {p.sizes.map((s) => {
            const out = p.soldOut?.includes(s);
            return (
              <button
                key={s}
                type="button"
                className={size === s ? "is-on" : undefined}
                aria-pressed={size === s}
                disabled={out}
                onClick={() => {
                  setSize(s);
                  setAdded(false);
                  setWarn(false);
                }}
              >
                {s}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="pd-actions">
        <button type="button" className="c-cta" onClick={onAdd}>
          {added ? "Добавлено" : "В корзину"}
        </button>
        {added && (
          <Link href="/cart" className="pd-go">
            Оформить заказ
          </Link>
        )}
      </div>

      <dl className="pd-facts">
        {p.description && (
          <div>
            <dt>О вещи</dt>
            <dd>{p.description}</dd>
          </div>
        )}
        {p.fit && (
          <div>
            <dt>Посадка</dt>
            <dd>{p.fit}</dd>
          </div>
        )}
        <div>
          <dt>Состав</dt>
          <dd>{p.material}</dd>
        </div>
        <div>
          <dt>Замеры</dt>
          <dd>
            {p.sizeNote ||
              "Снимем с образца и выложим в сантиметрах. Азиатская сетка маломерит: если сомневаешься, напиши нам, подскажем."}
          </dd>
        </div>
      </dl>
    </div>
  );
}
