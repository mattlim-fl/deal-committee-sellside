# Feature 8: Buyer Q&A Agent

## Summary

Conversational AI agent scoped to a specific listing's documents. Buyers ask questions about the deal after receiving the CIM, and the AI answers from the uploaded docs with citations. Questions the AI can't answer are flagged for the broker.

## Users

- **Jane** (buyer) — asks questions about the business after reviewing CIM
- **Nigel** (broker) — monitors query log, answers flagged questions, gains intel on buyer interests
- **System** — answers from documents via OpenAI vector store (same infra as buy-side)

## Functional Requirements

### Conversational Interface

- Lightweight chat UI scoped to one listing
- Access: buyer clicks link from CIM access page or data room (Feature 9)
- Auth: same token-based access as CIM sharing (Feature 7) — no login required
- Persistent conversation history per buyer per listing

### AI Answering

**Source material:**
- Published CIM content
- All uploaded listing documents (via existing OpenAI vector store per listing)
- Normalised financials (Feature 3)
- Listing intake data

**Response requirements:**
- Every answer must include source citations (document name + relevant section)
- If the answer isn't clearly supported by documents, respond with: "I don't have enough information to answer this. I've flagged your question for the broker."
- No speculation, no external data, no hallucination
- Same conservative AI philosophy as buy-side

**Example interactions:**

> **Jane:** What's the lease situation?
>
> **AI:** The business operates from a leased premises at [address]. The current lease runs until March 2028 with a 5-year renewal option. Annual rent is $85,000 with CPI increases. *(Source: Lease Agreement, uploaded 15 Mar 2026)*

> **Jane:** Has the business ever been sued?
>
> **AI:** I don't have information about legal proceedings in the uploaded documents. I've flagged this question for the broker, who can provide more detail.

### Flagged Questions

- Questions the AI can't answer → auto-flagged for broker review
- Broker sees flagged questions in their listing dashboard
- Broker can respond directly (typed response, attributed to broker)
- Buyer sees broker's response in the conversation thread

### Query Log (Broker View)

Broker can see all queries across all buyers for a listing:

| Time | Buyer | Question | Answered By | Flagged |
|------|-------|----------|-------------|---------|
| 10:32 | Jane | What's the lease situation? | AI | No |
| 10:35 | Jane | Has the business ever been sued? | Broker | Yes |
| 11:20 | Mike | What's the staff turnover rate? | AI | No |

**Why this matters:** The query log is actionable intel. If every buyer asks about customer concentration, that's a risk Nigel should address in the CIM. If Jane is asking detailed operational questions, she's serious.

### Conversation Boundaries

- AI only answers about the specific listing — no general business advice
- Cannot compare with other listings or businesses
- Cannot provide legal, tax, or financial advice
- Standard disclaimer shown at start of conversation

## Database Schema

```sql
CREATE TABLE listing_queries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id uuid REFERENCES listings(id) NOT NULL,
  enquiry_id uuid REFERENCES listing_enquiries(id),  -- null if anonymous access
  buyer_name text NOT NULL,
  buyer_email text NOT NULL,
  question text NOT NULL,
  answer text,
  answered_by text DEFAULT 'ai' CHECK (answered_by IN ('ai', 'broker')),
  sources jsonb,  -- citations array
  flagged boolean DEFAULT false,
  broker_response text,
  broker_responded_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX idx_listing_queries_listing ON listing_queries(listing_id);
CREATE INDEX idx_listing_queries_flagged ON listing_queries(flagged) WHERE flagged = true;

ALTER TABLE listing_queries ENABLE ROW LEVEL SECURITY;
```

### `sources` JSON Structure

```json
[
  {
    "document": "Lease Agreement",
    "section": "Term and Renewal",
    "excerpt": "The lease term is 5 years commencing..."
  },
  {
    "document": "CIM v2",
    "section": "Operations",
    "excerpt": "The business operates from leased premises..."
  }
]
```

## Tech Notes

- Reuse existing OpenAI vector store per listing (same as buy-side document search)
- System prompt includes listing context + instruction to cite sources + conservative answering rules
- Conversation stored per buyer — they can return and continue
- Rate limit: 20 questions per buyer per day (prevent abuse)
- No streaming needed in MVP — simple request/response is fine

## UX Notes

- Chat UI should be dead simple — text input, message bubbles, source links
- Sources shown as collapsible citations under each answer
- Flagged questions: buyer sees "I've passed this to the broker" message
- Broker response appears in conversation with "Broker" attribution
- Broker dashboard: badge on listing showing count of unresolved flagged questions
