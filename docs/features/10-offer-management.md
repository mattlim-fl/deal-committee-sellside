# Feature 10: Offer Management & Comparison

## Summary

Structured offer tracking with side-by-side comparison. Broker records offers, tracks counter-offers, and compares terms across multiple buyers. Optional AI summary highlights the strongest offer.

## Users

- **Nigel** (broker) — records offers, manages counter-offers, compares, advises Bob
- **Bob** (seller) — may view offers (broker-controlled visibility, not in MVP)
- **System** — generates AI comparison summary on demand

## Functional Requirements

### Recording Offers

Broker enters offers with structured fields:

| Field | Type | Required |
|-------|------|----------|
| Buyer | select (from listing enquiries) | yes |
| Offer price | number | yes |
| Cash component | number | yes |
| Vendor finance amount | number | no |
| Vendor finance terms | text | no (e.g. "3 years at 6%, monthly repayments") |
| Earn-out / contingent | number | no |
| Earn-out conditions | text | no |
| Conditions | textarea | no (e.g. "subject to due diligence, landlord consent") |
| Settlement timeline | text | yes (e.g. "60 days from acceptance") |
| Transition period | text | no (e.g. "6 months part-time") |
| Non-compete | text | no (e.g. "3 years, 50km radius") |
| Training included | text | no |
| Stock / inventory | text | no (e.g. "at valuation" or "included in price") |
| Notes | textarea | no |

### Offer Status Workflow

```
submitted → under_review → countered → accepted → withdrawn
                  ↓                        ↓
               rejected                  completed
```

- `submitted` — offer received, broker logging it
- `under_review` — broker is reviewing with seller
- `countered` — seller has counter-offered (creates a new linked offer record)
- `accepted` — seller accepts this offer
- `rejected` — seller declines
- `withdrawn` — buyer withdraws their offer
- `completed` — deal closed (links to listing stage `sold`)

### Counter-Offer Tracking

- Counter-offer creates a new offer record linked to the original via `parent_offer_id`
- Chain: original offer → counter 1 → counter 2 → accepted
- Full history visible as a thread
- Counter-offers flip direction: seller → buyer

### Side-by-Side Comparison

- Broker selects 2-4 offers → comparison view
- Table format: one column per offer, rows for each field
- Highlight differences (colour-coded: green = best for seller, red = weakest)
- Reuse existing deal comparison UI patterns from buy-side app

| Field | Jane | Mike | Sarah |
|-------|------|------|-------|
| Price | $1,450,000 | $1,300,000 | $1,400,000 |
| Cash | $1,000,000 | $1,300,000 | $800,000 |
| Vendor finance | $450K / 3yr | — | $600K / 5yr |
| Conditions | DD + landlord | DD only | DD + finance |
| Timeline | 60 days | 45 days | 90 days |
| Transition | 6mo PT | 3mo FT | 12mo PT |
| Non-compete | 3yr / 50km | 2yr / 30km | 5yr / 100km |

### AI Comparison Summary (Optional)

Broker clicks "Summarise" → AI generates a plain-English comparison:

> **Jane's offer** is the highest at $1.45M but carries $450K vendor finance risk over 3 years. **Mike's offer** is all-cash at $1.3M — cleanest deal, fastest settlement, but $150K lower. **Sarah's offer** has the longest transition period (12 months) which may suit the seller's preference for a gradual exit. Mike's offer is strongest on certainty of closure.

- Triggered manually by broker (not auto-generated)
- AI uses offer data only — no external comparisons
- Displayed as a note, not a recommendation

## Database Schema

```sql
CREATE TABLE listing_offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  enquiry_id uuid REFERENCES listing_enquiries(id) NOT NULL,
  parent_offer_id uuid REFERENCES listing_offers(id),  -- for counter-offers
  direction text DEFAULT 'buyer_to_seller' CHECK (direction IN ('buyer_to_seller', 'seller_to_buyer')),
  offer_price numeric NOT NULL,
  cash_component numeric,
  vendor_finance_amount numeric,
  vendor_finance_terms text,
  earnout_amount numeric,
  earnout_conditions text,
  conditions text,
  settlement_timeline text,
  transition_period text,
  non_compete text,
  training text,
  stock_inventory text,
  notes text,
  status text DEFAULT 'submitted' CHECK (status IN (
    'submitted', 'under_review', 'countered', 'accepted', 'rejected', 'withdrawn', 'completed'
  )),
  ai_summary text,
  submitted_at timestamptz DEFAULT now(),
  reviewed_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_listing_offers_listing ON listing_offers(listing_id);
CREATE INDEX idx_listing_offers_parent ON listing_offers(parent_offer_id);

ALTER TABLE listing_offers ENABLE ROW LEVEL SECURITY;
```

## Tech Notes

- When an offer is accepted, update listing stage to `under_offer`
- When deal completes, update listing stage to `sold`
- Counter-offer chain: query with recursive CTE to build thread
- AI summary: simple structured prompt with offer data as context, no document retrieval needed

## UX Notes

- Default view: list of offers sorted by price (highest first)
- Comparison view: toggle with "Compare selected" button
- Counter-offer: "Counter" button on an offer → pre-fills form with original terms for editing
- Status changes require confirmation ("Accept this offer?")
- Accepted offer highlighted, others auto-marked as rejected (broker can override)
