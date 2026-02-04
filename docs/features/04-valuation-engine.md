# Feature 4: Valuation Engine

## Summary

Rule-of-thumb valuation range based on normalised SDE and industry multiples. Gives the broker and seller a defensible starting point for pricing — not a formal valuation.

## Users

- **System** — auto-generates range when financials are locked
- **Nigel** (broker) — reviews with Bob, adjusts, agrees asking price

## Functional Requirements

### Valuation Calculation

- Input: normalised SDE (from Feature 3) + industry category
- System looks up multiple range for the industry (reference data)
- Output:

| Field | Calculation |
|-------|-------------|
| Low estimate | Conservative multiple × SDE |
| Mid estimate | Typical multiple × SDE |
| High estimate | Optimistic multiple × SDE |

### Valuation Factors

AI analyses the listing data and flags factors that push the valuation up or down:

| Factor | Positive | Negative |
|--------|----------|----------|
| Revenue trend | Growing 3yr | Declining |
| Customer concentration | Diversified (no customer >10%) | Top customer >25% revenue |
| Owner dependency | Passive / part-time owner | Full-time, business depends on owner |
| Lease security | Long lease, favourable terms | Short lease, expiring soon |
| Employee stability | Low turnover, key staff retained | Key person risk |
| Recurring revenue | Contracts, maintenance agreements | Project-based, one-off jobs |
| Capex requirements | Asset-light | Heavy ongoing capex |

Each factor is tagged: `positive` / `negative` / `neutral` with a brief note.

### Broker Controls

- Override the multiple range (e.g. broker knows this niche trades higher)
- Override the final suggested range
- Set the agreed asking price (stored on the listing)
- Add notes explaining the pricing rationale

### Display

- Simple card/panel on the listing detail page (broker app)
- Shows: SDE used, multiple range, valuation range, factors, agreed asking price
- Not shown to seller — broker discusses verbally and records the agreed price

## Database Schema

```sql
-- Reference data: industry multiples
CREATE TABLE industry_multiples (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  industry text UNIQUE NOT NULL,
  multiple_low numeric NOT NULL,
  multiple_mid numeric NOT NULL,
  multiple_high numeric NOT NULL,
  notes text,
  source text,
  updated_at timestamptz DEFAULT now()
);

-- Per-listing valuation
CREATE TABLE listing_valuations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  sde_used numeric NOT NULL,
  industry text NOT NULL,
  multiple_low numeric NOT NULL,
  multiple_mid numeric NOT NULL,
  multiple_high numeric NOT NULL,
  valuation_low numeric NOT NULL,
  valuation_mid numeric NOT NULL,
  valuation_high numeric NOT NULL,
  factors jsonb,
  broker_override_multiple_low numeric,
  broker_override_multiple_high numeric,
  broker_override_price numeric,
  broker_notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE listing_valuations ENABLE ROW LEVEL SECURITY;
```

### `factors` JSON Structure

```json
[
  {
    "factor": "Revenue trend",
    "impact": "positive",
    "note": "Revenue grown 15% YoY over 3 years"
  },
  {
    "factor": "Customer concentration",
    "impact": "negative",
    "note": "Top 2 customers represent 35% of revenue"
  },
  {
    "factor": "Owner dependency",
    "impact": "negative",
    "note": "Owner is full-time and primary customer relationship holder"
  }
]
```

## Seed Data: Industry Multiples (AU Small Business)

Starting set — expand as needed:

| Industry | Low | Mid | High |
|----------|-----|-----|------|
| Plumbing / HVAC / Electrical | 2.0 | 2.8 | 3.5 |
| Building / Construction | 1.5 | 2.2 | 3.0 |
| Accounting / Bookkeeping | 2.5 | 3.2 | 4.0 |
| IT Services / MSP | 2.5 | 3.5 | 4.5 |
| Cleaning / Maintenance | 1.5 | 2.2 | 3.0 |
| Manufacturing | 2.0 | 3.0 | 4.0 |
| Retail (general) | 1.0 | 1.8 | 2.5 |
| Hospitality / Food | 1.0 | 1.5 | 2.5 |
| Transport / Logistics | 2.0 | 2.8 | 3.5 |
| Professional Services | 2.0 | 3.0 | 4.0 |
| Healthcare / Allied Health | 2.5 | 3.5 | 4.5 |
| Automotive (repair/service) | 1.5 | 2.2 | 3.0 |
| Landscaping / Garden | 1.5 | 2.0 | 2.8 |
| Beauty / Personal Care | 1.0 | 1.8 | 2.5 |
| Childcare / Education | 2.5 | 3.5 | 5.0 |

*Source: AIBB benchmarks, general AU market data. Broker should validate per deal.*

## Caveats

- This is a rule-of-thumb guide, not a formal business valuation
- Always displayed with disclaimer: "Indicative range based on industry multiples. Not a formal valuation."
- Formal valuations (if needed) are referred to an accredited valuer
