# Feature 7: NDA Workflow + Auto-Share CIM

## Summary

Automated NDA flow: broker qualifies a buyer, system sends the NDA, buyer signs electronically, CIM is auto-shared. Removes the manual back-and-forth that slows down every deal.

## Users

- **Nigel** (broker) — triggers NDA send, manages templates, monitors signatures
- **Jane** (buyer) — receives NDA, reviews and signs, gets CIM access
- **System** — orchestrates the flow and auto-shares CIM on signature

## Functional Requirements

### NDA Templates

- Default standard NDA template (ships with the app)
- Broker can create custom templates per listing or per org
- Template variables auto-populated:

| Variable | Source |
|----------|--------|
| `{{buyer_name}}` | Enquiry record |
| `{{buyer_company}}` | Enquiry record |
| `{{business_name}}` | Listing |
| `{{broker_name}}` | Org settings |
| `{{brokerage_name}}` | Org settings |
| `{{date}}` | Current date |
| `{{listing_reference}}` | Listing ID or custom reference |

- Template stored as markdown → rendered as HTML/PDF for signing
- One template active per listing at a time

### E-Signature (Phase 1 — Simple)

Lightweight approach — no external signing service needed:

- Buyer receives email with link to NDA page
- Page shows: NDA text (scrollable), checkbox "I have read and agree to these terms", full name field, submit button
- On submit, system records:
  - Full name as typed
  - Checkbox confirmation
  - IP address
  - User agent
  - Timestamp (UTC)
- This is legally sufficient for Australian NDAs in this context (not a deed, just a confidentiality agreement)

### E-Signature (Phase 2 — DocuSign)

- Optional DocuSign integration for brokers who want formal e-sig
- Broker connects DocuSign account in org settings
- System sends NDA via DocuSign API instead of internal signing page
- Webhook receives signed status → triggers same auto-share flow
- Phase 2 — not in initial build

### NDA Flow

```
buyer qualified (Feature 6)
    → broker clicks "Send NDA" (or auto-triggered on qualification)
        → system emails buyer with NDA link
            → buyer opens link, reads NDA, signs
                → system records signature
                    → CIM auto-shared (PDF link or portal access)
                        → buyer notified: "Your CIM is ready"
                            → enquiry status updated to 'cim_shared'
```

### Manual Overrides

- Broker can manually send NDA at any stage (doesn't have to wait for qualification)
- Broker can manually share CIM without NDA (for trusted buyers)
- Broker can resend NDA if buyer hasn't signed after X days
- Broker can revoke CIM access (edge case — buyer goes rogue)

### CIM Sharing

On NDA signature:

- System generates a unique, time-limited CIM access link
- Link opens the published CIM (latest version at time of sharing)
- Track which CIM version was shared
- Option: download PDF or view in-browser
- Watermarking on PDF with buyer's name (ties into Feature 9 data room)

### Tracking

Broker can see per listing:

| Buyer | NDA Sent | NDA Signed | CIM Version | CIM Accessed |
|-------|----------|------------|-------------|--------------|
| Jane  | 2026-03-15 | 2026-03-15 | v2 | 2026-03-16 |
| Mike  | 2026-03-14 | — | — | — |

## Database Schema

```sql
CREATE TABLE listing_nda_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid REFERENCES organizations(id) NOT NULL,
  listing_id uuid REFERENCES listings(id),  -- null = org default template
  name text NOT NULL,
  content text NOT NULL,  -- markdown template with {{variables}}
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE listing_ndas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  enquiry_id uuid REFERENCES listing_enquiries(id) NOT NULL,
  template_id uuid REFERENCES listing_nda_templates(id) NOT NULL,
  buyer_name text NOT NULL,
  buyer_email text NOT NULL,
  status text DEFAULT 'sent' CHECK (status IN ('sent', 'viewed', 'signed', 'expired', 'revoked')),
  sent_at timestamptz DEFAULT now(),
  viewed_at timestamptz,
  signed_at timestamptz,
  signature_name text,
  signature_ip inet,
  signature_user_agent text,
  cim_version integer,
  cim_shared_at timestamptz,
  cim_access_token text UNIQUE,
  cim_access_revoked boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_listing_ndas_listing ON listing_ndas(listing_id);
CREATE INDEX idx_listing_ndas_enquiry ON listing_ndas(enquiry_id);

ALTER TABLE listing_nda_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_ndas ENABLE ROW LEVEL SECURITY;
```

## Tech Notes

- NDA signing page is a public page (no auth required, accessed via unique token in URL)
- CIM access link: unique token in URL, expiry configurable (default 30 days)
- Chase email for unsigned NDAs: 3 days after send, then 7 days, then notify broker
- Same chase pattern as document collection (Feature 2)

## UX Notes

- "Send NDA" is a one-click action from the enquiry list (Feature 6)
- NDA signing page: clean, professional, mobile-friendly — buyer should feel confident signing
- Broker NDA tracker: table view per listing with clear status indicators
- Auto-share is the default; broker can toggle "manual CIM sharing" per listing if needed
