# Feature 3: Financial Normalisation

## Summary

AI-powered SDE recast from uploaded financials. System extracts reported figures, identifies add-backs, and calculates normalised Seller's Discretionary Earnings. Broker reviews and can override.

## Users

- **System** — auto-triggers extraction when required financial docs are uploaded
- **Nigel** (broker) — reviews AI output, accepts/rejects add-backs, adjusts final SDE

## Functional Requirements

### Auto-Trigger

- Fires when all required financial docs are in `uploaded` status (minimum: P&L + tax returns)
- Can also be manually triggered by broker
- Re-triggerable if new docs are uploaded

### AI Extraction Output

The system analyses all uploaded financial documents and produces:

**Reported Figures (per year, up to 3 years):**

| Metric | Source |
|--------|--------|
| Revenue | P&L |
| COGS | P&L |
| Gross profit | Calculated |
| Operating expenses | P&L |
| Net profit / owner's earnings | P&L / tax return |

**Identified Add-Backs:**

Each add-back includes:

| Field | Description |
|-------|-------------|
| Category | e.g. "Owner salary", "Personal vehicle", "One-off legal" |
| Amount | Dollar value |
| Reasoning | Why this is an add-back (1-2 sentences) |
| Confidence | `high` / `medium` / `low` |
| Source | Which document / line item |

**Common add-back categories:**
- Owner salary & superannuation
- Family member salaries (non-essential roles)
- Personal expenses through the business (vehicle, travel, meals)
- One-off / non-recurring costs (legal disputes, relocation, COVID impact)
- Depreciation & amortisation (if relevant to SDE)
- Above-market rent to related party

**Calculated:**
- **Normalised SDE** = reported net profit + total add-backs
- **Revenue trend** (3yr): growing / stable / declining
- **SDE trend** (3yr): growing / stable / declining

### Broker Review UI (main app)

- Before/after view: reported profit → add-backs → normalised SDE
- Each add-back is a row the broker can:
  - ✅ Accept (included in SDE)
  - ❌ Reject (excluded from SDE)
  - ✏️ Edit amount
- Broker can add custom add-backs (with their own reasoning)
- Override final SDE figure directly
- Add notes explaining adjustments
- "Lock" the financials when review is complete

### Immutability

- Original AI output is stored as-is (never mutated)
- Broker overrides stored separately in `overrides` field
- Same pattern as buy-side `extracted_data.overrides_json`

## Database Schema

```sql
CREATE TABLE listing_financials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'complete', 'partial', 'failed')),
  raw_extraction jsonb NOT NULL,
  overrides jsonb,
  final_sde numeric,
  final_revenue numeric,
  revenue_trend text CHECK (revenue_trend IN ('growing', 'stable', 'declining')),
  sde_trend text CHECK (sde_trend IN ('growing', 'stable', 'declining')),
  broker_notes text,
  created_at timestamptz DEFAULT now(),
  reviewed_at timestamptz,
  locked_at timestamptz
);

ALTER TABLE listing_financials ENABLE ROW LEVEL SECURITY;
```

### `raw_extraction` JSON Structure

```json
{
  "years": [
    {
      "year": "FY2024",
      "revenue": 2500000,
      "cogs": 1200000,
      "gross_profit": 1300000,
      "operating_expenses": 1050000,
      "net_profit": 250000
    }
  ],
  "add_backs": [
    {
      "category": "Owner salary & super",
      "amount": 180000,
      "reasoning": "Owner draws $180K salary + super. Would be replaced by buyer at market rate or absorbed.",
      "confidence": "high",
      "source": "P&L FY2024, line: Director salary"
    },
    {
      "category": "Family member salary",
      "amount": 40000,
      "reasoning": "Owner's wife listed as admin assistant at $40K. Role appears non-essential based on org structure.",
      "confidence": "medium",
      "source": "P&L FY2024, line: Wages - admin"
    }
  ],
  "normalised_sde": 470000,
  "extraction_notes": ["FY2022 P&L not provided — trend based on 2 years only"]
}
```

## AI Prompt Constraints

- **Conservative.** When in doubt, don't add back. Flag for broker review instead.
- Every add-back must have clear reasoning and a source reference
- Flag ambiguous items with `confidence: "low"`
- Never inflate SDE — same scepticism as buy-side IC evaluations
- If key documents are missing, status = `partial` with clear explanation of what's missing
