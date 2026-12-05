// Storefront copy for items synced from koloko-sourcing (data/sourcing.json).
//
// The sourcing app knows what we buy; this file says how we sell it: the
// Russian name, the text, and one entry per colourway with the photo that shows
// it. Keys are sourcing item ids. An accepted item with no entry here still
// appears in the shop with a draft name, so nothing gets lost; add an entry to
// give it proper copy.

export type Colorway = {
  key: string; // used in the URL: /product/<slug>-<key>
  label: string; // "Чёрный"
  word: string; // giant word behind the product on the home slider
  photo: string; // sourcing photo id
  flood: string; // slider background; pick one that contrasts with the garment
};

export type Merch = {
  slug: string;
  name: string;
  category: "hoodies" | "tops" | "pants" | "outerwear" | "accessories";
  fit: string;
  material: string;
  description: string;
  colors?: Colorway[];
  hidden?: boolean; // accepted, but keep off the shop for now
};

export const MERCH: Record<string, Merch> = {
  "item-0c7d8cbdd1": {
    slug: "rivet-jacket",
    name: "Куртка Rivet",
    category: "outerwear", // filed as hoodies in sourcing; it is a jacket
    fit: "Свободная, укороченная, плечо спущено. Манжеты и низ на трикотажной резинке.",
    material: "Уточним после образца.",
    description:
      "Короткая куртка с отложным воротником. Застёгивается на молнию и кнопки по планке, на груди карман на молнии, на плечах клапаны с кнопками.",
    colors: [
      { key: "black", label: "Чёрный", word: "ЧЁРНЫЙ", photo: "ph-79446f7bc0", flood: "#83361d" },
      { key: "bordo", label: "Бордо", word: "БОРДО", photo: "ph-c8c503ab4c", flood: "#4a522c" },
      { key: "cream", label: "Крем", word: "КРЕМ", photo: "ph-0b78c49ffd", flood: "#34414e" },
    ],
  },
};
