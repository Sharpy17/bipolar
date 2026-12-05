"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import SiteHeader from "@/components/SiteHeader";
import { useCart } from "@/lib/cart";
import { getProduct } from "@/lib/products";
import { som } from "@/lib/format";

const DELIVERY = [
  { id: "courier", label: "Курьер по Бишкеку", price: 250 },
  { id: "pickup", label: "Самовывоз", price: 0 },
  { id: "region", label: "Регионы КР", price: 400 },
] as const;

const PAYMENT = [
  { id: "qr", label: "QR: MBank, O!Деньги, Optima" },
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

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: send the order to the backend (admin panel)
    setDone("№" + String(Date.now()).slice(-5));
    clear();
  };

  let body: React.ReactNode;
  if (done) {
    body = (
      <div className="ct-msg">
        <h1 className="c-h1">Заказ {done} у нас</h1>
        <p>Напишем в WhatsApp или Telegram, чтобы подтвердить размер и время доставки.</p>
        <Link href="/catalog" className="c-cta">
          В каталог
        </Link>
      </div>
    );
  } else if (!lines.length) {
    body = (
      <div className="ct-msg">
        <h1 className="c-h1">Корзина пуста</h1>
        <p>Выбери вещь и размер в каталоге.</p>
        <Link href="/catalog" className="c-cta">
          В каталог
        </Link>
      </div>
    );
  } else {
    body = (
      <>
        <h1 className="c-h1">Оформление</h1>
        <div className="ct">
          <ul className="ct-lines">
            {lines.map((l) => {
              const p = getProduct(l.slug);
              if (!p) return null;
              return (
                <li key={l.slug + l.size} className="ct-line">
                  <Link href={`/product/${p.slug}`} className="ct-line__img" style={{ background: p.flood }}>
                    <Image src={p.image} alt={p.name} fill sizes="96px" />
                  </Link>
                  <div className="ct-line__info">
                    <Link href={`/product/${p.slug}`}>{p.name}</Link>
                    <span>
                      {p.color ? `${p.color}, ` : ""}размер {l.size}
                    </span>
                  </div>
                  <div className="ct-qty" role="group" aria-label={`Количество: ${p.name}, ${l.size}`}>
                    <button type="button" onClick={() => setQty(l.slug, l.size, l.qty - 1)} aria-label="Меньше">
                      −
                    </button>
                    <span>{l.qty}</span>
                    <button type="button" onClick={() => setQty(l.slug, l.size, l.qty + 1)} aria-label="Больше">
                      +
                    </button>
                  </div>
                  <span className="ct-line__sum">{som(p.price * l.qty)}</span>
                </li>
              );
            })}
          </ul>

          <form className="ct-form" onSubmit={submit}>
            <label>
              <span>Имя</span>
              <input name="name" required autoComplete="name" />
            </label>
            <label>
              <span>Телефон или WhatsApp</span>
              <input name="phone" type="tel" required autoComplete="tel" placeholder="+996 ___ ___ ___" />
            </label>

            <fieldset>
              <legend>Доставка</legend>
              {DELIVERY.map((x) => (
                <label key={x.id} className="ct-radio">
                  <input type="radio" name="delivery" checked={delivery === x.id} onChange={() => setDelivery(x.id)} />
                  <span>{x.label}</span>
                  <span>{x.price ? som(x.price) : "бесплатно"}</span>
                </label>
              ))}
            </fieldset>

            {delivery !== "pickup" && (
              <label>
                <span>Адрес</span>
                <input name="address" required autoComplete="street-address" />
              </label>
            )}

            <fieldset>
              <legend>Оплата</legend>
              {PAYMENT.map((x) => (
                <label key={x.id} className="ct-radio">
                  <input type="radio" name="payment" checked={payment === x.id} onChange={() => setPayment(x.id)} />
                  <span>{x.label}</span>
                </label>
              ))}
            </fieldset>

            <dl className="ct-totals">
              <div>
                <dt>Товары</dt>
                <dd>{som(total)}</dd>
              </div>
              <div>
                <dt>Доставка</dt>
                <dd>{shipping ? som(shipping) : "бесплатно"}</dd>
              </div>
              <div className="ct-totals__all">
                <dt>Итого</dt>
                <dd>{som(total + shipping)}</dd>
              </div>
            </dl>
            {total < FREE_FROM && d.price > 0 && <p className="ct-hint">Бесплатная доставка от {som(FREE_FROM)}.</p>}
            <button className="c-cta" type="submit">
              Подтвердить заказ
            </button>
          </form>
        </div>
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="c-sec c-sec--first">{body}</main>
    </>
  );
}
