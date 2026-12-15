import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse, optionsResponse } from "@/lib/sourcing/api";
import { readDb, updateSettings } from "@/lib/sourcing/store";

export async function OPTIONS() {
  return optionsResponse();
}

export async function GET(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;
  const db = readDb();
  return jsonResponse({ settings: db.settings });
}

export async function PATCH(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const body = await req.json();
  const next = updateSettings({
    ...(body.cnyToKgs !== undefined ? { cnyToKgs: Number(body.cnyToKgs) } : {}),
    ...(body.usdToKgs !== undefined ? { usdToKgs: Number(body.usdToKgs) } : {}),
    ...(body.cargoUsdPerKg !== undefined
      ? { cargoUsdPerKg: Number(body.cargoUsdPerKg) }
      : {}),
    ...(body.agentFeePct !== undefined
      ? { agentFeePct: Number(body.agentFeePct) }
      : {}),
    ...(body.customsPct !== undefined
      ? { customsPct: Number(body.customsPct) }
      : {}),
    ...(body.packagingKgs !== undefined
      ? { packagingKgs: Number(body.packagingKgs) }
      : {}),
    ...(body.minMarginPct !== undefined
      ? { minMarginPct: Number(body.minMarginPct) }
      : {}),
  });
  return jsonResponse({ settings: next });
}
