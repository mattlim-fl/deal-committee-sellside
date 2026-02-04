# Feature 2: Document Collection

## Summary

Configurable checklist of required documents per listing, with a secure upload portal for the seller and automated chase emails when things stall.

## Users

- **Bob** (seller) — uploads documents via the seller portal
- **Nigel** (broker) — sees status, reviews docs, flags issues

## Functional Requirements

### Document Checklist

- Broker creates listing → system generates a default doc checklist based on industry
- Broker can customise: add/remove items, mark as required or optional
- Default checklist:

| Document | Default Required |
|----------|-----------------|
| P&L — 3 years | ✅ |
| Tax returns — 3 years | ✅ |
| Balance sheet (current) | ✅ |
| Lease agreement | ✅ (if applicable) |
| Key customer contracts | Optional |
| Key supplier contracts | Optional |
| Employee / org details | Optional |
| Asset register | Optional |

### Upload Portal (seller-side)

- Seller sees checklist with status per item
- Drag & drop upload, multiple files per checklist item
- Accepted formats: PDF (required), XLS/XLSX (optional)
- Max file size: 50MB per file
- Files go to Supabase Storage (private bucket, path: `listings/{listing_id}/docs/`)
- Upload confirmation with file name and timestamp

### Document Status

Each checklist item has a status:

```
requested → uploaded → reviewed → flagged
                                    ↓
                              re-uploaded → reviewed
```

- `requested` — waiting on seller
- `uploaded` — seller has uploaded, pending broker review
- `reviewed` — broker has confirmed it's acceptable
- `flagged` — broker has flagged an issue (with note, e.g. "P&L only covers 2 years")

### Automated Chase Emails

Triggered by a daily cron job / edge function:

| Trigger | Timing | Tone | Recipient |
|---------|--------|------|-----------|
| Friendly reminder | Day 3 after invite | "Just a nudge — here's what's still outstanding" | Seller |
| Missing docs | Day 7 | "We're blocked without these specific documents" | Seller |
| Escalation | Day 14 | "Bob hasn't uploaded X, Y, Z — please follow up" | Broker |

- Chase cadence is configurable per listing (broker can adjust or pause)
- Chase log stored for audit trail
- No chasing for optional documents

### Broker Review (main app)

- Broker sees all listings with doc completion status (X/Y uploaded, X/Y reviewed)
- Can open any listing → see each document, download, mark as reviewed or flag
- Flagging sends a notification to the seller with the broker's note

### Integration with Extraction Pipeline

- When a document is uploaded, it's also added to the listing's OpenAI vector store (same pattern as buy-side)
- When all required docs are uploaded → listing stage auto-advances to `docs_complete`
- Extracted data available for financial normalisation (Feature 3) and CIM generation (Feature 5)

## Database Schema

```sql
CREATE TABLE listing_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  document_type text NOT NULL,
  label text NOT NULL,
  required boolean DEFAULT true,
  status text DEFAULT 'requested' CHECK (status IN ('requested', 'uploaded', 'reviewed', 'flagged')),
  broker_notes text,
  file_path text,
  file_name text,
  file_size integer,
  uploaded_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE listing_chase_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  chase_type text CHECK (chase_type IN ('reminder', 'missing_docs', 'escalation')),
  sent_at timestamptz DEFAULT now(),
  channel text DEFAULT 'email',
  details jsonb
);

-- RLS: seller sees their listing's docs, broker org sees all
ALTER TABLE listing_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE listing_chase_log ENABLE ROW LEVEL SECURITY;
```

## Tech Notes

- Reuse existing Supabase Storage setup from buy-side
- Chase emails: Supabase edge function on a daily cron, or a simple scheduled job
- Vector store indexing: reuse the existing OpenAI file upload + indexing pattern from buy-side `lib/ai/`
- Consider a webhook on upload to trigger indexing automatically
