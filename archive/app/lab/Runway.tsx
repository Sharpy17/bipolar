"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getProduct, type Product } from "@/lib/products";
import { som } from "@/lib/format";
import { useCart } from "@/lib/cart";

// Six looks stand in one line that recedes into haze. One number, p (the
// current look as a float), drives the line, the product rail and the counter.
const LOOKS: { img: string; pos: string; pieces: [string, string] }[] = [
  { img: "/img/u19.jpg", pos: "50% 30%", pieces: ["night-leather-jacket", "street-wide-pants"] },
  { img: "/img/u11.jpg", pos: "50% 55%", pieces: ["blackout-set", "shade-oversized-hoodie"] },
  { img: "/img/u10.jpg", pos: "50% 50%", pieces: ["tide-cargo-pants", "drift-coach-jacket"] },
  { img: "/img/u03.jpg", pos: "50% 30%", pieces: ["concrete-heavy-hoodie", "street-wide-pants"] },
  { img: "/img/u07.jpg", pos: "50% 45%", pieces: ["yard-work-jacket", "tide-cargo-pants"] },
  { img: "/img/u20.jpg", pos: "50% 30%", pieces: ["ember-sherpa-jacket", "void-zip-hoodie"] },
];
const N = LOOKS.length;
const RATIO = 0.66; // card width / height

// depth stops for d = -1 (leaving past the rail) … 5 (arriving out of the haze)
const KX = [1.2, 0.73, 0.47, 0.32, 0.215, 0.135, 0.075];
const KF = [1.12, 0.92, 0.8, 0.725, 0.675, 0.64, 0.615];
const KH = [1.05, 0.78, 0.52, 0.39, 0.3, 0.23, 0.17];
const KB = [0, 0, 1.5, 4, 8, 12, 17];
const KO = [1, 1, 0.92, 0.8, 0.62, 0.36, 0];
// phones: the line is narrower and the front look sits nearer the centre
const KX_M = [1.3, 0.58, 0.31, 0.19, 0.11, 0.06, 0.02];
const KH_M = [0.95, 0.66, 0.46, 0.35, 0.27, 0.21, 0.16];

const wrap = (x: number, n: number) => ((x % n) + n) % n;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export default function Runway() {
  const pinRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLElement>(null);
  const rollRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [look, setLook] = useState(0);
  const { add } = useCart();
  const [added, setAdded] = useState<string | null>(null);

  const pieces = LOOKS.flatMap((l) => l.pieces.map((s) => getProduct(s)!)) as Product[];

  useEffect(() => {
    const pin = pinRef.current!;
    const stage = stageRef.current!;
    const rail = railRef.current!;
    const roll = rollRef.current!;
    const ring = ringRef.current!;
    const people = Array.from(stage.querySelectorAll<HTMLElement>(".l-m")).map((e) => ({ e, f: "", o: "" }));
    const cards = Array.from(rail.querySelectorAll<HTMLElement>(".l-card"));
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0,
      H = 0,
      base = 0,
      cardS = 0,
      side = false,
      dirty = true,
      p = 0,
      target = 0,
      last = 0,
      raf = 0,
      shown = 0;
    let mx = 0,
      my = 0,
      cx = 0,
      cy = 0,
      down = false,
      sx = 0,
      st = 0,
      moved = 0,
      top0 = 0,
      span = 1;

    // The page scroll is the source of truth: scrolling through the pinned
    // section walks looks 0 → N-1. Drag, keys and clicks just move the scroll.
    const fromScroll = () => {
      target = clamp((scrollY - top0) / span, 0, 1) * (N - 1);
    };
    const goTo = (look: number) => {
      const l = clamp(look, 0, N - 1);
      scrollTo({ top: top0 + (l / (N - 1)) * span, behavior: "instant" });
      target = l;
    };

    const size = () => {
      W = stage.clientWidth;
      H = stage.clientHeight;
      base = H * 1.1;
      side = innerWidth <= 820;
      people.forEach((m) => {
        m.e.style.width = base * RATIO + "px";
        m.e.style.height = base + "px";
      });
      cardS = side ? 172 : rail.clientHeight / 3;
      cards.forEach((c) => (c.style.height = side ? "calc(100% - 64px)" : cardS + "px"));
      const main = stage.parentElement as HTMLElement;
      top0 = pin.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(main).top);
      span = Math.max(1, pin.offsetHeight - main.offsetHeight);
      fromScroll();
      dirty = true;
    };

    const paint = () => {
      people.forEach((m, i) => {
        let d = wrap(i - p, N);
        if (d > N - 1) d -= N;
        const k = clamp(d + 1, 0, 6),
          a = Math.floor(k),
          b = Math.min(6, a + 1),
          t = k - a;
        const mix = (A: number[]) => A[a] + (A[b] - A[a]) * t;
        const h = mix(side ? KH_M : KH) * H,
          s = h / base,
          w = h * RATIO;
        const x = mix(side ? KX_M : KX) * W - w / 2,
          y = mix(KF) * H - h;
        m.e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
        const f = mix(KB) / s,
          fs = f < 0.2 ? "none" : `blur(${f.toFixed(1)}px)`,
          o = mix(KO).toFixed(3);
        if (fs !== m.f) {
          m.f = fs;
          m.e.style.filter = fs;
        }
        if (o !== m.o) {
          m.o = o;
          m.e.style.opacity = o;
        }
        m.e.style.zIndex = String(100 - Math.round(d * 10));
        m.e.setAttribute("aria-hidden", Math.round(d) === 0 ? "false" : "true");
      });
      const all = cardS * cards.length;
      cards.forEach((c, i) => {
        let y = wrap(i * cardS - p * 2 * cardS, all);
        if (y > all - cardS) y -= all;
        c.style.transform = side ? `translate3d(${y.toFixed(1)}px,0,0)` : `translate3d(0,${y.toFixed(1)}px,0)`;
      });
      const lh = roll.firstElementChild ? (roll.firstElementChild as HTMLElement).offsetHeight : 0;
      roll.style.transform = `translate3d(0,${(-wrap(p, N) * lh).toFixed(1)}px,0)`;
      const now = wrap(Math.round(p), N);
      if (now !== shown) {
        shown = now;
        setLook(now);
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(50, now - last) || 16;
      last = now;
      const was = p;
      if (calm) p = target;
      else p += (target - p) * (1 - Math.exp(-dt * 0.0072));
      if (Math.abs(target - p) < 0.0004) p = target;
      if (p !== was || dirty) {
        dirty = false;
        paint();
      }
      cx += (mx - cx) * 0.32;
      cy += (my - cy) * 0.32;
      ring.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      raf = requestAnimationFrame(frame);
    };

    const pull = () => Math.max(150, W * 0.2);
    const enter = (e: PointerEvent) => e.pointerType === "mouse" && ring.classList.add("show");
    const leave = () => ring.classList.remove("show");
    const move = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      mx = e.clientX - r.left;
      my = e.clientY - r.top;
      if (!down) return;
      const dx = e.clientX - sx;
      moved = Math.max(moved, Math.abs(dx));
      goTo(st + dx / pull());
    };
    const press = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      down = true;
      sx = e.clientX;
      st = target;
      moved = 0;
      stage.setPointerCapture(e.pointerId);
      ring.classList.add("drag");
    };
    const release = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      ring.classList.remove("drag");
      if (moved < 6) {
        const hit = document
          .elementsFromPoint(e.clientX, e.clientY)
          .find((x) => (x as HTMLElement).classList?.contains("l-m")) as HTMLElement | undefined;
        if (hit) {
          goTo(+hit.dataset.i!);
        }
      } else goTo(Math.round(target));
    };
    const key = (e: KeyboardEvent) => {
      if (["ArrowRight", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        goTo(Math.round(target) + 1);
      }
      if (["ArrowLeft", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        goTo(Math.round(target) - 1);
      }
    };

    size();
    paint();
    raf = requestAnimationFrame(frame);
    addEventListener("resize", size);
    addEventListener("scroll", fromScroll, { passive: true });
    stage.addEventListener("pointerenter", enter);
    stage.addEventListener("pointerleave", leave);
    stage.addEventListener("pointermove", move);
    stage.addEventListener("pointerdown", press);
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", size);
      removeEventListener("scroll", fromScroll);
      stage.removeEventListener("pointerenter", enter);
      stage.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointermove", move);
      stage.removeEventListener("pointerdown", press);
      stage.removeEventListener("pointerup", release);
      stage.removeEventListener("pointercancel", release);
      stage.removeEventListener("keydown", key);
    };
  }, []);

  const current = LOOKS[look].pieces.map((s) => getProduct(s)!);

  return (
    <section className="l-pin" id="look" ref={pinRef} aria-label="Лукбук">
      {LOOKS.map((_, i) => (
        <i key={i} className="l-snap" style={{ top: `calc(${i / (N - 1)} * (100% - var(--stick)))` }} />
      ))}
      <div className="l-main">
      <div
        className="l-stage"
        ref={stageRef}
        tabIndex={0}
        role="group"
        aria-label="Шесть образов. Листай страницу, тяни или жми стрелки, чтобы сменить образ."
      >
        <div className="l-line">
          {LOOKS.map((l, i) => (
            <div key={i} className="l-m" data-i={i}>
              <Image
                src={l.img}
                alt={`Образ ${i + 1}`}
                fill
                draggable={false}
                sizes="(max-width: 820px) 70vw, 40vw"
                style={{ objectPosition: l.pos }}
                priority={i < 3}
              />
            </div>
          ))}
        </div>

        <div className="l-intro">
          <h1 className="l-wide">Дроп 01 · Зима 2026</h1>
          <p>
            Шесть образов из оверсайза и чёрного. Каждая вещь привезена из Китая и проверена руками в
            Бишкеке. Листай вниз или тяни образы в сторону.
          </p>
        </div>

        <div className="l-tag">
          <div className="l-look l-wide" aria-live="polite">
            <span>Образ</span>
            <span className="l-win">
              <span className="l-roll" ref={rollRef}>
                {[...LOOKS, LOOKS[0]].map((_, i) => (
                  <b key={i}>{String((i % N) + 1).padStart(2, "0")}</b>
                ))}
              </span>
            </span>
          </div>
          <p className="l-sr">
            Образ {look + 1}: {current.map((c) => c.name).join(" и ")}
          </p>
        </div>

        <div className="l-ring" ref={ringRef} aria-hidden />
      </div>

      <aside className="l-rail" ref={railRef} aria-label="Вещи из этого образа">
        {pieces.map((p, i) => (
          <article key={i} className={`l-card ${i % 2 ? "alt" : ""}`}>
            <Link href={`/product/${p.slug}`} className="l-card__shot" tabIndex={-1}>
              <Image src={p.image} alt="" fill sizes="(max-width: 820px) 172px, 340px" style={{ objectPosition: p.position }} />
            </Link>
            <div className="l-card__meta">
              <Link href={`/product/${p.slug}`} className="l-card__name l-wide">
                {p.name}
              </Link>
              <span className="l-card__price">{som(p.price)}</span>
              <button
                type="button"
                className={`l-add ${added === p.slug ? "is-on" : ""}`}
                aria-label={`Добавить ${p.name} в корзину`}
                onClick={() => {
                  const s = p.sizes.find((x) => !p.soldOut?.includes(x));
                  if (!s) return;
                  add(p.slug, s);
                  setAdded(p.slug);
                }}
              />
            </div>
          </article>
        ))}
      </aside>
      </div>
    </section>
  );
}
