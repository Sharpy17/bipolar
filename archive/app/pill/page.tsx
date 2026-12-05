import Hero from "./Hero";
import Drop from "./Drop";
import { som } from "@/lib/format";

export default function PillHome() {
  return (
    <main>
      <Hero />
      <Drop />

      <section className="pl-info" id="quality" aria-labelledby="pl-q-t">
        <h2 id="pl-q-t">Как проверяем</h2>
        <div className="pl-info__cols">
          <p>
            <b>Образец.</b> Сначала одна вещь: сверяем замеры, ткань, швы и фурнитуру, стираем. Садится
            или линяет, значит в продажу не идёт.
          </p>
          <p>
            <b>Партия.</b> До оплаты просим у поставщика фото и видео выборки: размеры, цвет,
            количество.
          </p>
          <p>
            <b>Бишкек.</b> На приёмке смотрим каждую вещь. Брак уходит поставщику, а не к тебе.
          </p>
        </div>
      </section>

      <section className="pl-info" id="delivery" aria-labelledby="pl-d-t">
        <h2 id="pl-d-t">Доставка</h2>
        <div className="pl-info__cols">
          <p>
            <b>Бишкек.</b> Курьер {som(250)}, самовывоз бесплатно.
          </p>
          <p>
            <b>Регионы.</b> {som(400)}. От {som(10000)} доставка бесплатно.
          </p>
          <p>
            <b>Оплата.</b> QR, карта или наличными при получении.
          </p>
        </div>
      </section>

      <footer className="pl-end">
        <span>KOLOKO, Бишкек</span>
        <span>Видео: MotionSites. Фото-образцы: Unsplash. Цены и условия доставки пока примерные.</span>
      </footer>
    </main>
  );
}
