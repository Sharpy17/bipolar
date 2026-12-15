// Publishes accepted items from the admin Sourcing workbench to the storefront.
//
//   npm run sync          (or the "Publish to store" button in /admin/sourcing)
//
// Reads data/admin/sourcing-db.json (override with SOURCING_DB). Keeps only
// status "accepted" and skips demo seed items. Photos are downloaded (or copied
// from data/admin/uploads) into public/catalog/<item id>/ and the
// storefront-safe fields are written to data/sourcing.json. Purchase price,
// supplier and source links stay in the admin data and are never copied here.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DB_PATH = resolve(root, process.env.SOURCING_DB ?? "data/admin/sourcing-db.json");
const UPLOAD_DIR = join(root, "data/admin/uploads");
const UPLOAD_PREFIX = "/api/admin/sourcing/uploads/";

function loadItems() {
  if (!existsSync(DB_PATH)) throw new Error(`No sourcing data at ${DB_PATH}`);
  console.log(`Reading ${DB_PATH}`);
  return JSON.parse(readFileSync(DB_PATH, "utf8")).items;
}

async function fetchBytes(url) {
  if (url.startsWith(UPLOAD_PREFIX)) {
    const file = join(UPLOAD_DIR, basename(url));
    return { buf: readFileSync(file), type: null };
  }
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return { buf: Buffer.from(await res.arrayBuffer()), type: res.headers.get("content-type") };
}

function extOf(url, type) {
  if (type?.includes("webp") || /\.webp($|\?)/i.test(url)) return "webp";
  if (type?.includes("png") || /\.png($|\?)/i.test(url)) return "png";
  return "jpg";
}

async function download(url, dir, id) {
  const { buf, type } = await fetchBytes(url);
  const file = `${id}.${extOf(url, type)}`;
  writeFileSync(join(dir, file), buf);
  return { file, hash: createHash("sha1").update(buf).digest("hex"), bytes: buf.length };
}

const items = loadItems().filter((i) => i.status === "accepted" && !i.isDemo);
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
