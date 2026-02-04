# Sell-Side Product Roadmap

## Vision

Tech-enabled business brokerage. Half the fee, half the time.

Traditional brokers charge 10% and take 12+ months because the process is manual: chasing documents over email, hand-crafting CIMs in Word, sending NDAs as PDF attachments, tracking buyers in spreadsheets. We automate the commodity work so the broker can focus on what actually matters — relationships, negotiation, and getting deals closed.

The buy-side app helps buyers find and evaluate acquisitions. The sell-side app helps sellers list and sell their businesses. Together, they create a two-sided marketplace with network effects: more buyers makes listings more valuable, more listings attracts more buyers.

## Current State

- **Buy-side MVP:** Complete. Buyers can register, define Buy Boxes, evaluate deals via AI-powered IC memos. In use by RBO founders.
- **Sell-side:** Not started. Specs complete for all three tiers (13 features). Shared Supabase backend ready.
- **First deals:** RBO companies will be the first listings — we eat our own cooking.

## Phase 1: Core Listing Engine (Feb–Mar 2026)

**Goal:** List the first RBO companies. Broker can take a business from intake to published CIM.

| # | Feature | Description |
|---|---------|-------------|
| 1 | [Seller Portal & Intake](features/01-seller-portal.md) | Invite link, intake form, seller dashboard |
| 2 | [Document Collection](features/02-document-collection.md) | Upload portal, checklist, chase emails |
| 3 | [Financial Normalisation](features/03-financial-normalisation.md) | AI-powered SDE recast with broker review |
| 4 | [Valuation Engine](features/04-valuation-engine.md) | Industry multiples, valuation range, factors |
| 5 | [CIM Generator](features/05-cim-generator.md) | AI-generated CIM + anonymised teaser |

**Definition of done:** Broker creates a listing, seller uploads documents, system normalises financials, generates a valuation range and CIM. Broker reviews and publishes. CIM is ready to share with buyers.

**What's manual in Phase 1:**
- NDA sent as a PDF email attachment
- CIM shared as a PDF email attachment
- Buyer tracking in a spreadsheet or the broker's head
- Marketplace listings posted manually

## Phase 2: Digital Deal Flow (Apr–May 2026)

**Goal:** End-to-end digital flow from buyer enquiry through to CIM access. No more email ping-pong for NDAs and document sharing.

| # | Feature | Description |
|---|---------|-------------|
| 6 | [Buyer Qualification & Scoring](features/06-buyer-qualification.md) | Enquiry form, AI scoring, qualification pipeline |
| 7 | [NDA Workflow + Auto-Share CIM](features/07-nda-workflow.md) | E-signature, auto-share CIM on NDA sign |
| 8 | [Buyer Q&A Agent](features/08-buyer-qa-agent.md) | AI answers buyer questions from listing docs |
| 9 | [Data Room with Tiered Access](features/09-data-room.md) | Tiered documents, activity logging, watermarking |

**Definition of done:** Buyer finds a listing, submits enquiry, gets scored, signs NDA, receives CIM automatically, asks questions via AI agent, and accesses tiered documents in a data room. Broker monitors the pipeline without manual email work.

**What this unlocks:**
- 10x faster buyer onboarding (minutes, not days of back-and-forth)
- Buyer activity data (who's engaged, who's not)
- Broker intel from Q&A logs (what are buyers worried about?)
- Audit trail for every document share and NDA

## Phase 3: Scale & Network Effects (Jun–Aug 2026)

**Goal:** Handle multiple concurrent deals efficiently. Connect buy-side and sell-side for marketplace effects.

| # | Feature | Description |
|---|---------|-------------|
| 10 | [Offer Management & Comparison](features/10-offer-management.md) | Structured offers, comparison, counter-offer tracking |
| 11 | [Marketplace Listing Management](features/11-marketplace-listings.md) | Multi-site publishing, enquiry source tracking |
| 12 | [Buyer-Seller Matching](features/12-buyer-seller-matching.md) | Score listings against Buy Boxes, proactive notifications |
| 13 | [Broker Operations Dashboard](features/13-broker-dashboard.md) | Pipeline, metrics, revenue forecast, task management |

**Definition of done:** Broker manages 10+ active listings from a single dashboard. Offers are tracked and compared side-by-side. Listings are syndicated across marketplaces. Buy-side buyers automatically see relevant new listings. Pipeline metrics tell the broker what's working.

**What this unlocks:**
- One broker can manage 3-5x more deals than a traditional broker
- Network effects: buy-side buyers matched to sell-side listings
- Data-driven brokerage: which marketplaces convert, which deal stages bottleneck
- Foundation for multi-broker teams

## Success Metrics

| Metric | Target (Year 1) | How Measured |
|--------|-----------------|--------------|
| Deals closed | 10+ | Listings reaching `sold` stage |
| Time to CIM | < 2 weeks from intake | Average `intake` → `cim_draft` duration |
| Enquiries per listing | 10+ qualified | `listing_enquiries` with status ≥ `qualified` |
| Listing-to-sale conversion | > 60% | `sold` / (`sold` + `withdrawn`) |
| Commission revenue | $200K+ | Sum of commission on closed deals |
| Buyer-seller match rate | > 30% of enquiries from matching | Enquiry source tracking |
| Buyer NDA turnaround | < 24 hours | NDA sent → signed duration |

## Non-Goals (For Now)

- **Multi-tenancy / SaaS.** This is built for one brokerage (ours). Not licensing it to other brokers yet.
- **Buyer CRM.** Buy-side app handles buyer profiles. Sell-side doesn't duplicate buyer management.
- **Legal / compliance automation.** We generate NDAs and CIMs, not contracts of sale. Legal work stays with lawyers.
- **Formal valuations.** Rule-of-thumb only. Accredited valuations are referred out.
- **International expansion.** AU market only. Industry multiples, tax structures, and marketplace integrations are AU-specific.
- **Mobile app.** Responsive web is sufficient. No native iOS/Android app.
- **DocuSign integration.** Simple e-signature first. DocuSign is a nice-to-have, not a blocker.
- **Marketplace API integrations.** Manual copy-paste in Phase 3, API integration only if volume justifies it.
