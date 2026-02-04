# Feature 1: Seller Portal & Intake

## Summary

A lightweight portal where sellers onboard their business for sale. Broker creates a listing in the main app, seller receives an invite link, completes an intake form, and gets a simple dashboard.

## User

**Bob** (seller) — invited by **Nigel** (broker) via a link.

## Functional Requirements

### Listing Creation (broker-side, in main app)

- Broker creates a new listing → system generates a unique seller invite link
- Link is emailed to seller or shared manually
- Broker can see listing status from their dashboard

### Seller Onboarding

- Seller clicks invite link → magic link auth (email-based, no password required)
- First visit: complete intake form
- Subsequent visits: see dashboard with status, docs, messages

### Intake Form

| Field | Type | Required |
|-------|------|----------|
| Business name | text | yes |
| ABN | text | no |
| Industry | select | yes |
| Location (city/region) | text | yes |
| Revenue (last FY) | number | yes |
| Approximate profit | number | no |
| Number of employees | number | no |
| Reason for sale | textarea | yes |
| Desired timeline | select (3mo / 6mo / 12mo / flexible) | yes |
| Asking price | number | no ("not sure" option) |
| Owner's role | select (full-time / part-time / passive) | yes |

### Seller Dashboard

Minimal. Shows:

- Intake status (complete / incomplete)
- Document upload status (X of Y uploaded)
- Messages from broker (read-only, no reply needed in MVP)
- "What happens next" guidance

## Database Schema

```sql
CREATE TABLE listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid REFERENCES organizations(id) NOT NULL,
  seller_email text NOT NULL,
  seller_name text,
  business_name text,
  abn text,
  industry text,
  location text,
  revenue numeric,
  profit numeric,
  employee_count integer,
  reason_for_sale text,
  timeline text,
  asking_price numeric,
  owner_role text CHECK (owner_role IN ('full_time', 'part_time', 'passive')),
  stage text DEFAULT 'intake' CHECK (stage IN (
    'intake', 'docs_pending', 'docs_complete', 'cim_draft', 'listed', 'under_offer', 'sold', 'withdrawn'
  )),
  invite_token text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- RLS: sellers see only their listing, broker org sees all their listings
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
```

## Tech Notes

- Magic link auth via Supabase — scoped to the seller's email + listing
- Mobile-first responsive design
- Intake form auto-saves (don't lose Bob's progress if he gets distracted)
- Stage transitions triggered by system events (e.g. all required docs uploaded → `docs_complete`)

## UX Principles

- No jargon. "Upload your financial documents" not "Submit P&L for extraction"
- Progress indicators — Bob should always know what's done and what's next
- Minimal navigation — sidebar is overkill, this is basically a wizard
