import { FinanceDatabase, FinanceSettings } from "./types";

export function createDefaultSettings(): FinanceSettings {
  return {
    startingCashKgs: 320000,
    discountRateAnnualPct: 16,
    useSourcingFx: true,
    cnyToKgsOverride: 12.2,
    usdToKgsOverride: 87.5,
    otherMonthlyNonOpKgs: 0,
    deadStockWarningDays: 60,
    deadStockCriticalDays: 90,
    tax: {
      regime: "unified_2",
      revenueRatePct: 2,
      profitRatePct: 0,
      fixedMonthlyKgs: 0,
    },
    scenarios: {
      pessimistic: {
        id: "pessimistic",
        label: "Pessimistic",
        monthlyOrders: 24,
        avgItemsPerOrder: 1.15,
        avgRetailPriceKgs: 3550,
        avgLandedCostKgs: 1620,
        monthlyOrderGrowthPct: 2,
        monthlyAdSpendKgs: 14000,
        monthlyFixedOpexKgs: 28000,
        variableCostPctOfRev: 3.5,
        returnRatePct: 6,
        cnyToKgs: 13.0,
        baseCnyToKgs: 12.2,
        horizonMonths: 12,
      },
      base: {
        id: "base",
        label: "Base",
        monthlyOrders: 46,
        avgItemsPerOrder: 1.32,
        avgRetailPriceKgs: 3850,
        avgLandedCostKgs: 1480,
        monthlyOrderGrowthPct: 7,
        monthlyAdSpendKgs: 22000,
        monthlyFixedOpexKgs: 32000,
        variableCostPctOfRev: 2.8,
        returnRatePct: 3.5,
        cnyToKgs: 12.2,
        baseCnyToKgs: 12.2,
        horizonMonths: 12,
      },
      optimistic: {
        id: "optimistic",
        label: "Optimistic",
        monthlyOrders: 72,
        avgItemsPerOrder: 1.48,
        avgRetailPriceKgs: 4100,
        avgLandedCostKgs: 1360,
        monthlyOrderGrowthPct: 12,
        monthlyAdSpendKgs: 32000,
        monthlyFixedOpexKgs: 38000,
        variableCostPctOfRev: 2.2,
        returnRatePct: 2,
        cnyToKgs: 11.8,
        baseCnyToKgs: 12.2,
        horizonMonths: 12,
      },
    },
  };
}

export function createSeedFinanceDb(): FinanceDatabase {
  const settings = createDefaultSettings();

  const capex = [
    {
      id: "capex-demo-1",
      name: "Initial Stock Batch #1 (China → Bishkek)",
      category: "initial_stock" as const,
      amountKgs: 145000,
      date: "2026-07-02",
      notes: "First bulk drop across hoodies, cargos & heavyweight tees",
      isDemo: true,
    },
    {
      id: "capex-demo-2",
      name: "Storefront Website, Domain & Setup",
      category: "website" as const,
      amountKgs: 34000,
      date: "2026-07-05",
      notes: "Domain koloko.kg, SSL, initial build & checkout setup",
      isDemo: true,
    },
    {
      id: "capex-demo-3",
      name: "Photo Lights, Backdrop & Tripod Kit",
      category: "photo_gear" as const,
      amountKgs: 28500,
      date: "2026-07-08",
      notes: "Studio constant LED, matte cyclorama paper, steamer",
      isDemo: true,
    },
    {
      id: "capex-demo-4",
      name: "Showroom Racks, Shelving & Hangers",
      category: "shelving" as const,
      amountKgs: 21000,
      date: "2026-07-10",
      notes: "Matte black steel garment racks + storage bins",
      isDemo: true,
    },
    {
      id: "capex-demo-5",
      name: "Woven Labels, Hangtags & Branded Polybags",
      category: "branding" as const,
      amountKgs: 16500,
      date: "2026-07-12",
      notes: "KOLOKO woven neck labels, custom matte zip bags (500 pcs)",
      isDemo: true,
    },
  ];

  // 6 full months: 2026-06 through 2026-11 (plus early Dec orders)
  const opexSchedule: {
    month: string;
    ads: number;
    salaries: number;
    rent: number;
    delivery_subsidy: number;
    packaging: number;
    payment_fees: number;
    hosting: number;
    other: number;
  }[] = [
    { month: "2026-06", ads: 11000, salaries: 10000, rent: 12000, delivery_subsidy: 1250, packaging: 1200, payment_fees: 900, hosting: 2200, other: 1400 },
    { month: "2026-07", ads: 14000, salaries: 10000, rent: 12000, delivery_subsidy: 1750, packaging: 1600, payment_fees: 1250, hosting: 2200, other: 1500 },
    { month: "2026-08", ads: 16500, salaries: 12000, rent: 12000, delivery_subsidy: 2250, packaging: 2000, payment_fees: 1600, hosting: 2200, other: 1700 },
    { month: "2026-09", ads: 19000, salaries: 14000, rent: 14000, delivery_subsidy: 2750, packaging: 2400, payment_fees: 1950, hosting: 2400, other: 1800 },
    { month: "2026-10", ads: 22000, salaries: 15000, rent: 14000, delivery_subsidy: 3250, packaging: 2800, payment_fees: 2350, hosting: 2400, other: 1900 },
    { month: "2026-11", ads: 24500, salaries: 16000, rent: 14000, delivery_subsidy: 3750, packaging: 3200, payment_fees: 2750, hosting: 2400, other: 2000 },
  ];

  const opex = opexSchedule.flatMap((row) => [
    { id: `opex-demo-${row.month}-ads`, month: row.month, category: "ads" as const, label: "Instagram / TikTok Ads", amountKgs: row.ads, fixed: false, notes: "Targeting Bishkek 16-28 streetwear", isDemo: true },
    { id: `opex-demo-${row.month}-sal`, month: row.month, category: "salaries" as const, label: "Operations & Content Assistant", amountKgs: row.salaries, fixed: true, notes: "Part-time fulfillment + DM sales", isDemo: true },
    { id: `opex-demo-${row.month}-rent`, month: row.month, category: "rent" as const, label: "Mini-Showroom & Storage", amountKgs: row.rent, fixed: true, notes: "Bishkek center pickup room", isDemo: true },
    { id: `opex-demo-${row.month}-del`, month: row.month, category: "delivery_subsidy" as const, label: "Free Delivery Subsidies", amountKgs: row.delivery_subsidy, fixed: false, notes: "Orders ≥ 10,000 сом", isDemo: true },
    { id: `opex-demo-${row.month}-pkg`, month: row.month, category: "packaging" as const, label: "Mailers, Tissue & Stickers", amountKgs: row.packaging, fixed: false, notes: "Per-order unboxing kit", isDemo: true },
    { id: `opex-demo-${row.month}-fee`, month: row.month, category: "payment_fees" as const, label: "Acquiring / QR Fees", amountKgs: row.payment_fees, fixed: false, notes: "MBank / card processing", isDemo: true },
    { id: `opex-demo-${row.month}-host`, month: row.month, category: "hosting" as const, label: "VPS, Domain & SaaS", amountKgs: row.hosting, fixed: true, notes: "Hosting, Telegram bot server", isDemo: true },
    { id: `opex-demo-${row.month}-oth`, month: row.month, category: "other" as const, label: "Misc & Local Transport", amountKgs: row.other, fixed: true, notes: "Cargo pickup taxi, supplies", isDemo: true },
  ]);

  const batches = [
    {
      id: "batch-demo-01",
      code: "B-26-01",
      name: "500gsm Washed Charcoal Zip Hoodie (Drop 1)",
      sourcingItemId: "demo-hoodie-500gsm",
      category: "hoodies" as const,
      supplierName: "Guangzhou Zhongda Heavyweight Studio",
      purchaseDate: "2026-07-04",
      orderedQty: 65,
      receivedQty: 65,
      defectiveQty: 1,
      unitLandedCostKgs: 1626,
      targetRetailKgs: 4200,
      totalBatchCostKgs: 65 * 1626,
      notes: "Core bestseller. 1 zipper pull defect on arrival QC.",
      isDemo: true,
    },
    {
      id: "batch-demo-02",
      code: "B-26-02",
      name: "Wide Parachute Nylon Cargo Pants",
      sourcingItemId: "demo-cargo-wide",
      category: "pants" as const,
      supplierName: "Dongguan Kuro Pattern Works",
      purchaseDate: "2026-07-14",
      orderedQty: 38,
      receivedQty: 38,
      defectiveQty: 1,
      unitLandedCostKgs: 1341,
      targetRetailKgs: 3800,
      totalBatchCostKgs: 38 * 1341,
      notes: "Strong pairing with hoodies.",
      isDemo: true,
    },
    {
      id: "batch-demo-03",
      code: "B-26-03",
      name: "300gsm Sun-Faded Raw Hem Oversize Tee",
      sourcingItemId: "demo-tee-distressed",
      category: "tops" as const,
      supplierName: "Guangzhou Zhongda Heavyweight Studio",
      purchaseDate: "2026-08-03",
      orderedQty: 55,
      receivedQty: 55,
      defectiveQty: 0,
      unitLandedCostKgs: 722,
      targetRetailKgs: 2100,
      totalBatchCostKgs: 55 * 722,
      notes: "High-margin add-on item, zero defects.",
      isDemo: true,
    },
    {
      id: "batch-demo-04",
      code: "B-26-04",
      name: "Rivet Heavy Jacket (Jieyang Miles Drop)",
      sourcingItemId: "item-0c7d8cbdd1",
      category: "hoodies" as const,
      supplierName: "Jieyang Miles Clothing Co., Ltd.",
      purchaseDate: "2026-10-08",
      orderedQty: 60,
      receivedQty: 60,
      defectiveQty: 1,
      unitLandedCostKgs: 719,
      targetRetailKgs: 3900,
      totalBatchCostKgs: 60 * 719,
      notes: "Active storefront hero drop (KL-0C7D).",
      isDemo: true,
    },
    {
      id: "batch-demo-05",
      code: "B-26-05",
      name: "Cropped Distressed Mohair-Look Knit (Test)",
      sourcingItemId: "demo-xhs-inspo",
      category: "outerwear" as const,
      supplierName: "Hangzhou Distressed Knit Lab",
      purchaseDate: "2026-08-20",
      orderedQty: 18,
      receivedQty: 18,
      defectiveQty: 1,
      unitLandedCostKgs: 2438,
      targetRetailKgs: 4600,
      totalBatchCostKgs: 18 * 2438,
      notes: "Slow mover — higher price point, watch 90d dead stock.",
      isDemo: true,
    },
    {
      id: "batch-demo-06",
      code: "B-26-06",
      name: "Distressed Metal Chain Belt & Ring Pack",
      category: "accessories" as const,
      supplierName: "Yiwu Noir Hardware Studio",
      purchaseDate: "2026-09-18",
      orderedQty: 40,
      receivedQty: 40,
      defectiveQty: 1,
      unitLandedCostKgs: 340,
      targetRetailKgs: 1350,
      totalBatchCostKgs: 40 * 340,
      notes: "Cross-sell accessory near checkout.",
      isDemo: true,
    },
  ];

  // Deterministic realistic order ledger across 6 months (July -> Dec 2026)
  // Carefully crafted so sell-through, revenue growth, payback, ROS/ROC, and dead stock are rich and authentic.
  const skuCatalog = [
    {
      sourcingItemId: "demo-hoodie-500gsm",
      batchId: "batch-demo-01",
      title: "Washed Charcoal 500gsm Boxy Zip Hoodie",
      category: "hoodies" as const,
      unitPriceKgs: 4200,
      unitLandedCostKgs: 1626,
    },
    {
      sourcingItemId: "demo-cargo-wide",
      batchId: "batch-demo-02",
      title: "Wide Parachute Nylon Cargo Pants",
      category: "pants" as const,
      unitPriceKgs: 3800,
      unitLandedCostKgs: 1341,
    },
    {
      sourcingItemId: "demo-tee-distressed",
      batchId: "batch-demo-03",
      title: "300gsm Sun-Faded Raw Hem Oversize Tee",
      category: "tops" as const,
      unitPriceKgs: 2100,
      unitLandedCostKgs: 722,
    },
    {
      sourcingItemId: "item-0c7d8cbdd1",
      batchId: "batch-demo-04",
      title: "Rivet Heavy Jacket (Jieyang Miles)",
      category: "hoodies" as const,
      unitPriceKgs: 3900,
      unitLandedCostKgs: 719,
    },
    {
      sourcingItemId: "demo-xhs-inspo",
      batchId: "batch-demo-05",
      title: "Cropped Distressed Mohair-Look Knit",
      category: "outerwear" as const,
      unitPriceKgs: 4600,
      unitLandedCostKgs: 2438,
    },
    {
      sourcingItemId: undefined,
      batchId: "batch-demo-06",
      title: "Distressed Metal Chain Belt",
      category: "accessories" as const,
      unitPriceKgs: 1350,
      unitLandedCostKgs: 340,
    },
  ];

  // Monthly order counts growing steadily from Jul -> Nov, and strong early Dec (up to Dec 5, 2026!)
  // Remember current date is 2026-12-05, so let's keep Dec orders between Dec 1 and Dec 5 (or realistic MTD)
  // Actually let's put 6 complete months ending Dec 2026 with dates up to Dec 5!
  const monthlyPlans: { month: string; maxDay: number; count: number; patterns: number[][] }[] = [
    {
      month: "2026-06",
      maxDay: 29,
      count: 16,
      patterns: [[0], [1], [0, 1], [0], [1], [0], [1], [0, 1], [0], [1], [0], [1], [0], [1], [0, 1], [0]],
    },
    {
      month: "2026-07",
      maxDay: 30,
      count: 22,
      patterns: [
        [0, 2], [1], [2], [0], [1, 2], [4], [2], [0], [1], [2, 2],
        [0, 2], [1], [4], [2], [0], [1, 2], [2], [0], [1], [2], [0, 1], [1, 2],
      ],
    },
    {
      month: "2026-08",
      maxDay: 30,
      count: 26,
      patterns: [
        [0, 2], [1, 5], [2], [0], [1, 2], [5], [0, 5], [1], [2], [4],
        [0, 2], [1, 5], [2], [0], [1], [2, 5], [0], [1, 2], [5], [0],
        [1], [2, 5], [0], [1], [0, 2], [1, 5],
      ],
    },
    {
      month: "2026-09",
      maxDay: 29,
      count: 32,
      patterns: [
        [3, 2], [3], [1, 5], [0, 2], [3, 5], [2], [3], [1], [3, 2], [0],
        [3, 5], [1, 2], [3], [2], [4], [3, 5], [0, 2], [3], [1], [3, 2],
        [2, 5], [3], [0], [1, 5], [3], [2], [3, 2], [1], [0, 5], [3], [2, 5], [3, 1],
      ],
    },
    {
      month: "2026-10",
      maxDay: 30,
      count: 38,
      patterns: [
        [3, 2], [0, 5], [3, 1], [2, 5], [3], [1, 2], [0], [3, 5], [2], [3, 1],
        [0, 2], [3], [1, 5], [3, 2], [2], [3, 5], [0, 1], [3], [2, 5], [3, 2],
        [1], [0, 5], [3], [2], [3, 1], [5], [3, 2], [0], [1, 5], [3],
        [2, 5], [3, 2], [0], [3], [1, 2], [3, 5], [0, 2], [3],
      ],
    },
    {
      month: "2026-11",
      maxDay: 29,
      count: 42,
      patterns: [
        [3, 2], [0, 5], [3, 1], [2, 5], [3], [1, 2], [0], [3, 5], [2], [3, 1],
        [0, 2], [3], [1, 5], [3, 2], [2], [3, 5], [0, 1], [3], [2, 5], [3, 2],
        [1], [0, 5], [3], [2], [3, 1], [5], [3, 2], [0], [1, 5], [3],
        [2, 5], [3, 2], [0], [3], [3, 1], [0, 2], [3, 5], [1, 2], [3], [0, 5], [3, 2], [1, 5],
      ],
    },
  ];

  const orders: FinanceDatabase["orders"] = [];
  let seq = 1001;

  for (const plan of monthlyPlans) {
    for (let i = 0; i < plan.count; i++) {
      const dayNum = Math.max(
        1,
        Math.min(plan.maxDay, Math.round(((i + 0.5) / plan.count) * plan.maxDay))
      );
      const date = `${plan.month}-${String(dayNum).padStart(2, "0")}`;
      const indices = plan.patterns[i % plan.patterns.length];

      // Group duplicate sku indices into qty
      const lineMap = new Map<number, number>();
      for (const idx of indices) {
        lineMap.set(idx, (lineMap.get(idx) ?? 0) + 1);
      }
      const items = [...lineMap.entries()].map(([idx, qty]) => {
        const sku = skuCatalog[idx];
        return {
          sourcingItemId: sku.sourcingItemId,
          batchId: sku.batchId,
          title: sku.title,
          category: sku.category,
          qty,
          unitPriceKgs: sku.unitPriceKgs,
          unitLandedCostKgs: sku.unitLandedCostKgs,
        };
      });

      const subtotal = items.reduce((s, it) => s + it.unitPriceKgs * it.qty, 0);
      const isReturn = seq % 27 === 0; // ~3.7% return/refund rate
      const status = isReturn ? (seq % 54 === 0 ? "refunded" : "returned") : "paid";
      const paymentMethod = seq % 5 === 0 ? "cod" : seq % 3 === 0 ? "card" : "qr";
      const deliveryFeeKgs = subtotal >= 10000 ? 0 : 250;
      const deliverySubsidyKgs = subtotal >= 10000 ? 250 : 0;
      const paymentFeeKgs =
        paymentMethod === "card"
          ? Math.round(subtotal * 0.022)
          : paymentMethod === "qr"
            ? Math.round(subtotal * 0.008)
            : 0;

      orders.push({
        id: `ord-demo-${seq}`,
        orderNumber: `KL-${seq}`,
        date,
        status,
        paymentMethod,
        isNewCustomer: seq % 4 !== 0, // 75% new, 25% returning
        deliveryFeeKgs,
        deliverySubsidyKgs,
        paymentFeeKgs,
        discountKgs: seq % 9 === 0 ? 300 : 0,
        items,
        notes: isReturn ? "Size exchange / refund" : "",
        isDemo: true,
      });
      seq++;
    }
  }

  return {
    settings,
    capex,
    opex,
    batches,
    orders,
  };
}
