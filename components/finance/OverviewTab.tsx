"use client";

import { useState } from "react";
import {
  FinanceDatabase,
  FinanceOverview,
  Granularity,
  OPEX_CATEGORIES,
} from "@/lib/finance/types";
import {
  BreakEvenChart,
  OpexStackedChart,
  PaybackChart,
  ProfitTrendChart,
} from "./Charts";
import { fmtKgs, fmtMonths, fmtNum, fmtPct } from "./format";

export default function OverviewTab({
  overview,
  db,
}: {
  overview: FinanceOverview;
  db: FinanceDatabase;
}) {
  const [granularity, setGranularity] = useState<Granularity>("month");

  const activeSeries =
    granularity === "day"
      ? overview.timeSeriesByDay
      : granularity === "week"
        ? overview.timeSeriesByWeek
        : overview.timeSeriesByMonth;

  const netTone = overview.netProfitKgs >= 0 ? "accent-ok" : "accent-bad";
  const rosTone = overview.rosPct >= 15 ? "val-ok" : overview.rosPct >= 0 ? "val-warn" : "val-bad";
  const rocTone = overview.rocPct >= 20 ? "val-ok" : overview.rocPct >= 0 ? "val-warn" : "val-bad";

  return (
    <div>
      {/* Hero KPI Strip: Payback, ROS, ROC, Revenue, Net Profit, Cash */}
      <div className="fin-hero-grid">
        <div className="kpi-card">
          <div className="kpi-label">
            <span>Revenue · Выручка</span>
            <span className="mono">{overview.paidOrdersCount} ord</span>
          </div>
          <div className="kpi-value">{fmtKgs(overview.revenueKgs)}</div>
          <div className="kpi-sub">
            Gross {fmtKgs(overview.grossOrdersKgs)} − Refunds {fmtKgs(overview.refundsKgs)}
          </div>
        </div>

        <div className={`kpi-card ${netTone}`}>
          <div className="kpi-label">
            <span>Net Profit · Чистая прибыль</span>
            <span className="mono">EBITDA {fmtKgs(overview.ebitdaKgs)}</span>
          </div>
          <div className={`kpi-value ${overview.netProfitKgs >= 0 ? "val-ok" : "val-bad"}`}>
            {fmtKgs(overview.netProfitKgs)}
          </div>
          <div className="kpi-sub">
            Gross {fmtKgs(overview.grossProfitKgs)} ({fmtPct(overview.grossMarginPct)}) · Taxes{" "}
            {fmtKgs(overview.taxesKgs)}
          </div>
        </div>

        <div className="kpi-card accent-ok">
          <div className="kpi-label">
            <span>ROS · Рентабельность продаж</span>
            <span className="mono">Type 1</span>
          </div>
          <div className={`kpi-value ${rosTone}`}>{fmtPct(overview.rosPct)}</div>
          <div className="kpi-sub">
            Net profit / Revenue —{" "}
            <strong className="mono">{(overview.rosPct / 100).toFixed(2)} сом</strong> profit per 1 сом
            of sales
          </div>
        </div>

        <div className="kpi-card accent-ok">
          <div className="kpi-label">
            <span>ROC · Рентабельность затрат</span>
            <span className="mono">Type 2</span>
          </div>
          <div className={`kpi-value ${rocTone}`}>{fmtPct(overview.rocPct)}</div>
          <div className="kpi-sub">
            Net profit / (COGS + OPEX) — return per 1 сом spent
          </div>
        </div>

        <div className="kpi-card accent-warn">
          <div className="kpi-label">
            <span>Payback · Срок окупаемости</span>
            <span className="mono">
              {overview.paybackReachedHistorically ? "REACHED" : "PROJ"}
            </span>
          </div>
          <div className="kpi-value val-warn">{fmtMonths(overview.simplePaybackMonths)}</div>
          <div className="kpi-sub">
            Discounted (DPP @ {db.settings.discountRateAnnualPct}%):{" "}
            <strong className="mono val-info">{fmtMonths(overview.discountedPaybackMonths)}</strong> ·
            CAPEX {fmtKgs(overview.totalCapexKgs)}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-label">
            <span>Cash & Stock · Деньги</span>
            <span className="mono">ROI {fmtPct(overview.roiPct)}</span>
          </div>
          <div className={`kpi-value ${overview.freeCashKgs >= 0 ? "" : "val-bad"}`}>
            {fmtKgs(overview.freeCashKgs)}
          </div>
          <div className="kpi-sub">
            Free cash · Tied in stock:{" "}
            <strong className="mono">{fmtKgs(overview.inventoryValueKgs)}</strong>
          </div>
        </div>
      </div>

      {/* Extra Metrics Grid */}
      <div className="panel-card" style={{ marginBottom: 20 }}>
        <div className="panel-head">
          <div>
            <div className="panel-title">Business Health & Extra Metrics</div>
            <div className="panel-desc">
              Break-even, unit pricing ratios, acquisition cost, inventory health and quality rates
            </div>
          </div>
          <div className="mono" style={{ fontSize: 11, color: "var(--fg-50)" }}>
            FX: 1 CNY = {overview.effectiveFx.cnyToKgs} сом · 1 USD = {overview.effectiveFx.usdToKgs} сом (
            {overview.effectiveFx.source})
          </div>
        </div>

        <div className="mini-metrics">
          <div className="mini-metric">
            <span>Break-Even · Точка безуб.</span>
            <strong className="val-warn">
              {overview.breakEven.breakEvenUnitsPerMonth !== null
                ? `${overview.breakEven.breakEvenUnitsPerMonth} units / mo`
                : "Unreachable"}
            </strong>
            <small>
              {overview.breakEven.breakEvenRevenueKgsPerMonth !== null
                ? fmtKgs(overview.breakEven.breakEvenRevenueKgsPerMonth) + "/mo"
                : "Negative contribution margin"}
            </small>
          </div>

          <div className="mini-metric">
            <span>Margin vs Markup · Маржа / Наценка</span>
            <strong className="val-ok">
              {fmtPct(overview.avgMarginPct)} / {fmtPct(overview.avgMarkupPct)}
            </strong>
            <small>Avg margin on price vs markup on cost</small>
          </div>

          <div className="mini-metric">
            <span>ROI on CAPEX</span>
            <strong className={overview.roiPct >= 0 ? "val-ok" : "val-bad"}>
              {fmtPct(overview.roiPct)}
            </strong>
            <small>Annualized: {fmtPct(overview.annualizedRoiPct)} / yr</small>
          </div>

          <div className="mini-metric">
            <span>AOV · Средний чек</span>
            <strong>{fmtKgs(overview.aovKgs)}</strong>
            <small>
              {overview.ordersPerMonth} orders/mo · {fmtNum(overview.unitsSoldTotal)} units sold
            </small>
          </div>

          <div className="mini-metric">
            <span>CAC · Привлечение клиента</span>
            <strong>{overview.cacKgs !== null ? fmtKgs(overview.cacKgs) : "—"}</strong>
            <small>
              Ads {fmtKgs(overview.opexByCategory.ads)} / {overview.newCustomersCount} new buyers
            </small>
          </div>

          <div className="mini-metric">
            <span>Inventory Turnover · Оборачиваемость</span>
            <strong>
              {overview.inventoryTurnoverAnnualized !== null
                ? `${overview.inventoryTurnoverAnnualized}× / yr`
                : "—"}
            </strong>
            <small>Stock value {fmtKgs(overview.inventoryValueKgs)}</small>
          </div>

          <div className="mini-metric">
            <span>Dead Stock · Неликвид (60d / 90d)</span>
            <strong className={overview.deadStock90dKgs > 0 ? "val-bad" : overview.deadStock60dKgs > 0 ? "val-warn" : "val-ok"}>
              {fmtKgs(overview.deadStock60dKgs)}
            </strong>
            <small>
              90d critical: {fmtKgs(overview.deadStock90dKgs)} ({overview.deadStock90dUnits} u)
            </small>
          </div>

          <div className="mini-metric">
            <span>Returns & Defect Rate</span>
            <strong className={overview.returnRatePct > 8 || overview.defectRatePct > 5 ? "val-warn" : ""}>
              {fmtPct(overview.returnRatePct)} / {fmtPct(overview.defectRatePct)}
            </strong>
            <small>Order returns / Arrival QC defects</small>
          </div>
        </div>
      </div>

      {/* Charts Row 1: Revenue/Gross/Net + Cumulative Cash Flow vs CAPEX */}
      <div className="fin-grid-2">
        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Revenue, Gross & Net Profit</div>
              <div className="panel-desc">Sales performance & profitability over time</div>
            </div>
            <div className="pill-switch">
              {(["day", "week", "month"] as Granularity[]).map((g) => (
                <button
                  key={g}
                  className={granularity === g ? "active" : ""}
                  onClick={() => setGranularity(g)}
                >
                  {g === "day" ? "Day" : g === "week" ? "Week" : "Month"}
                </button>
              ))}
            </div>
          </div>
          <ProfitTrendChart data={activeSeries} />
        </div>

        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Cumulative Cash Flow vs CAPEX</div>
              <div className="panel-desc">
                Simple (PP) & Discounted (DPP) payback curve against total investment
              </div>
            </div>
          </div>
          <PaybackChart
            data={overview.cumulativeCashFlow}
            totalCapexKgs={overview.totalCapexKgs}
            simplePaybackMonths={overview.simplePaybackMonths}
            discountedPaybackMonths={overview.discountedPaybackMonths}
          />
        </div>
      </div>

      {/* Charts Row 2: OPEX Stacked + Break-Even */}
      <div className="fin-grid-2">
        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">OPEX Breakdown by Category</div>
              <div className="panel-desc">Monthly operating costs stacked by expense line</div>
            </div>
            <span className="mono" style={{ fontSize: 12, color: "var(--fg-75)" }}>
              Total {fmtKgs(overview.opexTotalKgs)}
            </span>
          </div>
          <OpexStackedChart data={overview.opexMonthly} />
        </div>

        <div className="panel-card">
          <div className="panel-head">
            <div>
              <div className="panel-title">Break-Even Analysis · Точка безубыточности</div>
              <div className="panel-desc">
                Monthly revenue vs total cost (fixed OPEX + variable COGS/fees)
              </div>
            </div>
            {overview.breakEven.safetyMarginPct !== null && (
              <span
                className={`pill-tag ${overview.breakEven.safetyMarginPct >= 20 ? "ok" : "warn"}`}
              >
                Safety margin {fmtPct(overview.breakEven.safetyMarginPct)}
              </span>
            )}
          </div>
          <BreakEvenChart breakEven={overview.breakEven} />
        </div>
      </div>

      {/* Full P&L Summary Table */}
      <div className="panel-card">
        <div className="panel-head">
          <div>
            <div className="panel-title">P&L Statement · Отчёт о прибылях и убытках</div>
            <div className="panel-desc">
              Aggregated across {overview.periodMonthsCount} active month(s) with monthly average
            </div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table pnl-table">
            <thead>
              <tr>
                <th>Line Item</th>
                <th>Formula / Source</th>
                <th className="num">Total (KGS)</th>
                <th className="num">Monthly Avg</th>
                <th className="num">% of Revenue</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Gross Paid Orders</td>
                <td style={{ color: "var(--fg-50)" }}>{overview.ordersTotal} total orders</td>
                <td className="num">{fmtKgs(overview.grossOrdersKgs)}</td>
                <td className="num">{fmtKgs(overview.grossOrdersKgs / overview.periodMonthsCount)}</td>
                <td className="num">—</td>
              </tr>
              <tr className="row-sub">
                <td>− Refunds & Returns</td>
                <td style={{ color: "var(--fg-50)" }}>{fmtPct(overview.returnRatePct)} return rate</td>
                <td className="num val-bad">−{fmtKgs(overview.refundsKgs)}</td>
                <td className="num">−{fmtKgs(overview.refundsKgs / overview.periodMonthsCount)}</td>
                <td className="num">—</td>
              </tr>
              <tr className="row-total">
                <td>Revenue (Выручка)</td>
                <td style={{ color: "var(--fg-50)" }}>Σ paid orders − refunds</td>
                <td className="num">{fmtKgs(overview.revenueKgs)}</td>
                <td className="num">{fmtKgs(overview.revenueKgs / overview.periodMonthsCount)}</td>
                <td className="num">100.0%</td>
              </tr>
              <tr className="row-sub">
                <td>− COGS (Себестоимость)</td>
                <td style={{ color: "var(--fg-50)" }}>Landed cost of {overview.unitsSoldTotal} sold units</td>
                <td className="num">−{fmtKgs(overview.cogsKgs)}</td>
                <td className="num">−{fmtKgs(overview.cogsKgs / overview.periodMonthsCount)}</td>
                <td className="num">
                  {overview.revenueKgs > 0 ? fmtPct((overview.cogsKgs / overview.revenueKgs) * 100) : "0%"}
                </td>
              </tr>
              <tr className="row-total">
                <td>Gross Profit (Валовая прибыль)</td>
                <td style={{ color: "var(--fg-50)" }}>Revenue − COGS</td>
                <td className="num val-info">{fmtKgs(overview.grossProfitKgs)}</td>
                <td className="num">{fmtKgs(overview.grossProfitKgs / overview.periodMonthsCount)}</td>
                <td className="num">{fmtPct(overview.grossMarginPct)}</td>
              </tr>
              {OPEX_CATEGORIES.filter((c) => overview.opexByCategory[c.id] > 0).map((c) => (
                <tr key={c.id} className="row-sub">
                  <td>
                    − {c.label} ({c.labelRu})
                  </td>
                  <td style={{ color: "var(--fg-50)" }}>OPEX</td>
                  <td className="num">−{fmtKgs(overview.opexByCategory[c.id])}</td>
                  <td className="num">
                    −{fmtKgs(overview.opexByCategory[c.id] / overview.periodMonthsCount)}
                  </td>
                  <td className="num">
                    {overview.revenueKgs > 0
                      ? fmtPct((overview.opexByCategory[c.id] / overview.revenueKgs) * 100)
                      : "0%"}
                  </td>
                </tr>
              ))}
              <tr className="row-total">
                <td>EBITDA / Operating Profit</td>
                <td style={{ color: "var(--fg-50)" }}>Gross profit − OPEX ({fmtKgs(overview.opexTotalKgs)})</td>
                <td className="num">{fmtKgs(overview.ebitdaKgs)}</td>
                <td className="num">{fmtKgs(overview.ebitdaKgs / overview.periodMonthsCount)}</td>
                <td className="num">{fmtPct(overview.operatingMarginPct)}</td>
              </tr>
              <tr className="row-sub">
                <td>− Taxes ({db.settings.tax.regime})</td>
                <td style={{ color: "var(--fg-50)" }}>Configured KG tax regime</td>
                <td className="num">−{fmtKgs(overview.taxesKgs)}</td>
                <td className="num">−{fmtKgs(overview.taxesKgs / overview.periodMonthsCount)}</td>
                <td className="num">
                  {overview.revenueKgs > 0 ? fmtPct((overview.taxesKgs / overview.revenueKgs) * 100) : "0%"}
                </td>
              </tr>
              {overview.otherExpensesKgs > 0 && (
                <tr className="row-sub">
                  <td>− Other non-operating</td>
                  <td style={{ color: "var(--fg-50)" }}>Interest / other</td>
                  <td className="num">−{fmtKgs(overview.otherExpensesKgs)}</td>
                  <td className="num">
                    −{fmtKgs(overview.otherExpensesKgs / overview.periodMonthsCount)}
                  </td>
                  <td className="num">—</td>
                </tr>
              )}
              <tr className="row-total">
                <td>Net Profit (Чистая прибыль)</td>
                <td style={{ color: "var(--fg-50)" }}>
                  ROS {fmtPct(overview.rosPct)} · ROC {fmtPct(overview.rocPct)}
                </td>
                <td className={`num ${overview.netProfitKgs >= 0 ? "val-ok" : "val-bad"}`}>
                  {fmtKgs(overview.netProfitKgs)}
                </td>
                <td className="num">{fmtKgs(overview.netProfitKgs / overview.periodMonthsCount)}</td>
                <td className="num">{fmtPct(overview.rosPct)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
