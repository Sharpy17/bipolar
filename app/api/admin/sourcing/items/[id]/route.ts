import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse, optionsResponse } from "@/lib/sourcing/api";
import { computeLandedCost, computeSupplierTrust } from "@/lib/sourcing/calc";
import { deleteItem, readDb, upsertSupplierByName, writeDb } from "@/lib/sourcing/store";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;
  const { id } = await context.params;
  const db = readDb();
  const item = db.items.find((i) => i.id === id);
  if (!item) return jsonResponse({ error: "Not found" }, 404);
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
  return jsonResponse({ item: { ...item, metrics } });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const { id } = await context.params;
  const patch = await req.json();
  const db = readDb();
  const idx = db.items.findIndex((i) => i.id === id);
  if (idx < 0) return jsonResponse({ error: "Not found" }, 404);

  const current = db.items[idx];
  const nextSupplierName =
    patch.supplierName !== undefined
      ? String(patch.supplierName).trim()
      : current.supplierName;

  let supplierId = current.supplierId;
  if (patch.supplierName !== undefined && nextSupplierName) {
    const sup = upsertSupplierByName(
      db,
      nextSupplierName,
      patch.platform || current.platform,
      {
        yearsOnPlatform: patch.supplierYears ?? current.supplierYears,
        platformRating: patch.supplierRating ?? current.supplierRating,
      }
    );
    supplierId = sup?.id;
  }

  const updated = {
    ...current,
    ...patch,
    id: current.id,
    supplierId,
    supplierName: nextSupplierName,
    updatedAt: new Date().toISOString(),
  };

  db.items[idx] = updated;
  writeDb(db);

  const supplier = db.suppliers.find((s) => s.id === updated.supplierId);
  const trust = computeSupplierTrust(supplier, db.items);
  const metrics = computeLandedCost(
    updated.priceCny,
    updated.weightKg,
    updated.targetRetailKgs,
    db.settings,
    updated.trendFit,
    trust
  );

  return jsonResponse({ item: { ...updated, metrics } });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const { id } = await context.params;
  const ok = deleteItem(id);
  if (!ok) return jsonResponse({ error: "Not found" }, 404);
  return jsonResponse({ deleted: true, id });
}
