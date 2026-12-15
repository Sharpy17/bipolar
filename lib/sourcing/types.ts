export type Status = "pending" | "accepted" | "rejected";

export type Category =
  | "hoodies"
  | "tops"
  | "pants"
  | "outerwear"
  | "accessories";

export type Platform =
  | "1688"
  | "taobao"
  | "pinduoduo"
  | "xiaohongshu"
  | "douyin"
  | "other";

export type PhotoKind =
  | "buyer"
  | "supplier"
  | "inspo"
  | "qc"
  | "size_chart";

export interface ItemPhoto {
  id: string;
  url: string;
  kind: PhotoKind;
  caption?: string;
}

export interface MoqTier {
  minQty: number;
  priceCny: number;
}

export interface FactoryCandidate {
  id: string;
  url: string;
  platform: Platform;
  supplierName: string;
  priceCny: number;
  moq: number;
  gsm?: number;
  notes?: string;
  selected?: boolean;
}

export interface SampleQcRecord {
  checks: Record<string, boolean>;
  notes: string;
  passed: boolean | null;
}

export interface ArrivalQcRecord {
  orderedQty: number;
  receivedQty: number;
  defectiveQty: number;
  notes: string;
}

export interface SourcingItem {
  id: string;
  title: string;
  titleZh?: string;
  category: Category;
  status: Status;
  sourceKind: "factory" | "inspo";
  platform: Platform;
  url: string;
  supplierId?: string;
  supplierName: string;
  supplierYears?: number;
  supplierRating?: number;
  supplierSales?: string;
  priceCny: number;
  moqTiers: MoqTier[];
  weightKg: number;
  targetRetailKgs: number;
  cottonPct?: number;
  gsm?: number;
  materialNotes: string;
  sizes: string[];
  sizeChartNotes: string;
  trendFit: number; // 1-5 user taste
  notes: string;
  tags: string[];
  photos: ItemPhoto[];
  candidates: FactoryCandidate[];
  sampleQc: SampleQcRecord;
  arrivalQc: ArrivalQcRecord;
  capturedVia: "web" | "extension" | "telegram";
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  platform: Platform;
  url?: string;
  yearsOnPlatform?: number;
  platformRating?: number;
  communicationScore: number; // 1-5
  accuracyScore: number; // 1-5
  avgDeliveryDays?: number;
  notes: string;
  createdAt: string;
}

export interface SourcingSettings {
  cnyToKgs: number;
  usdToKgs: number;
  cargoUsdPerKg: number;
  agentFeePct: number;
  customsPct: number;
  packagingKgs: number;
  minMarginPct: number;
}

export interface Database {
  settings: SourcingSettings;
  suppliers: Supplier[];
  items: SourcingItem[];
}

export const STATUSES: { id: Status; label: string }[] = [
  { id: "pending", label: "Pending" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
];

export const CATEGORIES: {
  id: Category;
  label: string;
  defaultWeightKg: number;
  defaultRetailKgs: number;
}[] = [
  { id: "hoodies", label: "Hoodies", defaultWeightKg: 0.85, defaultRetailKgs: 3900 },
  { id: "tops", label: "Tops", defaultWeightKg: 0.35, defaultRetailKgs: 1900 },
  { id: "pants", label: "Pants", defaultWeightKg: 0.72, defaultRetailKgs: 3600 },
  { id: "outerwear", label: "Outerwear", defaultWeightKg: 1.25, defaultRetailKgs: 6200 },
  { id: "accessories", label: "Accessories", defaultWeightKg: 0.22, defaultRetailKgs: 1200 },
];

export const SAMPLE_QC_CHECKS: { id: string; label: string }[] = [
  { id: "measurements", label: "Measurements match size chart (±2 cm)" },
  { id: "fabric", label: "Fabric weight (GSM) & feel match description" },
  { id: "stitching", label: "Stitching straight, no loose threads" },
  { id: "print", label: "Print / embroidery clean, no cracking" },
  { id: "hardware", label: "Zippers, buttons, drawstrings solid" },
  { id: "color", label: "Colour matches photos in daylight" },
  { id: "smell", label: "No strong chemical dye smell" },
  { id: "wash_test", label: "Wash test passed (no heavy shrinkage)" },
  { id: "product_photos", label: "Photos taken for product page" },
];
