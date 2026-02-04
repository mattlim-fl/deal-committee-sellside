# Feature 12: Buyer-Seller Matching

## Summary

Score active sell-side listings against registered buyers' Buy Boxes from the buy-side app. Proactive two-sided matching: buyers get notified of new listings that fit their criteria, brokers see which registered buyers are likely fits for each listing. This is where buy-side and sell-side create network effects.

## Users

- **Jane** (buyer, buy-side app) — receives recommendations for new listings
- **Nigel** (broker) — sees recommended buyers per listing, can trigger outreach
- **System** — computes match scores and sends notifications

## Functional Requirements

### Match Scoring

Score each active listing against each buyer's Buy Box criteria:

| Criterion | Source (Buy Box) | Source (Listing) | Scoring |
|-----------|-----------------|------------------|---------|
| Industry | `target_industries` | `industry` | Exact match = 100, adjacent = 50, no match = 0 |
| Location | `target_locations` | `location` | Match = 100, same state = 50, no match = 0 |
| Price range | `price_min` / `price_max` | `asking_price` | Within range = 100, within 20% = 50, outside = 0 |
| SDE range | `sde_min` / `sde_max` | `final_sde` | Within range = 100, within 20% = 50, outside = 0 |
| Revenue range | `revenue_min` / `revenue_max` | `revenue` | Within range = 100, within 20% = 50, outside = 0 |
| Owner involvement | `preferred_owner_role` | `owner_role` | Match = 100, no pref = 50 |

**Composite score:** Weighted average (industry and price weighted highest).

**Match tiers:**
- `strong` (75-100): High confidence match — notify buyer
- `moderate` (50-74): Possible fit — show in recommendations
- `weak` (25-49): Stretch — only show if buyer has few other matches
- `no_match` (0-24): Don't surface

### Buyer Recommendations (Buy-Side App)

- "Recommended Listings" section in buyer's dashboard
- Shows: teaser-level info (anonymised), match score, match reasons
- Buyer can click to view teaser → submit enquiry (Feature 6) → NDA flow (Feature 7)
- New matches trigger email notification: "A new listing matches your acquisition criteria"

### Broker View (Per Listing)

- "Matched Buyers" panel on listing detail page
- Shows registered buyers whose Buy Box fits this listing
- Sorted by match score (strongest first)
- Broker can click to see buyer's Buy Box details
- "Reach out" action: sends a notification to the buyer about this listing

### Match Computation

**When to compute:**
- New listing published → score against all active Buy Boxes
- Buy Box updated → score against all active listings
- Nightly batch re-score as a catch-all

**Performance:**
- For MVP: compute on demand or nightly batch — no need for real-time scoring
- At scale (100+ listings × 1000+ buyers): pre-compute and cache in `listing_matches` table
- Match computation is simple arithmetic — no AI needed

### Cross-App Integration

- Buy Boxes live in the buy-side app's database (same Supabase project)
- Matching query joins `listings` (sell-side) with buy-side buyer profiles / Buy Boxes
- Shared Supabase project makes this a cross-table query, not an API integration

## Database Schema

```sql
-- Pre-computed match cache (optional — can compute on the fly for MVP)
CREATE TABLE listing_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  buyer_id uuid NOT NULL,  -- references buy-side user/profile
  match_score integer NOT NULL CHECK (match_score BETWEEN 0 AND 100),
  match_tier text CHECK (match_tier IN ('strong', 'moderate', 'weak', 'no_match')),
  match_details jsonb NOT NULL,
  notified boolean DEFAULT false,
  notified_at timestamptz,
  computed_at timestamptz DEFAULT now(),
  UNIQUE(listing_id, buyer_id)
);

CREATE INDEX idx_listing_matches_listing ON listing_matches(listing_id);
CREATE INDEX idx_listing_matches_buyer ON listing_matches(buyer_id);
CREATE INDEX idx_listing_matches_score ON listing_matches(match_score DESC);

ALTER TABLE listing_matches ENABLE ROW LEVEL SECURITY;
```

### `match_details` JSON Structure

```json
{
  "criteria": [
    { "criterion": "Industry", "listing_value": "Plumbing", "buybox_value": ["Plumbing", "HVAC", "Electrical"], "score": 100 },
    { "criterion": "Price", "listing_value": 1450000, "buybox_value": { "min": 1000000, "max": 2000000 }, "score": 100 },
    { "criterion": "Location", "listing_value": "Sydney Metro", "buybox_value": ["Sydney", "Melbourne"], "score": 100 },
    { "criterion": "SDE", "listing_value": 450000, "buybox_value": { "min": 300000, "max": 600000 }, "score": 100 },
    { "criterion": "Owner role", "listing_value": "full_time", "buybox_value": "any", "score": 50 }
  ],
  "composite_score": 90,
  "match_reasons": [
    "Exact industry match (Plumbing)",
    "Price within buyer's range ($1M-$2M)",
    "Preferred location (Sydney)"
  ]
}
```

## Tech Notes

- This feature bridges buy-side and sell-side — both apps query the same Supabase tables
- Buy Box schema assumed to exist in buy-side app (buyer profiles with acquisition criteria)
- Notification: email via existing Supabase email infra, in-app via buy-side notification system
- MVP: Supabase edge function runs nightly, inserts/updates `listing_matches`
- Deduplication: don't notify a buyer about the same listing twice

## UX Notes

- Buyer sees recommendations as cards: industry icon, location, price range, SDE, match percentage
- No identifying info in recommendations — teaser-level only (anonymised)
- Broker sees matched buyers as a ranked list with Buy Box summary inline
- "Reach out" sends a templated email: "A new listing matching your criteria is available. View teaser →"
- Match score shown as a simple percentage — not a detailed breakdown (keep it clean)
