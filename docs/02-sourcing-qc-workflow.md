# Part 2: Sourcing & Quality-Check Workflow

← Back to [README](../README.md) · Prev: [Online store](01-online-store.md) · Next: [Financial model](03-financial-model.md)

## Goal

A repeatable process, backed by simple tooling in the admin panel, to:

1. **find** good-value darkwear / oversize items from Chinese suppliers,
2. **evaluate** them (price, quality, trend fit, margin) before buying,
3. **quality-check** them at the supplier and again on arrival in KG,
4. **learn** which suppliers are reliable over time.

## Where the tooling lives

In the store's admin panel at `/admin/sourcing` (it was a separate `koloko-sourcing` app until
2026-12-05). The Telegram bot is `npm run bot`, the browser extension is in `extension/`. See the
[README](../README.md#admin-panel).

## Where to source

| Source | Use for | Notes |
|--------|---------|-------|
| [1688.com](https://www.1688.com) | Wholesale / bulk, factory prices | Main source. Chinese-language; needs an agent or translator for payment |
| [Taobao](https://www.taobao.com) | Trend research, small test batches | Higher prices than 1688, but many stylish small brands |
| [Pinduoduo](https://www.pinduoduo.com) | Cheap basics | Quality varies a lot |
| Xiaohongshu (RED) / Douyin | Trend research | What's popular with young Chinese buyers right now |
| Buying agents / cargo companies | Payment, consolidation, inspection, shipping to KG | Many work on the China → Kyrgyzstan route (Urumqi / Kashgar → Osh / Bishkek) |

> ⚠️ **Avoid counterfeits.** No fake brand logos or replicas: customs seizures and legal risk. Stick to unbranded or original small-label designs.

## The pipeline (each item moves through these stages)

```
 Idea / trend → Shortlist → Sample ordered → Sample QC → Bulk order → Pre-ship QC → In transit → Arrival QC → Listed in store
```

### 1. Find & shortlist

For each candidate item, record:
- supplier link, supplier rating, years on platform, number of sales
- unit price at different MOQs (minimum order quantities)
- available sizes and **real measurements in cm**
- material composition (cotton %, GSM / fabric weight for hoodies and tees)
- photos: supplier photos **and** buyer review photos (real photos matter more)

### 2. Deal score (automatic in the admin panel)

Quick score for each shortlisted item:
- **Estimated landed cost** = unit price + share of shipping/cargo + agent fee + customs/duties + packaging
- **Target retail price** in KGS (based on local competitors)
- **Expected margin %** = (retail − landed cost) / retail
- **Trend fit** (1–5, your judgement)
- **Supplier trust** (1–5, from history; see step 6)

Only items above a minimum margin threshold (e.g. 50%+; to set in [open questions](open-questions.md#finance)) move to "sample".

### 3. Sample QC checklist

Order 1–2 samples before any bulk order. Check:
- [ ] Measurements match the size chart (±2 cm)
- [ ] Fabric weight and feel match the description
- [ ] Stitching: straight, no loose threads, reinforced stress points
- [ ] Print / embroidery quality, no peeling or cracking
- [ ] Zippers, buttons, drawstrings work and feel solid
- [ ] Colour matches photos (check in daylight)
- [ ] Smell (chemical smell = cheap dyes)
- [ ] Wash test: shrinkage and colour bleeding after one wash
- [ ] Photos taken for the product page

### 4. Pre-shipment QC (bulk)

Ask the agent or supplier for photos/video of a random sample from the batch (e.g. 10% of units), checking the same points as above plus correct size/colour counts.

### 5. Arrival QC (in KG)

- Count units per size/colour vs. the order
- Inspect every unit quickly; mark defects
- Defective units → claim with supplier/agent, or sell at a discount
- Record the **defect rate** per batch

### 6. Supplier scorecard

Built automatically from history: defect rate, delivery time, accuracy vs. description, communication. Used as "supplier trust" in the deal score.

## What gets built in the admin panel

- Sourcing board (kanban by pipeline stage)
- Item cards with the fields above and a landed-cost / margin calculator
- QC checklists with photo upload
- Supplier scorecards
- Purchase batches → feed landed costs into the [financial model](03-financial-model.md)
