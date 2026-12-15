"use client";

import { useState } from "react";
import { CATEGORIES, Category } from "@/lib/sourcing/types";
import {
  FinanceDatabase,
  FinanceOverview,
  OrderStatus,
  PaymentMethod,
} from "@/lib/finance/types";
import { fmtKgs } from "./format";

export default function OrdersTab({
  db,
  overview,
  onSaveOrder,
  onUpdateOrderStatus,
  onDeleteOrder,
  saving,
}: {
  db: FinanceDatabase;
  overview: FinanceOverview;
  onSaveOrder: (payload: Record<string, unknown>) => Promise<void>;
  onUpdateOrderStatus: (id: string, status: OrderStatus) => Promise<void>;
  onDeleteOrder: (id: string) => Promise<void>;
  saving: boolean;
}) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all");
  const [showForm, setShowForm] = useState(false);

  const [orderNumber, setOrderNumber] = useState(`KL-${String(Date.now()).slice(-4)}`);
  const [date, setDate] = useState("2026-12-05");
  const [status, setStatus] = useState<OrderStatus>("paid");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("qr");
  const [isNewCustomer, setIsNewCustomer] = useState(true);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [selectedCatalogId, setSelectedCatalogId] = useState("");
  const [itemTitle, setItemTitle] = useState("");
  const [category, setCategory] = useState<Category>("hoodies");
  const [qty, setQty] = useState(1);
  const [unitPriceKgs, setUnitPriceKgs] = useState(3900);
  const [unitLandedCostKgs, setUnitLandedCostKgs] = useState(1400);
  const [discountKgs, setDiscountKgs] = useState(0);
  const [deliverySubsidyKgs, setDeliverySubsidyKgs] = useState(0);
  const [notes, setNotes] = useState("");

  function pickBatch(batchId: string) {
    setSelectedBatchId(batchId);
    const b = db.batches.find((x) => x.id === batchId);
    if (b) {
      setSelectedCatalogId(b.sourcingItemId || "");
      setItemTitle(b.name);
      setCategory(b.category);
      setUnitPriceKgs(b.targetRetailKgs);
      setUnitLandedCostKgs(b.unitLandedCostKgs);
    }
  }

  function pickCatalog(itemId: string) {
    setSelectedCatalogId(itemId);
    const c = overview.catalogItems.find((x) => x.id === itemId);
    if (c) {
      setItemTitle(c.title);
      setCategory(c.category);
      setUnitPriceKgs(c.targetRetailKgs);
      setUnitLandedCostKgs(c.landedCostKgs);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!itemTitle.trim()) return;
    const lineTotal = Math.max(0, qty * unitPriceKgs - discountKgs);
    const fee =
      paymentMethod === "card"
        ? Math.round(lineTotal * 0.022)
        : paymentMethod === "qr"
          ? Math.round(lineTotal * 0.008)
          : 0;
    await onSaveOrder({
      orderNumber,
      date,
      status,
      paymentMethod,
      isNewCustomer,
      deliveryFeeKgs: lineTotal >= 10000 ? 0 : 250,
      deliverySubsidyKgs,
      paymentFeeKgs: fee,
      discountKgs,
      items: [
        {
          sourcingItemId: selectedCatalogId || undefined,
          batchId: selectedBatchId || undefined,
          title: itemTitle.trim(),
          category,
          qty,
          unitPriceKgs,
          unitLandedCostKgs,
        },
      ],
      notes,
    });
    setOrderNumber(`KL-${String(Date.now()).slice(-4)}`);
    setItemTitle("");
    setNotes("");
    setShowForm(false);
  }

  const filtered = db.orders
    .filter((o) => statusFilter === "all" || o.status === statusFilter)
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="panel-card">
      <div className="panel-head">
        <div>
          <div className="panel-title">Orders & Sales Ledger · Заказы</div>
          <div className="panel-desc">
            Paid orders feed Revenue, COGS, Sell-Through and CAC; refunds/returns update Return Rate
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <div className="pill-switch">
            {(["all", "paid", "refunded", "returned"] as const).map((s) => (
              <button
                key={s}
                className={statusFilter === s ? "active" : ""}
                onClick={() => setStatusFilter(s)}
              >
                {s}
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "+ Log Order"}
          </button>
        </div>
      </div>

      {showForm && (
        <form className="inline-form" onSubmit={handleSubmit}>
          <div className="field">
            <label>Order #</label>
            <input
              className="input"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Date</label>
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="field">
            <label>Pick Purchase Batch</label>
            <select
              className="select"
              value={selectedBatchId}
              onChange={(e) => pickBatch(e.target.value)}
            >
              <option value="">— Optional batch —</option>
              {db.batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code}: {b.name.slice(0, 34)}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Or Sourcing Item</label>
            <select
              className="select"
              value={selectedCatalogId}
              onChange={(e) => pickCatalog(e.target.value)}
            >
              <option value="">— Optional item —</option>
              {overview.catalogItems.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title.slice(0, 36)}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ gridColumn: "span 2" }}>
            <label>Product Title</label>
            <input
              className="input"
              value={itemTitle}
              onChange={(e) => setItemTitle(e.target.value)}
              placeholder="Item sold"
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
            <label>Qty</label>
            <input
              className="input"
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Unit Price (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={unitPriceKgs}
              onChange={(e) => setUnitPriceKgs(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Unit Landed Cost (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={unitLandedCostKgs}
              onChange={(e) => setUnitLandedCostKgs(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Discount / Deliv. Subsidy</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input
                className="input"
                type="number"
                min={0}
                value={discountKgs}
                onChange={(e) => setDiscountKgs(Number(e.target.value))}
                placeholder="Disc"
                style={{ width: "50%" }}
              />
              <input
                className="input"
                type="number"
                min={0}
                value={deliverySubsidyKgs}
                onChange={(e) => setDeliverySubsidyKgs(Number(e.target.value))}
                placeholder="Sub"
                style={{ width: "50%" }}
              />
            </div>
          </div>
          <div className="field">
            <label>Status / Payment</label>
            <div style={{ display: "flex", gap: 6 }}>
              <select
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                style={{ width: "50%" }}
              >
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
                <option value="returned">Returned</option>
              </select>
              <select
                className="select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                style={{ width: "50%" }}
              >
                <option value="qr">QR</option>
                <option value="card">Card</option>
                <option value="cod">COD</option>
              </select>
            </div>
          </div>
          <div className="field">
            <label>Customer Type</label>
            <select
              className="select"
              value={isNewCustomer ? "new" : "repeat"}
              onChange={(e) => setIsNewCustomer(e.target.value === "new")}
            >
              <option value="new">New customer (CAC)</option>
              <option value="repeat">Returning customer</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            Save ({fmtKgs(Math.max(0, qty * unitPriceKgs - discountKgs))})
          </button>
        </form>
      )}

      <div className="table-wrap">
        <table className="data-table pnl-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Date</th>
              <th>Items</th>
              <th>Payment</th>
              <th className="num">Revenue</th>
              <th className="num">COGS</th>
              <th className="num">Gross</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, 60).map((o) => {
              const rev = Math.max(
                0,
                o.items.reduce((s, it) => s + it.qty * it.unitPriceKgs, 0) - (o.discountKgs || 0)
              );
              const cogs = o.items.reduce((s, it) => s + it.qty * it.unitLandedCostKgs, 0);
              const gp = o.status === "paid" ? rev - cogs : 0;
              return (
                <tr key={o.id}>
                  <td className="mono" style={{ whiteSpace: "nowrap" }}>
                    {o.orderNumber} {o.isDemo && <span className="tag-demo">demo</span>}
                  </td>
                  <td className="mono" style={{ color: "var(--fg-50)", fontSize: 12 }}>
                    {o.date}
                  </td>
                  <td>
                    {o.items.map((it, idx) => (
                      <div key={idx} style={{ fontSize: 12 }}>
                        {it.qty}× {it.title}
                      </div>
                    ))}
                  </td>
                  <td style={{ fontSize: 12, color: "var(--fg-50)" }}>
                    {o.paymentMethod.toUpperCase()} · {o.isNewCustomer ? "new" : "repeat"}
                  </td>
                  <td className={`num ${o.status !== "paid" ? "val-bad" : ""}`}>
                    {o.status !== "paid" ? `−${fmtKgs(rev)}` : fmtKgs(rev)}
                  </td>
                  <td className="num" style={{ color: "var(--fg-50)" }}>
                    {o.status === "paid" ? fmtKgs(cogs) : "—"}
                  </td>
                  <td className={`num ${gp > 0 ? "val-ok" : ""}`}>
                    {o.status === "paid" ? fmtKgs(gp) : "—"}
                  </td>
                  <td>
                    <select
                      className="select"
                      style={{ padding: "3px 7px", fontSize: 11 }}
                      value={o.status}
                      disabled={saving}
                      onChange={(e) => onUpdateOrderStatus(o.id, e.target.value as OrderStatus)}
                    >
                      <option value="paid">paid</option>
                      <option value="refunded">refunded</option>
                      <option value="returned">returned</option>
                    </select>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteOrder(o.id)}
                      disabled={saving}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} style={{ textAlign: "center", color: "var(--fg-50)", padding: 28 }}>
                  No orders match this filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {filtered.length > 60 && (
        <div style={{ fontSize: 11, color: "var(--fg-50)" }}>
          Showing latest 60 of {filtered.length} orders. All {filtered.length} orders are included in metrics.
        </div>
      )}
    </div>
  );
}
