#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";

// Minimal .env loader (no external dependencies)
const envPath = path.join(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN?.trim();
const WORKBENCH_URL = (process.env.WORKBENCH_URL || "http://localhost:3000").replace(/\/$/, "");
const BOT_HTTP_PORT = Number(process.env.BOT_HTTP_PORT || 3002);
const API_KEY = process.env.SOURCING_API_KEY?.trim() || "";
const ALLOWED_IDS = (process.env.TELEGRAM_ALLOWED_USER_IDS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

if (!BOT_TOKEN) {
  console.error(
    "[koloko-bot] Missing TELEGRAM_BOT_TOKEN in .env.\n" +
      "1. Message @BotFather on Telegram → /newbot\n" +
      "2. Copy .env.example to .env and paste TELEGRAM_BOT_TOKEN=..."
  );
  process.exit(1);
}

if (!API_KEY) {
  console.error(
    "[koloko-bot] Missing SOURCING_API_KEY in .env. The admin API needs it to accept the bot."
  );
  process.exit(1);
}

const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const attachModeByChat = new Map();
let lastKnownChatId = ALLOWED_IDS[0] ? Number(ALLOWED_IDS[0]) : null;

function wbHeaders() {
  const h = { "Content-Type": "application/json" };
  if (API_KEY) h["X-Api-Key"] = API_KEY;
  return h;
}

async function tgCall(method, body) {
  const res = await fetch(`${TG_API}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

async function sendMsg(chatId, text) {
  if (!chatId) return;
  await tgCall("sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  });
}

function detectCategory(text) {
  const t = text.toLowerCase();
  if (/(jacket|coat|puffer|bomber|knit|пухов|куртк|пальто|бомбер|свитер|верхняя одежда)/.test(t))
    return "outerwear";
  if (/(pant|cargo|jean|trouser|штаны|карго|брюк|джинс)/.test(t)) return "pants";
  if (/(tee|t-shirt|shirt|longsleeve|футболк|лонг)/.test(t)) return "tops";
  if (/(bag|cap|hat|belt|ring|chain|сумк|кепк|ремень|аксесс)/.test(t))
    return "accessories";
  if (/(hoodie|zip|sweat|худи|зип|толстов|свитшот)/.test(t)) return "hoodies";
  return "hoodies";
}

function extractUrl(text) {
  const m = text.match(/https?:\/\/[^\s]+/i);
  return m ? m[0] : "";
}

function decodeHtmlEntities(str) {
  return (str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function fetchPageMetadata(url) {
  const meta = { title: "", photos: [], priceCny: 0, extraNote: "" };
  if (!url) return meta;

  // Derive direct 1688 offer URL if shared from Kolokoon
  const kolokoon1688 = url.match(/kolokoon\.com\/product\/1688\/(\d+)/i);
  if (kolokoon1688) {
    meta.extraNote = `1688 direct: https://detail.1688.com/offer/${kolokoon1688[1]}.html`;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "ru,en;q=0.9,zh;q=0.8",
      },
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return meta;

    const html = await res.text();

    // 1. Title: prefer <h1> (Kolokoon puts real product title in <h1>, generic promo in og:title)
    const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const h1Text = h1Match
      ? decodeHtmlEntities(h1Match[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " "))
      : "";
    const ogTitleMatch = html.match(
      /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i
    );
    const ogTitle = ogTitleMatch ? decodeHtmlEntities(ogTitleMatch[1]) : "";
    const titleTagMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const titleTag = titleTagMatch ? decodeHtmlEntities(titleTagMatch[1]) : "";

    meta.title = h1Text || ogTitle || titleTag;

    // 2. Photos: extract decoded /_next/image?url=... product CDN images first
    const seen = new Set();
    const addPhoto = (rawUrl) => {
      if (!rawUrl || seen.has(rawUrl)) return;
      if (/(apple-icon|favicon|icon0|phone-1\.jpg|logo|avatar|sprite)/i.test(rawUrl)) return;
      if (!/^https?:\/\//i.test(rawUrl)) return;
      seen.add(rawUrl);
      meta.photos.push({ url: rawUrl, kind: "supplier" });
    };

    const nextImgRegex = /\/_next\/image\?url=([^&"'\s]+)/g;
    let m;
    while ((m = nextImgRegex.exec(html)) !== null) {
      try {
        addPhoto(decodeURIComponent(m[1]));
      } catch {
        // ignore malformed URI
      }
    }

    const cdnRegex =
      /https?:\/\/[a-z0-9.-]*(?:alicdn\.com|tbcdn\.cn|xhscdn\.com)\/[^"'\\\s<>]+?\.(?:jpg|jpeg|png|webp)/gi;
    while ((m = cdnRegex.exec(html)) !== null && meta.photos.length < 6) {
      addPhoto(m[0]);
    }

    if (meta.photos.length === 0) {
      const ogImgMatch = html.match(
        /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i
      );
      if (ogImgMatch) addPhoto(decodeHtmlEntities(ogImgMatch[1]));
    }

    // 3. Price in CNY if present in HTML
    const cnyMatch = html.match(/[¥￥]\s*(\d+(?:\.\d{1,2})?)/);
    if (cnyMatch && Number(cnyMatch[1]) > 0) {
      meta.priceCny = Number(cnyMatch[1]);
    }
  } catch (err) {
    console.warn("[koloko-bot] Metadata fetch skipped:", err.message);
  }

  return meta;
}

/**
 * Single unified ingestion pipeline used by BOTH Telegram messages and the Chrome Extension.
 */
async function ingestSubmission({
  url = "",
  text = "",
  priceCny,
  photos = [],
  capturedVia = "telegram",
  chatId = null,
}) {
  const meta = url
    ? await fetchPageMetadata(url)
    : { title: "", photos: [], priceCny: 0, extraNote: "" };
  const allPhotos = [...photos, ...meta.photos];

  const cleanedText = text.replace(/https?:\/\/[^\s]+/gi, "").trim();
  const title = meta.title || cleanedText || undefined;
  const combinedForDetect = [cleanedText, meta.title].filter(Boolean).join(" ");
  const notes = [cleanedText, meta.extraNote].filter(Boolean).join("\n");

  const res = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/clip`, {
    method: "POST",
    headers: wbHeaders(),
    body: JSON.stringify({
      title,
      url,
      category: detectCategory(combinedForDetect),
      priceCny: Number(priceCny) || meta.priceCny || undefined,
      notes,
      rawSpecText: combinedForDetect,
      photos: allPhotos,
      capturedVia,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Clip failed");

  const item = data.item;
  const m = item.metrics;
  const priceLine =
    item.priceCny > 0
      ? `• Price: ¥${item.priceCny} → Landed: ${m.landedCostKgs} сом (Margin ${m.marginPct}%)`
      : `• Price: not on web preview — reply e.g. "38" to set CNY price`;

  const sourceTag = capturedVia === "extension" ? " (from Chrome)" : "";
  const summary =
    `Saved to KOLOKO${sourceTag}: "${item.title}"\n` +
    `• ${item.platform} · ${item.category} · ${item.photos.length} photo(s)\n` +
    `${priceLine}\n` +
    `Quick actions: /accept · /reject · /rate 5 · /attach`;

  const targetChat = chatId || lastKnownChatId;
  if (targetChat) {
    await sendMsg(targetChat, summary);
  }

  return { item, summary };
}

async function downloadAndUploadPhoto(fileId) {
  const info = await tgCall("getFile", { file_id: fileId });
  const filePath = info?.result?.file_path;
  if (!filePath) throw new Error("Could not resolve Telegram file_path");

  const imgRes = await fetch(`https://api.telegram.org/file/bot${BOT_TOKEN}/${filePath}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const ext = path.extname(filePath) || ".jpg";

  const upRes = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/upload`, {
    method: "POST",
    headers: wbHeaders(),
    body: JSON.stringify({
      dataBase64: buf.toString("base64"),
      ext,
    }),
  });
  const upData = await upRes.json();
  if (!upRes.ok || !upData.url) {
    throw new Error(upData.error || "Upload to workbench failed");
  }
  return upData.url;
}

async function handleCalc(chatId, args) {
  const parts = args.trim().split(/\s+/).map(Number).filter((n) => !Number.isNaN(n));
  if (parts.length === 0) {
    await sendMsg(
      chatId,
      "Usage: /calc <price_cny> [weight_kg] [retail_kgs]\nExample: /calc 98 0.85 4200"
    );
    return;
  }
  const [priceCny, weightKg = 0.85, retailKgs = 3900] = parts;
  const res = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/settings`, { headers: wbHeaders() });
  const { settings } = await res.json();

  const unitKgs = priceCny * settings.cnyToKgs;
  const agentKgs = unitKgs * (settings.agentFeePct / 100);
  const cargoKgs = weightKg * settings.cargoUsdPerKg * settings.usdToKgs;
  const customsKgs = unitKgs * (settings.customsPct / 100);
  const landed = Math.round(unitKgs + agentKgs + cargoKgs + customsKgs + settings.packagingKgs);
  const profit = Math.round(retailKgs - landed);
  const margin = retailKgs > 0 ? Math.round((profit / retailKgs) * 1000) / 10 : 0;
  const pass = margin >= settings.minMarginPct ? "PASS" : "BELOW TARGET";

  await sendMsg(
    chatId,
    `¥${priceCny} (${weightKg} kg) → ${landed} сом landed\n` +
      `• Unit: ${Math.round(unitKgs)} сом · Cargo: ${Math.round(cargoKgs)} сом\n` +
      `• Agent: ${Math.round(agentKgs)} сом · Pack: ${settings.packagingKgs} сом\n` +
      `Retail ${retailKgs} сом → Profit ${profit} сом · Margin ${margin}% [${pass}]`
  );
}

async function handleRecent(chatId) {
  const res = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items`, { headers: wbHeaders() });
  const { items } = await res.json();
  const top5 = (items || []).slice(0, 5);
  if (top5.length === 0) {
    await sendMsg(chatId, "No items in workbench yet.");
    return;
  }
  const lines = top5.map(
    (i, idx) =>
      `${idx + 1}. ${i.title}\n   ¥${i.priceCny} → ${i.metrics.landedCostKgs} сом · ${i.metrics.marginPct}% · Fit ${i.trendFit}/5 · [${i.status}]`
  );
  await sendMsg(chatId, `Latest 5 items:\n\n${lines.join("\n\n")}`);
}

async function handleRate(chatId, arg) {
  const val = Number(arg.trim());
  if (!val || val < 1 || val > 5) {
    await sendMsg(chatId, "Usage: /rate <1-5>");
    return;
  }
  const res = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items`, { headers: wbHeaders() });
  const { items } = await res.json();
  if (!items || items.length === 0) {
    await sendMsg(chatId, "No items to rate.");
    return;
  }
  const latest = items[0];
  await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items/${latest.id}`, {
    method: "PATCH",
    headers: wbHeaders(),
    body: JSON.stringify({ trendFit: val }),
  });
  await sendMsg(chatId, `Updated "${latest.title}" → Fit ${val}/5.`);
}

async function handlePrice(chatId, arg) {
  const m = arg.trim().match(/(\d+(?:\.\d{1,2})?)/);
  const priceCny = m ? Number(m[1]) : 0;
  if (!priceCny || priceCny <= 0) {
    await sendMsg(chatId, "Usage: /price <cny> (e.g. /price 38)");
    return;
  }
  const res = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items`, { headers: wbHeaders() });
  const { items } = await res.json();
  if (!items || items.length === 0) {
    await sendMsg(chatId, "No items yet.");
    return;
  }
  const latest = items[0];
  const patchRes = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items/${latest.id}`, {
    method: "PATCH",
    headers: wbHeaders(),
    body: JSON.stringify({ priceCny }),
  });
  const data = await patchRes.json();
  const met = data.item?.metrics;
  await sendMsg(
    chatId,
    `Updated "${latest.title}" → ¥${priceCny}\n` +
      `• Landed: ${met?.landedCostKgs} сом (Retail ${data.item?.targetRetailKgs} сом)\n` +
      `• Profit: ${met?.profitKgs} сом · Margin: ${met?.marginPct}%`
  );
}

async function handleMessage(msg) {
  const chatId = msg.chat.id;
  const userId = String(msg.from?.id || "");
  if (ALLOWED_IDS.length > 0 && !ALLOWED_IDS.includes(userId)) {
    await sendMsg(chatId, "Unauthorized user.");
    return;
  }
  lastKnownChatId = chatId;
  if (ALLOWED_IDS.length === 0) {
    console.log(`[koloko-bot] Tip: set TELEGRAM_ALLOWED_USER_IDS=${userId} in .env to lock this bot to your account.`);
  }

  const text = (msg.text || msg.caption || "").trim();

  if (text.startsWith("/start") || text.startsWith("/help")) {
    await sendMsg(
      chatId,
      "KOLOKO Sourcing Bot\n\n" +
        "• Send any Kolokoon / 1688 / Taobao / Xiaohongshu / Douyin link (or clip from Chrome)\n" +
        "• Send screenshots or buyer review photos\n" +
        "• /price <cny> (or just send '38') — set CNY price on latest item\n" +
        "• /accept · /reject — decide on latest item\n" +
        "• /rate <1-5> — set Fit rating on latest item\n" +
        "• /attach — attach next photos to latest item (/done to stop)\n" +
        "• /calc <cny> [kg] [retail_kgs] — quick landed cost & margin\n" +
        "• /recent — list latest 5 items"
    );
    return;
  }

  if (text.startsWith("/calc")) return handleCalc(chatId, text.slice(5));
  if (text.startsWith("/price")) return handlePrice(chatId, text.slice(6));
  if (text.startsWith("/recent")) return handleRecent(chatId);
  if (text.startsWith("/rate")) return handleRate(chatId, text.slice(5));

  if (text.startsWith("/accept") || text.startsWith("/reject")) {
    const status = text.startsWith("/accept") ? "accepted" : "rejected";
    const listRes = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items`, { headers: wbHeaders() });
    const { items } = await listRes.json();
    if (!items || items.length === 0) {
      await sendMsg(chatId, "No items yet.");
      return;
    }
    const latest = items[0];
    await fetch(`${WORKBENCH_URL}/api/admin/sourcing/items/${latest.id}`, {
      method: "PATCH",
      headers: wbHeaders(),
      body: JSON.stringify({ status }),
    });
    await sendMsg(chatId, `Marked "${latest.title}" as ${status.toUpperCase()}.`);
    return;
  }

  if (text.startsWith("/attach")) {
    attachModeByChat.set(chatId, true);
    await sendMsg(chatId, "Attach mode ON. Send photos to append to your latest item, then /done.");
    return;
  }

  if (text.startsWith("/done")) {
    attachModeByChat.set(chatId, false);
    await sendMsg(chatId, "Attach mode OFF.");
    return;
  }

  const photos = [];
  if (Array.isArray(msg.photo) && msg.photo.length > 0) {
    const largest = msg.photo[msg.photo.length - 1];
    const uploadedUrl = await downloadAndUploadPhoto(largest.file_id);
    photos.push({
      url: uploadedUrl,
      kind: attachModeByChat.get(chatId) ? "buyer" : "inspo",
      caption: text || "Telegram photo",
    });
  }

  const url = extractUrl(text);
  const isAttach = Boolean(attachModeByChat.get(chatId)) || Boolean(msg.reply_to_message);

  if (isAttach && photos.length > 0 && !url) {
    const res = await fetch(`${WORKBENCH_URL}/api/admin/sourcing/clip`, {
      method: "POST",
      headers: wbHeaders(),
      body: JSON.stringify({ attachToLatest: true, photos, notes: text }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Attach failed");
    await sendMsg(chatId, `Attached photo to "${data.item.title}" (${data.item.photos.length} total).`);
    return;
  }

  // Quick bare price update (e.g. "38" or "38 cny")
  if (!url && photos.length === 0 && /^(?:¥|￥)?\s*\d+(?:\.\d{1,2})?\s*(?:cny|rmb|元|¥|￥)?$/i.test(text)) {
    return handlePrice(chatId, text);
  }

  if (!url && photos.length === 0) {
    await sendMsg(chatId, "Send a link, a photo, a CNY price (e.g. '38'), or /calc <cny>.");
    return;
  }

  await ingestSubmission({ url, text, photos, capturedVia: "telegram", chatId });
}

// Local HTTP bridge so the Chrome Extension simply forwards links to this bot
function startHttpBridge() {
  const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === "POST" && req.url === "/ingest") {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", async () => {
        try {
          const parsed = JSON.parse(body || "{}");
          const url = String(parsed.url || "").trim();
          if (!url) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "Missing url" }));
            return;
          }
          const result = await ingestSubmission({
            url,
            text: String(parsed.notes || "").trim(),
            priceCny: parsed.priceCny,
            capturedVia: "extension",
          });
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ ok: true, item: result.item }));
        } catch (err) {
          res.writeHead(500, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
      return;
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  server.listen(BOT_HTTP_PORT, "127.0.0.1", () => {
    console.log(
      `[koloko-bot] Extension inbox listening on http://localhost:${BOT_HTTP_PORT}/ingest`
    );
  });
}

async function poll() {
  let offset = 0;
  console.log(`[koloko-bot] Listening via Telegram long-polling → ${WORKBENCH_URL}`);
  while (true) {
    try {
      const res = await fetch(`${TG_API}/getUpdates?timeout=25&offset=${offset}`);
      const data = await res.json();
      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = update.update_id + 1;
          if (update.message) {
            try {
              await handleMessage(update.message);
            } catch (err) {
              console.error("[koloko-bot] Message error:", err);
              await sendMsg(
                update.message.chat.id,
                `Error talking to workbench (${WORKBENCH_URL}): ${err.message}`
              );
            }
          }
        }
      }
    } catch (err) {
      console.error("[koloko-bot] Poll error:", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

startHttpBridge();
poll();
