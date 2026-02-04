# Feature 6: Buyer Qualification & Scoring

## Summary

Public enquiry form for prospective buyers to express interest in a listing. AI scores each buyer against the deal's criteria (reverse Buy Box), and the broker manages a qualification pipeline from first enquiry through to CIM access.

## Users

- **Jane** (buyer) — submits enquiry via public form
- **Nigel** (broker) — reviews enquiries, overrides scores, advances buyers through the pipeline
- **System** — scores buyers against deal criteria

## Functional Requirements

### Enquiry Form

Public-facing form, linked from marketplace listings or embedded on external sites.

| Field | Type | Required |
|-------|------|----------|
| Full name | text | yes |
| Email | email | yes |
| Phone | text | yes |
| Company / entity name | text | no |
| Proof of funds | select (cash / pre-approved finance / self-funded / other) | yes |
| Available capital | number | yes |
| Financing plan | textarea | yes |
| Relevant experience | textarea | yes |
| Industry background | select (same industry / adjacent / no experience) | yes |
| Timeline to acquire | select (immediate / 1-3mo / 3-6mo / exploring) | yes |
| How did you find this listing? | select (BizBuySell / Seek / referral / other) | yes |
| Additional notes | textarea | no |

- Form is scoped to a specific listing (URL contains listing token)
- No auth required — this is a lead capture form
- Spam prevention: honeypot field + rate limiting
- Confirmation email sent to buyer on submission

### AI Scoring

System scores each enquiry against the listing's deal criteria:

| Criterion | Weight | Logic |
|-----------|--------|-------|
| Financial capacity | High | Available capital vs asking price (ideally ≥30% for cash component) |
| Experience fit | Medium | Industry background match + relevant experience quality |
| Timeline alignment | Medium | Buyer's timeline vs seller's desired timeline |
| Financing readiness | Medium | Cash > pre-approved > self-funded > other |
| Seriousness signals | Low | Detail in responses, company entity provided, immediate timeline |

**Output:**

```json
{
  "score": 78,
  "tier": "strong",
  "reasoning": [
    { "criterion": "Financial capacity", "score": 85, "note": "Claims $500K available against $1.4M asking — sufficient for cash + finance structure" },
    { "criterion": "Experience fit", "score": 70, "note": "Adjacent industry (electrical), no direct plumbing experience" },
    { "criterion": "Timeline alignment", "score": 90, "note": "Buyer wants 1-3 months, seller wants 3 months" }
  ],
  "flags": ["No company entity — may be individual buyer"]
}
```

**Score tiers:**
- `strong` (70-100): Likely qualified, broker should engage quickly
- `moderate` (40-69): Worth a conversation, some gaps
- `weak` (0-39): Unlikely fit, broker may deprioritise

### Status Workflow

```
submitted → under_review → qualified → nda_sent → cim_shared → engaged → rejected
                              ↓
                           disqualified
```

- `submitted` — new enquiry, pending review
- `under_review` — broker is assessing
- `qualified` — broker confirms buyer is worth progressing
- `nda_sent` — NDA sent to buyer (triggers Feature 7)
- `cim_shared` — buyer has signed NDA and received CIM
- `engaged` — active buyer in deal process
- `rejected` — broker has declined (with optional reason)
- `disqualified` — auto or manual, buyer doesn't meet minimum criteria

### Broker Review (main app)

- List of enquiries per listing, sorted by score (strongest first)
- Quick actions: qualify, reject, send NDA, view details
- Override score with broker assessment and notes
- Filter by status
- Bulk actions: reject multiple weak enquiries at once
- Click into an enquiry → full detail view with AI scoring breakdown

### Notifications

- Broker: email + in-app when new enquiry received
- Buyer: confirmation on submit, status updates (qualified, NDA sent)
- No notification on rejection (standard practice — ghost politely)

## Database Schema

```sql
CREATE TABLE listing_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  buyer_name text NOT NULL,
  buyer_email text NOT NULL,
  buyer_phone text,
  company_name text,
  proof_of_funds text CHECK (proof_of_funds IN ('cash', 'pre_approved', 'self_funded', 'other')),
  available_capital numeric,
  financing_plan text,
  relevant_experience text,
  industry_background text CHECK (industry_background IN ('same_industry', 'adjacent', 'no_experience')),
  timeline text CHECK (timeline IN ('immediate', '1_3_months', '3_6_months', 'exploring')),
  source text,
  additional_notes text,
  ai_score integer,
  ai_score_tier text CHECK (ai_score_tier IN ('strong', 'moderate', 'weak')),
  ai_scoring_details jsonb,
  broker_override_score integer,
  broker_notes text,
  status text DEFAULT 'submitted' CHECK (status IN (
    'submitted', 'under_review', 'qualified', 'disqualified',
    'nda_sent', 'cim_shared', 'engaged', 'rejected'
  )),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_listing_enquiries_listing ON listing_enquiries(listing_id);
CREATE INDEX idx_listing_enquiries_status ON listing_enquiries(status);

ALTER TABLE listing_enquiries ENABLE ROW LEVEL SECURITY;
```

## UX Notes

- Enquiry form should load fast, look professional, work on mobile — it's the first impression
- Broker list view: show score badge (green/amber/red) + key fields at a glance (name, capital, experience, timeline)
- One-click "Send NDA" from the enquiry row triggers Feature 7 flow
- Enquiry source tracking is important — helps broker know which marketplace listings are working
