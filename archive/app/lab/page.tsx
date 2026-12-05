import Link from "next/link";
import Runway from "./Runway";
import CartCount from "./CartCount";
import LabRest from "./LabRest";

export default function LabHome() {
  return (
    <>
      <header className="l-hdr">
        <Link href="/v/lab" className="l-logo l-wide" aria-label="KOLOKO, на главную">
          KOLOKO
        </Link>
        <nav className="l-tabs l-wide" aria-label="Разделы">
          <a href="#look">Лукбук</a>
          <a href="#all">Каталог</a>
          <a href="#quality">Проверка</a>
          <a href="#delivery">Доставка</a>
        </nav>
        <CartCount />
      </header>
      <Runway />
      <LabRest />
    </>
  );
}
