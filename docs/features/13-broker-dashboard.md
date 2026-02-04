# Feature 13: Broker Operations Dashboard

## Summary

Single-pane-of-glass view of all active listings across the brokerage. Pipeline by stage, revenue forecast, key metrics, and task management. This lives in the main (buy-side) app as a new section — brokers shouldn't switch between apps to manage their business.

## Users

- **Nigel** (broker) — daily working view of all deals
- **Future:** team view for multi-broker firms (not in MVP)

## Functional Requirements

### Pipeline View

Visual pipeline showing all listings by stage:

```
intake → docs_pending → docs_complete → cim_draft → listed → under_offer → sold
                                                                           ↓
                                                                       withdrawn
```

- Each listing as a card showing: business name, industry, asking price, days in stage, key alert
- Drag to rearrange within columns (cosmetic — stage changes via listing detail)
- Filter by: industry, price range, date range
- Sort by: date created, days in stage, asking price

### Pipeline Summary

| Stage | Count | Total Value |
|-------|-------|-------------|
| Intake | 3 | $4.2M |
| Docs Pending | 2 | $2.8M |
| Listed | 5 | $7.1M |
| Under Offer | 2 | $3.5M |
| **Total Active** | **12** | **$17.6M** |
| Sold (YTD) | 4 | $5.2M |

### Revenue Forecast

Probability-weighted revenue by stage:

| Stage | Probability | Pipeline Value | Weighted Revenue |
|-------|-------------|----------------|------------------|
| Intake | 10% | $4.2M | $420K |
| Docs Pending | 15% | $2.8M | $420K |
| CIM Draft | 25% | $0 | $0 |
| Listed | 30% | $7.1M | $2.1M |
| Under Offer | 60% | $3.5M | $2.1M |
| **Forecast** | | | **$5.0M** |

- Revenue = commission on deal value (configurable %, default 5%)
- Probabilities are configurable per org (brokers know their conversion rates)
- Forecast displayed as: "Expected revenue: $250K based on current pipeline"

### Key Metrics

| Metric | Calculation |
|--------|-------------|
| Average days to CIM | Mean time from intake to `cim_draft` stage |
| Average days to list | Mean time from intake to `listed` stage |
| Average days to close | Mean time from `listed` to `sold` |
| Conversion rate (list → sold) | Listings that reached `sold` / listings that reached `listed` |
| Enquiries per listing | Average `listing_enquiries` count per active listing |
| Qualification rate | Qualified enquiries / total enquiries |
| Revenue YTD | Commission earned on sold listings this year |
| Deals closed YTD | Count of listings reaching `sold` this year |

- Metrics shown as cards with sparkline trends (this month vs last month)
- Filter by time period: this month, this quarter, this year, all time

### Task Management

Per-listing tasks and reminders:

| Task Type | Trigger | Example |
|-----------|---------|---------|
| Follow up seller | Manual or system | "Chase Bob for outstanding tax returns" |
| Review financials | Auto on docs_complete | "Financials ready for review" |
| Review CIM | Auto on CIM generation | "CIM draft ready — review before publishing" |
| Follow up buyer | Manual | "Call Jane re: NDA — hasn't signed in 5 days" |
| Update marketplace | Auto on stage change | "Listing moved to Under Offer — update BizBuySell" |
| Overdue NDA | Auto | "Mike received NDA 7 days ago, hasn't signed" |

**Task statuses:** `pending` → `done` / `snoozed` / `dismissed`

- Tasks shown as a combined list across all listings, sorted by urgency
- Per-listing: task list on the listing detail page
- Overdue tasks highlighted (red) on the dashboard

### Listing Quick Actions

From the dashboard, broker can:

- Click into any listing → full detail page
- See unread enquiries badge per listing
- See flagged Q&A questions badge per listing
- See unsigned NDAs count per listing
- Quick status: how many buyers at each stage per listing

## Database Schema

```sql
-- Broker tasks
CREATE TABLE listing_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  org_id uuid REFERENCES organizations(id) NOT NULL,
  assigned_to uuid,  -- broker user id (for future multi-broker support)
  task_type text NOT NULL,
  title text NOT NULL,
  description text,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'snoozed', 'dismissed')),
  due_date date,
  snoozed_until date,
  auto_generated boolean DEFAULT false,
  source_type text,  -- 'listing', 'enquiry', 'nda', 'document', etc.
  source_id uuid,    -- reference to the record that triggered this task
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_listing_tasks_org ON listing_tasks(org_id);
CREATE INDEX idx_listing_tasks_status ON listing_tasks(status) WHERE status = 'pending';
CREATE INDEX idx_listing_tasks_due ON listing_tasks(due_date) WHERE status = 'pending';

ALTER TABLE listing_tasks ENABLE ROW LEVEL SECURITY;

-- Dashboard metrics are computed from existing tables:
-- listings (pipeline, stages, dates)
-- listing_enquiries (enquiry counts, qualification rates)
-- listing_ndas (NDA tracking)
-- listing_offers (offer tracking)
-- No additional tables needed for metrics — use views or computed at query time
```

### Dashboard Metrics View (Materialised or Computed)

```sql
-- Example: pipeline summary
CREATE OR REPLACE VIEW v_pipeline_summary AS
SELECT
  l.org_id,
  l.stage,
  COUNT(*) as listing_count,
  SUM(COALESCE(l.asking_price, 0)) as total_value,
  AVG(EXTRACT(EPOCH FROM (now() - l.updated_at)) / 86400)::integer as avg_days_in_stage
FROM listings l
WHERE l.stage NOT IN ('sold', 'withdrawn')
GROUP BY l.org_id, l.stage;

-- Example: broker metrics
CREATE OR REPLACE VIEW v_broker_metrics AS
SELECT
  l.org_id,
  COUNT(*) FILTER (WHERE l.stage = 'sold' AND l.updated_at >= date_trunc('year', now())) as deals_closed_ytd,
  AVG(EXTRACT(EPOCH FROM (l.updated_at - l.created_at)) / 86400)::integer
    FILTER (WHERE l.stage = 'sold') as avg_days_to_close,
  (SELECT COUNT(*) FROM listing_enquiries le WHERE le.listing_id = ANY(ARRAY_AGG(l.id)))::numeric
    / NULLIF(COUNT(*), 0) as avg_enquiries_per_listing
FROM listings l
GROUP BY l.org_id;
```

## Tech Notes

- Dashboard lives in the buy-side (main) app, not the sell-side portal
- Queries are cross-table on the shared Supabase project — no API calls needed
- Auto-generated tasks: created by database triggers or edge functions when events occur (e.g. all docs uploaded → "Review financials" task)
- Task snooze: sets `snoozed_until` date, task reappears on that date
- Consider materialised views for metrics if query performance becomes an issue

## UX Notes

- Dashboard is the broker's home page — should load fast with key info at a glance
- Pipeline: Kanban board or horizontal pipeline (like a CRM)
- Metrics: top-of-page cards with key numbers, expandable for detail
- Tasks: right sidebar or bottom section, filterable by listing
- Click anything → goes to the relevant listing detail page
- Mobile: simplified view — task list + pipeline count, not full Kanban
