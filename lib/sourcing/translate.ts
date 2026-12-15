const CJK_REGEX = /[\u4e00-\u9fff]/;

export function hasChinese(text?: string | null): boolean {
  return Boolean(text && CJK_REGEX.test(text));
}

/**
 * Streetwear & 1688 apparel glossary for accurate terminology and offline fallback.
 */
const APPAREL_GLOSSARY: [RegExp, string][] = [
  [/水洗做旧/g, "acid-washed distressed"],
  [/重磅/g, "heavyweight"],
  [/纯棉|全棉/g, "100% cotton"],
  [/克重/g, "GSM"],
  [/连帽拉链卫衣/g, "zip hoodie"],
  [/连帽卫衣/g, "hoodie"],
  [/圆领卫衣/g, "crewneck sweatshirt"],
  [/卫衣/g, "hoodie"],
  [/短袖T恤|短袖/g, "t-shirt"],
  [/长袖/g, "longsleeve"],
  [/工装裤/g, "cargo pants"],
  [/伞兵裤|伞兵/g, "parachute"],
  [/阔腿裤|阔腿/g, "wide-leg"],
  [/直筒/g, "straight-leg"],
  [/羽绒服|棉服|棉衣/g, "puffer jacket"],
  [/夹克|外套/g, "jacket"],
  [/针织毛衣|毛衣/g, "knit sweater"],
  [/破洞做旧|破洞/g, "distressed"],
  [/做旧/g, "vintage washed"],
  [/毛边/g, "raw hem"],
  [/落肩/g, "drop-shoulder"],
  [/宽松/g, "oversized"],
  [/暗黑/g, "darkwear"],
  [/机能/g, "techwear"],
  [/日系/g, "Japanese"],
  [/美式/g, "boxy"],
  [/韩系|韩版/g, "Korean"],
  [/潮牌/g, "streetwear"],
  [/男女同款|男女/g, "unisex"],
  [/衣长/g, "Length"],
  [/胸围/g, "Chest"],
  [/肩宽/g, "Shoulder"],
  [/袖长/g, "Sleeve"],
  [/裤长/g, "Outseam"],
  [/腰围/g, "Waist"],
  [/臀围/g, "Hip"],
  [/尺码/g, "Size"],
  [/面料|成分/g, "Fabric"],
  [/广州/g, "Guangzhou"],
  [/东莞/g, "Dongguan"],
  [/杭州/g, "Hangzhou"],
  [/佛山/g, "Foshan"],
  [/义乌/g, "Yiwu"],
  [/服饰有限公司|服装有限公司|制衣厂|服装厂|厂/g, "Apparel Factory"],
  [/工作室/g, "Studio"],
];

export function glossaryTranslate(text: string): string {
  let out = text;
  for (const [pattern, replacement] of APPAREL_GLOSSARY) {
    out = out.replace(pattern, ` ${replacement} `);
  }
  return out.replace(/\s+/g, " ").trim();
}

/**
 * Translates Chinese text to clean English using Google Translate's public endpoint,
 * with streetwear glossary cleanup and offline fallback.
 */
export async function translateChineseToEnglish(
  text?: string | null
): Promise<string> {
  const input = (text || "").trim();
  if (!input) return "";
  if (!hasChinese(input)) return input;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url =
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=en&dt=t&q=" +
      encodeURIComponent(input.slice(0, 1200));

    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = data[0]
          .map((seg: unknown) => (Array.isArray(seg) ? String(seg[0] || "") : ""))
          .join("")
          .replace(/\s+/g, " ")
          .trim();
        if (translated && !hasChinese(translated)) {
          return translated;
        }
      }
    }
  } catch {
    // Offline or timeout — fall back to apparel glossary
  }

  return glossaryTranslate(input);
}

export async function translateItemFields<
  T extends {
    title?: string;
    titleZh?: string;
    supplierName?: string;
    materialNotes?: string;
    sizeChartNotes?: string;
  }
>(fields: T): Promise<T> {
  const out = { ...fields };

  // Preserve original Chinese title in titleZh if title itself is Chinese
  if (out.title && hasChinese(out.title)) {
    if (!out.titleZh) out.titleZh = out.title;
    out.title = await translateChineseToEnglish(out.title);
  } else if (!out.title && out.titleZh && hasChinese(out.titleZh)) {
    out.title = await translateChineseToEnglish(out.titleZh);
  }

  if (out.supplierName && hasChinese(out.supplierName)) {
    // Strip inline parenthetical Chinese if an English name is already present, else translate
    const withoutParen = out.supplierName.replace(/\([^)]*[\u4e00-\u9fff][^)]*\)/g, "").trim();
    out.supplierName =
      withoutParen && !hasChinese(withoutParen)
        ? withoutParen
        : await translateChineseToEnglish(out.supplierName);
  }

  if (out.materialNotes && hasChinese(out.materialNotes)) {
    out.materialNotes = await translateChineseToEnglish(out.materialNotes);
  }

  if (out.sizeChartNotes && hasChinese(out.sizeChartNotes)) {
    out.sizeChartNotes = await translateChineseToEnglish(out.sizeChartNotes);
  }

  return out;
}
