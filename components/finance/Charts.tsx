"use client";

import { useState } from "react";
import {
  BatchMetrics,
  BreakEvenPoint,
  CumulativeCashPoint,
  OPEX_CATEGORIES,
  OpexCategory,
  OpexMonthBreakdown,
  ScenarioSummary,
  TimeSeriesPoint,
} from "@/lib/finance/types";
import { fmtCompactKgs, fmtKgs, fmtMonths, fmtPct } from "./format";

const GRID_COLOR = "rgba(240,239,233,0.08)";
const AXIS_TEXT = "rgba(240,239,233,0.48)";

function niceScale(minVal: number, maxVal: number, ticks = 4) {
  const lo = Math.min(0, minVal);
  const hi = Math.max(0, maxVal);
  const span = hi - lo || 1000;
  const rawStep = span / ticks;
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
  const niceMin = Math.floor(lo / step) * step;
  const niceMax = Math.ceil(hi / step) * step;
  const values: number[] = [];
  for (let v = niceMin; v <= niceMax + step * 0.001; v += step) {
    values.push(Math.round(v));
  }
  return { min: niceMin, max: niceMax, ticks: values };
}

/* ── 1. Revenue, Gross Profit & Net Profit Over Time (Line / Area) ── */
export function ProfitTrendChart({ data }: { data: TimeSeriesPoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) {
    return <div className="empty-state">No sales data yet for this period.</div>;
  }

  const W = 680;
  const H = 260;
  const pad = { top: 18, right: 18, bottom: 32, left: 58 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const allVals = data.flatMap((d) => [d.revenueKgs, d.grossProfitKgs, d.netProfitKgs]);
  const scale = niceScale(Math.min(...allVals), Math.max(...allVals), 4);
  const span = scale.max - scale.min || 1;

  const xAt = (i: number) =>
    data.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (data.length - 1)) * plotW;
  const yAt = (v: number) => pad.top + ((scale.max - v) / span) * plotH;

  const makePath = (getter: (d: TimeSeriesPoint) => number) =>
    data.map((d, i) => `${i === 0 ? "M" : "L"} ${xAt(i).toFixed(1)} ${yAt(getter(d)).toFixed(1)}`).join(" ");

  const revPath = makePath((d) => d.revenueKgs);
  const grossPath = makePath((d) => d.grossProfitKgs);
  const netPath = makePath((d) => d.netProfitKgs);

  const zeroY = yAt(0);
  const revArea = `${revPath} L ${xAt(data.length - 1).toFixed(1)} ${zeroY.toFixed(1)} L ${xAt(0).toFixed(1)} ${zeroY.toFixed(1)} Z`;

  const active = hoverIdx !== null ? data[hoverIdx] : data[data.length - 1];
  const labelStride = Math.max(1, Math.ceil(data.length / 8));

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
        <defs>
          <linearGradient id="finRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f0efe9" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#f0efe9" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {scale.ticks.map((t) => {
          const y = yAt(t);
          return (
            <g key={t}>
              <line
                x1={pad.left}
                x2={W - pad.right}
                y1={y}
                y2={y}
                stroke={t === 0 ? "rgba(240,239,233,0.22)" : GRID_COLOR}
                strokeDasharray={t === 0 ? undefined : "3 3"}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill={AXIS_TEXT}
                fontFamily="var(--mono)"
              >
                {fmtCompactKgs(t)}
              </text>
            </g>
          );
        })}

        <path d={revArea} fill="url(#finRevGrad)" />
        <path d={revPath} fill="none" stroke="#f0efe9" strokeWidth="2" />
        <path d={grossPath} fill="none" stroke="#93c5fd" strokeWidth="1.8" />
        <path d={netPath} fill="none" stroke="#6ee7b7" strokeWidth="2.2" />

        {data.map((d, i) => {
          const x = xAt(i);
          const isHover = hoverIdx === i;
          return (
            <g key={d.key}>
              {isHover && (
                <line
                  x1={x}
                  x2={x}
                  y1={pad.top}
                  y2={H - pad.bottom}
                  stroke="rgba(240,239,233,0.25)"
                  strokeDasharray="2 2"
                />
              )}
              {(data.length <= 18 || isHover) && (
                <>
                  <circle cx={x} cy={yAt(d.revenueKgs)} r={isHover ? 4 : 2.5} fill="#f0efe9" />
                  <circle cx={x} cy={yAt(d.grossProfitKgs)} r={isHover ? 4 : 2.5} fill="#93c5fd" />
                  <circle
                    cx={x}
                    cy={yAt(d.netProfitKgs)}
                    r={isHover ? 4.5 : 3}
                    fill={d.netProfitKgs >= 0 ? "#6ee7b7" : "#fca5a5"}
                  />
                </>
              )}
              {(i % labelStride === 0 || i === data.length - 1) && (
                <text
                  x={x}
                  y={H - 10}
                  textAnchor="middle"
                  fontSize="10"
                  fill={AXIS_TEXT}
                  fontFamily="var(--mono)"
                >
                  {d.label}
                </text>
              )}
              <rect
                x={x - Math.max(8, plotW / data.length / 2)}
                y={pad.top}
                width={Math.max(16, plotW / data.length)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#f0efe9" }} /> Revenue (Выручка)
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#93c5fd" }} /> Gross Profit (Валовая)
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#6ee7b7" }} /> Net Profit (Чистая)
        </span>
      </div>

      {active && (
        <div className="chart-tooltip">
          <span className="chart-tooltip-label mono">{active.label}</span>
          <span className="chart-tooltip-item">
            Rev: <strong className="mono">{fmtKgs(active.revenueKgs)}</strong>
          </span>
          <span className="chart-tooltip-item">
            Gross: <strong className="mono val-info">{fmtKgs(active.grossProfitKgs)}</strong>
          </span>
          <span className="chart-tooltip-item">
            Net:{" "}
            <strong className={`mono ${active.netProfitKgs >= 0 ? "val-ok" : "val-bad"}`}>
              {fmtKgs(active.netProfitKgs)}
            </strong>
          </span>
          <span className="chart-tooltip-item">
            Orders: <strong className="mono">{active.ordersCount}</strong>
          </span>
        </div>
      )}
    </div>
  );
}

/* ── 2. OPEX Breakdown by Category (Stacked Bar) ── */
export function OpexStackedChart({ data }: { data: OpexMonthBreakdown[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) {
    return <div className="empty-state">No OPEX entries yet.</div>;
  }

  const W = 680;
  const H = 250;
  const pad = { top: 18, right: 18, bottom: 32, left: 58 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxTotal = Math.max(...data.map((d) => d.totalKgs), 1000);
  const scale = niceScale(0, maxTotal, 4);
  const span = scale.max - scale.min || 1;
  const yAt = (v: number) => pad.top + ((scale.max - v) / span) * plotH;

  const slotW = plotW / data.length;
  const barW = Math.min(48, Math.max(14, slotW * 0.56));
  const active = hoverIdx !== null ? data[hoverIdx] : data[data.length - 1];

  const usedCategories = OPEX_CATEGORIES.filter((c) =>
    data.some((d) => (d.byCategory[c.id] || 0) > 0)
  );

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
        {scale.ticks.map((t) => {
          const y = yAt(t);
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke={GRID_COLOR} strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
                {fmtCompactKgs(t)}
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const cx = pad.left + slotW * (i + 0.5);
          let acc = 0;
          const isHover = hoverIdx === i;
          return (
            <g
              key={d.month}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{ cursor: "pointer" }}
            >
              {usedCategories.map((cat) => {
                const val = d.byCategory[cat.id] || 0;
                if (val <= 0) return null;
                const yTop = yAt(acc + val);
                const yBot = yAt(acc);
                acc += val;
                return (
                  <rect
                    key={cat.id}
                    x={cx - barW / 2}
                    y={yTop}
                    width={barW}
                    height={Math.max(1, yBot - yTop)}
                    fill={cat.color}
                    opacity={isHover ? 1 : 0.82}
                  />
                );
              })}
              <text
                x={cx}
                y={H - 10}
                textAnchor="middle"
                fontSize="10"
                fill={isHover ? "#f0efe9" : AXIS_TEXT}
                fontFamily="var(--mono)"
              >
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        {usedCategories.map((c) => (
          <span key={c.id} className="legend-item">
            <span className="legend-swatch" style={{ background: c.color }} />
            {c.label}
          </span>
        ))}
      </div>

      {active && (
        <div className="chart-tooltip">
          <span className="chart-tooltip-label mono">
            {active.label} — {fmtKgs(active.totalKgs)}
          </span>
          {(Object.entries(active.byCategory) as [OpexCategory, number][])
            .filter(([, v]) => v > 0)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([k, v]) => {
              const meta = OPEX_CATEGORIES.find((c) => c.id === k);
              return (
                <span key={k} className="chart-tooltip-item">
                  <span className="legend-swatch" style={{ background: meta?.color }} />
                  {meta?.label}: <strong className="mono">{fmtKgs(v)}</strong>
                </span>
              );
            })}
        </div>
      )}
    </div>
  );
}

/* ── 3. Cumulative Cash Flow vs CAPEX (with Payback Point marked) ── */
export function PaybackChart({
  data,
  totalCapexKgs,
  simplePaybackMonths,
  discountedPaybackMonths,
}: {
  data: CumulativeCashPoint[];
  totalCapexKgs: number;
  simplePaybackMonths: number | null;
  discountedPaybackMonths: number | null;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data.length) {
    return <div className="empty-state">Add CAPEX and monthly orders/OPEX to calculate payback.</div>;
  }

  const W = 680;
  const H = 260;
  const pad = { top: 22, right: 24, bottom: 32, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const vals = [
    0,
    totalCapexKgs,
    ...data.flatMap((d) => [d.cumulativeCashFlowKgs, d.cumulativeDiscountedCashFlowKgs]),
  ];
  const scale = niceScale(Math.min(...vals), Math.max(...vals), 4);
  const span = scale.max - scale.min || 1;

  // Include month 0 at origin (0, 0)
  const totalPts = data.length;
  const xForMonth = (m: number) => pad.left + (m / Math.max(1, totalPts)) * plotW;
  const yAt = (v: number) => pad.top + ((scale.max - v) / span) * plotH;

  const cfPath = [
    `M ${xForMonth(0).toFixed(1)} ${yAt(0).toFixed(1)}`,
    ...data.map((d) => `L ${xForMonth(d.monthIndex).toFixed(1)} ${yAt(d.cumulativeCashFlowKgs).toFixed(1)}`),
  ].join(" ");

  const dcfPath = [
    `M ${xForMonth(0).toFixed(1)} ${yAt(0).toFixed(1)}`,
    ...data.map(
      (d) => `L ${xForMonth(d.monthIndex).toFixed(1)} ${yAt(d.cumulativeDiscountedCashFlowKgs).toFixed(1)}`
    ),
  ].join(" ");

  const capexY = yAt(totalCapexKgs);
  const active = hoverIdx !== null ? data[hoverIdx] : data[data.length - 1];
  const stride = Math.max(1, Math.ceil(data.length / 8));

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
        {scale.ticks.map((t) => {
          const y = yAt(t);
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke={GRID_COLOR} strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
                {fmtCompactKgs(t)}
              </text>
            </g>
          );
        })}

        {/* CAPEX threshold line */}
        {totalCapexKgs > 0 && (
          <g>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={capexY}
              y2={capexY}
              stroke="#fcd34d"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
            <text
              x={W - pad.right}
              y={capexY - 6}
              textAnchor="end"
              fontSize="10"
              fill="#fcd34d"
              fontFamily="var(--mono)"
            >
              CAPEX {fmtCompactKgs(totalCapexKgs)}
            </text>
          </g>
        )}

        <path d={dcfPath} fill="none" stroke="#93c5fd" strokeWidth="1.8" strokeDasharray="4 3" />
        <path d={cfPath} fill="none" stroke="#6ee7b7" strokeWidth="2.4" />

        {/* Payback markers */}
        {simplePaybackMonths !== null && simplePaybackMonths <= totalPts && totalCapexKgs > 0 && (
          <g>
            <line
              x1={xForMonth(simplePaybackMonths)}
              x2={xForMonth(simplePaybackMonths)}
              y1={capexY}
              y2={H - pad.bottom}
              stroke="rgba(110,231,183,0.45)"
              strokeDasharray="2 2"
            />
            <circle cx={xForMonth(simplePaybackMonths)} cy={capexY} r="5.5" fill="#6ee7b7" stroke="#080808" strokeWidth="2" />
            <text
              x={xForMonth(simplePaybackMonths)}
              y={capexY - 10}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#6ee7b7"
              fontFamily="var(--mono)"
            >
              PP {simplePaybackMonths}m
            </text>
          </g>
        )}

        {discountedPaybackMonths !== null &&
          discountedPaybackMonths <= totalPts &&
          totalCapexKgs > 0 && (
            <g>
              <circle
                cx={xForMonth(discountedPaybackMonths)}
                cy={capexY}
                r="4.5"
                fill="#93c5fd"
                stroke="#080808"
                strokeWidth="2"
              />
              <text
                x={xForMonth(discountedPaybackMonths)}
                y={capexY + 15}
                textAnchor="middle"
                fontSize="10"
                fill="#93c5fd"
                fontFamily="var(--mono)"
              >
                DPP {discountedPaybackMonths}m
              </text>
            </g>
          )}

        {data.map((d, i) => {
          const x = xForMonth(d.monthIndex);
          return (
            <g key={d.monthIndex}>
              <circle
                cx={x}
                cy={yAt(d.cumulativeCashFlowKgs)}
                r={hoverIdx === i ? 4 : 2.5}
                fill={d.isProjected ? "transparent" : "#6ee7b7"}
                stroke="#6ee7b7"
                strokeWidth="1.5"
              />
              {(i % stride === 0 || i === data.length - 1) && (
                <text x={x} y={H - 10} textAnchor="middle" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
                  {d.label}
                </text>
              )}
              <rect
                x={x - Math.max(8, plotW / data.length / 2)}
                y={pad.top}
                width={Math.max(16, plotW / data.length)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#6ee7b7" }} /> Cumulative Net Cash Flow
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#93c5fd" }} /> Discounted Cash Flow (DPP)
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#fcd34d" }} /> Total CAPEX ({fmtKgs(totalCapexKgs)})
        </span>
        <span className="legend-item" style={{ color: "var(--fg-50)" }}>
          * projected run-rate months
        </span>
      </div>

      {active && (
        <div className="chart-tooltip">
          <span className="chart-tooltip-label mono">
            M{active.monthIndex} ({active.label})
          </span>
          <span className="chart-tooltip-item">
            Cum. CF: <strong className="mono val-ok">{fmtKgs(active.cumulativeCashFlowKgs)}</strong>
          </span>
          <span className="chart-tooltip-item">
            Cum. DCF: <strong className="mono val-info">{fmtKgs(active.cumulativeDiscountedCashFlowKgs)}</strong>
          </span>
          <span className="chart-tooltip-item">
            vs CAPEX:{" "}
            <strong className={`mono ${active.netCumulativePositionKgs >= 0 ? "val-ok" : "val-warn"}`}>
              {active.netCumulativePositionKgs >= 0 ? "+" : ""}
              {fmtKgs(active.netCumulativePositionKgs)}
            </strong>
          </span>
        </div>
      )}
    </div>
  );
}

/* ── 4. Break-Even Chart (Revenue vs Total Cost) ── */
export function BreakEvenChart({ breakEven }: { breakEven: BreakEvenPoint }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const { curve } = breakEven;

  if (!curve.length) {
    return <div className="empty-state">Not enough data to compute break-even curve.</div>;
  }

  const W = 680;
  const H = 250;
  const pad = { top: 20, right: 24, bottom: 32, left: 60 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const maxUnits = Math.max(...curve.map((p) => p.units), 1);
  const maxMoney = Math.max(...curve.flatMap((p) => [p.revenueKgs, p.totalCostKgs]), 1000);
  const scale = niceScale(0, maxMoney, 4);
  const span = scale.max - scale.min || 1;

  const xAt = (u: number) => pad.left + (u / maxUnits) * plotW;
  const yAt = (v: number) => pad.top + ((scale.max - v) / span) * plotH;

  const revPath = curve.map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(p.units).toFixed(1)} ${yAt(p.revenueKgs).toFixed(1)}`).join(" ");
  const costPath = curve.map((p, i) => `${i === 0 ? "M" : "L"} ${xAt(p.units).toFixed(1)} ${yAt(p.totalCostKgs).toFixed(1)}`).join(" ");

  const beU = breakEven.breakEvenUnitsPerMonth;
  const beR = breakEven.breakEvenRevenueKgsPerMonth;
  const active = hoverIdx !== null ? curve[hoverIdx] : null;

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
        {scale.ticks.map((t) => {
          const y = yAt(t);
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke={GRID_COLOR} strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
                {fmtCompactKgs(t)}
              </text>
            </g>
          );
        })}

        {/* Fixed cost baseline */}
        <line
          x1={pad.left}
          x2={W - pad.right}
          y1={yAt(breakEven.monthlyFixedOpexKgs)}
          y2={yAt(breakEven.monthlyFixedOpexKgs)}
          stroke="rgba(240,239,233,0.22)"
          strokeDasharray="4 4"
        />

        <path d={costPath} fill="none" stroke="#fca5a5" strokeWidth="2" />
        <path d={revPath} fill="none" stroke="#6ee7b7" strokeWidth="2.2" />

        {/* Current monthly volume marker */}
        {breakEven.currentMonthlyUnits > 0 && breakEven.currentMonthlyUnits <= maxUnits && (
          <g>
            <line
              x1={xAt(breakEven.currentMonthlyUnits)}
              x2={xAt(breakEven.currentMonthlyUnits)}
              y1={pad.top}
              y2={H - pad.bottom}
              stroke="rgba(147,197,253,0.45)"
              strokeDasharray="3 3"
            />
            <text
              x={xAt(breakEven.currentMonthlyUnits)}
              y={pad.top + 10}
              textAnchor="middle"
              fontSize="10"
              fill="#93c5fd"
              fontFamily="var(--mono)"
            >
              Now ({breakEven.currentMonthlyUnits} u/mo)
            </text>
          </g>
        )}

        {/* Break-even intersection point */}
        {beU !== null && beR !== null && beU <= maxUnits && (
          <g>
            <line
              x1={xAt(beU)}
              x2={xAt(beU)}
              y1={yAt(beR)}
              y2={H - pad.bottom}
              stroke="rgba(252,211,77,0.5)"
              strokeDasharray="2 2"
            />
            <circle cx={xAt(beU)} cy={yAt(beR)} r="5.5" fill="#fcd34d" stroke="#080808" strokeWidth="2" />
            <text
              x={xAt(beU)}
              y={yAt(beR) - 10}
              textAnchor="middle"
              fontSize="10"
              fontWeight="600"
              fill="#fcd34d"
              fontFamily="var(--mono)"
            >
              BEP: {beU} u ({fmtCompactKgs(beR)})
            </text>
          </g>
        )}

        {curve.map((p, i) => (
          <g key={p.units}>
            <text x={xAt(p.units)} y={H - 10} textAnchor="middle" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
              {p.units}u
            </text>
            <rect
              x={xAt(p.units) - plotW / curve.length / 2}
              y={pad.top}
              width={plotW / curve.length}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}
      </svg>

      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#6ee7b7" }} /> Revenue Line
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#fca5a5" }} /> Total Cost (Fixed + Variable)
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "#fcd34d" }} /> Break-Even Point
        </span>
      </div>

      <div className="chart-tooltip">
        {active ? (
          <>
            <span className="chart-tooltip-label mono">At {active.units} units/mo</span>
            <span className="chart-tooltip-item">
              Rev: <strong className="mono val-ok">{fmtKgs(active.revenueKgs)}</strong>
            </span>
            <span className="chart-tooltip-item">
              Cost: <strong className="mono val-bad">{fmtKgs(active.totalCostKgs)}</strong>
            </span>
            <span className="chart-tooltip-item">
              Profit:{" "}
              <strong
                className={`mono ${active.revenueKgs - active.totalCostKgs >= 0 ? "val-ok" : "val-bad"}`}
              >
                {fmtKgs(active.revenueKgs - active.totalCostKgs)}
              </strong>
            </span>
          </>
        ) : (
          <>
            <span className="chart-tooltip-label">Break-Even Summary</span>
            <span className="chart-tooltip-item">
              Fixed OPEX/mo: <strong className="mono">{fmtKgs(breakEven.monthlyFixedOpexKgs)}</strong>
            </span>
            <span className="chart-tooltip-item">
              Contrib. margin/unit:{" "}
              <strong className="mono val-ok">{fmtKgs(breakEven.contributionMarginPerUnitKgs)}</strong> (
              {fmtPct(breakEven.contributionMarginRatioPct)})
            </span>
          </>
        )}
      </div>
    </div>
  );
}

/* ── 5. Margin per Category / Product (Horizontal Sorted Bar) ── */
export function MarginBarChart({
  rows,
  minMarginPct,
}: {
  rows: { label: string; marginPct: number; markupPct: number; sub?: string }[];
  minMarginPct: number;
}) {
  if (!rows.length) {
    return <div className="empty-state">No products or categories to compare yet.</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
      {rows.map((r) => {
        const clamped = Math.max(0, Math.min(100, r.marginPct));
        const ok = r.marginPct >= minMarginPct;
        return (
          <div key={r.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12 }}>
              <span
                style={{
                  color: "var(--fg)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
                title={r.label}
              >
                {r.label}
                {r.sub ? <span style={{ color: "var(--fg-50)", marginLeft: 8 }}>{r.sub}</span> : null}
              </span>
              <span className="mono" style={{ whiteSpace: "nowrap", fontSize: 12 }}>
                <strong className={ok ? "val-ok" : "val-warn"}>{fmtPct(r.marginPct)}</strong>
                <span style={{ color: "var(--fg-50)", marginLeft: 8 }}>
                  markup {fmtPct(r.markupPct)}
                </span>
              </span>
            </div>
            <div className="bar-track" style={{ position: "relative", height: 8 }}>
              <div
                className={`bar-fill ${ok ? "" : "warn"}`}
                style={{ width: `${clamped}%` }}
              />
              <div
                title={`Min target ${minMarginPct}%`}
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: `${Math.min(100, minMarginPct)}%`,
                  width: 1,
                  background: "rgba(240,239,233,0.45)",
                }}
              />
            </div>
          </div>
        );
      })}
      <div style={{ fontSize: 11, color: "var(--fg-50)" }}>
        Vertical line marks minimum margin target ({minMarginPct}% from Sourcing settings).
      </div>
    </div>
  );
}

/* ── 6. Best and Worst Sellers (Ranked Bar) ── */
export function RankedSellersChart({
  rows,
}: {
  rows: { label: string; revenueKgs: number; grossProfitKgs: number; unitsSold: number }[];
}) {
  if (!rows.length) {
    return <div className="empty-state">Log paid orders to rank best and worst sellers.</div>;
  }

  const maxRev = Math.max(...rows.map((r) => r.revenueKgs), 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
      {rows.map((r, idx) => {
        const revW = (r.revenueKgs / maxRev) * 100;
        const gpW = Math.max(0, (r.grossProfitKgs / maxRev) * 100);
        const isWorst = rows.length >= 3 && idx === rows.length - 1;
        return (
          <div key={r.label} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}>
              <span
                style={{
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  color: isWorst ? "var(--warn)" : "var(--fg)",
                }}
              >
                <span className="mono" style={{ color: "var(--fg-50)", marginRight: 6 }}>
                  #{idx + 1}
                </span>
                {r.label}
              </span>
              <span className="mono" style={{ whiteSpace: "nowrap", fontSize: 12 }}>
                {fmtKgs(r.revenueKgs)}{" "}
                <span style={{ color: "var(--fg-50)" }}>({r.unitsSold}u)</span>
              </span>
            </div>
            <div
              style={{
                position: "relative",
                height: 10,
                background: "var(--bg)",
                border: "1px solid var(--line)",
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  width: `${revW}%`,
                  background: "rgba(240,239,233,0.22)",
                }}
              />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  width: `${gpW}%`,
                  background: isWorst ? "#fcd34d" : "#6ee7b7",
                }}
              />
            </div>
          </div>
        );
      })}
      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "rgba(240,239,233,0.3)" }} /> Revenue
        </span>
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "#6ee7b7" }} /> Gross Profit
        </span>
      </div>
    </div>
  );
}

/* ── 7. Sell-Through per Purchase Batch ── */
export function BatchSellThroughChart({ batches }: { batches: BatchMetrics[] }) {
  if (!batches.length) {
    return <div className="empty-state">No purchase batches recorded yet.</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {batches.map((b) => {
        const tone =
          b.deadStockStatus === "dead_90d"
            ? "bad"
            : b.deadStockStatus === "slow_60d"
              ? "warn"
              : "";
        return (
          <div key={b.id} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12 }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                <span className="mono" style={{ color: "var(--fg-50)", marginRight: 6 }}>
                  {b.code}
                </span>
                {b.name}
              </span>
              <span className="mono" style={{ whiteSpace: "nowrap" }}>
                <strong className={tone === "bad" ? "val-bad" : tone === "warn" ? "val-warn" : "val-ok"}>
                  {fmtPct(b.sellThroughPct)}
                </strong>{" "}
                <span style={{ color: "var(--fg-50)" }}>
                  ({b.soldQty}/{b.sellableQty} · stock {fmtCompactKgs(b.stockValueKgs)})
                </span>
              </span>
            </div>
            <div className="bar-track" style={{ height: 8 }}>
              <div className={`bar-fill ${tone}`} style={{ width: `${Math.min(100, b.sellThroughPct)}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── 8. Scenario Comparison (Pessimistic / Base / Optimistic + Custom) ── */
export function ScenarioComparisonChart({
  pessimistic,
  base,
  optimistic,
  custom,
  capexKgs,
}: {
  pessimistic: ScenarioSummary;
  base: ScenarioSummary;
  optimistic: ScenarioSummary;
  custom?: ScenarioSummary;
  capexKgs: number;
}) {
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);

  const horizon = Math.max(
    pessimistic.months.length,
    base.months.length,
    optimistic.months.length,
    custom?.months.length ?? 0
  );

  const W = 680;
  const H = 270;
  const pad = { top: 20, right: 22, bottom: 32, left: 62 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const seriesList = [pessimistic, base, optimistic, ...(custom ? [custom] : [])];
  const allVals = [
    0,
    capexKgs,
    ...seriesList.flatMap((s) => s.months.map((m) => m.cumulativeCashFlowKgs)),
  ];
  const scale = niceScale(Math.min(...allVals), Math.max(...allVals), 4);
  const span = scale.max - scale.min || 1;

  const xAt = (m: number) => pad.left + (m / Math.max(1, horizon)) * plotW;
  const yAt = (v: number) => pad.top + ((scale.max - v) / span) * plotH;

  const buildPath = (s: ScenarioSummary) =>
    [
      `M ${xAt(0).toFixed(1)} ${yAt(0).toFixed(1)}`,
      ...s.months.map((m) => `L ${xAt(m.month).toFixed(1)} ${yAt(m.cumulativeCashFlowKgs).toFixed(1)}`),
    ].join(" ");

  const activeM = hoverMonth ?? horizon;
  const getAt = (s: ScenarioSummary, m: number) =>
    s.months.find((x) => x.month === m) ?? s.months[s.months.length - 1];

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
        {scale.ticks.map((t) => {
          const y = yAt(t);
          return (
            <g key={t}>
              <line x1={pad.left} x2={W - pad.right} y1={y} y2={y} stroke={GRID_COLOR} strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
                {fmtCompactKgs(t)}
              </text>
            </g>
          );
        })}

        {capexKgs > 0 && (
          <g>
            <line
              x1={pad.left}
              x2={W - pad.right}
              y1={yAt(capexKgs)}
              y2={yAt(capexKgs)}
              stroke="#fcd34d"
              strokeWidth="1.4"
              strokeDasharray="6 4"
            />
            <text
              x={W - pad.right}
              y={yAt(capexKgs) - 6}
              textAnchor="end"
              fontSize="10"
              fill="#fcd34d"
              fontFamily="var(--mono)"
            >
              CAPEX {fmtCompactKgs(capexKgs)}
            </text>
          </g>
        )}

        <path d={buildPath(pessimistic)} fill="none" stroke="#fca5a5" strokeWidth="1.8" />
        <path d={buildPath(base)} fill="none" stroke="#93c5fd" strokeWidth="2.2" />
        <path d={buildPath(optimistic)} fill="none" stroke="#6ee7b7" strokeWidth="2" />
        {custom && (
          <path d={buildPath(custom)} fill="none" stroke="#f0efe9" strokeWidth="2.4" strokeDasharray="5 3" />
        )}

        {Array.from({ length: horizon }, (_, idx) => {
          const m = idx + 1;
          const x = xAt(m);
          const showLabel = horizon <= 12 || m % 2 === 0 || m === horizon;
          return (
            <g key={m}>
              {hoverMonth === m && (
                <line
                  x1={x}
                  x2={x}
                  y1={pad.top}
                  y2={H - pad.bottom}
                  stroke="rgba(240,239,233,0.22)"
                  strokeDasharray="2 2"
                />
              )}
              {showLabel && (
                <text x={x} y={H - 10} textAnchor="middle" fontSize="10" fill={AXIS_TEXT} fontFamily="var(--mono)">
                  M{m}
                </text>
              )}
              <rect
                x={x - plotW / horizon / 2}
                y={pad.top}
                width={plotW / horizon}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverMonth(m)}
                onMouseLeave={() => setHoverMonth(null)}
              />
            </g>
          );
        })}
      </svg>

      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#fca5a5" }} /> Pessimistic (PP{" "}
          {fmtMonths(pessimistic.simplePaybackMonths)})
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#93c5fd" }} /> Base (PP{" "}
          {fmtMonths(base.simplePaybackMonths)})
        </span>
        <span className="legend-item">
          <span className="legend-line" style={{ background: "#6ee7b7" }} /> Optimistic (PP{" "}
          {fmtMonths(optimistic.simplePaybackMonths)})
        </span>
        {custom && (
          <span className="legend-item">
            <span className="legend-line" style={{ background: "#f0efe9" }} /> Live Sandbox (PP{" "}
            {fmtMonths(custom.simplePaybackMonths)})
          </span>
        )}
      </div>

      <div className="chart-tooltip">
        <span className="chart-tooltip-label mono">Month {activeM} Cum. Cash Flow</span>
        <span className="chart-tooltip-item">
          Pess: <strong className="mono val-bad">{fmtKgs(getAt(pessimistic, activeM)?.cumulativeCashFlowKgs ?? 0)}</strong>
        </span>
        <span className="chart-tooltip-item">
          Base: <strong className="mono val-info">{fmtKgs(getAt(base, activeM)?.cumulativeCashFlowKgs ?? 0)}</strong>
        </span>
        <span className="chart-tooltip-item">
          Opt: <strong className="mono val-ok">{fmtKgs(getAt(optimistic, activeM)?.cumulativeCashFlowKgs ?? 0)}</strong>
        </span>
        {custom && (
          <span className="chart-tooltip-item">
            Sandbox: <strong className="mono">{fmtKgs(getAt(custom, activeM)?.cumulativeCashFlowKgs ?? 0)}</strong>
          </span>
        )}
      </div>
    </div>
  );
}
