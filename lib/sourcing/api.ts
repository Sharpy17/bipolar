import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/auth";

export function jsonResponse(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function optionsResponse() {
  return new NextResponse(null, { status: 204 });
}

/** Admin cookie or SOURCING_API_KEY (bot / scripts). */
export function checkApiAuth(req: NextRequest): NextResponse | null {
  return requireAdmin(req);
}

export function extractChineseSpecs(text: string): {
  gsm?: number;
  cottonPct?: number;
  priceCny?: number;
} {
  const out: { gsm?: number; cottonPct?: number; priceCny?: number } = {};
  const gsmMatch = text.match(/(\d{3})\s*(?:gsm|g|克|克重)/i);
  if (gsmMatch) {
    const val = Number(gsmMatch[1]);
    if (val >= 120 && val <= 900) out.gsm = val;
  }
  const cottonMatch =
    text.match(/(\d{2,3})\s*%\s*(?:cotton|棉|纯棉)/i) ||
    text.match(/(?:纯棉|棉)\s*(\d{2,3})\s*%/i);
  if (cottonMatch) {
    const val = Number(cottonMatch[1]);
    if (val > 0 && val <= 100) out.cottonPct = val;
  } else if (/100%?\s*纯棉|全棉/.test(text)) {
    out.cottonPct = 100;
  }
  const priceMatch = text.match(/(?:¥|￥|cny|rmb)\s*(\d+(?:\.\d{1,2})?)/i) ||
    text.match(/(\d+(?:\.\d{1,2})?)\s*(?:cny|rmb|元|块)/i);
  if (priceMatch) {
    const val = Number(priceMatch[1]);
    if (val > 0 && val < 10000) out.priceCny = val;
  }
  return out;
}
