"use client";

import { useState } from "react";
import {
  CAPEX_CATEGORIES,
  CapexCategory,
  FinanceDatabase,
  FinanceOverview,
  FinanceSettings,
  OPEX_CATEGORIES,
  OpexCategory,
  TAX_REGIMES,
  TaxRegime,
} from "@/lib/finance/types";
import { fmtKgs } from "./format";

export default function InputsTab({
  db,
  overview,
  onSaveSettings,
  onSaveCapex,
  onDeleteCapex,
  onSaveOpex,
  onDeleteOpex,
  saving,
}: {
  db: FinanceDatabase;
  overview: FinanceOverview;
  onSaveSettings: (partial: Partial<FinanceSettings>) => Promise<void>;
  onSaveCapex: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteCapex: (id: string) => Promise<void>;
  onSaveOpex: (payload: Record<string, unknown>) => Promise<void>;
  onDeleteOpex: (id: string) => Promise<void>;
  saving: boolean;
}) {
  // Tax & General Settings Draft
  const [taxRegime, setTaxRegime] = useState<TaxRegime>(db.settings.tax.regime);
  const [revRate, setRevRate] = useState(db.settings.tax.revenueRatePct);
  const [profRate, setProfRate] = useState(db.settings.tax.profitRatePct);
  const [fixedTax, setFixedTax] = useState(db.settings.tax.fixedMonthlyKgs);
  const [discountRate, setDiscountRate] = useState(db.settings.discountRateAnnualPct);
  const [startingCash, setStartingCash] = useState(db.settings.startingCashKgs);
  const [otherNonOp, setOtherNonOp] = useState(db.settings.otherMonthlyNonOpKgs);
  const [useSourcingFx, setUseSourcingFx] = useState(db.settings.useSourcingFx);
  const [cnyOverride, setCnyOverride] = useState(db.settings.cnyToKgsOverride);
  const [usdOverride, setUsdOverride] = useState(db.settings.usdToKgsOverride);

  // New CAPEX form
  const [capName, setCapName] = useState("");
  const [capCat, setCapCat] = useState<CapexCategory>("website");
  const [capAmt, setCapAmt] = useState(25000);
  const [capDate, setCapDate] = useState("2026-12-05");
  const [capNotes, setCapNotes] = useState("");

  // New OPEX form
  const [opMonth, setOpMonth] = useState("2026-12");
  const [opCat, setOpCat] = useState<OpexCategory>("ads");
  const [opLabel, setOpLabel] = useState("");
  const [opAmt, setOpAmt] = useState(15000);
  const [opFixed, setOpFixed] = useState(false);
  const [opNotes, setOpNotes] = useState("");
  const [opMonthFilter, setOpMonthFilter] = useState("all");

  function selectRegime(r: TaxRegime) {
    setTaxRegime(r);
    const meta = TAX_REGIMES.find((x) => x.id === r);
    if (meta && r !== "custom") {
      setRevRate(meta.revenueRatePct);
      setProfRate(meta.profitRatePct);
      setFixedTax(meta.fixedMonthlyKgs);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    await onSaveSettings({
      startingCashKgs: startingCash,
      discountRateAnnualPct: discountRate,
      otherMonthlyNonOpKgs: otherNonOp,
      useSourcingFx,
      cnyToKgsOverride: cnyOverride,
      usdToKgsOverride: usdOverride,
      tax: {
        regime: taxRegime,
        revenueRatePct: revRate,
        profitRatePct: profRate,
        fixedMonthlyKgs: fixedTax,
      },
    });
  }

  async function addCapex(e: React.FormEvent) {
    e.preventDefault();
    if (!capName.trim()) return;
    await onSaveCapex({
      name: capName,
      category: capCat,
      amountKgs: capAmt,
      date: capDate,
      notes: capNotes,
    });
    setCapName("");
    setCapNotes("");
  }

  async function addOpex(e: React.FormEvent) {
    e.preventDefault();
    await onSaveOpex({
      month: opMonth,
      category: opCat,
      label: opLabel || OPEX_CATEGORIES.find((c) => c.id === opCat)?.label || "OPEX",
      amountKgs: opAmt,
      fixed: opFixed,
      notes: opNotes,
    });
    setOpLabel("");
    setOpNotes("");
  }

  const opexMonths = [...new Set(db.opex.map((o) => o.month))].sort().reverse();
  const visibleOpex = db.opex
    .filter((o) => opMonthFilter === "all" || o.month === opMonthFilter)
    .sort((a, b) => (a.month < b.month ? 1 : -1));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Tax, Discount Rate, Starting Cash & FX */}
      <form className="panel-card" onSubmit={saveSettings}>
        <div className="panel-head">
          <div>
            <div className="panel-title">Tax Regime, Payback Discount Rate & Exchange Rates</div>
            <div className="panel-desc">
              Configure Kyrgyz tax regime, DPP discount rate, starting cash balance and CNY/USD rates
            </div>
          </div>
          <button className="btn btn-primary btn-sm" type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Financial Settings"}
          </button>
        </div>

        <div className="form-grid">
          <div className="field" style={{ gridColumn: "span 2" }}>
            <label>Tax Regime (Налоговый режим КР)</label>
            <select
              className="select"
              value={taxRegime}
              onChange={(e) => selectRegime(e.target.value as TaxRegime)}
            >
              {TAX_REGIMES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Revenue Tax %</label>
            <input
              className="input"
              type="number"
              step={0.1}
              min={0}
              value={revRate}
              onChange={(e) => {
                setTaxRegime("custom");
                setRevRate(Number(e.target.value));
              }}
            />
          </div>
          <div className="field">
            <label>Profit Tax %</label>
            <input
              className="input"
              type="number"
              step={0.5}
              min={0}
              value={profRate}
              onChange={(e) => {
                setTaxRegime("custom");
                setProfRate(Number(e.target.value));
              }}
            />
          </div>
          <div className="field">
            <label>Fixed Tax / mo (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={fixedTax}
              onChange={(e) => setFixedTax(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>DPP Discount Rate (%/yr)</label>
            <input
              className="input"
              type="number"
              step={0.5}
              min={0}
              max={60}
              value={discountRate}
              onChange={(e) => setDiscountRate(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Starting Cash (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={startingCash}
              onChange={(e) => setStartingCash(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>Other Non-Op / mo (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={otherNonOp}
              onChange={(e) => setOtherNonOp(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="form-grid" style={{ paddingTop: 12, borderTop: "1px solid var(--line)" }}>
          <div className="field" style={{ gridColumn: "span 2" }}>
            <label>Exchange Rate Source</label>
            <select
              className="select"
              value={useSourcingFx ? "sourcing" : "override"}
              onChange={(e) => setUseSourcingFx(e.target.value === "sourcing")}
            >
              <option value="sourcing">
                Sync from Sourcing Settings (1 CNY = {overview.effectiveFx.sourcingSettings.cnyToKgs} · 1 USD ={" "}
                {overview.effectiveFx.sourcingSettings.usdToKgs})
              </option>
              <option value="override">Manual Finance Override</option>
            </select>
          </div>
          <div className="field">
            <label>CNY → KGS Override</label>
            <input
              className="input"
              type="number"
              step={0.1}
              disabled={useSourcingFx}
              value={cnyOverride}
              onChange={(e) => setCnyOverride(Number(e.target.value))}
            />
          </div>
          <div className="field">
            <label>USD → KGS Override</label>
            <input
              className="input"
              type="number"
              step={0.1}
              disabled={useSourcingFx}
              value={usdOverride}
              onChange={(e) => setUsdOverride(Number(e.target.value))}
            />
          </div>
        </div>
      </form>

      {/* CAPEX Section */}
      <div className="panel-card">
        <div className="panel-head">
          <div>
            <div className="panel-title">CAPEX · Капитальные затраты (One-Off Investments)</div>
            <div className="panel-desc">
              Website build, photo gear, racks, initial stock, branding — baseline for Payback & ROI
            </div>
          </div>
          <span className="mono val-warn" style={{ fontSize: 14, fontWeight: 600 }}>
            Total {fmtKgs(overview.totalCapexKgs)}
          </span>
        </div>

        <form className="inline-form" onSubmit={addCapex}>
          <div className="field" style={{ gridColumn: "span 2" }}>
            <label>Item Name</label>
            <input
              className="input"
              value={capName}
              onChange={(e) => setCapName(e.target.value)}
              placeholder="e.g. Studio lighting kit"
              required
            />
          </div>
          <div className="field">
            <label>Category</label>
            <select
              className="select"
              value={capCat}
              onChange={(e) => setCapCat(e.target.value as CapexCategory)}
            >
              {CAPEX_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.labelRu})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Amount (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={capAmt}
              onChange={(e) => setCapAmt(Number(e.target.value))}
              required
            />
          </div>
          <div className="field">
            <label>Date</label>
            <input
              className="input"
              type="date"
              value={capDate}
              onChange={(e) => setCapDate(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Notes</label>
            <input className="input" value={capNotes} onChange={(e) => setCapNotes(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            + Add CAPEX
          </button>
        </form>

        <div className="table-wrap">
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Date</th>
                <th className="num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {db.capex.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>
                      {c.name} {c.isDemo && <span className="tag-demo">demo</span>}
                    </div>
                    {c.notes && <div style={{ fontSize: 11, color: "var(--fg-50)" }}>{c.notes}</div>}
                  </td>
                  <td style={{ color: "var(--fg-75)", fontSize: 12 }}>
                    {CAPEX_CATEGORIES.find((x) => x.id === c.category)?.label ?? c.category}
                  </td>
                  <td className="mono" style={{ fontSize: 12, color: "var(--fg-50)" }}>
                    {c.date}
                  </td>
                  <td className="num">{fmtKgs(c.amountKgs)}</td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => onDeleteCapex(c.id)}
                      disabled={saving}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
              {db.capex.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "var(--fg-50)", padding: 24 }}>
                    No CAPEX entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* OPEX Section */}
      <div className="panel-card">
        <div className="panel-head">
          <div>
            <div className="panel-title">Monthly OPEX · Операционные расходы</div>
            <div className="panel-desc">
              Ads, rent, salaries, packaging, delivery subsidies, hosting & payment fees
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <select
              className="select"
              value={opMonthFilter}
              onChange={(e) => setOpMonthFilter(e.target.value)}
            >
              <option value="all">All months ({db.opex.length})</option>
              {opexMonths.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <span className="mono" style={{ fontSize: 13 }}>
              Total {fmtKgs(overview.opexTotalKgs)}
            </span>
          </div>
        </div>

        <form className="inline-form" onSubmit={addOpex}>
          <div className="field">
            <label>Month (YYYY-MM)</label>
            <input
              className="input"
              type="month"
              value={opMonth}
              onChange={(e) => setOpMonth(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>Category</label>
            <select
              className="select"
              value={opCat}
              onChange={(e) => {
                const v = e.target.value as OpexCategory;
                setOpCat(v);
                const meta = OPEX_CATEGORIES.find((x) => x.id === v);
                if (meta) setOpFixed(meta.defaultFixed);
              }}
            >
              {OPEX_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} ({c.labelRu})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Description</label>
            <input
              className="input"
              value={opLabel}
              onChange={(e) => setOpLabel(e.target.value)}
              placeholder="e.g. Instagram Reels ads"
            />
          </div>
          <div className="field">
            <label>Amount (сом)</label>
            <input
              className="input"
              type="number"
              min={0}
              value={opAmt}
              onChange={(e) => setOpAmt(Number(e.target.value))}
              required
            />
          </div>
          <div className="field">
            <label>Cost Behavior</label>
            <select
              className="select"
              value={opFixed ? "fixed" : "variable"}
              onChange={(e) => setOpFixed(e.target.value === "fixed")}
            >
              <option value="fixed">Fixed (Break-even base)</option>
              <option value="variable">Variable (Scales w/ sales)</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            + Add OPEX
          </button>
        </form>

        <div className="table-wrap">
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Category</th>
                <th>Label</th>
                <th>Type</th>
                <th className="num">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleOpex.slice(0, 48).map((o) => {
                const meta = OPEX_CATEGORIES.find((c) => c.id === o.category);
                return (
                  <tr key={o.id}>
                    <td className="mono">{o.month}</td>
                    <td>
                      <span className="legend-item">
                        <span className="legend-swatch" style={{ background: meta?.color }} />
                        {meta?.label ?? o.category}
                      </span>
                    </td>
                    <td>
                      {o.label} {o.isDemo && <span className="tag-demo">demo</span>}
                    </td>
                    <td style={{ fontSize: 11, color: "var(--fg-50)" }}>
                      {o.fixed ? "Fixed" : "Variable"}
                    </td>
                    <td className="num">{fmtKgs(o.amountKgs)}</td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDeleteOpex(o.id)}
                        disabled={saving}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })}
              {visibleOpex.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "var(--fg-50)", padding: 24 }}>
                    No OPEX entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
