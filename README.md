# Darkwear Store KG (working name)

An online clothing shop in Kyrgyzstan selling **alternative, darkwear and oversize** streetwear in the **Chinese / Korean / Japanese** style, for young people.

**Business model:** buy in bulk from China → import to Kyrgyzstan → resell online (and via Instagram / Telegram).

---

## The three parts of the project

| # | Part | What it is | Doc |
|---|------|-----------|-----|
| 1 | **Online store** | A modern, good-looking storefront: catalog, product pages, cart, checkout, admin panel | [docs/01-online-store.md](docs/01-online-store.md) |
| 2 | **Sourcing & QC workflow** | A repeatable process (plus tooling) for finding good deals in China and quality-checking the clothes before and after they ship | [docs/02-sourcing-qc-workflow.md](docs/02-sourcing-qc-workflow.md) |
| 3 | **Financial model** | A dashboard inside the store's admin panel: revenue, OPEX, CAPEX, payback period, both types of profitability, and charts | [docs/03-financial-model.md](docs/03-financial-model.md) |

How they connect:

```
 [2] Sourcing & QC ──(purchase costs, landed cost per item)──┐
                                                              ▼
 [1] Online store ──(orders, revenue, returns)──────────▶ [3] Financial model
```

The store and the sourcing workflow feed real numbers into the financial model automatically, so the dashboard shows actual figures instead of a spreadsheet you fill in by hand.

---

## Other docs

- [docs/roadmap.md](docs/roadmap.md): build order and milestones
- [docs/open-questions.md](docs/open-questions.md): decisions still to make (brand name, tech stack, payments, taxes…)

## Status

- [x] Git set up, requirements written down
- [ ] Part 1: Online store (next)
- [ ] Part 2: Sourcing & QC workflow
- [ ] Part 3: Financial model
