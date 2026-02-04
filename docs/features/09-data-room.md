# Feature 9: Data Room with Tiered Access

## Summary

Virtual data room with tiered document access. Broker controls which buyers see which documents, promoting access as the deal progresses. Activity logging and PDF watermarking discourage leaks.

## Users

- **Jane** (buyer) — views and downloads documents at her access tier
- **Nigel** (broker) — manages tiers, promotes/demotes buyer access, monitors activity
- **Bob** (seller) — not involved (docs already uploaded in Feature 2)

## Functional Requirements

### Access Tiers

| Tier | Level | Contents | When Granted |
|------|-------|----------|--------------|
| 0 | Public | Teaser only | Before enquiry |
| 1 | NDA | CIM + teaser | After NDA signed (auto via Feature 7) |
| 2 | Full docs | Financials, lease, contracts, org chart | After initial meeting / serious interest |
| 3 | Sensitive | Tax returns, customer lists, supplier agreements, IP docs | Final due diligence stage |

- Each document in the data room is tagged with a minimum tier
- Buyer sees only documents at or below their current tier
- Broker assigns tier per document when uploading (defaults based on document type)

### Default Tier Assignments

| Document Type | Default Tier |
|---------------|-------------|
| Teaser | 0 |
| CIM | 1 |
| P&L (3 years) | 2 |
| Balance sheet | 2 |
| Lease agreement | 2 |
| Employee details | 2 |
| Asset register | 2 |
| Tax returns | 3 |
| Customer contracts | 3 |
| Supplier agreements | 3 |
| Shareholder agreements | 3 |

Broker can override any document's tier.

### Buyer Access Management

- Broker promotes a buyer: "Upgrade Jane to Tier 2" → Jane now sees all Tier 0-2 documents
- Broker can demote or revoke access entirely
- Promotion triggers email notification to buyer: "New documents are available for [Listing Reference]"
- Access granted at the buyer level, not the document level (simpler for broker)

### Data Room View (Buyer)

- Clean folder/list view of available documents
- Organised by category (Financial, Legal, Operations, etc.)
- View in browser (PDF viewer) or download
- No file editing — strictly read-only
- Documents the buyer can't access yet are invisible (not shown as locked — avoid revealing what's there)

### PDF Watermarking

- All PDF downloads are watermarked with:
  - Buyer's full name
  - Buyer's email
  - Date of download
  - "CONFIDENTIAL — Prepared for [buyer name]"
- Watermark applied as a semi-transparent overlay on each page
- Discourages sharing — leaked docs can be traced back
- Applied at download time (don't modify stored originals)

### Activity Log

Every buyer interaction is logged:

| Event | Data Captured |
|-------|---------------|
| Document viewed | buyer, document, timestamp, duration (approximate) |
| Document downloaded | buyer, document, timestamp, IP |
| Tier upgraded | buyer, old tier, new tier, broker, timestamp |
| Access revoked | buyer, broker, timestamp, reason |

Broker can view activity log per listing and per buyer.

**Why this matters:** Activity data tells the broker who's serious. If Jane downloaded all Tier 2 docs and spent 45 minutes in the data room, she's engaged. If Mike hasn't opened the CIM after a week, he's probably not.

## Database Schema

```sql
-- Tier assignment per document
CREATE TABLE listing_data_room_docs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  document_id uuid REFERENCES listing_documents(id) NOT NULL,
  min_tier integer NOT NULL DEFAULT 2 CHECK (min_tier BETWEEN 0 AND 3),
  category text,  -- 'financial', 'legal', 'operations', 'sensitive'
  display_name text,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Buyer access level
CREATE TABLE data_room_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  enquiry_id uuid REFERENCES listing_enquiries(id) NOT NULL,
  buyer_email text NOT NULL,
  access_tier integer NOT NULL DEFAULT 1 CHECK (access_tier BETWEEN 0 AND 3),
  granted_by uuid,  -- broker user id
  granted_at timestamptz DEFAULT now(),
  revoked_at timestamptz,
  revoke_reason text
);

-- Activity tracking
CREATE TABLE data_room_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  enquiry_id uuid REFERENCES listing_enquiries(id),
  buyer_email text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('view', 'download', 'tier_upgrade', 'tier_downgrade', 'access_revoked')),
  document_id uuid REFERENCES listing_documents(id),
  details jsonb,
  ip_address inet,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_data_room_access_listing ON data_room_access(listing_id);
CREATE INDEX idx_data_room_activity_listing ON data_room_activity_log(listing_id);
CREATE INDEX idx_data_room_activity_buyer ON data_room_activity_log(buyer_email);

ALTER TABLE listing_data_room_docs ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_room_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_room_activity_log ENABLE ROW LEVEL SECURITY;
```

### `details` JSON Structure (Activity Log)

```json
{
  "event": "download",
  "document_name": "P&L FY2024.pdf",
  "watermarked": true,
  "file_size_bytes": 245000
}
```

```json
{
  "event": "tier_upgrade",
  "old_tier": 1,
  "new_tier": 2,
  "broker_notes": "Good meeting, progressing to full docs"
}
```

## Tech Notes

- Data room shares storage with Feature 2 (same Supabase bucket, same files)
- `listing_data_room_docs` is a view/mapping layer on top of `listing_documents` — not duplicate storage
- PDF watermarking: server-side using `pdf-lib` (Node) or similar — apply overlay at download time
- Buyer accesses data room via token-based URL (same auth pattern as NDA/CIM access)
- Consider caching watermarked PDFs per buyer to avoid regenerating on every download

## UX Notes

- Data room should feel like Dropbox, not a legal portal — clean and simple
- Folder structure by category, not by tier (tier controls visibility, not organisation)
- Broker view: matrix of buyers × documents showing who has access to what
- Promotion is a one-click action: "Upgrade to Tier 2" button on the buyer's row
- Activity log: timeline view per buyer, sortable and filterable
