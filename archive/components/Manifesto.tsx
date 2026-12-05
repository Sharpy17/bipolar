"use client";

import { useEffect, useRef } from "react";

const TEXT =
  "Мы не возим тренды на один сезон. Мы привозим вещи, которые сидят свободно, носятся годами и выглядят так, будто ты знаешь что-то, чего не знают остальные.";

export default function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = Array.from(el.querySelectorAll<HTMLSpanElement>("span"));
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      words.forEach((w) => (w.style.opacity = "1"));
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const vh = innerHeight;
      // 0 when the block's top hits 85% of the viewport, 1 when its bottom reaches 45%
      const t = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.4)));
      const head = t * (words.length + 3);
      words.forEach((w, i) => {
        const k = Math.min(1, Math.max(0, (head - i) / 3));
        w.style.opacity = String(0.22 + k * 0.78);
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <section className="manifesto wrap" aria-label="О нас">
      <p className="manifesto__text" ref={ref}>
        {TEXT.split(" ").map((w, i) => (
          <span key={i}>{w} </span>
        ))}
      </p>
      <p className="manifesto__sub">
        Оверсайз, darkwear и альтернатива в эстетике Шанхая, Сеула и Токио.{" "}
        <em>Без логотипов, без реплик.</em>
      </p>
    </section>
  );
}
