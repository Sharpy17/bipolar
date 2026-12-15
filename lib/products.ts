import sourcing from "@/data/sourcing.json";
import { MERCH, type Merch } from "@/data/merch";

// Products come from the admin Sourcing workbench (accepted items, published by `npm run sync`)
// plus the storefront copy in data/merch.ts. Each colourway is its own product,
// so the cart, URLs and stock work per colour.

export type Category = Merch["category"];

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "outerwear", label: "Верхний слой" },
  { id: "hoodies", label: "Худи" },
  { id: "tops", label: "Футболки" },
  { id: "pants", label: "Низ" },
  { id: "accessories", label: "Аксессуары" },
];

export type Size = string;

export type Product = {
  slug: string;
  family: string; // sourcing item id; colourways of one item share it
  code: string;
  name: string;
  color?: string;
  category: Category;
  price: number; // KGS
  image: string;
  gallery: string[];
  fit: string;
  material: string;
  description: string;
  sizes: Size[];
  soldOut?: Size[];
  sizeNote: string;
  // home slider
  word: string;
  flood: string;
};

type Synced = (typeof sourcing.items)[number];

const FLOODS = ["#83361d", "#4a522c", "#34414e", "#1c4747"];
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];

function build(): Product[] {
  const out: Product[] = [];
  (sourcing.items as Synced[]).forEach((it, n) => {
    const m = MERCH[it.id];
    if (m?.hidden || !it.photos.length) return;
    const cat = (m?.category ?? it.category) as Category;
    const catLabel = CATEGORIES.find((c) => c.id === cat)?.label ?? "Новинка";
    const base = {
      family: it.id,
      code: "KL-" + it.id.replace(/^item-/, "").slice(0, 4).toUpperCase(),
      category: cat,
      price: it.retailKgs,
      fit: m?.fit ?? "",
      material: m?.material ?? (it.cottonPct ? `${it.cottonPct}% хлопок` : "Уточним после образца."),
      description: m?.description ?? "",
      sizes: [...it.sizes].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)),
      sizeNote: it.sizeChartNotes,
    };
    const photo = (id: string) => it.photos.find((p) => p.id === id)?.src;
    const name = m?.name ?? (it.titleRu || `${catLabel}, черновик`);

    if (m?.colors?.length) {
      const shots = m.colors.map((c) => photo(c.photo)).filter(Boolean) as string[];
      m.colors.forEach((c) => {
        const img = photo(c.photo) ?? it.photos[0].src;
        out.push({
          ...base,
          slug: `${m.slug}-${c.key}`,
          name,
          color: c.label,
          image: img,
          gallery: [img, ...shots.filter((s) => s !== img)],
          word: c.word,
          flood: c.flood,
        });
      });
    } else {
      out.push({
        ...base,
        slug: m?.slug ?? it.id,
        name,
        image: it.photos[0].src,
        gallery: it.photos.map((p) => p.src),
        word: catLabel.toUpperCase(),
        flood: FLOODS[n % FLOODS.length],
      });
    }
  });
  return out;
}

export const PRODUCTS: Product[] = build();

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function colorways(p: Product) {
  return PRODUCTS.filter((x) => x.family === p.family);
}

export function categoryLabel(id: Category) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
