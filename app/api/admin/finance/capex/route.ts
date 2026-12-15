import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteCapex, getFinanceSnapshot, upsertCapex } from "@/lib/finance/store";
import type { CapexItem } from "@/lib/finance/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<CapexItem>;
    if (!body.name?.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }
    const item = upsertCapex({
      id: body.id,
      name: body.name.trim(),
      category: body.category || "other",
      amountKgs: Number(body.amountKgs) || 0,
      date: body.date || new Date().toISOString().slice(0, 10),
      notes: body.notes?.trim() || "",
    });
    return NextResponse.json({ item, ...getFinanceSnapshot() }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  deleteCapex(id);
  return NextResponse.json(getFinanceSnapshot());
}
