import type { Category, SourcingItem, SourcingSettings } from "@/lib/sourcing/types";

export type Granularity = "day" | "week" | "month";

export type OpexCategory =
  | "ads"
  | "delivery_subsidy"
  | "packaging"
  | "salaries"
  | "rent"
  | "hosting"
  | "payment_fees"
  | "other";

export type CapexCategory =
  | "website"
  | "photo_gear"
  | "shelving"
  | "initial_stock"
  | "branding"
  | "other";

export type TaxRegime =
  | "unified_2"   // ИП Единый налог 2% (безнал)
  | "unified_4"   // ИП Единый налог 4% (нал / смешанный)
  | "patent"      // Патент (фикс KGS/мес)
  | "profit_10"   // Налог на прибыль 10%
  | "custom";     // Пользовательский режим

export type OrderStatus = "paid" | "refunded" | "returned";
export type PaymentMethod = "qr" | "card" | "cod";

export interface CapexItem {
  id: string;
  name: string;
  category: CapexCategory;
  amountKgs: number;
  date: string; // YYYY-MM-DD
  notes: string;
  isDemo?: boolean;
}

export interface OpexEntry {
  id: string;
  month: string; // YYYY-MM
  category: OpexCategory;
  label: string;
  amountKgs: number;
  fixed: boolean; // fixed vs variable for break-even calculation
  notes: string;
  isDemo?: boolean;
}

export interface PurchaseBatch {
  id: string;
  code: string; // e.g. B-2026-01
  name: string;
  sourcingItemId?: string;
  category: Category;
  supplierName: string;
  purchaseDate: string; // YYYY-MM-DD
  orderedQty: number;
  receivedQty: number;
  defectiveQty: number;
  unitLandedCostKgs: number; // auto-filled from sourcing or overridden
  targetRetailKgs: number;
  totalBatchCostKgs: number; // orderedQty * unitLandedCostKgs (or actual total paid)
  notes: string;
  isDemo?: boolean;
}

export interface OrderLineItem {
  sourcingItemId?: string;
  batchId?: string;
  title: string;
  category: Category;
  qty: number;
  unitPriceKgs: number;
  unitLandedCostKgs: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  date: string; // YYYY-MM-DD
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  isNewCustomer: boolean;
  deliveryFeeKgs: number;
  deliverySubsidyKgs: number; // cost borne by store (e.g. free shipping promo)
  paymentFeeKgs: number;
  discountKgs: number;
  items: OrderLineItem[];
  notes: string;
  isDemo?: boolean;
}

export interface TaxConfig {
  regime: TaxRegime;
  revenueRatePct: number; // e.g. 2 or 4
  profitRatePct: number;  // e.g. 10
  fixedMonthlyKgs: number; // e.g. patent 4000 KGS/mo
}

export interface ScenarioAssumptions {
  id: "pessimistic" | "base" | "optimistic" | "custom";
  label: string;
  monthlyOrders: number;
  avgItemsPerOrder: number;
  avgRetailPriceKgs: number;
  avgLandedCostKgs: number;
  monthlyOrderGrowthPct: number; // month-over-month %
  monthlyAdSpendKgs: number;
  monthlyFixedOpexKgs: number; // rent, salaries, hosting, etc. (excluding ads)
  variableCostPctOfRev: number; // payment fees + delivery subsidy + packaging %
  returnRatePct: number;
  cnyToKgs: number; // FX sensitivity reference
  baseCnyToKgs: number; // baseline FX so changing cnyToKgs scales landed cost proportionally
  horizonMonths: number;
}

export interface FinanceSettings {
  startingCashKgs: number;
  discountRateAnnualPct: number; // for Discounted Payback Period (DPP)
  useSourcingFx: boolean;
  cnyToKgsOverride: number;
  usdToKgsOverride: number;
  otherMonthlyNonOpKgs: number; // interest / misc below EBITDA
  deadStockWarningDays: number; // 60
  deadStockCriticalDays: number; // 90
  tax: TaxConfig;
  scenarios: {
    pessimistic: ScenarioAssumptions;
    base: ScenarioAssumptions;
    optimistic: ScenarioAssumptions;
  };
}

export interface FinanceDatabase {
  settings: FinanceSettings;
  capex: CapexItem[];
  opex: OpexEntry[];
  batches: PurchaseBatch[];
  orders: OrderRecord[];
}

export interface EnrichedSourcingCatalogItem {
  id: string;
  title: string;
  category: Category;
  status: SourcingItem["status"];
  supplierName: string;
  priceCny: number;
  weightKg: number;
  landedCostKgs: number;
  targetRetailKgs: number;
  profitKgs: number;
  marginPct: number;
  markupPct: number;
  meetsMarginTarget: boolean;
  orderedQty: number;
  receivedQty: number;
  defectiveQty: number;
  isDemo?: boolean;
}

export interface TimeSeriesPoint {
  key: string; // YYYY-MM-DD, YYYY-Wxx, or YYYY-MM
  label: string;
  revenueKgs: number;
  refundsKgs: number;
  cogsKgs: number;
  grossProfitKgs: number;
  opexKgs: number;
  ebitdaKgs: number;
  taxesKgs: number;
  netProfitKgs: number;
  ordersCount: number;
  unitsSold: number;
}

export interface OpexMonthBreakdown {
  month: string;
  label: string;
  totalKgs: number;
  byCategory: Record<OpexCategory, number>;
}

export interface CumulativeCashPoint {
  monthIndex: number; // 0 = initial CAPEX outlay, 1..N = months
  month: string;
  label: string;
  monthlyNetCashFlowKgs: number;
  cumulativeCashFlowKgs: number; // starts at 0 and climbs toward totalCapex
  cumulativeDiscountedCashFlowKgs: number;
  netCumulativePositionKgs: number; // cumulativeCashFlow - totalCapex
  isProjected: boolean;
}

export interface BatchMetrics {
  id: string;
  code: string;
  name: string;
  category: Category;
  supplierName: string;
  purchaseDate: string;
  daysSincePurchase: number;
  orderedQty: number;
  receivedQty: number;
  defectiveQty: number;
  sellableQty: number;
  soldQty: number;
  remainingQty: number;
  sellThroughPct: number;
  defectRatePct: number;
  unitLandedCostKgs: number;
  targetRetailKgs: number;
  totalBatchCostKgs: number;
  revenueGeneratedKgs: number;
  stockValueKgs: number; // remainingQty * unitLandedCostKgs
  deadStockStatus: "healthy" | "slow_60d" | "dead_90d";
  isDemo?: boolean;
}

export interface ProductFinanceMetrics {
  key: string;
  sourcingItemId?: string;
  title: string;
  category: Category;
  unitsSold: number;
  revenueKgs: number;
  cogsKgs: number;
  grossProfitKgs: number;
  avgRetailKgs: number;
  avgLandedKgs: number;
  marginPct: number;
  markupPct: number;
}

export interface CategoryFinanceMetrics {
  category: Category;
  label: string;
  itemsCount: number;
  unitsSold: number;
  revenueKgs: number;
  cogsKgs: number;
  grossProfitKgs: number;
  avgMarginPct: number;
  avgMarkupPct: number;
}

export interface BreakEvenPoint {
  monthlyFixedOpexKgs: number;
  avgPricePerUnitKgs: number;
  avgVariableCostPerUnitKgs: number;
  contributionMarginPerUnitKgs: number;
  contributionMarginRatioPct: number;
  breakEvenUnitsPerMonth: number | null;
  breakEvenRevenueKgsPerMonth: number | null;
  currentMonthlyUnits: number;
  currentMonthlyRevenueKgs: number;
  safetyMarginPct: number | null;
  curve: {
    units: number;
    revenueKgs: number;
    totalCostKgs: number;
    fixedCostKgs: number;
  }[];
}

export interface ScenarioProjectionMonth {
  month: number;
  label: string;
  orders: number;
  units: number;
  revenueKgs: number;
  cogsKgs: number;
  grossProfitKgs: number;
  opexKgs: number;
  ebitdaKgs: number;
  taxesKgs: number;
  netProfitKgs: number;
  cumulativeCashFlowKgs: number;
  cumulativeDiscountedCashFlowKgs: number;
}

export interface ScenarioSummary {
  id: ScenarioAssumptions["id"];
  label: string;
  assumptions: ScenarioAssumptions;
  totalRevenueKgs: number;
  totalCogsKgs: number;
  totalGrossProfitKgs: number;
  totalOpexKgs: number;
  totalEbitdaKgs: number;
  totalTaxesKgs: number;
  totalNetProfitKgs: number;
  avgMonthlyNetProfitKgs: number;
  rosPct: number;
  rocPct: number;
  roiPct: number;
  simplePaybackMonths: number | null;
  discountedPaybackMonths: number | null;
  breakEvenUnitsPerMonth: number | null;
  breakEvenRevenueKgsPerMonth: number | null;
  months: ScenarioProjectionMonth[];
}

export interface FinanceOverview {
  generatedAt: string;
  effectiveFx: {
    cnyToKgs: number;
    usdToKgs: number;
    source: "sourcing" | "override";
    sourcingSettings: SourcingSettings;
  };
  periodMonthsCount: number;
  // Core P&L Totals
  revenueKgs: number;
  grossOrdersKgs: number;
  refundsKgs: number;
  cogsKgs: number;
  grossProfitKgs: number;
  grossMarginPct: number;
  opexTotalKgs: number;
  opexByCategory: Record<OpexCategory, number>;
  ebitdaKgs: number;
  operatingMarginPct: number;
  taxesKgs: number;
  otherExpensesKgs: number;
  netProfitKgs: number;
  // CAPEX & Payback
  totalCapexKgs: number;
  capexByCategory: Record<CapexCategory, number>;
  simplePaybackMonths: number | null;
  discountedPaybackMonths: number | null;
  paybackReachedHistorically: boolean;
  // Profitability ("Оба типа рентабельностей")
  rosPct: number; // Net Profit / Revenue
  rocPct: number; // Net Profit / (COGS + OPEX)
  roiPct: number; // Net Profit / CAPEX
  annualizedRoiPct: number;
  // Extra Metrics
  avgMarginPct: number;
  avgMarkupPct: number;
  aovKgs: number;
  ordersTotal: number;
  paidOrdersCount: number;
  ordersPerMonth: number;
  unitsSoldTotal: number;
  newCustomersCount: number;
  cacKgs: number | null;
  returnRatePct: number;
  defectRatePct: number;
  inventoryValueKgs: number;
  inventoryTurnoverAnnualized: number | null;
  deadStock60dKgs: number;
  deadStock90dKgs: number;
  deadStock60dUnits: number;
  deadStock90dUnits: number;
  // Cash on hand / Cash flow
  startingCashKgs: number;
  freeCashKgs: number;
  totalCashAndStockKgs: number;
  // Charts & Breakdowns
  timeSeriesByDay: TimeSeriesPoint[];
  timeSeriesByWeek: TimeSeriesPoint[];
  timeSeriesByMonth: TimeSeriesPoint[];
  opexMonthly: OpexMonthBreakdown[];
  cumulativeCashFlow: CumulativeCashPoint[];
  breakEven: BreakEvenPoint;
  productMetrics: ProductFinanceMetrics[];
  categoryMetrics: CategoryFinanceMetrics[];
  batchMetrics: BatchMetrics[];
  catalogItems: EnrichedSourcingCatalogItem[];
  scenarios: {
    pessimistic: ScenarioSummary;
    base: ScenarioSummary;
    optimistic: ScenarioSummary;
  };
}

export const OPEX_CATEGORIES: {
  id: OpexCategory;
  label: string;
  labelRu: string;
  defaultFixed: boolean;
  color: string;
}[] = [
  { id: "ads", label: "Ads & Marketing", labelRu: "Реклама", defaultFixed: false, color: "#6ee7b7" },
  { id: "salaries", label: "Salaries", labelRu: "Зарплаты", defaultFixed: true, color: "#93c5fd" },
  { id: "rent", label: "Rent & Storage", labelRu: "Аренда", defaultFixed: true, color: "#fcd34d" },
  { id: "delivery_subsidy", label: "Delivery Subsidies", labelRu: "Субсидия доставки", defaultFixed: false, color: "#f9a8d4" },
  { id: "packaging", label: "Packaging", labelRu: "Упаковка", defaultFixed: false, color: "#c4b5fd" },
  { id: "payment_fees", label: "Payment Fees", labelRu: "Комиссии оплаты", defaultFixed: false, color: "#fdba74" },
  { id: "hosting", label: "Hosting & Tools", labelRu: "Хостинг и сервисы", defaultFixed: true, color: "#67e8f9" },
  { id: "other", label: "Other OPEX", labelRu: "Прочее", defaultFixed: true, color: "#a1a1aa" },
];

export const CAPEX_CATEGORIES: {
  id: CapexCategory;
  label: string;
  labelRu: string;
}[] = [
  { id: "initial_stock", label: "Initial Stock", labelRu: "Первая закупка" },
  { id: "website", label: "Website Build", labelRu: "Разработка сайта" },
  { id: "photo_gear", label: "Photo Equipment", labelRu: "Фотооборудование" },
  { id: "shelving", label: "Shelving & Racks", labelRu: "Стеллажи и рейлы" },
  { id: "branding", label: "Branding & Tags", labelRu: "Брендинг и бирки" },
  { id: "other", label: "Other CAPEX", labelRu: "Прочие вложения" },
];

export const TAX_REGIMES: {
  id: TaxRegime;
  label: string;
  description: string;
  revenueRatePct: number;
  profitRatePct: number;
  fixedMonthlyKgs: number;
}[] = [
  {
    id: "unified_2",
    label: "Единый налог 2% (безнал / QR)",
    description: "ИП в КР: 2% от выручки при безналичной оплате",
    revenueRatePct: 2,
    profitRatePct: 0,
    fixedMonthlyKgs: 0,
  },
  {
    id: "unified_4",
    label: "Единый налог 4% (нал / смешанный)",
    description: "ИП в КР: 4% от выручки при наличном/смешанном обороте",
    revenueRatePct: 4,
    profitRatePct: 0,
    fixedMonthlyKgs: 0,
  },
  {
    id: "patent",
    label: "Патент (фикс / мес)",
    description: "Фиксированный ежемесячный платёж (уточнить ставку для e-com)",
    revenueRatePct: 0,
    profitRatePct: 0,
    fixedMonthlyKgs: 4500,
  },
  {
    id: "profit_10",
    label: "Налог на прибыль 10%",
    description: "10% от положительной операционной прибыли (EBITDA)",
    revenueRatePct: 0,
    profitRatePct: 10,
    fixedMonthlyKgs: 0,
  },
  {
    id: "custom",
    label: "Пользовательский",
    description: "Свои ставки от выручки, прибыли и/или фикс в месяц",
    revenueRatePct: 2,
    profitRatePct: 0,
    fixedMonthlyKgs: 0,
  },
];

export const CATEGORY_LABELS: Record<Category, string> = {
  hoodies: "Hoodies / Худи",
  tops: "Tops / Футболки",
  pants: "Pants / Низ",
  outerwear: "Outerwear / Верхний слой",
  accessories: "Accessories / Аксессуары",
};
