# KOLOKO (working name)

*Көлөкө* means "shadow" in Kyrgyz.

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

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
```

Stack: Next.js 16 (App Router) + TypeScript + plain CSS ([app/globals.css](app/globals.css)). Products are in [lib/products.ts](lib/products.ts) until the admin panel exists. Product photos are Unsplash samples, and prices and delivery fees are placeholders.

## Design

The storefront uses the **Цвет** direction (chosen 2026-12-05): every colourway floods the
screen with its own deep colour, the garment stands in a white arch with a giant word behind it,
and round close-ups of its details float around. Earlier directions (Люкс, Креатив, Пилюля) are
kept in [`archive/`](archive/README.md), outside the build.

## Admin panel

`/admin`, behind a password (`ADMIN_PASSWORD` in `.env`; copy [`.env.example`](.env.example)).

- **Sourcing** (`/admin/sourcing`): the sourcing workbench that used to be the separate
  koloko-sourcing app. Lookbook grid (pending / accepted / rejected), side-by-side compare, CN→EN
  translation, China → KG landed-cost and margin, sample and arrival QC checklists, supplier
  scorecards. Code: [`components/admin/sourcing/`](components/admin/sourcing), [`lib/sourcing/`](lib/sourcing),
  API under [`app/api/admin/sourcing/`](app/api/admin/sourcing).
- **Finance** (`/admin/finance`): the financial model ([docs/03](docs/03-financial-model.md)).

Sourcing data (purchase prices, suppliers) lives in `data/admin/sourcing-db.json` and uploaded photos in
`data/admin/uploads/`. Both are gitignored and never served publicly.

### Clipping from phone and browser

```bash
npm run dev    # the store + admin on :3000
npm run bot    # Telegram bot + extension inbox on :3002
```

- [`bot/sourcing-bot.mjs`](bot/sourcing-bot.mjs): send it a 1688 / Taobao link with notes, screenshots,
  `/calc 98 0.85 4200`, `/attach`, `/rate 5`, `/recent`. Needs `TELEGRAM_BOT_TOKEN` and `SOURCING_API_KEY`
  in `.env` (the key is how the bot gets into the admin API).
- [`extension/`](extension): Chrome / Brave, `chrome://extensions` → Developer mode → Load unpacked →
  this folder. One click sends the current tab to the bot.

### From sourcing to the shop

The shop sells what is **accepted** in Sourcing. Press **Publish to store** in `/admin/sourcing`, or:

```bash
npm run sync
```

- [`scripts/sync-sourcing.mjs`](scripts/sync-sourcing.mjs) takes accepted, non-demo items, saves
  their photos to `public/catalog/<item id>/` and writes [`data/sourcing.json`](data/sourcing.json).
  Purchase price, supplier and source links are not copied into the store.
- [`data/merch.ts`](data/merch.ts) holds the selling copy per item: Russian name, text, fit, and one
  entry per colourway (which photo, slider word, background colour). An accepted item with no entry
  still shows up, with a draft name.
- [`lib/products.ts`](lib/products.ts) joins the two. Each colourway is its own product
  (`/product/rivet-jacket-black`).

## Status

- [x] Git set up, requirements written down
- [~] Part 1: Online store: storefront done (home, catalog, product, cart/checkout); backend + admin next
- [x] Part 2: Sourcing & QC workflow: in the admin panel at `/admin/sourcing`
- [ ] Part 3: Financial model
