import { NextRequest } from "next/server";
import {
  checkApiAuth,
  jsonResponse,
  optionsResponse,
} from "@/lib/sourcing/api";
import {
  computeLandedCost,
  computeSupplierTrust,
  detectPlatform,
  getCategoryDefaults,
} from "@/lib/sourcing/calc";
import {
  clearDemoItems,
  newId,
  readDb,
  upsertSupplierByName,
  writeDb,
} from "@/lib/sourcing/store";
import { Category, SourcingItem, Status } from "@/lib/sourcing/types";
import { translateItemFields } from "@/lib/sourcing/translate";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;
  const db = readDb();
  const enriched = db.items.map((item) => {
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
    return { ...item, metrics };
  });

  return jsonResponse({
    items: enriched,
    suppliers: db.suppliers,
    settings: db.settings,
  });
}

export async function POST(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const body = await req.json();
  const db = readDb();
  const category: Category = body.category || "hoodies";
  const defaults = getCategoryDefaults(category);
  const url = String(body.url || "").trim();
  const platform = body.platform || detectPlatform(url);
  const translated = await translateItemFields({
    title: String(body.title || "Untitled item").trim(),
    titleZh: body.titleZh ? String(body.titleZh).trim() : undefined,
    supplierName: String(body.supplierName || "").trim(),
    materialNotes: String(body.materialNotes || ""),
    sizeChartNotes: String(body.sizeChartNotes || ""),
  });

  const supplierName = translated.supplierName || "";

  const supplier = supplierName
    ? upsertSupplierByName(db, supplierName, platform, {
        yearsOnPlatform: body.supplierYears,
        platformRating: body.supplierRating,
      })
    : undefined;

  const status: Status =
    body.status === "accepted" || body.status === "rejected"
      ? body.status
      : "pending";

  const now = new Date().toISOString();
  const item: SourcingItem = {
    id: newId("item"),
    title: translated.title || "Untitled item",
    titleZh: translated.titleZh,
    category,
    status,
    sourceKind: body.sourceKind === "inspo" ? "inspo" : "factory",
    platform,
    url,
    supplierId: supplier?.id,
    supplierName,
    supplierYears: body.supplierYears ? Number(body.supplierYears) : undefined,
    supplierRating: body.supplierRating ? Number(body.supplierRating) : undefined,
    supplierSales: body.supplierSales ? String(body.supplierSales) : undefined,
    priceCny: Number(body.priceCny) || 0,
    moqTiers: Array.isArray(body.moqTiers) ? body.moqTiers : [],
    weightKg:
      body.weightKg !== undefined ? Number(body.weightKg) : defaults.defaultWeightKg,
    targetRetailKgs:
      body.targetRetailKgs !== undefined
        ? Number(body.targetRetailKgs)
        : defaults.defaultRetailKgs,
    cottonPct: body.cottonPct ? Number(body.cottonPct) : undefined,
    gsm: body.gsm ? Number(body.gsm) : undefined,
    materialNotes: translated.materialNotes || "",
    sizes: Array.isArray(body.sizes) ? body.sizes : ["M", "L", "XL"],
    sizeChartNotes: translated.sizeChartNotes || "",
    trendFit: Math.min(5, Math.max(1, Number(body.trendFit) || 3)),
    notes: String(body.notes || ""),
    tags: Array.isArray(body.tags) ? body.tags : [],
    photos: Array.isArray(body.photos) ? body.photos : [],
    candidates: Array.isArray(body.candidates) ? body.candidates : [],
    sampleQc: body.sampleQc || { checks: {}, notes: "", passed: null },
    arrivalQc: body.arrivalQc || {
      orderedQty: 0,
      receivedQty: 0,
      defectiveQty: 0,
      notes: "",
    },
    capturedVia: body.capturedVia || "web",
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };

  db.items.unshift(item);
  writeDb(db);

  const trust = computeSupplierTrust(supplier, db.items);
  const metrics = computeLandedCost(
    item.priceCny,
    item.weightKg,
    item.targetRetailKgs,
    db.settings,
    item.trendFit,
    trust
  );

  return jsonResponse({ item: { ...item, metrics } }, 201);
}

export async function DELETE(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const demoOnly = req.nextUrl.searchParams.get("demo") === "true";
  if (!demoOnly) {
    return jsonResponse({ error: "Specify ?demo=true to clear demo items" }, 400);
  }
  const removed = clearDemoItems();
  return jsonResponse({ removed });
}
