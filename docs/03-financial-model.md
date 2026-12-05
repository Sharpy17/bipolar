# Part 3: Financial Model (inside the store)

← Back to [README](../README.md) · Prev: [Sourcing & QC](02-sourcing-qc-workflow.md)

## Goal

A dashboard in the store's admin panel that shows the business's health **immediately**, using real data from orders ([Part 1](01-online-store.md)) and purchase batches ([Part 2](02-sourcing-qc-workflow.md)), plus manual inputs for costs that don't come from the system (rent, salaries, ads…).

It should also have a **scenario / forecast mode**: change assumptions (price, volume, ad spend) and see how the numbers move.

## Key metrics

| Metric | Formula | Notes |
|--------|---------|-------|
| **Revenue (Выручка)** | Σ paid orders − refunds | By day / week / month |
| **COGS (Себестоимость)** | Σ landed cost of items sold | Landed cost comes from purchase batches |
| **Gross profit (Валовая прибыль)** | Revenue − COGS | |
| **OPEX (Операционные расходы)** | Ads, delivery subsidies, packaging, salaries, rent, hosting, payment fees, taxes | Monthly, by category |
| **EBITDA / Operating profit** | Gross profit − OPEX | |
| **Net profit (Чистая прибыль)** | Operating profit − taxes − other | |
| **CAPEX (Капитальные затраты)** | Website build, photo equipment, shelving/racks, initial stock, branding | One-off investments |
| **Payback period (Срок окупаемости)** | Months until cumulative net cash flow ≥ total CAPEX | Simple and discounted (DPP) versions |
| **Рентабельность продаж (ROS)** | Net profit / Revenue × 100% | Type 1: how much of every som of sales is profit |
| **Рентабельность затрат (ROC)** | Net profit / (COGS + OPEX) × 100% | Type 2: how much profit every som spent brings back |

> "Оба типа рентабельностей": interpreted here as **ROS (рентабельность продаж)** and **рентабельность затрат**. Confirm in [open questions](open-questions.md#finance); other options are gross vs. net margin, or ROI / ROA.

### Extra metrics worth having

- **Markup (наценка) vs. margin (маржа)**, per item and average
- **ROI** on total investment
- **Break-even point (точка безубыточности)**: units/month and KGS/month
- **Average order value (средний чек)**, orders per month
- **Inventory turnover** and **dead stock** (items not sold in 60/90 days)
- **Sell-through rate** per batch: % of a batch sold
- **CAC** (customer acquisition cost) = ad spend / new customers
- **Return & defect rate**
- **Cash on hand / cash flow**: money tied up in stock vs. free cash

## Charts

- Revenue, gross profit and net profit over time (line / area)
- OPEX breakdown by category (stacked bar)
- **Cumulative cash flow vs. CAPEX** with the payback point marked
- Margin per category / per product (bar, sorted)
- Best and worst sellers (ranked bar)
- Sell-through per purchase batch
- Break-even chart (revenue line vs. total cost line)
- Scenario comparison: pessimistic / base / optimistic

## Inputs

**Automatic:** orders, refunds, items sold, landed cost per item, purchase batch costs.

**Manual (entered in the admin panel):**
- CAPEX items (name, amount, date)
- Monthly OPEX (rent, salaries, ads, subscriptions…)
- Tax regime and rate (see [open questions](open-questions.md#finance))
- Exchange rates CNY → KGS, USD → KGS (or fetched automatically)
- Forecast assumptions for scenario mode

## Done when

- [ ] Dashboard loads with real data from orders and batches
- [ ] All metrics in the table above are shown and correct
- [ ] Payback period and both profitability ratios are visible at a glance
- [ ] Scenario mode lets you change assumptions and see the effect
