import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse, optionsResponse } from "@/lib/sourcing/api";

export const UPLOAD_DIR = path.join(process.cwd(), "data", "admin", "uploads");

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

export async function OPTIONS() {
  return optionsResponse();
}

export async function POST(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  ensureUploadDir();
  const contentType = req.headers.get("content-type") || "";

  if (contentType.includes("multipart/form-data")) {
    const form = await req.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return jsonResponse({ error: "No file uploaded" }, 400);
    }
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const ext =
      path.extname(file.name || "").toLowerCase().replace(/[^a-z0-9.]/g, "") ||
      ".jpg";
    const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);
    return jsonResponse({ url: `/api/admin/sourcing/uploads/${filename}` }, 201);
  }

  // JSON base64 upload (used by Telegram bot or clipboard paste)
  const body = await req.json();
  const dataBase64 = String(body.dataBase64 || "");
  if (!dataBase64) {
    return jsonResponse({ error: "Missing dataBase64" }, 400);
  }
  const cleaned = dataBase64.replace(/^data:image\/\w+;base64,/, "");
  const ext = String(body.ext || ".jpg").replace(/[^a-z0-9.]/gi, "") || ".jpg";
  const normalizedExt = ext.startsWith(".") ? ext : `.${ext}`;
  const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${normalizedExt}`;
  fs.writeFileSync(
    path.join(UPLOAD_DIR, filename),
    Buffer.from(cleaned, "base64")
  );
  return jsonResponse({ url: `/api/admin/sourcing/uploads/${filename}` }, 201);
}
