"use client";

import { useMemo, useState } from "react";
import { runScenario } from "@/lib/finance/engine";
import {
  FinanceDatabase,
  FinanceOverview,
  ScenarioAssumptions,
} from "@/lib/finance/types";
import { ScenarioComparisonChart } from "./Charts";
import { fmtKgs, fmtMonths, fmtPct } from "./format";

export default function ScenarioTab({
  overview,
  db,
  onSavePreset,
  saving,
}: {
  overview: FinanceOverview;
  db: FinanceDatabase;
  onSavePreset: (
    presetKey: "pessimistic" | "base" | "optimistic",
    assumptions: ScenarioAssumptions
  ) => Promise<void>;
  saving: boolean;
}) {
  const [selectedPreset, setSelectedPreset] = useState<"pessimistic" | "base" | "optimistic">("base");
  const [draft, setDraft] = useState<ScenarioAssumptions>(() => ({
    ...db.settings.scenarios.base,
    id: "custom",
    label: "Live Sandbox",
  }));

  const capexBase = overview.totalCapexKgs > 0 ? overview.totalCapexKgs : 245000;

  const customResult = useMemo(
    () =>
      runScenario(
        draft,
        capexBase,
        db.settings.tax,
        db.settings.discountRateAnnualPct
      ),
    [draft, capexBase, db.settings.tax, db.settings.discountRateAnnualPct]
  );

  function loadPreset(key: "pessimistic" | "base" | "optimistic") {
    setSelectedPreset(key);
    setDraft({
      ...db.settings.scenarios[key],
      id: "custom",
      label: "Live Sandbox",
    });
  }

  function patch<K extends keyof ScenarioAssumptions>(key: K, val: ScenarioAssumptions[K]) {
    setDraft((prev) => ({ ...prev, [key]: val }));
  }

  const allScenarios = [
    overview.scenarios.pessimistic,
    overview.scenarios.base,
    overview.scenarios.optimistic,
    customResult,
  ];

  return (
    <div>
      {/* Top Scenario Cards */}
      <div className="fin-grid-3">
        {(["pessimistic", "base", "optimistic"] as const).map((key) => {
          const s = overview.scenarios[key];
          const isSel = selectedPreset === key;
          const colorClass = key === "optimistic" ? "val-ok" : key === "pessimistic" ? "val-bad" : "val-info";
          return (
            <div
              key={key}
              className={`scenario-card ${isSel ? "active" : ""}`}
              style={{ cursor: "pointer" }}
              onClick={() => loadPreset(key)}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong className={colorClass} style={{ textTransform: "uppercase", letterSpacing: "0.08em", fontSize: 12 }}>
                  {s.label}
                </strong>
                <span className="mono" style={{ fontSize: 11, color: "var(--fg-50)" }}>
                  {s.assumptions.horizonMonths}m horizon
                </span>
              </div>
              <div className="kpi-value" style={{ fontSize: 20 }}>
                {fmtKgs(s.totalNetProfitKgs)}
              </div>
              <div className="scenario-kv">
                <span>Total Revenue</span>
                <strong className="mono">{fmtKgs(s.totalRevenueKgs)}</strong>
              </div>
              <div className="scenario-kv">
                <span>Payback (PP / DPP)</span>
                <strong className="mono val-warn">
                  {fmtMonths(s.simplePaybackMonths)} / {fmtMonths(s.discountedPaybackMonths)}
                </strong>
              </div>
              <div className="scenario-kv">
                <span>ROS / ROC</span>
                <strong className="mono">
                  {fmtPct(s.rosPct)} / {fmtPct(s.rocPct)}
                </strong>
              </div>
              <div className="scenario-kv">
                <span>Break-Even</span>
                <strong className="mono">
                  {s.breakEvenUnitsPerMonth !== null ? `${s.breakEvenUnitsPerMonth} u/mo` : "—"}
                </strong>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Sandbox: Sliders + Live Comparison Chart */}
      <div className="fin-grid-12">
        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Scenario Comparison · Сценарии</div>
              <div className="panel-desc">
                Cumulative net cash flow vs CAPEX ({fmtKgs(capexBase)}) across Pessimistic, Base,
                Optimistic & Live Sandbox
              </div>
            </div>
          </div>
          <ScenarioComparisonChart
            pessimistic={overview.scenarios.pessimistic}
            base={overview.scenarios.base}
            optimistic={overview.scenarios.optimistic}
            custom={customResult}
            capexKgs={capexBase}
          />

          {/* Live Sandbox Result Strip */}
          <div className="mini-metrics" style={{ marginTop: 6 }}>
            <div className="mini-metric">
              <span>Sandbox Net Profit ({draft.horizonMonths}m)</span>
              <strong className={customResult.totalNetProfitKgs >= 0 ? "val-ok" : "val-bad"}>
                {fmtKgs(customResult.totalNetProfitKgs)}
              </strong>
              <small>Avg {fmtKgs(customResult.avgMonthlyNetProfitKgs)} / mo</small>
            </div>
            <div className="mini-metric">
              <span>Sandbox Payback (PP / DPP)</span>
              <strong className="val-warn">
                {fmtMonths(customResult.simplePaybackMonths)}
              </strong>
              <small>DPP: {fmtMonths(customResult.discountedPaybackMonths)}</small>
            </div>
            <div className="mini-metric">
              <span>Sandbox ROS / ROC</span>
              <strong className={customResult.rosPct >= 0 ? "val-ok" : "val-bad"}>
                {fmtPct(customResult.rosPct)} / {fmtPct(customResult.rocPct)}
              </strong>
              <small>ROI on CAPEX: {fmtPct(customResult.roiPct)}</small>
            </div>
            <div className="mini-metric">
              <span>Sandbox Break-Even</span>
              <strong>
                {customResult.breakEvenUnitsPerMonth !== null
                  ? `${customResult.breakEvenUnitsPerMonth} u/mo`
                  : "Unreachable"}
              </strong>
              <small>
                {customResult.breakEvenRevenueKgsPerMonth !== null
                  ? fmtKgs(customResult.breakEvenRevenueKgsPerMonth) + "/mo"
                  : "Increase price or cut costs"}
              </small>
            </div>
          </div>
        </div>

        {/* Interactive Assumption Sliders */}
        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Interactive Forecast Controls</div>
              <div className="panel-desc">Move sliders to test price, volume, ads & FX sensitivity</div>
            </div>
            <div className="scenario-pills">
              <button
                className="btn btn-sm"
                disabled={saving}
                onClick={() =>
                  onSavePreset(selectedPreset, {
                    ...draft,
                    id: selectedPreset,
                    label: db.settings.scenarios[selectedPreset].label,
                  })
                }
              >
                Save to &ldquo;{selectedPreset}&rdquo;
              </button>
            </div>
          </div>

          <div className="slider-list">
            <div className="slider-row">
              <div className="slider-head">
                <label>Starting Monthly Orders</label>
                <span className="mono">{draft.monthlyOrders} orders/mo</span>
              </div>
              <input
                type="range"
                min={5}
                max={200}
                step={1}
                value={draft.monthlyOrders}
                onChange={(e) => patch("monthlyOrders", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>Monthly Order Growth</label>
                <span className="mono">{draft.monthlyOrderGrowthPct}% / mo</span>
              </div>
              <input
                type="range"
                min={-5}
                max={25}
                step={1}
                value={draft.monthlyOrderGrowthPct}
                onChange={(e) => patch("monthlyOrderGrowthPct", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>Average Retail Price (per item)</label>
                <span className="mono">{fmtKgs(draft.avgRetailPriceKgs)}</span>
              </div>
              <input
                type="range"
                min={1500}
                max={8500}
                step={100}
                value={draft.avgRetailPriceKgs}
                onChange={(e) => patch("avgRetailPriceKgs", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>Average Landed Cost (base FX)</label>
                <span className="mono">{fmtKgs(draft.avgLandedCostKgs)}</span>
              </div>
              <input
                type="range"
                min={500}
                max={4500}
                step={50}
                value={draft.avgLandedCostKgs}
                onChange={(e) => patch("avgLandedCostKgs", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>CNY → KGS Exchange Rate Stress</label>
                <span className="mono">{draft.cnyToKgs.toFixed(1)} сом/¥</span>
              </div>
              <input
                type="range"
                min={10}
                max={16}
                step={0.1}
                value={draft.cnyToKgs}
                onChange={(e) => patch("cnyToKgs", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>Monthly Ad Spend</label>
                <span className="mono">{fmtKgs(draft.monthlyAdSpendKgs)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={120000}
                step={1000}
                value={draft.monthlyAdSpendKgs}
                onChange={(e) => patch("monthlyAdSpendKgs", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>Monthly Fixed OPEX (rent, salaries, tools)</label>
                <span className="mono">{fmtKgs(draft.monthlyFixedOpexKgs)}</span>
              </div>
              <input
                type="range"
                min={5000}
                max={150000}
                step={1000}
                value={draft.monthlyFixedOpexKgs}
                onChange={(e) => patch("monthlyFixedOpexKgs", Number(e.target.value))}
              />
            </div>

            <div className="slider-row">
              <div className="slider-head">
                <label>Return Rate / Avg Items per Order / Horizon</label>
                <span className="mono">
                  {draft.returnRatePct}% · {draft.avgItemsPerOrder}x · {draft.horizonMonths}m
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                <input
                  className="input"
                  type="number"
                  min={0}
                  max={30}
                  step={0.5}
                  value={draft.returnRatePct}
                  onChange={(e) => patch("returnRatePct", Number(e.target.value))}
                  title="Return rate %"
                />
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={4}
                  step={0.05}
                  value={draft.avgItemsPerOrder}
                  onChange={(e) => patch("avgItemsPerOrder", Number(e.target.value))}
                  title="Avg items per order"
                />
                <select
                  className="select"
                  value={draft.horizonMonths}
                  onChange={(e) => patch("horizonMonths", Number(e.target.value))}
                >
                  <option value={6}>6 mo</option>
                  <option value={12}>12 mo</option>
                  <option value={18}>18 mo</option>
                  <option value={24}>24 mo</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-side Scenario Matrix + Sandbox Month-by-Month Projection */}
      <div className="panel-card" style={{ marginBottom: 20 }}>
        <div className="panel-head">
          <div>
            <div className="panel-title">Scenario Comparison Matrix</div>
            <div className="panel-desc">Full horizon summary across all scenarios</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th className="num">Revenue</th>
                <th className="num">Gross Profit</th>
                <th className="num">OPEX</th>
                <th className="num">Net Profit</th>
                <th className="num">ROS</th>
                <th className="num">ROC</th>
                <th className="num">Simple PP</th>
                <th className="num">Discounted DPP</th>
              </tr>
            </thead>
            <tbody>
              {allScenarios.map((s) => (
                <tr key={s.id} className={s.id === "custom" ? "row-total" : ""}>
                  <td>{s.label}</td>
                  <td className="num">{fmtKgs(s.totalRevenueKgs)}</td>
                  <td className="num">{fmtKgs(s.totalGrossProfitKgs)}</td>
                  <td className="num">{fmtKgs(s.totalOpexKgs)}</td>
                  <td className={`num ${s.totalNetProfitKgs >= 0 ? "val-ok" : "val-bad"}`}>
                    {fmtKgs(s.totalNetProfitKgs)}
                  </td>
                  <td className="num">{fmtPct(s.rosPct)}</td>
                  <td className="num">{fmtPct(s.rocPct)}</td>
                  <td className="num val-warn">{fmtMonths(s.simplePaybackMonths)}</td>
                  <td className="num val-info">{fmtMonths(s.discountedPaybackMonths)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-head">
          <div>
            <div className="panel-title">Live Sandbox Month-by-Month Projection</div>
            <div className="panel-desc">Projected cash flow schedule using current slider values</div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Month</th>
                <th className="num">Orders</th>
                <th className="num">Revenue</th>
                <th className="num">COGS</th>
                <th className="num">OPEX</th>
                <th className="num">Taxes</th>
                <th className="num">Net Profit</th>
                <th className="num">Cum. CF</th>
              </tr>
            </thead>
            <tbody>
              {customResult.months.map((m) => (
                <tr key={m.month}>
                  <td className="mono">{m.label}</td>
                  <td className="num">{m.orders.toFixed(0)}</td>
                  <td className="num">{fmtKgs(m.revenueKgs)}</td>
                  <td className="num">{fmtKgs(m.cogsKgs)}</td>
                  <td className="num">{fmtKgs(m.opexKgs)}</td>
                  <td className="num">{fmtKgs(m.taxesKgs)}</td>
                  <td className={`num ${m.netProfitKgs >= 0 ? "val-ok" : "val-bad"}`}>
                    {fmtKgs(m.netProfitKgs)}
                  </td>
                  <td className={`num ${m.cumulativeCashFlowKgs >= capexBase ? "val-ok" : ""}`}>
                    {fmtKgs(m.cumulativeCashFlowKgs)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
