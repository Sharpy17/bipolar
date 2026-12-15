import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse } from "@/lib/sourcing/api";

const run = promisify(execFile);

/** Runs scripts/sync-sourcing.mjs: accepted items → data/sourcing.json + public/catalog. */
export async function POST(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const script = path.join(process.cwd(), "scripts", "sync-sourcing.mjs");
  try {
    const { stdout, stderr } = await run(process.execPath, [script], {
      cwd: process.cwd(),
      timeout: 5 * 60_000,
    });
    return jsonResponse({ ok: true, log: `${stdout}${stderr}`.trim() });
  } catch (e) {
    const err = e as Error & { stdout?: string; stderr?: string };
    return jsonResponse(
      { ok: false, log: `${err.stdout ?? ""}${err.stderr ?? ""}${err.message}`.trim() },
      500
    );
  }
}
