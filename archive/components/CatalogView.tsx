"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import ProductCard from "./ProductCard";
import { CATEGORIES, PRODUCTS, type Category, type Size } from "@/lib/products";

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];
const SORTS = [
  { id: "new", label: "Новые" },
  { id: "asc", label: "Дешевле" },
  { id: "desc", label: "Дороже" },
] as const;

export default function CatalogView() {
  const params = useSearchParams();
  const router = useRouter();
  const c = params.get("c") as Category | null;
  const s = params.get("s") as Size | null;
  const sort = params.get("sort") ?? "new";

  const set = (key: string, value: string | null) => {
    const q = new URLSearchParams(params.toString());
    if (value === null || q.get(key) === value) q.delete(key);
    else q.set(key, value);
    router.replace(`/catalog${q.size ? `?${q}` : ""}`, { scroll: false });
  };

  const list = useMemo(() => {
    let out = PRODUCTS.filter(
      (p) => (!c || p.category === c) && (!s || (p.sizes.includes(s) && !p.soldOut?.includes(s))),
    );
    if (sort === "asc") out = [...out].sort((a, b) => a.price - b.price);
    if (sort === "desc") out = [...out].sort((a, b) => b.price - a.price);
    return out;
  }, [c, s, sort]);

  return (
    <>
      <div className="filters" role="group" aria-label="Фильтры">
        <div className="filters__row">
          <button className={`chip ${!c ? "is-on" : ""}`} onClick={() => set("c", null)}>
            Всё <sup className="mono">{PRODUCTS.length}</sup>
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              className={`chip ${c === cat.id ? "is-on" : ""}`}
              aria-pressed={c === cat.id}
              onClick={() => set("c", cat.id)}
            >
              {cat.label}{" "}
              <sup className="mono">{PRODUCTS.filter((p) => p.category === cat.id).length}</sup>
            </button>
          ))}
        </div>
        <div className="filters__row filters__row--end">
          <span className="label">Размер</span>
          {SIZES.map((sz) => (
            <button
              key={sz}
              className={`chip chip--sq mono ${s === sz ? "is-on" : ""}`}
              aria-pressed={s === sz}
              onClick={() => set("s", sz)}
            >
              {sz}
            </button>
          ))}
          <span className="label filters__sep">Порядок</span>
          {SORTS.map((o) => (
            <button
              key={o.id}
              className={`chip ${sort === o.id ? "is-on" : ""}`}
              aria-pressed={sort === o.id}
              onClick={() => set("sort", o.id === "new" ? null : o.id)}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      {list.length ? (
        <div className="grid">
          {list.map((p, i) => (
            <ProductCard key={p.slug} p={p} priority={i < 4} />
          ))}
        </div>
      ) : (
        <div className="empty">
          <p>Под эти фильтры сейчас ничего нет.</p>
          <button className="btn btn--ghost" onClick={() => router.replace("/catalog", { scroll: false })}>
            Сбросить фильтры
          </button>
        </div>
      )}
    </>
  );
}
