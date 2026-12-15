import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteBatch, getFinanceSnapshot, upsertBatch } from "@/lib/finance/store";
import type { PurchaseBatch } from "@/lib/finance/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<PurchaseBatch>;
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Batch name is required" }, { status: 400 });
    }
    const orderedQty = Math.max(1, Math.round(Number(body.orderedQty) || 1));
    const receivedQty = Math.max(0, Math.round(Number(body.receivedQty ?? orderedQty)));
    const unitLandedCostKgs = Math.max(0, Math.round(Number(body.unitLandedCostKgs) || 0));
    const batch = upsertBatch({
      id: body.id,
      code: body.code?.trim() || `B-${new Date().toISOString().slice(2, 7)}`,
      name: body.name.trim(),
      sourcingItemId: body.sourcingItemId || undefined,
      category: body.category || "hoodies",
      supplierName: body.supplierName?.trim() || "",
      purchaseDate: body.purchaseDate || new Date().toISOString().slice(0, 10),
      orderedQty,
      receivedQty,
      defectiveQty: Math.max(0, Math.round(Number(body.defectiveQty) || 0)),
      unitLandedCostKgs,
      targetRetailKgs: Math.max(0, Math.round(Number(body.targetRetailKgs) || 0)),
      totalBatchCostKgs:
        Number(body.totalBatchCostKgs) > 0
          ? Math.round(Number(body.totalBatchCostKgs))
          : orderedQty * unitLandedCostKgs,
      notes: body.notes?.trim() || "",
    });
    return NextResponse.json({ batch, ...getFinanceSnapshot() }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  deleteBatch(id);
  return NextResponse.json(getFinanceSnapshot());
}
