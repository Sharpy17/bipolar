import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse, optionsResponse } from "@/lib/sourcing/api";
import { getSupplierStats } from "@/lib/sourcing/calc";
import { newId, readDb, writeDb } from "@/lib/sourcing/store";
import { Supplier } from "@/lib/sourcing/types";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;
  const db = readDb();
  const enriched = db.suppliers.map((s) => ({
    ...s,
    stats: getSupplierStats(s, db.items),
  }));
  return jsonResponse({ suppliers: enriched });
}

export async function POST(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const body = await req.json();
  const db = readDb();
  const supplier: Supplier = {
    id: newId("sup"),
    name: String(body.name || "Unnamed Supplier").trim(),
    platform: body.platform || "1688",
    url: body.url ? String(body.url).trim() : undefined,
    yearsOnPlatform: body.yearsOnPlatform ? Number(body.yearsOnPlatform) : undefined,
    platformRating: body.platformRating ? Number(body.platformRating) : undefined,
    communicationScore: Math.min(5, Math.max(1, Number(body.communicationScore) || 3.5)),
    accuracyScore: Math.min(5, Math.max(1, Number(body.accuracyScore) || 3.5)),
    avgDeliveryDays: body.avgDeliveryDays ? Number(body.avgDeliveryDays) : undefined,
    notes: String(body.notes || ""),
    createdAt: new Date().toISOString(),
  };
  db.suppliers.unshift(supplier);
  writeDb(db);
  return jsonResponse(
    { supplier: { ...supplier, stats: getSupplierStats(supplier, db.items) } },
    201
  );
}

export async function PATCH(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const body = await req.json();
  const db = readDb();
  const idx = db.suppliers.findIndex((s) => s.id === body.id);
  if (idx < 0) return jsonResponse({ error: "Supplier not found" }, 404);

  db.suppliers[idx] = {
    ...db.suppliers[idx],
    ...body,
    id: db.suppliers[idx].id,
  };
  writeDb(db);
  const updated = db.suppliers[idx];
  return jsonResponse({
    supplier: { ...updated, stats: getSupplierStats(updated, db.items) },
  });
}
