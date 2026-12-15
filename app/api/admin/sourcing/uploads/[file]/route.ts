import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { checkApiAuth } from "@/lib/sourcing/api";

const UPLOAD_DIR = path.join(process.cwd(), "data", "admin", "uploads");

const TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".heic": "image/heic",
};

/** Serves photos uploaded to the sourcing workbench (kept out of public/). */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ file: string }> }
) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const { file } = await context.params;
  const name = path.basename(file);
  const full = path.join(UPLOAD_DIR, name);
  if (name !== file || !fs.existsSync(full)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const ext = path.extname(name).toLowerCase();
  return new NextResponse(fs.readFileSync(full), {
    headers: {
      "Content-Type": TYPES[ext] ?? "application/octet-stream",
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
