import { NextRequest } from "next/server";
import { checkApiAuth, jsonResponse, optionsResponse } from "@/lib/sourcing/api";
import { readDb, writeDb } from "@/lib/sourcing/store";
import {
  hasChinese,
  translateChineseToEnglish,
  translateItemFields,
} from "@/lib/sourcing/translate";

export async function OPTIONS() {
  return optionsResponse();
}

/**
 * POST /api/translate
 * - { text: "..." } -> returns { translated }
 * - { itemId: "..." } -> translates that item's Chinese fields & saves
 * - { all: true } -> translates all items & suppliers containing Chinese characters
 */
export async function POST(req: NextRequest) {
  const authErr = checkApiAuth(req);
  if (authErr) return authErr;

  const body = await req.json();

  if (typeof body.text === "string") {
    const translated = await translateChineseToEnglish(body.text);
    return jsonResponse({ translated });
  }

  const db = readDb();

  if (body.itemId) {
    const idx = db.items.findIndex((i) => i.id === body.itemId);
    if (idx < 0) return jsonResponse({ error: "Item not found" }, 404);
    db.items[idx] = {
      ...(await translateItemFields(db.items[idx])),
      updatedAt: new Date().toISOString(),
    };
    writeDb(db);
    return jsonResponse({ item: db.items[idx] });
  }

  if (body.all) {
    let translatedCount = 0;
    for (let i = 0; i < db.items.length; i++) {
      const it = db.items[i];
      if (
        hasChinese(it.title) ||
        hasChinese(it.supplierName) ||
        hasChinese(it.materialNotes) ||
        hasChinese(it.sizeChartNotes)
      ) {
        db.items[i] = {
          ...(await translateItemFields(it)),
          updatedAt: new Date().toISOString(),
        };
        translatedCount++;
      }
    }
    for (let i = 0; i < db.suppliers.length; i++) {
      const sup = db.suppliers[i];
      if (hasChinese(sup.name)) {
        const clean = sup.name.replace(/\([^)]*[\u4e00-\u9fff][^)]*\)/g, "").trim();
        sup.name =
          clean && !hasChinese(clean)
            ? clean
            : await translateChineseToEnglish(sup.name);
        translatedCount++;
      }
    }
    writeDb(db);
    return jsonResponse({ translatedCount });
  }

  return jsonResponse({ error: "Provide text, itemId, or all: true" }, 400);
}
