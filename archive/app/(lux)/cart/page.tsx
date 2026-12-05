"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { getProduct } from "@/lib/products";
import { som } from "@/lib/format";

const DELIVERY = [
  { id: "courier", label: "Курьер по Бишкеку", price: 250 },
  { id: "pickup", label: "Самовывоз", price: 0 },
  { id: "region", label: "Регионы КР", price: 400 },
] as const;

const PAYMENT = [
  { id: "qr", label: "QR: MBank / O!Деньги / Optima" },
  { id: "card", label: "Карта" },
  { id: "cod", label: "Наличными при получении" },
] as const;

const FREE_FROM = 10000;

export default function CartPage() {
  const { lines, total, setQty, clear } = useCart();
  const [delivery, setDelivery] = useState<(typeof DELIVERY)[number]["id"]>("courier");
  const [payment, setPayment] = useState<(typeof PAYMENT)[number]["id"]>("qr");
  const [done, setDone] = useState<string | null>(null);

  const d = DELIVERY.find((x) => x.id === delivery)!;
  const shipping = total >= FREE_FROM ? 0 : d.price;

  if (done) {
    return (
      <div className="page wrap cart-done">
        <h1>
          Спасибо.
          <br />
          <span className="muted">Заказ {done} у нас.</span>
        </h1>
        <p>Мы напишем в WhatsApp или Telegram, чтобы подтвердить размер и время доставки.</p>
        <Link href="/catalog" className="btn btn--solid">
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="page wrap cart-done">
        <h1>
          Пока пусто.
          <br />
          <span className="muted">Тень ждёт.</span>
        </h1>
        <Link href="/catalog" className="btn btn--solid">
          В каталог
        </Link>
      </div>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: send the order to the backend (admin panel, Part 1 step 2)
    setDone("№" + String(Date.now()).slice(-5));
    clear();
  };

  return (
    <div className="page wrap">
      <div className="page__head">
        <h1>Оформление</h1>
      </div>

      <div className="checkout">
        <ul className="lines">
          {lines.map((l) => {
            const p = getProduct(l.slug);
            if (!p) return null;
            return (
              <li key={l.slug + l.size} className="line">
                <Link href={`/product/${p.slug}`} className="line__img">
                  <Image src={p.image} alt={p.name} fill sizes="96px" style={{ objectPosition: p.position }} />
                </Link>
                <div className="line__info">
                  <Link href={`/product/${p.slug}`}>{p.name}</Link>
                  <span className="mono">
                    {p.code} · {l.size}
                  </span>
                </div>
                <div className="qty" role="group" aria-label={`Количество: ${p.name}`}>
                  <button onClick={() => setQty(l.slug, l.size, l.qty - 1)} aria-label="Меньше">
                    −
                  </button>
                  <span className="mono">{l.qty}</span>
                  <button onClick={() => setQty(l.slug, l.size, l.qty + 1)} aria-label="Больше">
                    +
                  </button>
                </div>
                <span className="line__sum">{som(p.price * l.qty)}</span>
              </li>
            );
          })}
        </ul>

        <form className="form" onSubmit={submit}>
          <label>
            <span className="label">Имя</span>
            <input name="name" required autoComplete="name" />
          </label>
          <label>
            <span className="label">Телефон / WhatsApp</span>
            <input name="phone" type="tel" required autoComplete="tel" placeholder="+996 ___ ___ ___" />
          </label>

          <fieldset>
            <legend className="label">Доставка</legend>
            {DELIVERY.map((x) => (
              <label key={x.id} className="radio">
                <input type="radio" name="delivery" checked={delivery === x.id} onChange={() => setDelivery(x.id)} />
                <span>{x.label}</span>
                <span className="mono">{x.price ? som(x.price) : "бесплатно"}</span>
              </label>
            ))}
          </fieldset>

          {delivery !== "pickup" && (
            <label>
              <span className="label">Адрес</span>
              <input name="address" required autoComplete="street-address" />
            </label>
          )}

          <fieldset>
            <legend className="label">Оплата</legend>
            {PAYMENT.map((x) => (
              <label key={x.id} className="radio">
                <input type="radio" name="payment" checked={payment === x.id} onChange={() => setPayment(x.id)} />
                <span>{x.label}</span>
              </label>
            ))}
          </fieldset>

          <dl className="totals">
            <div>
              <dt>Товары</dt>
              <dd className="mono">{som(total)}</dd>
            </div>
            <div>
              <dt>Доставка</dt>
              <dd className="mono">{shipping ? som(shipping) : "бесплатно"}</dd>
            </div>
            <div className="totals__all">
              <dt>Итого</dt>
              <dd>{som(total + shipping)}</dd>
            </div>
          </dl>
          {total < FREE_FROM && d.price > 0 && (
            <p className="form__hint">Бесплатная доставка от {som(FREE_FROM)}.</p>
          )}
          <button className="btn btn--solid btn--wide" type="submit">
            Подтвердить заказ
          </button>
        </form>
      </div>
    </div>
  );
}
