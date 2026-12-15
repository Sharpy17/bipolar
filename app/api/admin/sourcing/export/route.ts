import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse, optionsResponse } from "@/lib/sourcing/api";
import { computeLandedCost, computeSupplierTrust } from "@/lib/sourcing/calc";
import { readDb } from "@/lib/sourcing/store";

export async function OPTIONS() {
  return optionsResponse();
}

/**
 * Clean JSON export ready to import into KOLOKO online store + financial model later.
 */
export async function GET(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;
  const db = readDb();
  const items = db.items.map((item) => {
    const supplier = db.suppliers.find((s) => s.id === item.supplierId);
    const trust = computeSupplierTrust(supplier, db.items);
    const metrics = computeLandedCost(
      item.priceCny,
      item.weightKg,
      item.targetRetailKgs,
      db.settings,
      item.trendFit,
      trust
    );
    return {
      ...item,
      landedCostKgs: metrics.landedCostKgs,
      expectedMarginPct: metrics.marginPct,
      dealScore: metrics.dealScore,
    };
  });

  return jsonResponse({
    exportedAt: new Date().toISOString(),
    source: "koloko-admin-sourcing",
    settings: db.settings,
    suppliers: db.suppliers,
    items,
  });
}
