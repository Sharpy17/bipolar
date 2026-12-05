# Part 1: Online Store

← Back to [README](../README.md) · Next: [Sourcing & QC](02-sourcing-qc-workflow.md)

## Goal

A modern, visually strong online store that matches the brand's look: dark, minimal, editorial, Asian-streetwear inspired. It has to work well on phones, because most customers will arrive from Instagram, TikTok and Telegram.

## Look & feel

- Dark theme by default: black / charcoal / off-white, one accent colour at most
- Big editorial photography, oversized type, lots of negative space
- Subtle motion: hover reveals, smooth page transitions, a cinematic hero section
- References to collect (see [open questions](open-questions.md#brand)): Japanese/Korean techwear and darkwear lookbooks, Chinese streetwear shops on Taobao/Xiaohongshu

## Customer-facing features

- **Catalog**: categories (tops, hoodies, pants, outerwear, accessories), filters by size, colour, price and style tag
- **Product page**: photo gallery, **size chart in cm** (Asian sizing runs small, so this matters), fit notes ("oversize, take your usual size"), material, stock per size
- **Cart & checkout**: minimal steps, guest checkout, phone number as the main contact
- **Payments** (local): QR / bank-app payments popular in KG (e.g. MBank, O!Dengi, Optima, ELQR), card, cash on delivery. See [open questions](open-questions.md#payments)
- **Delivery**: courier in Bishkek, pickup point, regional delivery across KG
- **Languages**: Russian first, Kyrgyz second, maybe English
- **Currency**: KGS (сом)
- Links to Instagram / Telegram / WhatsApp for questions
- Drops / new arrivals section, "sold out" and "notify me" states

## Admin panel (owner side)

- Product management: add items, photos, sizes, stock, prices
- Orders: status (new → paid → shipped → delivered / returned)
- **Purchase batches**: link each product to the China batch it came from, which gives landed cost per item (feeds [Part 3](03-financial-model.md))
- **Financial dashboard** lives here (see [Part 3](03-financial-model.md))
- **Sourcing & QC board** lives here (see [Part 2](02-sourcing-qc-workflow.md))

## Tech (to decide in the next step)

Options are listed in [open questions](open-questions.md#tech-stack). The main trade-off: a custom build (full control over design and the built-in financial model) vs. a hosted platform (faster to launch, but the custom dashboard is harder to build).

## Done when

- [ ] Customer can browse, pick a size, and pay or place a COD order on a phone
- [ ] Owner can add products and manage orders without touching code
- [ ] Site is deployed on a real domain
