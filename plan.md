# plan.md: AI-Powered Amazon Listing Optimizer

**Deadline:** 17 December 2026, 3:00 PM IST. **Target submission:** 1:00 PM IST.
**Deliverables:** public GitHub repo, live URL, 5–10 minute screen and voice recording.

---

## 1. Requirement analysis

| Requirement | How we meet it | Priority |
|---|---|---|
| Enter an ASIN | Validated input (10 characters, A–Z and 0–9) with marketplace selector | Must |
| Fetch title, bullets, description | Node fetcher with fallback chain and Cheerio parser | Must |
| AI title, bullets, description, 3–5 keywords | Groq (with JSON schema) + server-side validation | Must |
| Side-by-side comparison | Two-column React view, stacked on mobile | Must |
| Save every run in MySQL | Two tables, versioned per product | Must |
| History view | Runs per ASIN, open any version, compare | Must |
| README, `.env.example`, migrations | Written alongside the build | Must |
| Item Highlights, compliance warnings, copy buttons | Small extras that show domain knowledge | Should |
| Login, queues, Docker, TypeScript | Out of scope | Skip |

**Traps to avoid**

1. Amazon often blocks requests from cloud servers, so a fetcher that works on your laptop may fail once deployed. Test this first.
2. Amazon titles outside media categories are now limited to 75 characters, with up to 125 more in a separate Item Highlights field (since 27 July 2026). Do not prompt for 200-character titles.
3. The AI must not invent features, sizes, certifications or warranties.
4. Aiven's free MySQL, a common choice in older tutorials, is being retired.

---

## 2. Architecture

```mermaid
flowchart LR
  U[User] --> FE[React app on Vercel]
  FE -->|REST JSON| API[Express API on Railway]
  API --> F[Fetcher service]
  F -->|1. direct| AMZ[Amazon product page]
  F -->|2. fallback| SP[ScraperAPI] --> AMZ
  API --> AI[AI service] --> G[Groq API]
  API --> DB[(MySQL on Railway)]
```

**Flow of one run**

1. React sends the ASIN and marketplace to the API.
2. The API validates the input and applies a rate limit.
3. The fetcher gets the HTML, detects blocks and parses the fields.
4. The AI service builds the prompt, calls Groq and validates the JSON.
5. The repository saves the original and optimized content in one transaction.
6. The API returns the saved run, and React shows the comparison.

**Layer rule:** routes → controllers → services → repositories. Only repositories contain SQL. Only services call external systems.

---

## 3. Technology choices

| Area | Choice | Reason |
|---|---|---|
| Frontend | React + Vite, React Router, plain CSS modules | Fast setup, little to explain |
| Backend | Node.js + Express | Matches the required stack |
| Scraping | axios + Cheerio | Light enough for a small server; a headless browser is not |
| Scrape fallback | ScraperAPI | Amazon costs 5 credits per request; 1,000 free credits a month is about 200 fetches |
| AI | Groq with `openai/gpt-oss-120b`, fallback `openai/gpt-oss-20b` (`groq-sdk`) | Both support strict JSON schema output; keep model names in `.env` |
| Validation | zod | One schema checks requests and AI output |
| Database | MySQL with `mysql2`, raw parameterized SQL | Reviewers can read your queries |
| Hosting | Vercel (frontend), Railway (API and MySQL) | Real MySQL next to the API |

---

## 4. Project folder structure

```text
amazon-listing-optimizer/
├── README.md
├── plan.md
├── .gitignore
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── db/
│   │   ├── migrations/
│   │   │   └── 001_init.sql
│   │   └── migrate.js
│   ├── src/
│   │   ├── server.js
│   │   ├── app.js
│   │   ├── config/
│   │   │   ├── env.js
│   │   │   └── db.js
│   │   ├── routes/
│   │   │   ├── optimization.routes.js
│   │   │   └── product.routes.js
│   │   ├── controllers/
│   │   │   ├── optimization.controller.js
│   │   │   └── product.controller.js
│   │   ├── services/
│   │   │   ├── optimization.service.js
│   │   │   ├── amazon/
│   │   │   │   ├── fetcher.js
│   │   │   │   ├── providers/
│   │   │   │   │   ├── direct.provider.js
│   │   │   │   │   └── scraperapi.provider.js
│   │   │   │   ├── parser.js
│   │   │   │   ├── selectors.js
│   │   │   │   └── blockDetector.js
│   │   │   └── ai/
│   │   │       ├── groq.client.js
│   │   │       ├── prompt.js
│   │   │       ├── schema.js
│   │   │       └── compliance.js
│   │   ├── repositories/
│   │   │   ├── product.repository.js
│   │   │   └── run.repository.js
│   │   ├── middleware/
│   │   │   ├── validate.js
│   │   │   ├── rateLimit.js
│   │   │   └── errorHandler.js
│   │   └── utils/
│   │       ├── AppError.js
│   │       └── logger.js
│   └── tests/
│       ├── fixtures/
│       ├── parser.test.js
│       └── compliance.test.js
└── frontend/
    ├── package.json
    ├── .env.example
    ├── vercel.json
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api/client.js
        ├── pages/
        │   ├── OptimizePage.jsx
        │   ├── HistoryPage.jsx
        │   └── RunDetailPage.jsx
        ├── components/
        │   ├── AsinForm.jsx
        │   ├── ProgressState.jsx
        │   ├── ComparisonView.jsx
        │   ├── FieldCompare.jsx
        │   ├── KeywordChips.jsx
        │   ├── ComplianceNotes.jsx
        │   ├── HistoryList.jsx
        │   └── ErrorBanner.jsx
        ├── hooks/useOptimize.js
        └── styles/
```
