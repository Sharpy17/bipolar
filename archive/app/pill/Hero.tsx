"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/lib/cart";

const VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260808_112712_da9d53df-6d27-4b12-bdf6-aa9dc2622bdf.mp4";

// Soft strokes sweeping up and to the right, in a 100×100 box stretched to the hero.
const LINES: [string, number, number][] = [
  ["M-5 82.5 C28 27.6 73.4 -12.3 105 -27.9", 0.66, 0.09],
  ["M-5 58.2 C16.4 4.5 70.6 42.6 105 -5.3", 0.72, 0.07],
  ["M-5 108.3 C26.5 76.1 84.4 29.1 105 35.8", 1.46, 0.07],
  ["M-5 67.3 C21.2 64.4 64.5 0.1 105 -30.6", 1.24, 0.08],
  ["M-5 101.6 C16.2 56 77 -15 105 -35", 0.91, 0.1],
  ["M-5 93.5 C30.9 82.5 66.1 14.2 105 -16", 1.13, 0.12],
  ["M-5 117 C34.6 65.3 70.5 26 105 -17", 0.75, 0.09],
  ["M-5 58.3 C30.3 38.4 81.9 25.4 105 13.5", 1.3, 0.1],
  ["M-5 104.3 C31.8 110.4 71.9 33 105 -3.5", 0.66, 0.11],
  ["M-5 110 C31.4 69.9 69.6 76.3 105 39.4", 0.62, 0.09],
  ["M-5 69.3 C16.2 63.1 63.2 -23.3 105 -30.6", 0.99, 0.12],
  ["M-5 61.8 C26 63.7 80.5 46.4 105 -4.1", 0.88, 0.08],
  ["M-5 85.5 C34.2 36.1 64.4 37 105 30.7", 0.83, 0.09],
  ["M-5 105.1 C15.1 74.4 69.2 10.7 105 -19", 1.55, 0.11],
];

const T = 2100;
const E1 = "cubic-bezier(.5,0,.3,1)";
const E2 = "cubic-bezier(.45,0,.3,1)";
const E3 = "cubic-bezier(.4,0,.2,1)";
const OUT = "cubic-bezier(.2,.8,.2,1)";

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const { count } = useCart();

  useEffect(() => {
    const el = root.current!;
    const q = (s: string) => el.querySelector<HTMLElement>(s)!;
    const row = q(".pl-row"),
      pill = q(".pl-pill"),
      hair = q(".pl-hair"),
      bg = q(".pl-bg"),
      nav = q(".pl-nav"),
      foot = q(".pl-foot"),
      rule = q(".pl-rule"),
      ctl = q(".pl-ctl");
    const phone = matchMedia("(max-width: 720px)");
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let anims: Animation[] = [];

    const build = () => {
      anims.forEach((a) => a.cancel());
      const o = { duration: T, fill: "both" as const };
      const mob = phone.matches;
      // Phone: the pill opens vertically between "KOLO" and "KO".
      const size = mob
        ? [
            { height: "1.5px", offset: 0, easing: E1 },
            { height: "1.5px", offset: 0.14, easing: E1 },
            { height: "calc(var(--ph) * .1)", offset: 0.3, easing: E2 },
            { height: "calc(var(--ph) * .55)", offset: 0.58, easing: E3 },
            { height: "var(--ph)", offset: 1 },
          ]
        : [
            { width: "0.012em", offset: 0, easing: E1 },
            { width: "0.012em", offset: 0.14, easing: E1 },
            { width: "0.16em", offset: 0.3, easing: E2 },
            { width: "1.81em", offset: 0.58, easing: E3 },
            { width: "3.62em", offset: 1 },
          ];
      const clip = mob
        ? [{ clipPath: "inset(0 50%)" }, { clipPath: "inset(0 0%)", offset: 0.14 }, { clipPath: "inset(0 0%)" }]
        : [{ clipPath: "inset(50% 0)" }, { clipPath: "inset(0% 0)", offset: 0.14 }, { clipPath: "inset(0% 0)" }];
      const gap = mob
        ? [{ gap: "0.03em" }, { gap: "0.03em", offset: 0.14 }, { gap: "0.06em", offset: 0.58 }, { gap: "0.1em" }]
        : [{ gap: "0.026em" }, { gap: "0.026em", offset: 0.14 }, { gap: "0.05em", offset: 0.58 }, { gap: "0.085em" }];
      anims = [
        pill.animate(size, o),
        pill.animate(clip, o),
        row.animate(gap, o),
        hair.animate([{ opacity: 1 }, { opacity: 1, offset: 0.14 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], o),
        bg.animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1, offset: 0.78 }, { opacity: 1 }], o),
        nav.animate(
          [
            { transform: "translateY(-140%)" },
            { transform: "translateY(-140%)", offset: 0.5, easing: OUT },
            { transform: "none", offset: 0.86 },
            { transform: "none" },
          ],
          o,
        ),
        foot.animate(
          [
            { transform: "translateY(160%)", opacity: 0 },
            { transform: "translateY(160%)", opacity: 0, offset: 0.52, easing: OUT },
            { transform: "none", opacity: 1, offset: 0.9 },
            { transform: "none", opacity: 1 },
          ],
          o,
        ),
        rule.animate(
          [{ transform: "scaleX(0)" }, { transform: "scaleX(0)", offset: 0.4, easing: E3 }, { transform: "scaleX(1)", offset: 0.95 }, { transform: "scaleX(1)" }],
          o,
        ),
        ctl.animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], o),
      ];
      if (calm.matches) {
        anims.forEach((a) => a.finish());
        video.current?.pause();
        setPlaying(false);
      }
    };

    let alive = true;
    // hold the closed state until the word's font is in, then open
    pill.style.visibility = "hidden";
    document.fonts.ready.then(() => {
      if (!alive) return;
      pill.style.visibility = "";
      build();
    });
    const rebuild = () => {
      build();
      anims.forEach((a) => a.finish());
    };
    phone.addEventListener("change", rebuild);
    return () => {
      alive = false;
      phone.removeEventListener("change", rebuild);
      anims.forEach((a) => a.cancel());
    };
  }, []);

  const toggle = () => {
    const v = video.current!;
    if (v.paused) {
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  return (
    <section className="pl-hero" ref={root}>
      <svg className="pl-bg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        {LINES.map(([d, w, o], i) => (
          <path key={i} d={d} fill="none" stroke="#fff" strokeWidth={w} strokeOpacity={o} vectorEffect="non-scaling-stroke" />
        ))}
      </svg>

      <header className="pl-nav">
        <nav aria-label="Разделы">
          <a href="#drop">Дроп</a>
          <Link href="/catalog">Каталог</Link>
          <a href="#quality">Проверка</a>
          <a href="#delivery">Доставка</a>
        </nav>
        <nav aria-label="Соцсети и корзина" className="pl-nav__end">
          <a href="https://instagram.com" rel="noopener">
            Instagram
          </a>
          <a href="https://t.me" rel="noopener">
            Telegram
          </a>
          <Link href="/cart">Корзина ({count})</Link>
        </nav>
      </header>

      <h1 className="pl-sr">KOLOKO: darkwear и оверсайз в Бишкеке</h1>
      <div className="pl-row">
        <span className="pl-part" aria-hidden>
          KOLO
        </span>
        <div className="pl-pill">
          <video ref={video} className="pl-video" src={VIDEO} autoPlay muted loop playsInline preload="auto" aria-hidden />
          <i className="pl-hair" aria-hidden />
          <button type="button" className="pl-ctl" onClick={toggle} aria-label={playing ? "Остановить видео" : "Включить видео"}>
            {playing ? (
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M5 3.5v9M11 3.5v9" stroke="currentColor" strokeWidth="1.6" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" aria-hidden>
                <path d="M5 3.2v9.6L12.5 8z" fill="currentColor" />
              </svg>
            )}
          </button>
        </div>
        <span className="pl-part" aria-hidden>
          KO
        </span>
      </div>

      <div className="pl-foot">
        <p>
          <b className="pl-cap">Ч</b>ёрный оверсайз в духе Шанхая, Сеула и Токио. Возим партиями из Китая, каждую вещь
          проверяем руками и продаём в Бишкеке с замерами в сантиметрах.
        </p>
        <i className="pl-rule" aria-hidden />
        <a href="#drop" className="pl-btn">
          Смотреть дроп
        </a>
      </div>
    </section>
  );
}
