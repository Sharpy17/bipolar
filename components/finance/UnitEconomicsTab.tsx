"use client";

import { useState } from "react";
import { CATEGORIES, Category } from "@/lib/sourcing/types";
import { FinanceOverview } from "@/lib/finance/types";
import { BatchSellThroughChart, MarginBarChart, RankedSellersChart } from "./Charts";
import { fmtKgs, fmtPct } from "./format";

export default function UnitEconomicsTab({
  overview,
  onSaveBatch,
  onDeleteBatch,
  saving,
}: {
  overview: FinanceOverview;
  onSaveBatch: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteBatch: (id: string) => Promise<void>;
  saving: boolean;
}) {
  const [marginMode, setMarginMode] = useState<"category" | "product">("category");
  const [showAdd, setShowAdd] = useState(false);

  // New batch form state
  const [sourcingItemId, setSourcingItemId] = useState("");
  const [code, setCode] = useState(`B-26-0${overview.batchMetrics.length + 1}`);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>("hoodies");
  const [supplierName, setSupplierName] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("2026-12-05");
  const [orderedQty, setOrderedQty] = useState(30);
  const [receivedQty, setReceivedQty] = useState(30);
  const [defectiveQty, setDefectiveQty] = useState(0);
  const [unitLandedCostKgs, setUnitLandedCostKgs] = useState(1400);
  const [targetRetailKgs, setTargetRetailKgs] = useState(3900);
  const [notes, setNotes] = useState("");

  function pickSourcingItem(id: string) {
    setSourcingItemId(id);
    const found = overview.catalogItems.find((c) => c.id === id);
    if (found) {
      setName(found.title);
      setCategory(found.category);
      setSupplierName(found.supplierName);
      setUnitLandedCostKgs(found.landedCostKgs);
      setTargetRetailKgs(found.targetRetailKgs);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    await onSaveBatch({
      code,
      name,
      sourcingItemId: sourcingItemId || undefined,
      category,
      supplierName,
      purchaseDate,
      orderedQty,
      receivedQty,
      defectiveQty,
      unitLandedCostKgs,
      targetRetailKgs,
      totalBatchCostKgs: orderedQty * unitLandedCostKgs,
      notes,
    });
    setName("");
    setNotes("");
    setShowAdd(false);
  }

  const marginRows =
    marginMode === "category"
      ? overview.categoryMetrics.map((c) => ({
          label: c.label,
          marginPct: c.avgMarginPct,
          markupPct: c.avgMarkupPct,
          sub: c.unitsSold > 0 ? `${c.unitsSold}u sold` : "catalog est.",
        }))
      : [
          ...overview.productMetrics.map((p) => ({
            label: p.title,
            marginPct: p.marginPct,
            markupPct: p.markupPct,
            sub: `${fmtKgs(p.avgLandedKgs)} → ${fmtKgs(p.avgRetailKgs)}`,
          })),
        ].sort((a, b) => b.marginPct - a.marginPct);

  const sellerRows = overview.productMetrics.map((p) => ({
    label: p.title,
    revenueKgs: p.revenueKgs,
    grossProfitKgs: p.grossProfitKgs,
    unitsSold: p.unitsSold,
  }));

  return (
    <div>
      {/* Charts Row: Margin per Category/Product + Best & Worst Sellers */}
      <div className="fin-grid-2">
        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Margin & Markup Comparison</div>
              <div className="panel-desc">Sorted descending — margin on retail vs markup on landed cost</div>
            </div>
            <div className="pill-switch">
              <button
                className={marginMode === "category" ? "active" : ""}
                onClick={() => setMarginMode("category")}
              >
                By Category
              </button>
              <button
                className={marginMode === "product" ? "active" : ""}
                onClick={() => setMarginMode("product")}
              >
                By Product
              </button>
            </div>
          </div>
          <MarginBarChart
            rows={marginRows}
            minMarginPct={overview.effectiveFx.sourcingSettings.minMarginPct}
          />
        </div>

        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Best & Worst Sellers</div>
              <div className="panel-desc">Ranked by net revenue and gross profit contribution</div>
            </div>
          </div>
          <RankedSellersChart rows={sellerRows} />
        </div>
      </div>

      {/* Purchase Batches Sell-Through & CRUD */}
      <div className="panel-card" style={{ marginBottom: 20 }}>
        <div className="panel-head">
          <div>
            <div className="panel-title">Purchase Batches & Sell-Through · Партии закупок</div>
            <div className="panel-desc">
              Sell-through %, remaining inventory value, QC defect rate and 60/90d dead stock flags
            </div>
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd((v) => !v)}>
            {showAdd ? "Cancel" : "+ Add Batch"}
          </button>
        </div>

        {showAdd && (
          <form className="inline-form" onSubmit={handleSubmit}>
            <div className="field" style={{ gridColumn: "span 2" }}>
              <label>Link Sourcing Item (auto-fills landed cost)</label>
              <select
                className="select"
                value={sourcingItemId}
                onChange={(e) => pickSourcingItem(e.target.value)}
              >
                <option value="">— Custom / Manual Batch —</option>
                {overview.catalogItems.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.status}] {c.title.slice(0, 52)} ({fmtKgs(c.landedCostKgs)} landed)
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Batch Code</label>
              <input className="input" value={code} onChange={(e) => setCode(e.target.value)} required />
            </div>
            <div className="field" style={{ gridColumn: "span 2" }}>
              <label>Batch Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Heavy Zip Hoodie Drop 2"
                required
              />
            </div>
            <div className="field">
              <label>Category</label>
              <select
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Purchase Date</label>
              <input
                className="input"
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label>Ordered / Received</label>
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  className="input"
                  type="number"
                  min={1}
                  value={orderedQty}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setOrderedQty(v);
                    setReceivedQty(v);
                  }}
                  style={{ width: "50%" }}
                />
                <input
                  className="input"
                  type="number"
                  min={0}
                  value={receivedQty}
                  onChange={(e) => setReceivedQty(Number(e.target.value))}
                  style={{ width: "50%" }}
                />
              </div>
            </div>
            <div className="field">
              <label>Defective Qty</label>
              <input
                className="input"
                type="number"
                min={0}
                value={defectiveQty}
                onChange={(e) => setDefectiveQty(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Unit Landed (сом)</label>
              <input
                className="input"
                type="number"
                min={0}
                value={unitLandedCostKgs}
                onChange={(e) => setUnitLandedCostKgs(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Retail Price (сом)</label>
              <input
                className="input"
                type="number"
                min={0}
                value={targetRetailKgs}
                onChange={(e) => setTargetRetailKgs(Number(e.target.value))}
              />
            </div>
            <div className="field">
              <label>Supplier</label>
              <input
                className="input"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="1688 factory"
              />
            </div>
            <div className="field">
              <label>Notes</label>
              <input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={saving}>
              Save Batch ({fmtKgs(orderedQty * unitLandedCostKgs)})
            </button>
          </form>
        )}

        <BatchSellThroughChart batches={overview.batchMetrics} />

        <div className="table-wrap" style={{ marginTop: 8 }}>
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Date / Age</th>
                <th className="num">Sellable</th>
                <th className="num">Sold</th>
                <th className="num">Sell-Through</th>
                <th className="num">Landed / Retail</th>
                <th className="num">Stock Tied Up</th>
                <th>Health</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {overview.batchMetrics.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>
                      <span className="mono" style={{ color: "var(--fg-50)", marginRight: 6 }}>
                        {b.code}
                      </span>
                      {b.name} {b.isDemo && <span className="tag-demo">demo</span>}
                    </div>
                    <div style={{ fontSize: 11, color: "var(--fg-50)" }}>
                      {b.supplierName || "—"} · Defects: {b.defectiveQty} ({fmtPct(b.defectRatePct)})
                    </div>
                  </td>
                  <td className="mono" style={{ fontSize: 12, color: "var(--fg-75)" }}>
                    {b.purchaseDate}
                    <div style={{ fontSize: 11, color: "var(--fg-50)" }}>{b.daysSincePurchase}d ago</div>
                  </td>
                  <td className="num">{b.sellableQty}</td>
                  <td className="num">{b.soldQty}</td>
                  <td className="num">{fmtPct(b.sellThroughPct)}</td>
                  <td className="num">
                    {fmtKgs(b.unitLandedCostKgs)} / {fmtKgs(b.targetRetailKgs)}
                  </td>
                  <td className="num">{fmtKgs(b.stockValueKgs)}</td>
                  <td>
                    {b.deadStockStatus === "dead_90d" ? (
                      <span className="pill-tag bad">Dead 90d+</span>
                    ) : b.deadStockStatus === "slow_60d" ? (
                      <span className="pill-tag warn">Slow 60d+</span>
                    ) : (
                      <span className="pill-tag ok">Healthy</span>
                    )}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteBatch(b.id)}
                      disabled={saving}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
              {overview.batchMetrics.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: "center", color: "var(--fg-50)", padding: 28 }}>
                    No purchase batches yet. Add a batch above or load demo data.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live Sourcing Catalog Landed Cost Table (Read-only from lib/sourcing) */}
      <div className="panel-card">
        <div className="panel-head">
          <div>
            <div className="panel-title">Live Sourcing Catalog Unit Economics (Read-Only)</div>
            <div className="panel-desc">
              Pulled directly from Sourcing DB via computeLandedCost() — CNY {overview.effectiveFx.cnyToKgs} · USD{" "}
              {overview.effectiveFx.usdToKgs}
            </div>
          </div>
          <span className="mono" style={{ fontSize: 12, color: "var(--fg-50)" }}>
            {overview.catalogItems.length} active items
          </span>
        </div>
        <div className="table-wrap">
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Status</th>
                <th className="num">China ¥</th>
                <th className="num">Landed Cost</th>
                <th className="num">Target Retail</th>
                <th className="num">Unit Profit</th>
                <th className="num">Margin</th>
                <th className="num">Markup</th>
              </tr>
            </thead>
            <tbody>
              {overview.catalogItems.map((it) => (
                <tr key={it.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>{it.title}</div>
                    <div style={{ fontSize: 11, color: "var(--fg-50)" }}>
                      {it.category} · {it.supplierName || "No supplier"} · {it.weightKg} kg
                    </div>
                  </td>
                  <td>
                    <span className={`pill-tag ${it.status === "accepted" ? "ok" : ""}`}>
                      {it.status}
                    </span>
                  </td>
                  <td className="num">¥{it.priceCny}</td>
                  <td className="num">{fmtKgs(it.landedCostKgs)}</td>
                  <td className="num">{fmtKgs(it.targetRetailKgs)}</td>
                  <td className={`num ${it.profitKgs >= 0 ? "val-ok" : "val-bad"}`}>
                    {fmtKgs(it.profitKgs)}
                  </td>
                  <td className={`num ${it.meetsMarginTarget ? "val-ok" : "val-warn"}`}>
                    {fmtPct(it.marginPct)}
                  </td>
                  <td className="num">{fmtPct(it.markupPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
