"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import type { Product, Size } from "@/lib/products";
import { som } from "@/lib/format";

export default function ProductBuy({ p }: { p: Product }) {
  const { add } = useCart();
  const [size, setSize] = useState<Size | null>(null);
  const [added, setAdded] = useState(false);
  const [warn, setWarn] = useState(false);
  const isBottom = p.category === "bottoms";
  const cols = isBottom ? ["Талия", "Длина", "Низ"] : ["Ширина груди", "Длина", "Рукав"];

  const onAdd = () => {
    if (!size) return setWarn(true);
    add(p.slug, size);
    setAdded(true);
  };

  return (
    <div className="buy">
      <p className="mono buy__code">{p.code}</p>
      <h1>{p.name}</h1>
      <p className="buy__price">{som(p.price)}</p>

      <fieldset className="buy__sizes">
        <legend className="label">
          Размер {warn && !size && <span className="buy__warn">· выбери размер</span>}
        </legend>
        <div>
          {p.sizes.map((s) => {
            const out = p.soldOut?.includes(s);
            return (
              <button
                key={s}
                type="button"
                className={`chip chip--sq mono ${size === s ? "is-on" : ""}`}
                aria-pressed={size === s}
                disabled={out}
                title={out ? "Нет в наличии" : undefined}
                onClick={() => {
                  setSize(s);
                  setAdded(false);
                }}
              >
                {s}
              </button>
            );
          })}
        </div>
      </fieldset>
      <p className="buy__fit">{p.fit}</p>

      <div className="buy__actions">
        <button className="btn btn--solid btn--wide" onClick={onAdd}>
          {added ? "Добавлено" : "В корзину"}
        </button>
        {added && (
          <Link href="/cart" className="btn btn--ghost btn--wide">
            Оформить заказ
          </Link>
        )}
      </div>

      <div className="buy__info">
        <p>{p.description}</p>
        <dl>
          <dt className="label">Состав</dt>
          <dd>{p.material}</dd>
        </dl>
      </div>

      <div className="buy__chart">
        <p className="label">Замеры, см</p>
        <table>
          <thead>
            <tr>
              <th scope="col">Размер</th>
              {cols.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(p.measurements) as Size[]).map((s) => (
              <tr key={s} className={size === s ? "is-on" : undefined}>
                <th scope="row" className="mono">
                  {s}
                </th>
                {p.measurements[s]!.map((v, i) => (
                  <td key={i} className="mono">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="buy__note">Замеры вещи, разложенной на столе. Погрешность ±1–2 см.</p>
      </div>
    </div>
  );
}
