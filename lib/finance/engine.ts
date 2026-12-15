import { computeLandedCost } from "@/lib/sourcing/calc";
import type { Category, Database as SourcingDatabase } from "@/lib/sourcing/types";
import {
  BatchMetrics,
  BreakEvenPoint,
  CapexCategory,
  CATEGORY_LABELS,
  CategoryFinanceMetrics,
  CumulativeCashPoint,
  EnrichedSourcingCatalogItem,
  FinanceDatabase,
  FinanceOverview,
  OpexCategory,
  OpexMonthBreakdown,
  OrderRecord,
  ProductFinanceMetrics,
  ScenarioAssumptions,
  ScenarioProjectionMonth,
  ScenarioSummary,
  TaxConfig,
  TimeSeriesPoint,
} from "./types";

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round0(n: number): number {
  return Math.round(n);
}

function emptyOpexRecord(): Record<OpexCategory, number> {
  return {
    ads: 0,
    delivery_subsidy: 0,
    packaging: 0,
    salaries: 0,
    rent: 0,
    hosting: 0,
    payment_fees: 0,
    other: 0,
  };
}

function emptyCapexRecord(): Record<CapexCategory, number> {
  return {
    website: 0,
    photo_gear: 0,
    shelving: 0,
    initial_stock: 0,
    branding: 0,
    other: 0,
  };
}

export function computeMonthlyTax(
  revenueKgs: number,
  ebitdaKgs: number,
  tax: TaxConfig
): number {
  switch (tax.regime) {
    case "unified_2":
      return round0(Math.max(0, revenueKgs) * 0.02);
    case "unified_4":
      return round0(Math.max(0, revenueKgs) * 0.04);
    case "patent":
      return round0(Math.max(0, tax.fixedMonthlyKgs));
    case "profit_10":
      return round0(Math.max(0, ebitdaKgs) * 0.1);
    case "custom":
    default: {
      const revTax = Math.max(0, revenueKgs) * (Math.max(0, tax.revenueRatePct) / 100);
      const profTax = Math.max(0, ebitdaKgs) * (Math.max(0, tax.profitRatePct) / 100);
      const fixed = Math.max(0, tax.fixedMonthlyKgs);
      return round0(revTax + profTax + fixed);
    }
  }
}

function monthShortLabel(ym: string): string {
  const [y, m] = ym.split("-");
  const names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const idx = Number(m) - 1;
  return `${names[idx] ?? m} '${(y ?? "").slice(2)}`;
}

function addMonths(ym: string, offset: number): string {
  const [yStr, mStr] = ym.split("-");
  const total = Number(yStr) * 12 + (Number(mStr) - 1) + offset;
  const ny = Math.floor(total / 12);
  const nm = (total % 12) + 1;
  return `${ny}-${String(nm).padStart(2, "0")}`;
}

function isoWeekKey(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr.slice(0, 7);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function orderNetSales(order: OrderRecord): number {
  const raw = order.items.reduce((s, it) => s + it.qty * it.unitPriceKgs, 0);
  return Math.max(0, raw - (order.discountKgs || 0));
}

function orderCogs(order: OrderRecord): number {
  return order.items.reduce((s, it) => s + it.qty * it.unitLandedCostKgs, 0);
}

function orderUnits(order: OrderRecord): number {
  return order.items.reduce((s, it) => s + it.qty, 0);
}

function interpolatePayback(
  values: number[],
  target: number
): number | null {
  if (target <= 0) return 0;
  let prev = 0;
  for (let i = 0; i < values.length; i++) {
    const curr = values[i];
    if (curr >= target) {
      const delta = curr - prev;
      const frac = delta > 0 ? (target - prev) / delta : 0;
      return round1(i + Math.max(0, Math.min(1, frac)));
    }
    prev = curr;
  }
  return null;
}

export function runScenario(
  assumptions: ScenarioAssumptions,
  totalCapexKgs: number,
  tax: TaxConfig,
  discountRateAnnualPct: number
): ScenarioSummary {
  const horizon = Math.max(3, Math.min(36, Math.round(assumptions.horizonMonths || 12)));
  const fxRatio =
    assumptions.baseCnyToKgs > 0
      ? assumptions.cnyToKgs / assumptions.baseCnyToKgs
      : 1;
  // ~70% of landed cost is China purchase price in CNY; ~30% is USD cargo + local packaging
  const effectiveLandedCost = Math.max(
    0,
    assumptions.avgLandedCostKgs * (0.7 * fxRatio + 0.3)
  );
  const returnMult = 1 - Math.max(0, Math.min(50, assumptions.returnRatePct)) / 100;
  const monthlyDiscountRate = Math.pow(1 + Math.max(0, discountRateAnnualPct) / 100, 1 / 12) - 1;

  const months: ScenarioProjectionMonth[] = [];
  let cumCF = 0;
  let cumDCF = 0;

  let totalRevenueKgs = 0;
  let totalCogsKgs = 0;
  let totalGrossProfitKgs = 0;
  let totalOpexKgs = 0;
  let totalEbitdaKgs = 0;
  let totalTaxesKgs = 0;
  let totalNetProfitKgs = 0;

  for (let m = 1; m <= horizon; m++) {
    const growthFactor = Math.pow(1 + assumptions.monthlyOrderGrowthPct / 100, m - 1);
    const orders = Math.max(0, assumptions.monthlyOrders * growthFactor);
    const grossUnits = orders * Math.max(0.1, assumptions.avgItemsPerOrder);
    const netUnits = grossUnits * returnMult;

    const revenue = round0(netUnits * assumptions.avgRetailPriceKgs);
    const cogs = round0(netUnits * effectiveLandedCost);
    const grossProfit = revenue - cogs;

    const variableOpex = round0(revenue * (Math.max(0, assumptions.variableCostPctOfRev) / 100));
    const opex = round0(
      Math.max(0, assumptions.monthlyAdSpendKgs) +
        Math.max(0, assumptions.monthlyFixedOpexKgs) +
        variableOpex
    );

    const ebitda = grossProfit - opex;
    const taxes = computeMonthlyTax(revenue, ebitda, tax);
    const netProfit = ebitda - taxes;

    cumCF += netProfit;
    const discFactor = Math.pow(1 + monthlyDiscountRate, m);
    cumDCF += netProfit / discFactor;

    totalRevenueKgs += revenue;
    totalCogsKgs += cogs;
    totalGrossProfitKgs += grossProfit;
    totalOpexKgs += opex;
    totalEbitdaKgs += ebitda;
    totalTaxesKgs += taxes;
    totalNetProfitKgs += netProfit;

    months.push({
      month: m,
      label: `M${m}`,
      orders: round1(orders),
      units: round1(netUnits),
      revenueKgs: revenue,
      cogsKgs: cogs,
      grossProfitKgs: grossProfit,
      opexKgs: opex,
      ebitdaKgs: ebitda,
      taxesKgs: taxes,
      netProfitKgs: netProfit,
      cumulativeCashFlowKgs: round0(cumCF),
      cumulativeDiscountedCashFlowKgs: round0(cumDCF),
    });
  }

  // If payback wasn't reached inside horizon, extend virtually up to 60m at final-month run rate
  const cfSeries = months.map((x) => x.cumulativeCashFlowKgs);
  const dcfSeries = months.map((x) => x.cumulativeDiscountedCashFlowKgs);
  let extCF = cumCF;
  let extDCF = cumDCF;
  const lastMonthlyNet = months[months.length - 1]?.netProfitKgs ?? 0;
  if (totalCapexKgs > 0 && lastMonthlyNet > 0 && (extCF < totalCapexKgs || extDCF < totalCapexKgs)) {
    for (let m = horizon + 1; m <= 60; m++) {
      extCF += lastMonthlyNet;
      extDCF += lastMonthlyNet / Math.pow(1 + monthlyDiscountRate, m);
      cfSeries.push(round0(extCF));
      dcfSeries.push(round0(extDCF));
      if (extCF >= totalCapexKgs && extDCF >= totalCapexKgs) break;
    }
  }

  const simplePaybackMonths = interpolatePayback(cfSeries, totalCapexKgs);
  const discountedPaybackMonths = interpolatePayback(dcfSeries, totalCapexKgs);

  const totalCost = totalCogsKgs + totalOpexKgs;
  const rosPct = totalRevenueKgs > 0 ? round1((totalNetProfitKgs / totalRevenueKgs) * 100) : 0;
  const rocPct = totalCost > 0 ? round1((totalNetProfitKgs / totalCost) * 100) : 0;
  const roiPct = totalCapexKgs > 0 ? round1((totalNetProfitKgs / totalCapexKgs) * 100) : 0;

  // Break-even for Month 1 unit economics
  const fixedMonthly =
    Math.max(0, assumptions.monthlyFixedOpexKgs) +
    Math.max(0, assumptions.monthlyAdSpendKgs) +
    (tax.regime === "patent" || tax.regime === "custom" ? Math.max(0, tax.fixedMonthlyKgs) : 0);
  const revTaxRate =
    tax.regime === "unified_2"
      ? 0.02
      : tax.regime === "unified_4"
        ? 0.04
        : tax.regime === "custom"
          ? Math.max(0, tax.revenueRatePct) / 100
          : 0;
  const varRate = Math.max(0, assumptions.variableCostPctOfRev) / 100 + revTaxRate;
  const cmPerUnit = assumptions.avgRetailPriceKgs * (1 - varRate) - effectiveLandedCost;
  const breakEvenUnitsPerMonth = cmPerUnit > 0 ? Math.ceil(fixedMonthly / cmPerUnit) : null;
  const breakEvenRevenueKgsPerMonth =
    breakEvenUnitsPerMonth !== null
      ? round0(breakEvenUnitsPerMonth * assumptions.avgRetailPriceKgs)
      : null;

  return {
    id: assumptions.id,
    label: assumptions.label,
    assumptions: { ...assumptions, horizonMonths: horizon },
    totalRevenueKgs,
    totalCogsKgs,
    totalGrossProfitKgs,
    totalOpexKgs,
    totalEbitdaKgs,
    totalTaxesKgs,
    totalNetProfitKgs,
    avgMonthlyNetProfitKgs: round0(totalNetProfitKgs / horizon),
    rosPct,
    rocPct,
    roiPct,
    simplePaybackMonths,
    discountedPaybackMonths,
    breakEvenUnitsPerMonth,
    breakEvenRevenueKgsPerMonth,
    months,
  };
}

export function computeFinanceOverview(
  financeDb: FinanceDatabase,
  sourcingDb: SourcingDatabase,
  referenceDateIso?: string
): FinanceOverview {
  const { settings, capex, opex, batches, orders } = financeDb;

  const effectiveSettings = settings.useSourcingFx
    ? sourcingDb.settings
    : {
        ...sourcingDb.settings,
        cnyToKgs: settings.cnyToKgsOverride || sourcingDb.settings.cnyToKgs,
        usdToKgs: settings.usdToKgsOverride || sourcingDb.settings.usdToKgs,
      };

  // 1. Catalog items enriched with live landed cost from Sourcing
  const catalogItems: EnrichedSourcingCatalogItem[] = sourcingDb.items
    .filter((i) => i.status !== "rejected")
    .map((item) => {
      const calc = computeLandedCost(
        item.priceCny,
        item.weightKg,
        item.targetRetailKgs,
        effectiveSettings,
        item.trendFit,
        3.5
      );
      return {
        id: item.id,
        title: item.title,
        category: item.category,
        status: item.status,
        supplierName: item.supplierName,
        priceCny: item.priceCny,
        weightKg: item.weightKg,
        landedCostKgs: calc.landedCostKgs,
        targetRetailKgs: calc.targetRetailKgs,
        profitKgs: calc.profitKgs,
        marginPct: calc.marginPct,
        markupPct: calc.markupPct,
        meetsMarginTarget: calc.meetsMarginTarget,
        orderedQty: item.arrivalQc?.orderedQty || 0,
        receivedQty: item.arrivalQc?.receivedQty || 0,
        defectiveQty: item.arrivalQc?.defectiveQty || 0,
        isDemo: item.isDemo,
      };
    });

  // 2. Collect all distinct months across orders and opex
  const monthSet = new Set<string>();
  for (const o of orders) {
    if (o.date && o.date.length >= 7) monthSet.add(o.date.slice(0, 7));
  }
  for (const e of opex) {
    if (e.month && e.month.length >= 7) monthSet.add(e.month.slice(0, 7));
  }
  const sortedMonths = [...monthSet].sort();
  const periodMonthsCount = Math.max(1, sortedMonths.length);

  // Determine reference date for dead stock aging
  const latestOrderDate = orders
    .map((o) => o.date)
    .filter(Boolean)
    .sort()
    .at(-1);
  const refDateStr = referenceDateIso ?? latestOrderDate ?? new Date().toISOString().slice(0, 10);
  const refDateMs = new Date(`${refDateStr}T00:00:00Z`).getTime();

  // 3. Aggregate orders by month, week, day
  const monthOrders = new Map<string, OrderRecord[]>();
  const weekOrders = new Map<string, OrderRecord[]>();
  const dayOrders = new Map<string, OrderRecord[]>();

  let revenueKgs = 0;
  let refundsKgs = 0;
  let cogsKgs = 0;
  let paidOrdersCount = 0;
  let refundedOrReturnedCount = 0;
  let unitsSoldTotal = 0;
  let newCustomersCount = 0;

  for (const order of orders) {
    const ym = order.date.slice(0, 7);
    const wk = isoWeekKey(order.date);
    const dy = order.date.slice(0, 10);

    if (!monthOrders.has(ym)) monthOrders.set(ym, []);
    monthOrders.get(ym)!.push(order);
    if (!weekOrders.has(wk)) weekOrders.set(wk, []);
    weekOrders.get(wk)!.push(order);
    if (!dayOrders.has(dy)) dayOrders.set(dy, []);
    dayOrders.get(dy)!.push(order);

    const net = orderNetSales(order);
    if (order.status === "paid") {
      revenueKgs += net;
      cogsKgs += orderCogs(order);
      paidOrdersCount += 1;
      unitsSoldTotal += orderUnits(order);
      if (order.isNewCustomer) newCustomersCount += 1;
    } else {
      refundsKgs += net;
      refundedOrReturnedCount += 1;
    }
  }

  const grossOrdersKgs = revenueKgs + refundsKgs;
  const grossProfitKgs = revenueKgs - cogsKgs;
  const grossMarginPct = revenueKgs > 0 ? round1((grossProfitKgs / revenueKgs) * 100) : 0;

  // 4. OPEX by month & category (smart fallback to order-level delivery_subsidy / payment_fees if no manual entry in that month)
  const opexByCategory = emptyOpexRecord();
  const opexMonthly: OpexMonthBreakdown[] = [];
  let fixedOpexTotal = 0;
  let variableOpexTotal = 0;

  const monthlyOpexMap = new Map<string, number>();

  for (const ym of sortedMonths) {
    const entries = opex.filter((e) => e.month === ym);
    const catTotals = emptyOpexRecord();
    let hasManualDelivery = false;
    let hasManualPaymentFee = false;

    for (const entry of entries) {
      const amt = Math.max(0, Number(entry.amountKgs) || 0);
      catTotals[entry.category] += amt;
      if (entry.fixed) fixedOpexTotal += amt;
      else variableOpexTotal += amt;
      if (entry.category === "delivery_subsidy") hasManualDelivery = true;
      if (entry.category === "payment_fees") hasManualPaymentFee = true;
    }

    const mOrders = (monthOrders.get(ym) ?? []).filter((o) => o.status === "paid");
    if (!hasManualDelivery) {
      const autoDel = mOrders.reduce((s, o) => s + (o.deliverySubsidyKgs || 0), 0);
      catTotals.delivery_subsidy += autoDel;
      variableOpexTotal += autoDel;
    }
    if (!hasManualPaymentFee) {
      const autoFee = mOrders.reduce((s, o) => s + (o.paymentFeeKgs || 0), 0);
      catTotals.payment_fees += autoFee;
      variableOpexTotal += autoFee;
    }

    let monthTotal = 0;
    (Object.keys(catTotals) as OpexCategory[]).forEach((k) => {
      opexByCategory[k] += catTotals[k];
      monthTotal += catTotals[k];
    });

    monthlyOpexMap.set(ym, round0(monthTotal));
    opexMonthly.push({
      month: ym,
      label: monthShortLabel(ym),
      totalKgs: round0(monthTotal),
      byCategory: catTotals,
    });
  }

  const opexTotalKgs = round0(
    Object.values(opexByCategory).reduce((s, v) => s + v, 0)
  );

  // 5. Monthly Time Series + Totals for Taxes & Net Profit
  const timeSeriesByMonth: TimeSeriesPoint[] = [];
  let taxesKgs = 0;
  let otherExpensesKgs = 0;

  for (const ym of sortedMonths) {
    const mOrders = monthOrders.get(ym) ?? [];
    let mRev = 0;
    let mRef = 0;
    let mCogs = 0;
    let mPaidCount = 0;
    let mUnits = 0;
    for (const o of mOrders) {
      const net = orderNetSales(o);
      if (o.status === "paid") {
        mRev += net;
        mCogs += orderCogs(o);
        mPaidCount += 1;
        mUnits += orderUnits(o);
      } else {
        mRef += net;
      }
    }
    const mGross = mRev - mCogs;
    const mOpex = monthlyOpexMap.get(ym) ?? 0;
    const mEbitda = mGross - mOpex;
    const mTax = computeMonthlyTax(mRev, mEbitda, settings.tax);
    const mOther = round0(Math.max(0, settings.otherMonthlyNonOpKgs || 0));
    const mNet = mEbitda - mTax - mOther;

    taxesKgs += mTax;
    otherExpensesKgs += mOther;

    timeSeriesByMonth.push({
      key: ym,
      label: monthShortLabel(ym),
      revenueKgs: round0(mRev),
      refundsKgs: round0(mRef),
      cogsKgs: round0(mCogs),
      grossProfitKgs: round0(mGross),
      opexKgs: round0(mOpex),
      ebitdaKgs: round0(mEbitda),
      taxesKgs: round0(mTax),
      netProfitKgs: round0(mNet),
      ordersCount: mPaidCount,
      unitsSold: mUnits,
    });
  }

  const ebitdaKgs = round0(grossProfitKgs - opexTotalKgs);
  const operatingMarginPct = revenueKgs > 0 ? round1((ebitdaKgs / revenueKgs) * 100) : 0;
  const netProfitKgs = round0(ebitdaKgs - taxesKgs - otherExpensesKgs);

  // Weekly & Daily time series (allocate monthly OPEX/taxes proportionally by days/weeks in that month)
  const buildSubSeries = (
    bucketMap: Map<string, OrderRecord[]>,
    mode: "day" | "week"
  ): TimeSeriesPoint[] => {
    const keys = [...bucketMap.keys()].sort();
    // count how many buckets fall into each month so opex allocation sums cleanly
    const monthBucketCount = new Map<string, number>();
    const keyMonth = new Map<string, string>();
    for (const k of keys) {
      const firstDate = bucketMap.get(k)?.[0]?.date ?? k;
      const ym = firstDate.slice(0, 7);
      keyMonth.set(k, ym);
      monthBucketCount.set(ym, (monthBucketCount.get(ym) ?? 0) + 1);
    }

    return keys.map((k) => {
      const list = bucketMap.get(k) ?? [];
      let rev = 0;
      let ref = 0;
      let cogs = 0;
      let paid = 0;
      let units = 0;
      for (const o of list) {
        const net = orderNetSales(o);
        if (o.status === "paid") {
          rev += net;
          cogs += orderCogs(o);
          paid += 1;
          units += orderUnits(o);
        } else {
          ref += net;
        }
      }
      const ym = keyMonth.get(k) ?? "";
      const divisor = Math.max(1, monthBucketCount.get(ym) ?? 1);
      const opexShare = round0((monthlyOpexMap.get(ym) ?? 0) / divisor);
      const gross = rev - cogs;
      const ebitda = gross - opexShare;
      const taxShare =
        settings.tax.regime === "patent"
          ? round0(Math.max(0, settings.tax.fixedMonthlyKgs) / divisor)
          : computeMonthlyTax(rev, ebitda, settings.tax);
      const net = ebitda - taxShare;
      const label = mode === "day" ? k.slice(5) : k.replace(/^\d{4}-/, "");
      return {
        key: k,
        label,
        revenueKgs: round0(rev),
        refundsKgs: round0(ref),
        cogsKgs: round0(cogs),
        grossProfitKgs: round0(gross),
        opexKgs: opexShare,
        ebitdaKgs: round0(ebitda),
        taxesKgs: taxShare,
        netProfitKgs: round0(net),
        ordersCount: paid,
        unitsSold: units,
      };
    });
  };

  const timeSeriesByWeek = buildSubSeries(weekOrders, "week");
  const timeSeriesByDay = buildSubSeries(dayOrders, "day");

  // 6. CAPEX & Payback Period (Simple + Discounted)
  const capexByCategory = emptyCapexRecord();
  let totalCapexKgs = 0;
  for (const c of capex) {
    const amt = Math.max(0, Number(c.amountKgs) || 0);
    capexByCategory[c.category] += amt;
    totalCapexKgs += amt;
  }
  totalCapexKgs = round0(totalCapexKgs);

  const monthlyDiscountRate =
    Math.pow(1 + Math.max(0, settings.discountRateAnnualPct) / 100, 1 / 12) - 1;

  const cumulativeCashFlow: CumulativeCashPoint[] = [];
  let cumCF = 0;
  let cumDCF = 0;

  timeSeriesByMonth.forEach((pt, idx) => {
    const t = idx + 1;
    cumCF += pt.netProfitKgs;
    cumDCF += pt.netProfitKgs / Math.pow(1 + monthlyDiscountRate, t);
    cumulativeCashFlow.push({
      monthIndex: t,
      month: pt.key,
      label: pt.label,
      monthlyNetCashFlowKgs: pt.netProfitKgs,
      cumulativeCashFlowKgs: round0(cumCF),
      cumulativeDiscountedCashFlowKgs: round0(cumDCF),
      netCumulativePositionKgs: round0(cumCF - totalCapexKgs),
      isProjected: false,
    });
  });

  const histPayback = interpolatePayback(
    cumulativeCashFlow.map((p) => p.cumulativeCashFlowKgs),
    totalCapexKgs
  );
  const paybackReachedHistorically = histPayback !== null && totalCapexKgs > 0;

  // If payback isn't reached yet in historical months, project forward using trailing 3 full months run-rate
  const fullMonthsForRunRate =
    timeSeriesByMonth.length >= 2
      ? timeSeriesByMonth.slice(Math.max(0, timeSeriesByMonth.length - 4), -1)
      : timeSeriesByMonth;
  const runRatePool = fullMonthsForRunRate.length > 0 ? fullMonthsForRunRate : timeSeriesByMonth;
  const runRateMonthlyNet =
    runRatePool.length > 0
      ? round0(runRatePool.reduce((s, p) => s + p.netProfitKgs, 0) / runRatePool.length)
      : 0;

  if (
    totalCapexKgs > 0 &&
    runRateMonthlyNet > 0 &&
    (cumCF < totalCapexKgs || cumDCF < totalCapexKgs)
  ) {
    const lastYm = sortedMonths.at(-1) ?? new Date().toISOString().slice(0, 7);
    let step = 1;
    while ((cumCF < totalCapexKgs || cumDCF < totalCapexKgs) && step <= 36) {
      const t = timeSeriesByMonth.length + step;
      const ym = addMonths(lastYm, step);
      cumCF += runRateMonthlyNet;
      cumDCF += runRateMonthlyNet / Math.pow(1 + monthlyDiscountRate, t);
      cumulativeCashFlow.push({
        monthIndex: t,
        month: ym,
        label: `${monthShortLabel(ym)}*`,
        monthlyNetCashFlowKgs: runRateMonthlyNet,
        cumulativeCashFlowKgs: round0(cumCF),
        cumulativeDiscountedCashFlowKgs: round0(cumDCF),
        netCumulativePositionKgs: round0(cumCF - totalCapexKgs),
        isProjected: true,
      });
      step++;
      // Show 1 extra month after both PP and DPP cross CAPEX for clean visual framing
      if (cumCF >= totalCapexKgs && cumDCF >= totalCapexKgs) {
        const nextYm = addMonths(lastYm, step);
        const nt = timeSeriesByMonth.length + step;
        cumCF += runRateMonthlyNet;
        cumDCF += runRateMonthlyNet / Math.pow(1 + monthlyDiscountRate, nt);
        cumulativeCashFlow.push({
          monthIndex: nt,
          month: nextYm,
          label: `${monthShortLabel(nextYm)}*`,
          monthlyNetCashFlowKgs: runRateMonthlyNet,
          cumulativeCashFlowKgs: round0(cumCF),
          cumulativeDiscountedCashFlowKgs: round0(cumDCF),
          netCumulativePositionKgs: round0(cumCF - totalCapexKgs),
          isProjected: true,
        });
        break;
      }
    }
  }

  const simplePaybackMonths = interpolatePayback(
    cumulativeCashFlow.map((p) => p.cumulativeCashFlowKgs),
    totalCapexKgs
  );
  const discountedPaybackMonths = interpolatePayback(
    cumulativeCashFlow.map((p) => p.cumulativeDiscountedCashFlowKgs),
    totalCapexKgs
  );

  // 7. Profitability ratios ("Оба типа рентабельностей")
  const totalCostBase = cogsKgs + opexTotalKgs;
  const rosPct = revenueKgs > 0 ? round1((netProfitKgs / revenueKgs) * 100) : 0;
  const rocPct = totalCostBase > 0 ? round1((netProfitKgs / totalCostBase) * 100) : 0;
  const roiPct = totalCapexKgs > 0 ? round1((netProfitKgs / totalCapexKgs) * 100) : 0;
  const annualizedRoiPct = round1(roiPct * (12 / periodMonthsCount));

  // 8. Product & Category unit economics
  const productMap = new Map<
    string,
    {
      key: string;
      sourcingItemId?: string;
      title: string;
      category: Category;
      unitsSold: number;
      revenueKgs: number;
      cogsKgs: number;
    }
  >();

  for (const order of orders) {
    if (order.status !== "paid") continue;
    const grossSum = order.items.reduce((s, it) => s + it.qty * it.unitPriceKgs, 0);
    const discRatio = grossSum > 0 ? Math.max(0, 1 - (order.discountKgs || 0) / grossSum) : 1;

    for (const line of order.items) {
      const key = line.sourcingItemId || `custom:${line.title.toLowerCase()}`;
      const existing = productMap.get(key) ?? {
        key,
        sourcingItemId: line.sourcingItemId,
        title: line.title,
        category: line.category,
        unitsSold: 0,
        revenueKgs: 0,
        cogsKgs: 0,
      };
      existing.unitsSold += line.qty;
      existing.revenueKgs += line.qty * line.unitPriceKgs * discRatio;
      existing.cogsKgs += line.qty * line.unitLandedCostKgs;
      productMap.set(key, existing);
    }
  }

  const productMetrics: ProductFinanceMetrics[] = [...productMap.values()]
    .map((p) => {
      const rev = round0(p.revenueKgs);
      const cogs = round0(p.cogsKgs);
      const gp = rev - cogs;
      const avgRetail = p.unitsSold > 0 ? round0(rev / p.unitsSold) : 0;
      const avgLanded = p.unitsSold > 0 ? round0(cogs / p.unitsSold) : 0;
      const marginPct = rev > 0 ? round1((gp / rev) * 100) : 0;
      const markupPct = cogs > 0 ? round1((gp / cogs) * 100) : 0;
      return {
        key: p.key,
        sourcingItemId: p.sourcingItemId,
        title: p.title,
        category: p.category,
        unitsSold: p.unitsSold,
        revenueKgs: rev,
        cogsKgs: cogs,
        grossProfitKgs: gp,
        avgRetailKgs: avgRetail,
        avgLandedKgs: avgLanded,
        marginPct,
        markupPct,
      };
    })
    .sort((a, b) => b.revenueKgs - a.revenueKgs);

  const catMap = new Map<
    Category,
    {
      itemsCount: number;
      unitsSold: number;
      revenueKgs: number;
      cogsKgs: number;
    }
  >();

  for (const p of productMetrics) {
    const cur = catMap.get(p.category) ?? {
      itemsCount: 0,
      unitsSold: 0,
      revenueKgs: 0,
      cogsKgs: 0,
    };
    cur.itemsCount += 1;
    cur.unitsSold += p.unitsSold;
    cur.revenueKgs += p.revenueKgs;
    cur.cogsKgs += p.cogsKgs;
    catMap.set(p.category, cur);
  }

  // Also include catalog categories with 0 sales so every sourced category is represented
  for (const item of catalogItems) {
    if (!catMap.has(item.category)) {
      catMap.set(item.category, { itemsCount: 1, unitsSold: 0, revenueKgs: 0, cogsKgs: 0 });
    }
  }

  const categoryMetrics: CategoryFinanceMetrics[] = [...catMap.entries()]
    .map(([category, v]) => {
      const gp = v.revenueKgs - v.cogsKgs;
      let avgMarginPct = v.revenueKgs > 0 ? round1((gp / v.revenueKgs) * 100) : 0;
      let avgMarkupPct = v.cogsKgs > 0 ? round1((gp / v.cogsKgs) * 100) : 0;
      if (v.unitsSold === 0) {
        const catCatalog = catalogItems.filter((c) => c.category === category);
        if (catCatalog.length > 0) {
          avgMarginPct = round1(
            catCatalog.reduce((s, c) => s + c.marginPct, 0) / catCatalog.length
          );
          avgMarkupPct = round1(
            catCatalog.reduce((s, c) => s + c.markupPct, 0) / catCatalog.length
          );
        }
      }
      return {
        category,
        label: CATEGORY_LABELS[category] ?? category,
        itemsCount: v.itemsCount,
        unitsSold: v.unitsSold,
        revenueKgs: round0(v.revenueKgs),
        cogsKgs: round0(v.cogsKgs),
        grossProfitKgs: round0(gp),
        avgMarginPct,
        avgMarkupPct,
      };
    })
    .sort((a, b) => b.avgMarginPct - a.avgMarginPct);

  // Portfolio average margin vs markup
  const avgMarginPct =
    revenueKgs > 0
      ? round1(((revenueKgs - cogsKgs) / revenueKgs) * 100)
      : catalogItems.length > 0
        ? round1(catalogItems.reduce((s, c) => s + c.marginPct, 0) / catalogItems.length)
        : 0;
  const avgMarkupPct =
    cogsKgs > 0
      ? round1(((revenueKgs - cogsKgs) / cogsKgs) * 100)
      : catalogItems.length > 0
        ? round1(catalogItems.reduce((s, c) => s + c.markupPct, 0) / catalogItems.length)
        : 0;

  // 9. Purchase Batches: sell-through, defect rate, inventory value, dead stock (60/90 days)
  const batchSoldQty = new Map<string, number>();
  const batchRevMap = new Map<string, number>();
  const batchLastSaleDate = new Map<string, string>();

  for (const order of orders) {
    if (order.status !== "paid") continue;
    for (const line of order.items) {
      let targetBatchId = line.batchId;
      if (!targetBatchId && line.sourcingItemId) {
        targetBatchId = batches.find((b) => b.sourcingItemId === line.sourcingItemId)?.id;
      }
      if (!targetBatchId) continue;
      batchSoldQty.set(targetBatchId, (batchSoldQty.get(targetBatchId) ?? 0) + line.qty);
      batchRevMap.set(
        targetBatchId,
        (batchRevMap.get(targetBatchId) ?? 0) + line.qty * line.unitPriceKgs
      );
      const prevDate = batchLastSaleDate.get(targetBatchId);
      if (!prevDate || order.date > prevDate) {
        batchLastSaleDate.set(targetBatchId, order.date);
      }
    }
  }

  let inventoryValueKgs = 0;
  let deadStock60dKgs = 0;
  let deadStock90dKgs = 0;
  let deadStock60dUnits = 0;
  let deadStock90dUnits = 0;
  let totalReceivedUnits = 0;
  let totalDefectiveUnits = 0;

  const batchMetrics: BatchMetrics[] = batches.map((b) => {
    const sellableQty = Math.max(0, b.receivedQty - b.defectiveQty);
    const soldQty = Math.min(sellableQty, batchSoldQty.get(b.id) ?? 0);
    const remainingQty = Math.max(0, sellableQty - soldQty);
    const sellThroughPct = sellableQty > 0 ? round1((soldQty / sellableQty) * 100) : 0;
    const defectRatePct = b.receivedQty > 0 ? round1((b.defectiveQty / b.receivedQty) * 100) : 0;
    const stockValueKgs = round0(remainingQty * b.unitLandedCostKgs);

    const purchaseMs = new Date(`${b.purchaseDate}T00:00:00Z`).getTime();
    const daysSincePurchase = Number.isNaN(purchaseMs)
      ? 0
      : Math.max(0, Math.floor((refDateMs - purchaseMs) / 86400000));
    const lastSale = batchLastSaleDate.get(b.id);
    const lastSaleMs = lastSale ? new Date(`${lastSale}T00:00:00Z`).getTime() : purchaseMs;
    const daysSinceLastSale = Number.isNaN(lastSaleMs)
      ? daysSincePurchase
      : Math.max(0, Math.floor((refDateMs - lastSaleMs) / 86400000));

    let deadStockStatus: BatchMetrics["deadStockStatus"] = "healthy";
    if (remainingQty > 0) {
      if (
        (daysSincePurchase >= settings.deadStockCriticalDays && sellThroughPct < 55) ||
        daysSinceLastSale >= settings.deadStockCriticalDays
      ) {
        deadStockStatus = "dead_90d";
        deadStock90dKgs += stockValueKgs;
        deadStock90dUnits += remainingQty;
        deadStock60dKgs += stockValueKgs;
        deadStock60dUnits += remainingQty;
      } else if (
        (daysSincePurchase >= settings.deadStockWarningDays && sellThroughPct < 70) ||
        daysSinceLastSale >= settings.deadStockWarningDays
      ) {
        deadStockStatus = "slow_60d";
        deadStock60dKgs += stockValueKgs;
        deadStock60dUnits += remainingQty;
      }
    }

    inventoryValueKgs += stockValueKgs;
    totalReceivedUnits += b.receivedQty;
    totalDefectiveUnits += b.defectiveQty;

    return {
      id: b.id,
      code: b.code,
      name: b.name,
      category: b.category,
      supplierName: b.supplierName,
      purchaseDate: b.purchaseDate,
      daysSincePurchase,
      orderedQty: b.orderedQty,
      receivedQty: b.receivedQty,
      defectiveQty: b.defectiveQty,
      sellableQty,
      soldQty,
      remainingQty,
      sellThroughPct,
      defectRatePct,
      unitLandedCostKgs: b.unitLandedCostKgs,
      targetRetailKgs: b.targetRetailKgs,
      totalBatchCostKgs: b.totalBatchCostKgs,
      revenueGeneratedKgs: round0(batchRevMap.get(b.id) ?? 0),
      stockValueKgs,
      deadStockStatus,
      isDemo: b.isDemo,
    };
  });

  // Also include sourcing arrival QC defects if batches don't cover them
  for (const item of sourcingDb.items) {
    if (batches.some((b) => b.sourcingItemId === item.id)) continue;
    totalReceivedUnits += item.arrivalQc?.receivedQty || 0;
    totalDefectiveUnits += item.arrivalQc?.defectiveQty || 0;
  }

  // 10. Extra metrics: AOV, CAC, Return & Defect rate, Inventory Turnover, Cash on Hand
  const aovKgs = paidOrdersCount > 0 ? round0(revenueKgs / paidOrdersCount) : 0;
  const ordersPerMonth = round1(paidOrdersCount / periodMonthsCount);
  const cacKgs =
    newCustomersCount > 0 ? round0(opexByCategory.ads / newCustomersCount) : null;
  const totalOrdersCount = orders.length;
  const returnRatePct =
    totalOrdersCount > 0 ? round1((refundedOrReturnedCount / totalOrdersCount) * 100) : 0;
  const defectRatePct =
    totalReceivedUnits > 0 ? round1((totalDefectiveUnits / totalReceivedUnits) * 100) : 0;

  const annualizedCogs = cogsKgs * (12 / periodMonthsCount);
  const inventoryTurnoverAnnualized =
    inventoryValueKgs > 0 ? round1(annualizedCogs / inventoryValueKgs) : null;

  // Cash flow: Starting Cash - CAPEX + Cumulative Net Profit - Unsold Stock not already inside CAPEX
  const nonStockCapex = totalCapexKgs - capexByCategory.initial_stock;
  const totalBatchesPurchased = batches.reduce((s, b) => s + b.totalBatchCostKgs, 0);
  // Effective inventory cash outflow beyond initial stock CAPEX
  const extraStockOutflow = Math.max(0, totalBatchesPurchased - capexByCategory.initial_stock);
  // Free cash = startingCash - totalCapex - extraStockOutflow + (revenue - opex - taxes - other)
  // Note: revenue - cogs = grossProfit; cogs is non-cash expense for already-purchased stock!
  const freeCashKgs = round0(
    settings.startingCashKgs -
      nonStockCapex -
      Math.max(totalBatchesPurchased, capexByCategory.initial_stock) +
      (revenueKgs - opexTotalKgs - taxesKgs - otherExpensesKgs) -
      0 * extraStockOutflow
  );
  const totalCashAndStockKgs = round0(freeCashKgs + inventoryValueKgs);

  // 11. Break-Even Calculation & Curve
  const monthlyFixedOpexKgs = round0(
    fixedOpexTotal / periodMonthsCount +
      (settings.tax.regime === "patent" ? settings.tax.fixedMonthlyKgs : 0)
  );
  const avgPricePerUnitKgs =
    unitsSoldTotal > 0
      ? round0(revenueKgs / unitsSoldTotal)
      : catalogItems.length > 0
        ? round0(catalogItems.reduce((s, c) => s + c.targetRetailKgs, 0) / catalogItems.length)
        : 3800;
  const avgVariableCostPerUnitKgs =
    unitsSoldTotal > 0
      ? round0((cogsKgs + variableOpexTotal + (settings.tax.regime === "patent" ? 0 : taxesKgs)) / unitsSoldTotal)
      : catalogItems.length > 0
        ? round0(catalogItems.reduce((s, c) => s + c.landedCostKgs, 0) / catalogItems.length)
        : 1500;
  const contributionMarginPerUnitKgs = avgPricePerUnitKgs - avgVariableCostPerUnitKgs;
  const contributionMarginRatioPct =
    avgPricePerUnitKgs > 0
      ? round1((contributionMarginPerUnitKgs / avgPricePerUnitKgs) * 100)
      : 0;
  const breakEvenUnitsPerMonth =
    contributionMarginPerUnitKgs > 0
      ? Math.ceil(monthlyFixedOpexKgs / contributionMarginPerUnitKgs)
      : null;
  const breakEvenRevenueKgsPerMonth =
    breakEvenUnitsPerMonth !== null
      ? round0(breakEvenUnitsPerMonth * avgPricePerUnitKgs)
      : null;

  const currentMonthlyUnits = round1(unitsSoldTotal / periodMonthsCount);
  const currentMonthlyRevenueKgs = round0(revenueKgs / periodMonthsCount);
  const safetyMarginPct =
    breakEvenRevenueKgsPerMonth !== null && currentMonthlyRevenueKgs > 0
      ? round1(((currentMonthlyRevenueKgs - breakEvenRevenueKgsPerMonth) / currentMonthlyRevenueKgs) * 100)
      : null;

  const maxCurveUnits = Math.max(
    40,
    Math.ceil(Math.max((breakEvenUnitsPerMonth ?? 30) * 1.8, currentMonthlyUnits * 1.45))
  );
  const steps = 8;
  const curve = Array.from({ length: steps + 1 }, (_, i) => {
    const units = Math.round((maxCurveUnits * i) / steps);
    return {
      units,
      revenueKgs: round0(units * avgPricePerUnitKgs),
      totalCostKgs: round0(monthlyFixedOpexKgs + units * avgVariableCostPerUnitKgs),
      fixedCostKgs: monthlyFixedOpexKgs,
    };
  });

  const breakEven: BreakEvenPoint = {
    monthlyFixedOpexKgs,
    avgPricePerUnitKgs,
    avgVariableCostPerUnitKgs,
    contributionMarginPerUnitKgs,
    contributionMarginRatioPct,
    breakEvenUnitsPerMonth,
    breakEvenRevenueKgsPerMonth,
    currentMonthlyUnits,
    currentMonthlyRevenueKgs,
    safetyMarginPct,
    curve,
  };

  // 12. Scenarios (Pessimistic / Base / Optimistic)
  const capexForScenarios = totalCapexKgs > 0 ? totalCapexKgs : 245000;
  const scenarios = {
    pessimistic: runScenario(
      settings.scenarios.pessimistic,
      capexForScenarios,
      settings.tax,
      settings.discountRateAnnualPct
    ),
    base: runScenario(
      settings.scenarios.base,
      capexForScenarios,
      settings.tax,
      settings.discountRateAnnualPct
    ),
    optimistic: runScenario(
      settings.scenarios.optimistic,
      capexForScenarios,
      settings.tax,
      settings.discountRateAnnualPct
    ),
  };

  return {
    generatedAt: new Date().toISOString(),
    effectiveFx: {
      cnyToKgs: effectiveSettings.cnyToKgs,
      usdToKgs: effectiveSettings.usdToKgs,
      source: settings.useSourcingFx ? "sourcing" : "override",
      sourcingSettings: sourcingDb.settings,
    },
    periodMonthsCount,
    revenueKgs: round0(revenueKgs),
    grossOrdersKgs: round0(grossOrdersKgs),
    refundsKgs: round0(refundsKgs),
    cogsKgs: round0(cogsKgs),
    grossProfitKgs: round0(grossProfitKgs),
    grossMarginPct,
    opexTotalKgs,
    opexByCategory,
    ebitdaKgs,
    operatingMarginPct,
    taxesKgs: round0(taxesKgs),
    otherExpensesKgs: round0(otherExpensesKgs),
    netProfitKgs,
    totalCapexKgs,
    capexByCategory,
    simplePaybackMonths,
    discountedPaybackMonths,
    paybackReachedHistorically,
    rosPct,
    rocPct,
    roiPct,
    annualizedRoiPct,
    avgMarginPct,
    avgMarkupPct,
    aovKgs,
    ordersTotal: totalOrdersCount,
    paidOrdersCount,
    ordersPerMonth,
    unitsSoldTotal,
    newCustomersCount,
    cacKgs,
    returnRatePct,
    defectRatePct,
    inventoryValueKgs: round0(inventoryValueKgs),
    inventoryTurnoverAnnualized,
    deadStock60dKgs: round0(deadStock60dKgs),
    deadStock90dKgs: round0(deadStock90dKgs),
    deadStock60dUnits,
    deadStock90dUnits,
    startingCashKgs: settings.startingCashKgs,
    freeCashKgs,
    totalCashAndStockKgs,
    timeSeriesByDay,
    timeSeriesByWeek,
    timeSeriesByMonth,
    opexMonthly,
    cumulativeCashFlow,
    breakEven,
    productMetrics,
    categoryMetrics,
    batchMetrics,
    catalogItems,
    scenarios,
  };
}
