// Pulls accepted items from koloko-sourcing into the store.
//
//   npm run sync
//
// Reads the sourcing app's API (SOURCING_URL, default http://localhost:3001),
// or its data/db.json if the app is not running (SOURCING_DB, default
// ../koloko-sourcing/data/db.json). Keeps only status "accepted" and skips
// demo seed items. Photos are downloaded into public/catalog/<item id>/ and the
// storefront-safe fields are written to data/sourcing.json. Purchase price,
// supplier and source links stay in the sourcing app and are never copied here.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const URL_BASE = process.env.SOURCING_URL ?? "http://localhost:3001";
const DB_PATH = resolve(root, process.env.SOURCING_DB ?? "../koloko-sourcing/data/db.json");
const KEY = process.env.SOURCING_API_KEY;

async function loadItems() {
  try {
    const res = await fetch(`${URL_BASE}/api/items`, {
      headers: KEY ? { "x-api-key": KEY } : {},
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = await res.json();
    console.log(`Read items from ${URL_BASE}/api/items`);
    return Array.isArray(body) ? body : body.items;
  } catch (e) {
    if (!existsSync(DB_PATH)) throw new Error(`Sourcing app unreachable (${e.message}) and no ${DB_PATH}`);
    console.log(`Sourcing app unreachable (${e.message}); reading ${DB_PATH}`);
    return JSON.parse(readFileSync(DB_PATH, "utf8")).items;
  }
}

function absolute(url) {
  if (/^https?:\/\//.test(url)) return url;
  return new URL(url, URL_BASE).toString(); // e.g. /uploads/x.jpg in the sourcing app
}

function extOf(url, type) {
  if (type?.includes("webp") || /\.webp($|\?)/i.test(url)) return "webp";
  if (type?.includes("png") || /\.png($|\?)/i.test(url)) return "png";
  return "jpg";
}

async function download(url, dir, id) {
  const res = await fetch(absolute(url), { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const file = `${id}.${extOf(url, res.headers.get("content-type"))}`;
  writeFileSync(join(dir, file), buf);
  return { file, hash: createHash("sha1").update(buf).digest("hex"), bytes: buf.length };
}

const items = (await loadItems()).filter((i) => i.status === "accepted" && !i.isDemo);
console.log(`${items.length} accepted item(s)`);

const outDir = join(root, "public/catalog");
mkdirSync(outDir, { recursive: true });
const keep = new Set(items.map((i) => i.id));
for (const d of readdirSync(outDir)) if (!keep.has(d)) rmSync(join(outDir, d), { recursive: true, force: true });

const out = [];
for (const item of items) {
  const dir = join(outDir, item.id);
  mkdirSync(dir, { recursive: true });
  const photos = [];
  const seen = new Set();
  // product shots first; QC and size-chart photos are kept but marked
  for (const ph of item.photos ?? []) {
    if (ph.kind === "inspo") continue;
    try {
      const got = await download(ph.url, dir, ph.id);
      if (seen.has(got.hash)) continue;
      seen.add(got.hash);
      photos.push({ id: ph.id, src: `/catalog/${item.id}/${got.file}`, kind: ph.kind, caption: ph.caption ?? "" });
    } catch (e) {
      console.warn(`  ! ${item.id} ${ph.id}: ${e.message}`);
    }
  }
  out.push({
    id: item.id,
    category: item.category,
    titleZh: item.titleZh ?? "",
    titleRu: /[а-яё]/i.test(item.title) ? item.title : "",
    retailKgs: item.targetRetailKgs,
    sizes: item.sizes ?? [],
    gsm: item.gsm ?? null,
    cottonPct: item.cottonPct ?? null,
    sizeChartNotes: item.sizeChartNotes ?? "",
    sampleQcPassed: item.sampleQc?.passed ?? null,
    photos,
    updatedAt: item.updatedAt,
  });
  console.log(`  ${item.id}: ${photos.length} photo(s)`);
}

writeFileSync(join(root, "data/sourcing.json"), JSON.stringify({ syncedAt: new Date().toISOString(), items: out }, null, 2) + "\n");
console.log("Wrote data/sourcing.json");
