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
| 6 | Buyer Qualification & Scoring | `06-buyer-qualification.md` | Tier 2 |
| 7 | NDA Workflow + Auto-Share CIM | `07-nda-workflow.md` | Tier 2 |
| 8 | Buyer Q&A Agent | `08-buyer-qa-agent.md` | Tier 2 |
| 9 | Data Room with Tiered Access | `09-data-room.md` | Tier 2 |
| 10 | Offer Management & Comparison | `10-offer-management.md` | Tier 3 |
| 11 | Marketplace Listing Management | `11-marketplace-listings.md` | Tier 3 |
| 12 | Buyer-Seller Matching | `12-buyer-seller-matching.md` | Tier 3 |
| 13 | Broker Operations Dashboard | `13-broker-dashboard.md` | Tier 3 |

### Tier 1 = Can't broker without these

Build all five to enable the first deal (listing RBO companies as guinea pigs).

### Tier 2 = Much better with, can workaround without

- [Buyer Qualification & Scoring](features/06-buyer-qualification.md)
- [NDA Workflow + Auto-Share CIM](features/07-nda-workflow.md)
- [Buyer Q&A Agent](features/08-buyer-qa-agent.md)
- [Data Room with Tiered Access](features/09-data-room.md)

### Tier 3 = Nice-to-have, build when scaling

- [Offer Management & Comparison](features/10-offer-management.md)
- [Marketplace Listing Management](features/11-marketplace-listings.md)
- [Buyer-Seller Matching](features/12-buyer-seller-matching.md)
- [Broker Operations Dashboard](features/13-broker-dashboard.md)

### [Product Roadmap →](ROADMAP.md)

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
