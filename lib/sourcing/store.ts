import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createSeedDatabase } from "./seed";
import {
  Database,
  SourcingItem,
  SourcingSettings,
  Status,
  Supplier,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data", "admin");
const DB_PATH = path.join(DATA_DIR, "sourcing-db.json");

function migrateStageToStatus(raw: Record<string, unknown>): Status {
  const s = String(raw.status || raw.stage || "pending").toLowerCase();
  if (s === "accepted" || s === "rejected" || s === "pending") return s;
  if (s === "listed" || s === "bulk_order" || s === "arrival_qc" || s === "in_transit" || s === "preship_qc") {
    return "accepted";
  }
  return "pending";
}

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDb(): Database {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const seeded = createSeedDatabase();
    writeDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Database;
    if (!parsed.settings || !Array.isArray(parsed.items)) {
      throw new Error("Invalid DB shape");
    }
    let migrated = false;
    parsed.items = parsed.items.map((item) => {
      const rec = item as unknown as Record<string, unknown>;
      if (!rec.status || rec.stage !== undefined) {
        migrated = true;
        const status = migrateStageToStatus(rec);
        const copy: Record<string, unknown> = { ...rec, status };
        delete copy.stage;
        return copy as unknown as SourcingItem;
      }
      return item;
    });
    if (migrated) writeDb(parsed);
    return parsed;
  } catch {
    const seeded = createSeedDatabase();
    writeDb(seeded);
    return seeded;
  }
}

export function writeDb(db: Database): void {
  ensureDir();
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, DB_PATH);
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString("hex")}`;
}

export function upsertSupplierByName(
  db: Database,
  name: string,
  platform: Supplier["platform"],
  extras?: Partial<Supplier>
): Supplier | undefined {
  const trimmed = (name || "").trim();
  if (!trimmed) return undefined;
  const existing = db.suppliers.find(
    (s) => s.name.toLowerCase() === trimmed.toLowerCase()
  );
  if (existing) {
    if (extras?.yearsOnPlatform && !existing.yearsOnPlatform) {
      existing.yearsOnPlatform = extras.yearsOnPlatform;
    }
    if (extras?.platformRating && !existing.platformRating) {
      existing.platformRating = extras.platformRating;
    }
    return existing;
  }
  const supplier: Supplier = {
    id: newId("sup"),
    name: trimmed,
    platform,
    url: extras?.url,
    yearsOnPlatform: extras?.yearsOnPlatform,
    platformRating: extras?.platformRating,
    communicationScore: extras?.communicationScore ?? 3.5,
    accuracyScore: extras?.accuracyScore ?? 3.5,
    avgDeliveryDays: extras?.avgDeliveryDays,
    notes: extras?.notes ?? "",
    createdAt: new Date().toISOString(),
  };
  db.suppliers.unshift(supplier);
  return supplier;
}

export function updateSettings(partial: Partial<SourcingSettings>): SourcingSettings {
  const db = readDb();
  db.settings = { ...db.settings, ...partial };
  writeDb(db);
  return db.settings;
}

export function getItem(id: string): SourcingItem | undefined {
  const db = readDb();
  return db.items.find((i) => i.id === id);
}

export function saveItem(item: SourcingItem): SourcingItem {
  const db = readDb();
  const idx = db.items.findIndex((i) => i.id === item.id);
  item.updatedAt = new Date().toISOString();
  if (idx >= 0) {
    db.items[idx] = item;
  } else {
    db.items.unshift(item);
  }
  writeDb(db);
  return item;
}

export function deleteItem(id: string): boolean {
  const db = readDb();
  const before = db.items.length;
  db.items = db.items.filter((i) => i.id !== id);
  if (db.items.length !== before) {
    writeDb(db);
    return true;
  }
  return false;
}

export function clearDemoItems(): number {
  const db = readDb();
  const before = db.items.length;
  db.items = db.items.filter((i) => !i.isDemo);
  writeDb(db);
  return before - db.items.length;
}
