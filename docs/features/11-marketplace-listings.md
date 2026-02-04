# Feature 11: Marketplace Listing Management

## Summary

Manage external marketplace listings from one place. Generate listing copy from existing teaser/CIM content, track which sites each listing is on, and monitor which marketplaces are generating enquiries.

## Users

- **Nigel** (broker) — publishes listings to marketplaces, tracks performance
- **System** — auto-generates listing copy, tracks enquiry sources

## Functional Requirements

### Supported Marketplaces (AU Focused)

| Marketplace | URL | Notes |
|-------------|-----|-------|
| BizBuySell | bizbuysell.com.au | Largest AU marketplace |
| Seek Business | seekbusiness.com.au | Strong brand, good traffic |
| BusinessesForSale | businessesforsale.com | International + AU |

More can be added over time. Each marketplace has its own field requirements.

### Listing Copy Generation

- AI generates marketplace-ready listing copy from the published teaser (Feature 5)
- Adapts to each marketplace's typical format/length:

| Marketplace | Title Length | Description Length | Format |
|-------------|-------------|-------------------|--------|
| BizBuySell | 80 chars | 2000 chars | Plain text + bullets |
| Seek Business | 100 chars | 3000 chars | Rich text |
| BusinessesForSale | 100 chars | 5000 chars | Rich text |

- Broker can edit generated copy before using it
- Copy stored per marketplace per listing

### Publishing Workflow (Phase 1 — Manual)

1. Broker clicks "Prepare for [marketplace]"
2. System generates listing copy from teaser
3. Broker reviews/edits
4. Broker copies text and manually posts on the marketplace site
5. Broker pastes back the marketplace listing URL
6. Status: `draft` → `posted` (with URL)

### Publishing Workflow (Phase 2 — API Integration)

- Direct API integration with marketplaces that support it
- One-click publish from the app
- Auto-sync updates (price changes, status changes)
- Phase 2 — not in initial build, depends on marketplace API availability

### Status Management

| Listing Stage | Marketplace Action |
|---------------|--------------------|
| `listed` | Publish to marketplaces |
| `under_offer` | Update to "Under Offer" or pause listing |
| `sold` | Remove from all marketplaces |
| `withdrawn` | Remove from all marketplaces |

- Broker gets a reminder to update marketplace listings when listing stage changes
- In Phase 2 (API), these updates happen automatically

### Enquiry Source Tracking

- Enquiry form (Feature 6) includes "How did you find this listing?" field
- Source data aggregated per listing:

| Marketplace | Enquiries | Qualified | Conversion |
|-------------|-----------|-----------|------------|
| BizBuySell | 12 | 4 | 33% |
| Seek Business | 8 | 3 | 38% |
| Referral | 3 | 2 | 67% |
| Other | 2 | 0 | 0% |

- Helps broker allocate listing spend and decide where to post

## Database Schema

```sql
CREATE TABLE listing_marketplace_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  marketplace text NOT NULL CHECK (marketplace IN ('bizbuysell', 'seek_business', 'businesses_for_sale', 'other')),
  status text DEFAULT 'draft' CHECK (status IN ('draft', 'posted', 'paused', 'removed')),
  generated_title text,
  generated_description text,
  edited_title text,
  edited_description text,
  marketplace_url text,
  marketplace_listing_id text,  -- external ID for API integration
  posted_at timestamptz,
  paused_at timestamptz,
  removed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(listing_id, marketplace)
);

CREATE INDEX idx_marketplace_posts_listing ON listing_marketplace_posts(listing_id);

ALTER TABLE listing_marketplace_posts ENABLE ROW LEVEL SECURITY;
```

### Generated Listing Copy JSON (Intermediate)

```json
{
  "marketplace": "bizbuysell",
  "title": "Established Plumbing Business — Sydney Metro — $1.45M",
  "description": "Well-established residential plumbing business with 15+ years of trading history...",
  "highlights": [
    "Revenue $2.5M with consistent growth",
    "15 employees, experienced team in place",
    "Long-term lease secured",
    "Owner willing to assist with transition"
  ],
  "category": "Trades / Services",
  "price": 1450000,
  "revenue": 2500000,
  "location": "Sydney Metro, NSW"
}
```

## Tech Notes

- Listing copy generation: straightforward AI prompt using teaser data as input
- Phase 1 is copy-paste — no API integration needed
- Store both generated and edited copy (broker may customise per marketplace)
- Enquiry source tracking: aggregate query on `listing_enquiries.source` grouped by listing

## UX Notes

- Marketplace tab on listing detail page
- Card per marketplace: status badge, title preview, link to live listing
- "Generate listing" button → shows editable preview → "Mark as posted" + paste URL
- Dashboard summary: how many listings on how many sites, total enquiries per source
- Visual indicator when listing stage changes but marketplaces haven't been updated
