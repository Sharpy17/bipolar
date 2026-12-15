import {
  CATEGORIES,
  Category,
  Platform,
  SourcingItem,
  SourcingSettings,
  Supplier,
} from "./types";

export interface LandedCostBreakdown {
  unitKgs: number;
  agentFeeKgs: number;
  cargoKgs: number;
  customsKgs: number;
  packagingKgs: number;
  landedCostKgs: number;
  targetRetailKgs: number;
  profitKgs: number;
  marginPct: number;
  markupPct: number;
  meetsMarginTarget: boolean;
  supplierTrust: number;
  dealScore: number; // 0 - 100
}

export function computeSupplierTrust(
  supplier: Supplier | undefined,
  allItems: SourcingItem[]
): number {
  if (!supplier) return 3.0;
  const linked = allItems.filter((i) => i.supplierId === supplier.id);
  let totalReceived = 0;
  let totalDefective = 0;
  for (const item of linked) {
    totalReceived += item.arrivalQc.receivedQty || 0;
    totalDefective += item.arrivalQc.defectiveQty || 0;
  }
  const defectRate =
    totalReceived > 0 ? totalDefective / totalReceived : null;

  // Base from communication + accuracy
  let score = (supplier.communicationScore + supplier.accuracyScore) / 2;

  // Bonus for years on platform
  if ((supplier.yearsOnPlatform ?? 0) >= 3) {
    score = Math.min(5, score + 0.3);
  }

  // Penalty/bonus for real arrival defect rate
  if (defectRate !== null) {
    if (defectRate <= 0.02) score = Math.min(5, score + 0.4);
    else if (defectRate > 0.1) score = Math.max(1, score - 1.2);
    else if (defectRate > 0.05) score = Math.max(1, score - 0.6);
  }

  return Math.round(score * 10) / 10;
}

export function computeLandedCost(
  priceCny: number,
  weightKg: number,
  targetRetailKgs: number,
  settings: SourcingSettings,
  trendFit = 3,
  supplierTrust = 3
): LandedCostBreakdown {
  const safePrice = Math.max(0, Number(priceCny) || 0);
  const safeWeight = Math.max(0, Number(weightKg) || 0);
  const safeRetail = Math.max(0, Number(targetRetailKgs) || 0);

  const unitKgs = safePrice * settings.cnyToKgs;
  const agentFeeKgs = unitKgs * (settings.agentFeePct / 100);
  const cargoKgs = safeWeight * settings.cargoUsdPerKg * settings.usdToKgs;
  const customsKgs = unitKgs * (settings.customsPct / 100);
  const packagingKgs = settings.packagingKgs;

  const landedCostKgs = Math.round(
    unitKgs + agentFeeKgs + cargoKgs + customsKgs + packagingKgs
  );
  const profitKgs = Math.round(safeRetail - landedCostKgs);
  const marginPct =
    safeRetail > 0 ? Math.round((profitKgs / safeRetail) * 1000) / 10 : 0;
  const markupPct =
    landedCostKgs > 0 ? Math.round((profitKgs / landedCostKgs) * 1000) / 10 : 0;

  const meetsMarginTarget = marginPct >= settings.minMarginPct;

  // Deal score (0-100):
  // 45% your taste (trendFit 1-5) — you pick what looks right!
  // 35% margin quality (0% -> 0, 65%+ -> full)
  // 20% supplier trust (1-5)
  const tastePart = (Math.min(5, Math.max(1, trendFit)) / 5) * 45;
  const marginPart = (Math.min(65, Math.max(0, marginPct)) / 65) * 35;
  const trustPart = (Math.min(5, Math.max(1, supplierTrust)) / 5) * 20;
  const dealScore = Math.round(tastePart + marginPart + trustPart);

  return {
    unitKgs: Math.round(unitKgs),
    agentFeeKgs: Math.round(agentFeeKgs),
    cargoKgs: Math.round(cargoKgs),
    customsKgs: Math.round(customsKgs),
    packagingKgs: Math.round(packagingKgs),
    landedCostKgs,
    targetRetailKgs: Math.round(safeRetail),
    profitKgs,
    marginPct,
    markupPct,
    meetsMarginTarget,
    supplierTrust,
    dealScore,
  };
}

export function detectPlatform(url: string): Platform {
  const u = (url || "").toLowerCase();
  if (u.includes("1688.com") || u.includes("/product/1688/")) return "1688";
  if (
    u.includes("taobao.com") ||
    u.includes("tmall.com") ||
    u.includes("tb.cn") ||
    u.includes("/product/taobao/") ||
    u.includes("/product/tmall/")
  )
    return "taobao";
  if (
    u.includes("pinduoduo.com") ||
    u.includes("yangkeduo.com") ||
    u.includes("/product/pinduoduo/") ||
    u.includes("/product/pdd/")
  )
    return "pinduoduo";
  if (u.includes("xiaohongshu.com") || u.includes("xhslink.com"))
    return "xiaohongshu";
  if (u.includes("douyin.com") || u.includes("iesdouyin.com")) return "douyin";
  return "other";
}

export function getCategoryDefaults(category: Category) {
  return (
    CATEGORIES.find((c) => c.id === category) ?? {
      id: "hoodies" as Category,
      label: "Hoodies & Sweats",
      defaultWeightKg: 0.85,
      defaultRetailKgs: 3900,
    }
  );
}

export function getSupplierStats(
  supplier: Supplier,
  allItems: SourcingItem[]
) {
  const linked = allItems.filter((i) => i.supplierId === supplier.id);
  const totalReceived = linked.reduce(
    (sum, i) => sum + (i.arrivalQc.receivedQty || 0),
    0
  );
  const totalDefective = linked.reduce(
    (sum, i) => sum + (i.arrivalQc.defectiveQty || 0),
    0
  );
  const defectRatePct =
    totalReceived > 0
      ? Math.round((totalDefective / totalReceived) * 1000) / 10
      : null;
  const trust = computeSupplierTrust(supplier, allItems);
  return {
    itemCount: linked.length,
    totalReceived,
    totalDefective,
    defectRatePct,
    trust,
  };
}
