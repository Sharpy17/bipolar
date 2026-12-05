"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { PRODUCTS } from "@/lib/products";
import { som } from "@/lib/format";
import { useCart } from "@/lib/cart";

// Every product (each colourway) gets a slide that floods the screen with its
// colour. Drawn on a 1440×900 design frame scaled by --u; the round close-ups
// are background crops of the same studio photo.
const SLIDES = PRODUCTS;

// where the close-ups look, in % of the square studio shot: collar, chest
// pocket, shoulder flap, placket, cuff
const DETAIL = ["50% 14%", "66% 36%", "30% 28%", "48% 52%", "24% 84%"];

// x, y, w in design px; r = base rotation; z = zoom of the crop
const PIECES = [
  { x: 372, y: 160, w: 116, r: -6, z: 360 },
  { x: 958, y: 214, w: 138, r: 8, z: 340 },
  { x: 286, y: 452, w: 150, r: 4, z: 300 },
  { x: 1222, y: 430, w: 132, r: -10, z: 360 },
  { x: 962, y: 574, w: 120, r: 12, z: 380 },
];
const CORNERS = [
  { x: -24, y: 584, w: 260 },
  { x: 1290, y: 150, w: 190 },
];
const FACTOR = { word: 0.4, shadow: 0.3, item: 0.15, bits: 0.55, corner: 0.75 };

const COV_T = [0, 0.031, 0.134, 0.206, 0.278, 0.34, 0.412, 0.485, 0.546, 0.583, 0.62, 0.69, 0.79, 0.85, 0.93, 1];
const COV_C = [0, 0.006, 0.012, 0.023, 0.047, 0.07, 0.105, 0.158, 0.246, 0.55, 0.825, 0.9, 0.94, 0.956, 0.975, 1];
const cover = (t: number) => {
  if (t >= 1) return 1;
  let i = 0;
  while (COV_T[i + 1] < t) i++;
  const k = (t - COV_T[i]) / (COV_T[i + 1] - COV_T[i]);
  return COV_C[i] + (COV_C[i + 1] - COV_C[i]) * (3 * k * k - 2 * k * k * k);
};
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 28 28" aria-hidden>
    <path
      d={back ? "M24 14H4M12 6l-8 8 8 8" : "M4 14h20M16 6l8 8-8 8"}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export default function Slider() {
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const [cur, setCur] = useState(0);
  const [paused, setPaused] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const { add, count } = useCart();

  // mutable state the animation loop reads
  const st = useRef({ cur: 0, busy: false, lastAct: 0, fw: 1440, calm: false });

  const layout = useCallback(() => {
    const root = stage.current!;
    const W = innerWidth,
      H = innerHeight;
    const phone = W <= 820 || H > W;
    const u = phone ? Math.min(W / 640, (H - 260) / 620) : Math.min(W / 1440, (H - 120) / 900);
    root.style.setProperty("--u", u + "px");
    root.style.setProperty("--fy", phone ? "-24px" : "-52px");
    st.current.fw = 1440 * u;
    // the word fills the visible width and stays on one cap line
    const visible = (phone ? Math.min(1440, W / u) * 0.92 : 1330) as number;
    const words = root.querySelectorAll<HTMLElement>(".c-word");
    const ctx = document.createElement("canvas").getContext("2d")!;
    words.forEach((w) => {
      ctx.font = `400 100px ${getComputedStyle(w).fontFamily}`;
      const m = ctx.measureText(w.textContent || "");
      const ink = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const F = Math.min(phone ? 330 : 360, (visible / ink) * 100);
      w.style.fontSize = `calc(${F.toFixed(1)} * var(--u))`;
      w.style.top = `calc(${((phone ? 112 : 400) - F * 0.5).toFixed(1)} * var(--u))`;
    });
  }, []);

  const moveBar = useCallback((i: number) => {
    const b = tabs.current?.children[i] as HTMLElement | undefined;
    if (!b || !bar.current) return;
    bar.current.style.width = b.offsetWidth + "px";
    bar.current.style.transform = `translateX(${b.offsetLeft}px)`;
  }, []);

  const go = useCallback(
    (to: number, dir: number) => {
      const s = st.current;
      const from = s.cur;
      if (s.busy || to === from) return;
      const slides = stage.current!.querySelectorAll<HTMLElement>(".c-slide");
      const A = slides[from],
        B = slides[to];
      setCur(to);
      moveBar(to);
      s.cur = to;
      const done = () => {
        A.classList.remove("is-on");
        A.style.clipPath = "";
        A.style.zIndex = "";
        B.style.zIndex = "";
        B.classList.add("is-on");
        stage.current!.querySelectorAll<HTMLElement>("[data-f]").forEach((l) => (l.style.transform = ""));
        s.busy = false;
      };
      if (s.calm) return done();
      s.busy = true;
      B.classList.add("is-on");
      B.style.zIndex = "1";
      A.style.zIndex = "2";
      const la = Array.from(A.querySelectorAll<HTMLElement>("[data-f]"));
      const lb = Array.from(B.querySelectorAll<HTMLElement>("[data-f]"));
      const t0 = performance.now();
      const step = (now: number) => {
        const t = (now - t0) / 970;
        const c = cover(t);
        A.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
        la.forEach((l) => (l.style.transform = `translate3d(${(-dir * c * 0.14 * s.fw).toFixed(1)}px,0,0)`));
        const q = clamp((t - 0.5) / 0.42, 0, 1);
        const k = 1 - (1 - q) * (1 - q);
        lb.forEach((l) => {
          const f = +l.dataset.f!;
          l.style.transform = `translate3d(${(dir * (1 - k) * f * s.fw).toFixed(1)}px,0,0)`;
        });
        if (t >= 1 && k >= 1) done();
        else requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    [moveBar],
  );

  const act = () => (st.current.lastAct = Date.now());
  const next = () => go((st.current.cur + 1) % SLIDES.length, 1);
  const prev = () => go((st.current.cur + SLIDES.length - 1) % SLIDES.length, -1);

  useEffect(() => {
    const s = st.current;
    s.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    layout();
    moveBar(0);
    const root = stage.current!;
    let alive = true;
    document.fonts.ready.then(() => {
      if (!alive) return;
      layout();
      moveBar(st.current.cur);
      root.classList.add("is-in");
      if (s.calm) return;
      const first = root.querySelectorAll<HTMLElement>(".c-slide")[0];
      first.querySelectorAll<HTMLElement>("[data-f]").forEach((l) =>
        l.animate([{ transform: `translateX(${+l.dataset.f! * s.fw}px)` }, { transform: "none" }], {
          duration: 900,
          easing: "cubic-bezier(.22,.8,.3,1)",
        }),
      );
    });
    const resize = () => {
      layout();
      moveBar(st.current.cur);
    };
    addEventListener("resize", resize);

    let sx = 0,
      sy = 0,
      down = false;
    const pd = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      down = true;
      sx = e.clientX;
      sy = e.clientY;
    };
    const pu = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      const dx = e.clientX - sx,
        dy = e.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
        act();
        if (dx < 0) next();
        else prev();
      }
    };
    const key = (e: KeyboardEvent) => {
      if (scrollY > innerHeight * 0.5 || (e.target as HTMLElement).closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") (act(), next());
      if (e.key === "ArrowLeft") (act(), prev());
    };
    root.addEventListener("pointerdown", pd);
    addEventListener("pointerup", pu);
    addEventListener("keydown", key);
    return () => {
      alive = false;
      removeEventListener("resize", resize);
      root.removeEventListener("pointerdown", pd);
      removeEventListener("pointerup", pu);
      removeEventListener("keydown", key);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // autoplay: every 5 s unless paused, off-screen, hidden or recently touched
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      if (document.hidden || scrollY > innerHeight * 0.5 || Date.now() - st.current.lastAct < 6000) return;
      next();
    }, 5000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  const p = SLIDES[cur];
  const many = SLIDES.length > 1;

  return (
    <section
      className={`c-hero ${paused ? "is-paused" : ""}`}
      ref={stage}
      style={{ background: SLIDES[cur]?.flood }}
      aria-roledescription="карусель"
      aria-label="Вещи дропа"
    >
      {SLIDES.map((sl, i) => {
        const item = sl;
        return (
          <div
            key={sl.slug}
            className={`c-slide ${i === 0 ? "is-on" : ""}`}
            style={{ background: sl.flood }}
            aria-hidden={i !== cur}
          >
            <div className="c-frame">
              <div className="c-layer" data-f={FACTOR.word}>
                <span className="c-word">{sl.word}</span>
              </div>
              <div className="c-layer" data-f={FACTOR.shadow}>
                <i className="c-shadow" style={{ left: "calc(560 * var(--u))", top: "calc(716 * var(--u))", width: "calc(320 * var(--u))" }} />
                <i className="c-shadow" style={{ left: "calc(290 * var(--u))", top: "calc(642 * var(--u))", width: "calc(150 * var(--u))" }} />
                <i className="c-shadow" style={{ left: "calc(1220 * var(--u))", top: "calc(616 * var(--u))", width: "calc(140 * var(--u))" }} />
              </div>
              <div className="c-layer" data-f={FACTOR.item}>
                <div
                  className="c-arch"
                  style={{ backgroundImage: `url(${item.image})` }}
                  role="img"
                  aria-label={`${item.name}${item.color ? `, ${item.color.toLowerCase()}` : ""}`}
                />
              </div>
              <div className="c-layer" data-f={FACTOR.bits}>
                {PIECES.map((pc, j) => (
                  <div
                    key={j}
                    className="c-bit"
                    style={{
                      left: `calc(${pc.x} * var(--u))`,
                      top: `calc(${pc.y} * var(--u))`,
                      width: `calc(${pc.w} * var(--u))`,
                    }}
                  >
                    <i
                      style={
                        {
                          backgroundImage: `url(${item.image})`,
                          backgroundSize: `${pc.z}%`,
                          backgroundPosition: DETAIL[j],
                          "--r": `${pc.r}deg`,
                          animationDuration: `${3.2 + ((j * 7 + i * 3) % 10) * 0.18}s`,
                          animationDelay: `-${((j * 5 + i * 2) % 9) * 0.45}s`,
                        } as React.CSSProperties
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="c-layer" data-f={FACTOR.corner}>
                {CORNERS.map((pc, j) => (
                  <div
                    key={j}
                    className="c-bit c-bit--blur"
                    style={{ left: `calc(${pc.x} * var(--u))`, top: `calc(${pc.y} * var(--u))`, width: `calc(${pc.w} * var(--u))` }}
                  >
                    <i
                      style={
                        {
                          backgroundImage: `url(${item.image})`,
                          backgroundSize: "300%",
                          backgroundPosition: DETAIL[j + 2],
                          "--r": "0deg",
                          animationDuration: `${4 + j * 0.7}s`,
                        } as React.CSSProperties
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      <header className="c-ui c-top">
        <Link href="/v/color" className="c-logo" aria-label="KOLOKO, на главную">
          KOLOKO
        </Link>
        <div className="c-tabs" ref={tabs} role="group" aria-label="Выбрать вещь" hidden={!many}>
          {SLIDES.map((sl, i) => (
            <button
              key={sl.slug}
              type="button"
              aria-current={i === cur}
              onClick={() => {
                act();
                go(i, i > st.current.cur ? 1 : -1);
              }}
            >
              {sl.color ?? sl.name}
            </button>
          ))}
          <span className="c-bar" ref={bar} aria-hidden />
        </div>
        <nav className="c-acc" aria-label="Магазин">
          <Link href="/catalog">Каталог</Link>
          <Link href="/cart">Корзина ({count})</Link>
        </nav>
      </header>

      <div className="c-ui c-bottom">
        <div>
          {many && (
            <button type="button" className="c-arrow" aria-label="Предыдущая вещь" onClick={() => (act(), prev())}>
              <Arrow back />
            </button>
          )}
        </div>
        <div className="c-buy" aria-live="polite">
          <p>
            <Link href={`/product/${p.slug}`}>
              {p.name}
              {p.color ? `, ${p.color.toLowerCase()}` : ""}
            </Link>
            <span>{som(p.price)}</span>
          </p>
          <div className="c-sizes" role="group" aria-label="Добавить в корзину, выбери размер">
            {p.sizes.map((z) => {
              const out = p.soldOut?.includes(z);
              const on = added === `${p.slug}:${z}`;
              return (
                <button
                  key={z}
                  type="button"
                  className={on ? "is-on" : undefined}
                  disabled={out}
                  aria-label={`${z}${on ? ", добавлено" : ""}`}
                  onClick={() => {
                    act();
                    add(p.slug, z);
                    setAdded(`${p.slug}:${z}`);
                  }}
                >
                  {z}
                </button>
              );
            })}
          </div>
          <p className="c-sizes__hint">{added?.startsWith(p.slug + ":") ? "Добавлено в корзину" : "Выбери размер"}</p>
        </div>
        <div className="c-right">
          <button
            type="button"
            className="c-arrow c-pause"
            aria-label={paused ? "Включить движение" : "Остановить движение"}
            aria-pressed={paused}
            onClick={() => setPaused((v) => !v)}
          >
            <svg viewBox="0 0 28 28" aria-hidden>
              {paused ? (
                <path d="M10 7.5v13l11-6.5z" fill="currentColor" />
              ) : (
                <path d="M11 8v12M17 8v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
          {many && (
            <button type="button" className="c-arrow" aria-label="Следующая вещь" onClick={() => (act(), next())}>
              <Arrow />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
