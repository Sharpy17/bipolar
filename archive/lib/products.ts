// Sample catalogue for the first build. Photos are from Unsplash (free licence),
// used only for illustration until real product shots exist.
// Prices are placeholders in KGS.

export type Category = "hoodies" | "outerwear" | "bottoms" | "sets";

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: "hoodies", label: "Худи" },
  { id: "outerwear", label: "Верхний слой" },
  { id: "bottoms", label: "Низ" },
  { id: "sets", label: "Комплекты" },
];

export type Size = "XS" | "S" | "M" | "L" | "XL";

export type Product = {
  slug: string;
  code: string; // short catalogue code shown in mono
  name: string;
  category: Category;
  price: number; // KGS
  image: string;
  position?: string; // object-position for cropping
  fit: string;
  material: string;
  description: string;
  sizes: Size[];
  soldOut?: Size[];
  // measurements in cm per size: [chest width, length, sleeve]
  measurements: Partial<Record<Size, [number, number, number]>>;
  credit: string; // photographer, Unsplash
};

const TOP_CHART: Product["measurements"] = {
  S: [62, 70, 58],
  M: [65, 72, 59],
  L: [68, 74, 60],
  XL: [71, 76, 61],
};

const BOTTOM_CHART: Product["measurements"] = {
  // for bottoms: [waist, length, leg opening]
  S: [36, 100, 24],
  M: [38, 102, 25],
  L: [40, 104, 26],
  XL: [42, 106, 27],
};

export const PRODUCTS: Product[] = [
  {
    slug: "void-zip-hoodie",
    code: "KL-01",
    name: "Худи Void на молнии",
    category: "hoodies",
    price: 4900,
    image: "/img/u02.jpg",
    position: "50% 30%",
    fit: "Оверсайз, плечо спущено. Бери свой размер.",
    material: "Хлопок 80%, полиэстер 20%, футер с начёсом 420 г/м²",
    description:
      "Глубокий капюшон, двусторонняя молния, манжеты в рубчик. Плотный, держит форму и не садится после стирки.",
    sizes: ["S", "M", "L", "XL"],
    soldOut: ["S"],
    measurements: TOP_CHART,
    credit: "MEHRAX",
  },
  {
    slug: "shade-oversized-hoodie",
    code: "KL-02",
    name: "Худи Shade оверсайз",
    category: "hoodies",
    price: 4200,
    image: "/img/u01.jpg",
    position: "50% 25%",
    fit: "Сильный оверсайз. Для посадки по фигуре бери на размер меньше.",
    material: "Хлопок 100%, футер 380 г/м²",
    description:
      "Капюшон с двойным слоем, без шнурков, без логотипов. Чистый силуэт, который работает с любым низом.",
    sizes: ["S", "M", "L", "XL"],
    measurements: TOP_CHART,
    credit: "JC Gellidon",
  },
  {
    slug: "concrete-heavy-hoodie",
    code: "KL-03",
    name: "Худи Concrete плотное",
    category: "hoodies",
    price: 3900,
    image: "/img/u03.jpg",
    position: "50% 20%",
    fit: "Свободный крой, длина до середины бедра.",
    material: "Хлопок 70%, полиэстер 30%, 360 г/м²",
    description: "Цвет графит. Карман-кенгуру, усиленные швы на плечах.",
    sizes: ["XS", "S", "M", "L", "XL"],
    measurements: TOP_CHART,
    credit: "Mohamed youssry",
  },
  {
    slug: "ash-washed-hoodie",
    code: "KL-04",
    name: "Худи Ash с эффектом стирки",
    category: "hoodies",
    price: 4400,
    image: "/img/u05.jpg",
    position: "50% 30%",
    fit: "Оверсайз, длинный рукав с запасом.",
    material: "Хлопок 100%, 400 г/м², гармент-окраска",
    description:
      "Выцветший чёрный после ферментной стирки: каждая вещь немного отличается по оттенку.",
    sizes: ["S", "M", "L"],
    measurements: TOP_CHART,
    credit: "Dev Benjamin",
  },
  {
    slug: "drift-coach-jacket",
    code: "KL-05",
    name: "Куртка Drift",
    category: "outerwear",
    price: 7900,
    image: "/img/u06.jpg",
    position: "50% 40%",
    fit: "Объёмная, под неё помещается худи.",
    material: "Нейлон с водоотталкивающей пропиткой, подкладка сетка",
    description:
      "Лёгкий верхний слой на межсезонье. Капюшон убирается в воротник, кнопки матовые.",
    sizes: ["M", "L", "XL"],
    measurements: TOP_CHART,
    credit: "whereslugo",
  },
  {
    slug: "yard-work-jacket",
    code: "KL-06",
    name: "Рабочая куртка Yard",
    category: "outerwear",
    price: 8600,
    image: "/img/u07.jpg",
    position: "50% 50%",
    fit: "Прямой свободный крой, укороченная длина.",
    material: "Плотный хлопок-твил 12 oz",
    description: "Воротник-стойка, четыре накладных кармана, металлическая фурнитура без брендинга.",
    sizes: ["S", "M", "L", "XL"],
    soldOut: ["XL"],
    measurements: TOP_CHART,
    credit: "Bogdan Preda",
  },
  {
    slug: "night-leather-jacket",
    code: "KL-07",
    name: "Куртка Night из эко-кожи",
    category: "outerwear",
    price: 9800,
    image: "/img/u19.jpg",
    position: "50% 30%",
    fit: "Оверсайз, широкие плечи.",
    material: "Эко-кожа PU, подкладка вискоза",
    description: "Мягкая матовая кожа, которая не блестит. Скрытая молния, глубокие боковые карманы.",
    sizes: ["M", "L", "XL"],
    measurements: TOP_CHART,
    credit: "Thomas Biasetto",
  },
  {
    slug: "ember-sherpa-jacket",
    code: "KL-08",
    name: "Джинсовка Ember с шерпой",
    category: "outerwear",
    price: 7400,
    image: "/img/u20.jpg",
    position: "50% 25%",
    fit: "Свободная посадка, тёплый воротник.",
    material: "Деним 13 oz, воротник и подкладка шерпа",
    description: "Чёрный деним, который со временем вытирается в графит. На зиму с худи под низ.",
    sizes: ["S", "M", "L", "XL"],
    measurements: TOP_CHART,
    credit: "Toa Heftiba",
  },
  {
    slug: "street-wide-pants",
    code: "KL-09",
    name: "Широкие брюки Street",
    category: "bottoms",
    price: 3600,
    image: "/img/u08.jpg",
    position: "50% 60%",
    fit: "Широкая прямая штанина, ложится на кроссовки.",
    material: "Хлопок 98%, эластан 2%",
    description: "Высокая посадка, пояс на резинке сзади, шлёвки под ремень.",
    sizes: ["S", "M", "L", "XL"],
    measurements: BOTTOM_CHART,
    credit: "Sean Benesh",
  },
  {
    slug: "tide-cargo-pants",
    code: "KL-10",
    name: "Карго Tide",
    category: "bottoms",
    price: 4300,
    image: "/img/u10.jpg",
    position: "50% 55%",
    fit: "Свободные, с утяжкой на щиколотке.",
    material: "Нейлон-рипстоп, быстро сохнет",
    description: "Шесть карманов, регулировка низа на шнурке: можно носить прямо или собрать.",
    sizes: ["S", "M", "L"],
    measurements: BOTTOM_CHART,
    credit: "sammy swae",
  },
  {
    slug: "blackout-set",
    code: "KL-11",
    name: "Комплект Blackout",
    category: "sets",
    price: 7200,
    image: "/img/u11.jpg",
    position: "50% 60%",
    fit: "Свитшот оверсайз и джоггеры прямого кроя.",
    material: "Хлопок 80%, полиэстер 20%, 340 г/м²",
    description: "Свитшот и брюки из одного полотна, один в один по оттенку. Можно носить по отдельности.",
    sizes: ["S", "M", "L", "XL"],
    measurements: TOP_CHART,
    credit: "Jamaal Cooks",
  },
  {
    slug: "biker-leather-jacket",
    code: "KL-12",
    name: "Косуха Rider",
    category: "outerwear",
    price: 10900,
    image: "/img/u17.jpg",
    position: "50% 30%",
    fit: "Приталенная, по размеру.",
    material: "Эко-кожа PU, стёганые рукава",
    description: "Классическая асимметричная молния, отложной воротник на кнопках.",
    sizes: ["S", "M", "L"],
    measurements: TOP_CHART,
    credit: "sobhan joodi",
  },
];

export function getProduct(slug: string) {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function categoryLabel(id: Category) {
  return CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
