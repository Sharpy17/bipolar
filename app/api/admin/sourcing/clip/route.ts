import { NextRequest } from "next/server";
import {
  checkApiAuth,
  extractChineseSpecs,
  jsonResponse,
  optionsResponse,
} from "@/lib/sourcing/api";
import {
  computeLandedCost,
  computeSupplierTrust,
  detectPlatform,
  getCategoryDefaults,
} from "@/lib/sourcing/calc";
import { newId, readDb, upsertSupplierByName, writeDb } from "@/lib/sourcing/store";
import { Category, ItemPhoto, SourcingItem } from "@/lib/sourcing/types";
import { translateItemFields } from "@/lib/sourcing/translate";

export async function OPTIONS() {
  return optionsResponse();
}

/**
 * Dedicated capture endpoint for the Chrome Extension and Telegram Bot.
 * - Auto-detects platform (1688, taobao, pinduoduo, xiaohongshu, douyin)
 * - Auto-extracts GSM, cotton %, CNY price from raw Chinese text / captions
 * - Optionally attaches photos to the most recently captured item (attachToLatest: true)
 * - Returns computed landed cost & margin so the extension/bot can reply immediately
 */
export async function POST(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const body = await req.json();
  const db = readDb();

  // Attach photos/notes to the most recently clipped item (great for Telegram multi-photo drops)
  if (body.attachToLatest && db.items.length > 0) {
    const target = db.items[0];
    const incomingPhotos: ItemPhoto[] = Array.isArray(body.photos)
      ? body.photos.map((p: Partial<ItemPhoto>) => ({
          id: newId("ph"),
          url: String(p.url || ""),
          kind: p.kind || "buyer",
          caption: p.caption,
        }))
      : [];
    target.photos = [...target.photos, ...incomingPhotos.filter((p) => p.url)];
    if (body.notes) {
      target.notes = target.notes
        ? `${target.notes}\n${String(body.notes)}`
        : String(body.notes);
    }
    target.updatedAt = new Date().toISOString();
    writeDb(db);

    const supplier = db.suppliers.find((s) => s.id === target.supplierId);
    const trust = computeSupplierTrust(supplier, db.items);
    const metrics = computeLandedCost(
      target.priceCny,
      target.weightKg,
      target.targetRetailKgs,
      db.settings,
      target.trendFit,
      trust
    );
    return jsonResponse({ attached: true, item: { ...target, metrics } });
  }

  const url = String(body.url || "").trim();
  const platform = body.platform || detectPlatform(url);
  const rawText = [
    body.title,
    body.titleZh,
    body.rawSpecText,
    body.notes,
    body.materialNotes,
  ]
    .filter(Boolean)
    .join(" ");

  const extracted = extractChineseSpecs(rawText);
  const category: Category = body.category || "hoodies";
  const defaults = getCategoryDefaults(category);
  const sourceKind =
    body.sourceKind ||
    (platform === "xiaohongshu" || platform === "douyin" ? "inspo" : "factory");

  const translated = await translateItemFields({
    title:
      String(body.title || "").trim() ||
      String(body.titleZh || "").trim().slice(0, 120) ||
      `Clipped from ${platform}`,
    titleZh: body.titleZh ? String(body.titleZh).trim() : undefined,
    supplierName: String(body.supplierName || "").trim(),
    materialNotes: String(body.materialNotes || body.rawSpecText || "").slice(
      0,
      600
    ),
    sizeChartNotes: String(body.sizeChartNotes || ""),
  });

  const supplierName = translated.supplierName || "";
  const supplier = supplierName
    ? upsertSupplierByName(db, supplierName, platform, {
        yearsOnPlatform: body.supplierYears,
        platformRating: body.supplierRating,
      })
    : undefined;

  const priceCny = Number(body.priceCny) || extracted.priceCny || 0;
  const gsm = body.gsm ? Number(body.gsm) : extracted.gsm;
  const cottonPct = body.cottonPct ? Number(body.cottonPct) : extracted.cottonPct;
  const weightKg =
    body.weightKg !== undefined
      ? Number(body.weightKg)
      : defaults.defaultWeightKg;
  const targetRetailKgs =
    body.targetRetailKgs !== undefined
      ? Number(body.targetRetailKgs)
      : defaults.defaultRetailKgs;

  const photos: ItemPhoto[] = Array.isArray(body.photos)
    ? body.photos
        .filter((p: Partial<ItemPhoto>) => p && p.url)
        .map((p: Partial<ItemPhoto>) => ({
          id: newId("ph"),
          url: String(p.url),
          kind: p.kind || (sourceKind === "inspo" ? "inspo" : "supplier"),
          caption: p.caption,
        }))
    : [];

  const now = new Date().toISOString();
  const item: SourcingItem = {
    id: newId("item"),
    title: translated.title || `Clipped from ${platform}`,
    titleZh: translated.titleZh,
    category,
    status: "pending",
    sourceKind,
    platform,
    url,
    supplierId: supplier?.id,
    supplierName,
    supplierYears: body.supplierYears ? Number(body.supplierYears) : undefined,
    supplierRating: body.supplierRating
      ? Number(body.supplierRating)
      : undefined,
    supplierSales: body.supplierSales ? String(body.supplierSales) : undefined,
    priceCny,
    moqTiers: Array.isArray(body.moqTiers) ? body.moqTiers : [],
    weightKg,
    targetRetailKgs,
    cottonPct,
    gsm,
    materialNotes: translated.materialNotes || "",
    sizes: Array.isArray(body.sizes) && body.sizes.length > 0
      ? body.sizes
      : ["M", "L", "XL"],
    sizeChartNotes: translated.sizeChartNotes || "",
    trendFit: Math.min(5, Math.max(1, Number(body.trendFit) || 4)),
    notes: String(body.notes || ""),
    tags: Array.isArray(body.tags) ? body.tags : [],
    photos,
    candidates: [],
    sampleQc: { checks: {}, notes: "", passed: null },
    arrivalQc: { orderedQty: 0, receivedQty: 0, defectiveQty: 0, notes: "" },
    capturedVia: body.capturedVia || "extension",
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
