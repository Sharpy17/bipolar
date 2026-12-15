import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import { getFinanceSnapshot, updateFinanceSettings } from "@/lib/finance/store";
import type { FinanceSettings } from "@/lib/finance/types";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as Partial<FinanceSettings>;
    updateFinanceSettings(body);
    return NextResponse.json(getFinanceSnapshot());
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message || "Invalid settings payload" },
      { status: 400 }
    );
  }
}
