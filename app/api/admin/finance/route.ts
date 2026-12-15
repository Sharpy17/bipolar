import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";
import {
  clearDemoFinanceData,
  getFinanceSnapshot,
  seedDemoFinanceData,
} from "@/lib/finance/store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;
  return NextResponse.json(getFinanceSnapshot());
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req);
  if (denied) return denied;

  try {
    const body = (await req.json()) as { action?: string };
    if (body.action === "clear_demo") {
      clearDemoFinanceData();
    } else if (body.action === "seed_demo") {
      seedDemoFinanceData();
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
    return NextResponse.json(getFinanceSnapshot());
  } catch (e) {
    return NextResponse.json(
      { error: (e as Error).message || "Invalid request" },
      { status: 400 }
    );
  }
}
