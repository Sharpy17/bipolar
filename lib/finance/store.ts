import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { readDb as readSourcingDb } from "@/lib/sourcing/store";
import { computeFinanceOverview } from "./engine";
import { createDefaultSettings, createSeedFinanceDb } from "./seed";
import {
  CapexItem,
  FinanceDatabase,
  FinanceOverview,
  FinanceSettings,
  OpexEntry,
  OrderRecord,
  PurchaseBatch,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data", "admin");
const DB_PATH = path.join(DATA_DIR, "finance-db.json");

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function newFinanceId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(5).toString("hex")}`;
}

function mergeSettings(raw?: Partial<FinanceSettings>): FinanceSettings {
  const def = createDefaultSettings();
  if (!raw) return def;
  return {
    ...def,
    ...raw,
    tax: { ...def.tax, ...(raw.tax ?? {}) },
    scenarios: {
      pessimistic: { ...def.scenarios.pessimistic, ...(raw.scenarios?.pessimistic ?? {}) },
      base: { ...def.scenarios.base, ...(raw.scenarios?.base ?? {}) },
      optimistic: { ...def.scenarios.optimistic, ...(raw.scenarios?.optimistic ?? {}) },
    },
  };
}

export function readFinanceDb(): FinanceDatabase {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const seeded = createSeedFinanceDb();
    writeFinanceDb(seeded);
    return seeded;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as Partial<FinanceDatabase>;
    if (!parsed || !Array.isArray(parsed.capex) || !Array.isArray(parsed.opex)) {
      throw new Error("Invalid finance DB shape");
    }
    return {
      settings: mergeSettings(parsed.settings),
      capex: parsed.capex ?? [],
      opex: parsed.opex ?? [],
      batches: Array.isArray(parsed.batches) ? parsed.batches : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    };
  } catch {
    const seeded = createSeedFinanceDb();
    writeFinanceDb(seeded);
    return seeded;
  }
}

export function writeFinanceDb(db: FinanceDatabase): void {
  ensureDir();
  const tmp = `${DB_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmp, DB_PATH);
}

export function getFinanceSnapshot(): {
  db: FinanceDatabase;
  overview: FinanceOverview;
} {
  const db = readFinanceDb();
  const sourcingDb = readSourcingDb();
  const overview = computeFinanceOverview(db, sourcingDb);
  return { db, overview };
}

export function updateFinanceSettings(partial: Partial<FinanceSettings>): FinanceSettings {
  const db = readFinanceDb();
  db.settings = mergeSettings({
    ...db.settings,
    ...partial,
    tax: partial.tax ? { ...db.settings.tax, ...partial.tax } : db.settings.tax,
    scenarios: partial.scenarios
      ? {
          pessimistic: partial.scenarios.pessimistic
            ? { ...db.settings.scenarios.pessimistic, ...partial.scenarios.pessimistic }
            : db.settings.scenarios.pessimistic,
          base: partial.scenarios.base
            ? { ...db.settings.scenarios.base, ...partial.scenarios.base }
            : db.settings.scenarios.base,
          optimistic: partial.scenarios.optimistic
            ? { ...db.settings.scenarios.optimistic, ...partial.scenarios.optimistic }
            : db.settings.scenarios.optimistic,
        }
      : db.settings.scenarios,
  });
  writeFinanceDb(db);
  return db.settings;
}

export function upsertCapex(item: Omit<CapexItem, "id"> & { id?: string }): CapexItem {
  const db = readFinanceDb();
  const record: CapexItem = {
    ...item,
    id: item.id || newFinanceId("capex"),
    amountKgs: Math.max(0, Number(item.amountKgs) || 0),
    isDemo: false,
  };
  const idx = db.capex.findIndex((c) => c.id === record.id);
  if (idx >= 0) db.capex[idx] = record;
  else db.capex.unshift(record);
  writeFinanceDb(db);
  return record;
}

export function deleteCapex(id: string): boolean {
  const db = readFinanceDb();
  const before = db.capex.length;
  db.capex = db.capex.filter((c) => c.id !== id);
  if (db.capex.length !== before) {
    writeFinanceDb(db);
    return true;
  }
  return false;
}

export function upsertOpex(entry: Omit<OpexEntry, "id"> & { id?: string }): OpexEntry {
  const db = readFinanceDb();
  const record: OpexEntry = {
    ...entry,
    id: entry.id || newFinanceId("opex"),
    amountKgs: Math.max(0, Number(entry.amountKgs) || 0),
    isDemo: false,
  };
  const idx = db.opex.findIndex((o) => o.id === record.id);
  if (idx >= 0) db.opex[idx] = record;
  else db.opex.unshift(record);
  writeFinanceDb(db);
  return record;
}

export function deleteOpex(id: string): boolean {
  const db = readFinanceDb();
  const before = db.opex.length;
  db.opex = db.opex.filter((o) => o.id !== id);
  if (db.opex.length !== before) {
    writeFinanceDb(db);
    return true;
  }
  return false;
}

export function upsertBatch(batch: Omit<PurchaseBatch, "id"> & { id?: string }): PurchaseBatch {
  const db = readFinanceDb();
  const orderedQty = Math.max(0, Math.round(Number(batch.orderedQty) || 0));
  const receivedQty = Math.max(0, Math.round(Number(batch.receivedQty) || 0));
  const defectiveQty = Math.max(0, Math.min(receivedQty, Math.round(Number(batch.defectiveQty) || 0)));
  const unitLandedCostKgs = Math.max(0, Math.round(Number(batch.unitLandedCostKgs) || 0));
  const targetRetailKgs = Math.max(0, Math.round(Number(batch.targetRetailKgs) || 0));
  const totalBatchCostKgs =
    Number(batch.totalBatchCostKgs) > 0
      ? Math.round(Number(batch.totalBatchCostKgs))
      : orderedQty * unitLandedCostKgs;

  const record: PurchaseBatch = {
    ...batch,
    id: batch.id || newFinanceId("batch"),
    orderedQty,
    receivedQty,
    defectiveQty,
    unitLandedCostKgs,
    targetRetailKgs,
    totalBatchCostKgs,
    isDemo: false,
  };
  const idx = db.batches.findIndex((b) => b.id === record.id);
  if (idx >= 0) db.batches[idx] = record;
  else db.batches.unshift(record);
  writeFinanceDb(db);
  return record;
}

export function deleteBatch(id: string): boolean {
  const db = readFinanceDb();
  const before = db.batches.length;
  db.batches = db.batches.filter((b) => b.id !== id);
  if (db.batches.length !== before) {
    writeFinanceDb(db);
    return true;
  }
  return false;
}

export function upsertOrder(order: Omit<OrderRecord, "id"> & { id?: string }): OrderRecord {
  const db = readFinanceDb();
  const record: OrderRecord = {
    ...order,
    id: order.id || newFinanceId("ord"),
    deliveryFeeKgs: Math.max(0, Number(order.deliveryFeeKgs) || 0),
    deliverySubsidyKgs: Math.max(0, Number(order.deliverySubsidyKgs) || 0),
    paymentFeeKgs: Math.max(0, Number(order.paymentFeeKgs) || 0),
    discountKgs: Math.max(0, Number(order.discountKgs) || 0),
    items: (order.items ?? []).map((it) => ({
      ...it,
      qty: Math.max(1, Math.round(Number(it.qty) || 1)),
      unitPriceKgs: Math.max(0, Number(it.unitPriceKgs) || 0),
      unitLandedCostKgs: Math.max(0, Number(it.unitLandedCostKgs) || 0),
    })),
    isDemo: false,
  };
  const idx = db.orders.findIndex((o) => o.id === record.id);
  if (idx >= 0) db.orders[idx] = record;
  else db.orders.unshift(record);
  writeFinanceDb(db);
  return record;
}

export function deleteOrder(id: string): boolean {
  const db = readFinanceDb();
  const before = db.orders.length;
  db.orders = db.orders.filter((o) => o.id !== id);
  if (db.orders.length !== before) {
    writeFinanceDb(db);
    return true;
  }
  return false;
}

export function clearDemoFinanceData(): void {
  const db = readFinanceDb();
  db.capex = db.capex.filter((c) => !c.isDemo);
  db.opex = db.opex.filter((o) => !o.isDemo);
  db.batches = db.batches.filter((b) => !b.isDemo);
  db.orders = db.orders.filter((o) => !o.isDemo);
  writeFinanceDb(db);
}

export function seedDemoFinanceData(): void {
  const db = readFinanceDb();
  const demo = createSeedFinanceDb();
  const existingCapexIds = new Set(db.capex.map((x) => x.id));
  const existingOpexIds = new Set(db.opex.map((x) => x.id));
  const existingBatchIds = new Set(db.batches.map((x) => x.id));
  const existingOrderIds = new Set(db.orders.map((x) => x.id));

  db.capex.push(...demo.capex.filter((x) => !existingCapexIds.has(x.id)));
  db.opex.push(...demo.opex.filter((x) => !existingOpexIds.has(x.id)));
  db.batches.push(...demo.batches.filter((x) => !existingBatchIds.has(x.id)));
  db.orders.push(...demo.orders.filter((x) => !existingOrderIds.has(x.id)));
  writeFinanceDb(db);
}
