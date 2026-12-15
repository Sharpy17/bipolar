import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { deleteOpex, getFinanceSnapshot, upsertOpex } from "@/lib/finance/store";
import { OPEX_CATEGORIES, type OpexEntry } from "@/lib/finance/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<OpexEntry>;
    if (!body.month || !/^\d{4}-\d{2}$/.test(body.month)) {
      return NextResponse.json({ error: "Month must be YYYY-MM" }, { status: 400 });
    }
    const cat = body.category || "other";
    const meta = OPEX_CATEGORIES.find((c) => c.id === cat);
    const entry = upsertOpex({
      id: body.id,
      month: body.month,
      category: cat,
      label: body.label?.trim() || meta?.label || "OPEX",
      amountKgs: Number(body.amountKgs) || 0,
      fixed: typeof body.fixed === "boolean" ? body.fixed : (meta?.defaultFixed ?? true),
      notes: body.notes?.trim() || "",
    });
    return NextResponse.json({ entry, ...getFinanceSnapshot() }, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });
  deleteOpex(id);
  return NextResponse.json(getFinanceSnapshot());
}
