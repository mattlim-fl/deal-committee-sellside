# Deal Committee — Sell-Side

Seller-facing portal for the Deal Committee brokerage platform. Separate frontend, shared Supabase backend with the buy-side app.

## Architecture

```
deal-committee/              ← buy-side + broker app (existing)
deal-committee-sellside/     ← seller portal (this repo)
supabase/                    ← shared backend (hosted in buy-side repo)
```

## Feature Specs

All feature requirements live in `docs/features/`:

| # | Feature | File | Priority |
|---|---------|------|----------|
| 1 | Seller Portal & Intake | `01-seller-portal.md` | Tier 1 |
| 2 | Document Collection | `02-document-collection.md` | Tier 1 |
| 3 | Financial Normalisation | `03-financial-normalisation.md` | Tier 1 |
| 4 | Valuation Engine | `04-valuation-engine.md` | Tier 1 |
| 5 | CIM Generator | `05-cim-generator.md` | Tier 1 |

### Tier 1 = Can't broker without these

Build all five to enable the first deal (listing RBO companies as guinea pigs).

### Tier 2 = Much better with, can workaround without (later)

- Buyer qualification & scoring
- NDA workflow + auto-share CIM
- Buyer Q&A agent
- Data room with tiered access

### Tier 3 = Nice-to-have, build when scaling (later)

- Offer management & comparison
- Marketplace listing push
- Buyer-seller matching
- Broker operations dashboard

## Shared Backend

This app connects to the same Supabase project as the buy-side app:

- **Project ref:** `bqqpbuaniyqblxrokydp`
- **Auth:** Magic link (email-based, no password) scoped to listings
- **Storage:** Same private bucket for document uploads
- **Extraction pipeline:** Documents uploaded here feed into the existing OpenAI vector store and extraction workflows

## Design Principles

- **Dead simple for sellers.** Bob is uploading his P&L, not running evaluations. Less is more.
- **Mobile-friendly.** Sellers will do this on their phone.
- **Conservative AI.** When in doubt, flag for broker review. Same philosophy as buy-side.
- **Revenue from day 1.** Build only what's needed to close the first deal.
