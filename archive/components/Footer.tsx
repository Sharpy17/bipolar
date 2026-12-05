import Link from "next/link";

export default function Footer() {
  return (
    <footer className="ftr" id="delivery">
      <div className="ftr__grid wrap">
        <div>
          <p className="label">Доставка</p>
          <ul>
            <li>Курьер по Бишкеку</li>
            <li>Самовывоз</li>
            <li>Регионы Кыргызстана: почтой или такси-доставкой</li>
          </ul>
        </div>
        <div>
          <p className="label">Оплата</p>
          <ul>
            <li>QR: MBank, O!Деньги, Optima</li>
            <li>Карта Элкарт / Visa</li>
            <li>Наличными при получении</li>
          </ul>
        </div>
        <div>
          <p className="label">Магазин</p>
          <ul>
            <li><Link href="/catalog">Каталог</Link></li>
            <li><Link href="/#quality">Как мы проверяем</Link></li>
            <li><Link href="/cart">Корзина</Link></li>
          </ul>
        </div>
        <div>
          <p className="label">Связь</p>
          <ul>
            <li><a href="#" aria-disabled>Instagram</a></li>
            <li><a href="#" aria-disabled>Telegram</a></li>
            <li><a href="#" aria-disabled>WhatsApp</a></li>
          </ul>
        </div>
      </div>
      <div className="ftr__mark" aria-hidden>KOLOKO</div>
      <div className="ftr__base wrap mono">
        <span>© 2026 KOLOKO. Көлөкө: «тень» по-кыргызски</span>
        <span>Фото-образцы: Unsplash. Цены и условия доставки пока примерные.</span>
      </div>
    </footer>
  );
}
