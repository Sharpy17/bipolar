import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteOrder, getFinanceSnapshot, upsertOrder } from "@/lib/finance/store";
import type { OrderRecord } from "@/lib/finance/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<OrderRecord>;
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json({ error: "Order must have at least one item" }, { status: 400 });
    }
    const order = upsertOrder({
      id: body.id,
      orderNumber: body.orderNumber?.trim() || `KL-${String(Date.now()).slice(-5)}`,
      date: body.date || new Date().toISOString().slice(0, 10),
      status: body.status || "paid",
      paymentMethod: body.paymentMethod || "qr",
      isNewCustomer: body.isNewCustomer ?? true,
      deliveryFeeKgs: Number(body.deliveryFeeKgs) || 0,
      deliverySubsidyKgs: Number(body.deliverySubsidyKgs) || 0,
      paymentFeeKgs: Number(body.paymentFeeKgs) || 0,
      discountKgs: Number(body.discountKgs) || 0,
      items: body.items,
      notes: body.notes?.trim() || "",
    });
    return NextResponse.json({ order, ...getFinanceSnapshot() }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<OrderRecord> & { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: "Order id is required" }, { status: 400 });
    }
    const { db } = getFinanceSnapshot();
    const existing = db.orders.find((o) => o.id === body.id);
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const updated = upsertOrder({ ...existing, ...body, id: existing.id });
    return NextResponse.json({ order: updated, ...getFinanceSnapshot() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  deleteOrder(id);
  return NextResponse.json(getFinanceSnapshot());
}
