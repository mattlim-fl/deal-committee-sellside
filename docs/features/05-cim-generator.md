# Feature 5: CIM Generator

## Summary

AI-generated Confidential Information Memorandum (CIM) and anonymised teaser from the listing data, uploaded documents, and normalised financials. Broker reviews and edits before publishing.

## Users

- **System** — generates draft teaser and CIM
- **Nigel** (broker) — reviews, edits sections, publishes
- **Jane** (buyer) — receives the published CIM after NDA (manual for now, automated in Tier 2)

## Functional Requirements

### Teaser (1-page, anonymised)

**Purpose:** Shared publicly on listing sites and with prospective buyers before NDA.

**Auto-generated content:**
- Industry and sub-category
- Location (region only — e.g. "Sydney Metro", not street address)
- Revenue (rounded)
- Normalised SDE
- Asking price or "Offers invited"
- Brief business description (2-3 sentences, no identifying details)
- Key highlights (3-5 bullet points)
- How to enquire / next steps

**Constraints:**
- No business name, ABN, or identifying details
- No customer names, supplier names, or staff names
- Location at region level only

**Broker controls:**
- Edit any field before publishing
- Preview as PDF
- Publish → generates shareable PDF

### CIM (3-5 pages, full detail)

**Purpose:** Shared with qualified buyers after NDA. This is the core sales document.

**Sections:**

| # | Section | Source |
|---|---------|--------|
| 1 | Executive Summary | All listing data — AI synthesis |
| 2 | Business Overview | Intake form + uploaded docs (history, products/services, market position) |
| 3 | Financial Summary | Normalised financials (revenue, SDE, trend, key metrics, add-back summary) |
| 4 | Operations | Intake + docs (team, key roles, owner involvement, premises, lease, assets) |
| 5 | Growth Opportunity | AI analysis of docs + market context (what a new owner could do) |
| 6 | Deal Terms | Listing data (asking price, proposed structure, transition support, non-compete) |

**Broker controls:**
- Each section is independently editable
- Regenerate individual sections without losing edits to others
- Reorder sections (drag & drop)
- Add/remove sections
- Preview full CIM as PDF
- Publish → version is locked and trackable

### Version Tracking

- Each publish creates a new version
- Track which version was shared with which buyer (manual note for MVP, automated in Tier 2)
- Previous versions accessible for reference

### PDF Export

- Branded template (Deal Committee logo, professional layout)
- Teaser: single page
- CIM: multi-page with table of contents
- Include disclaimer / confidentiality notice on every page

## Database Schema

```sql
CREATE TABLE listing_generated_docs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  doc_type text NOT NULL CHECK (doc_type IN ('teaser', 'cim')),
  version integer NOT NULL DEFAULT 1,
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  content jsonb NOT NULL,
  ai_generated_at timestamptz DEFAULT now(),
  broker_edited_at timestamptz,
  published_at timestamptz,
  UNIQUE(listing_id, doc_type, version)
);

ALTER TABLE listing_generated_docs ENABLE ROW LEVEL SECURITY;
```

### `content` JSON Structure (CIM)

```json
{
  "sections": [
    {
      "key": "executive_summary",
      "title": "Executive Summary",
      "content": "Markdown content...",
      "ai_generated": true,
      "broker_edited": false
    },
    {
      "key": "business_overview",
      "title": "Business Overview",
      "content": "Markdown content...",
      "ai_generated": true,
      "broker_edited": true
    }
  ],
  "metadata": {
    "business_name": "Bob's Plumbing Pty Ltd",
    "confidentiality_notice": "This document is confidential..."
  }
}
```

### `content` JSON Structure (Teaser)

```json
{
  "industry": "Plumbing / Trades",
  "location": "Sydney Metro",
  "revenue": 2500000,
  "sde": 450000,
  "asking_price": 1450000,
  "description": "Established residential plumbing business...",
  "highlights": [
    "15+ years trading history",
    "15 employees with stable workforce",
    "Growing revenue (15% YoY)",
    "Diversified customer base"
  ],
  "contact_instructions": "Contact Nigel at..."
}
```

## AI Prompt Approach

**Input:**
- Listing intake data
- Normalised financials (from Feature 3)
- Uploaded document text (via vector store — same pattern as buy-side extraction)
- Valuation data (from Feature 4)

**Tone:**
- Professional, concise, factual
- Not salesy — buyers trust honest CIMs more than marketing fluff
- Surface risks and considerations alongside strengths
- "3 pages not 80" — brevity is a feature, not a limitation

**Constraints:**
- Never fabricate data — only use what's in the documents
- Flag sections where data is insufficient: "Limited information available — broker to supplement"
- Teaser must never leak identifying information
- CIM should reference source documents where possible

## UX Notes

- CIM editor should feel like a document editor, not a form
- Rich text editing per section (markdown → rendered preview)
- Side-by-side: edit on left, PDF preview on right
- "Regenerate this section" button per section (uses latest data, doesn't touch other sections)
- Clear visual distinction between AI-generated and broker-edited content
