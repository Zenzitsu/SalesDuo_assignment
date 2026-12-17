# AI-Powered Amazon Listing Optimizer (In-Memory Prototype)

Full-stack prototype that fetches live Amazon product listings by ASIN (`amazon.com` and `amazon.in`), optimizes the product title, Item Highlights, feature bullets, description, and search keywords using Groq structured JSON outputs, enforces Amazon listing compliance rules server-side, and stores every run as an immutable version in backend memory.

---

## 1. Architecture & Folder Structure

```mermaid
flowchart LR
  U[User] --> FE[React App on Vercel]
  FE -->|REST JSON| API[Express API]
  API --> F[Fetcher Service]
  F -->|1. direct| AMZ[Amazon Product Page]
  F -->|2. fallback| SP[ScraperAPI] --> AMZ
  API --> AI[Groq AI Service] --> G[Groq API]
  API --> MEM[(In-Memory Store)]
```

**Layer rule:** `routes -> controllers -> services -> repositories`. Repositories manage the in-memory store (`memoryStore` in `src/config/db.js`); only services call external APIs (Amazon, ScraperAPI, Groq).

```text
SalesDuo/
├── README.md
├── plan.md
├── .gitignore
├── backend/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js
│       ├── app.js
│       ├── config/
│       ├── routes/
│       ├── controllers/
│       ├── services/
│       ├── repositories/
│       ├── middleware/
│       └── utils/
└── frontend/
    ├── package.json
    ├── .env.example
    ├── vercel.json
    └── src/
```

---

## 2. Local Setup

### Prerequisites

- Node.js 20+ (tested on Node 26)
- A [Groq](https://console.groq.com/) API key
- Optional: a [ScraperAPI](https://www.scraperapi.com/) key for scraping fallback when Amazon blocks direct requests

### 1) Install dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2) Configure `.env`

Copy `.env.example` in both `backend/` and `frontend/`:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Edit `backend/.env` with your `GROQ_API_KEY` (and optional `SCRAPER_API_KEY`). No database setup is required.

### 3) Start both servers

```bash
# Terminal 1: Backend API (http://localhost:4000)
cd backend
npm run dev

# Terminal 2: Frontend Vite dev server (http://localhost:5173)
cd frontend
npm run dev
```

### 4) Run backend unit tests

```bash
cd backend
npm test
```

---

## 3. Data-Fetching Approach, Fallbacks & Limitations

1. **Direct HTTP fetch (`direct.provider.js`)**: Requests `https://www.{marketplace}/dp/{ASIN}` (validated 10-char ASIN + marketplace allow-list) with browser-like headers, a 10-second timeout, and one automatic retry.
2. **Block detection (`blockDetector.js`)**: Flags HTTP `403` / `429` / `503`, CAPTCHA / "Robot Check" markup, or `200` responses missing `#productTitle` / `meta[name="title"]`.
3. **ScraperAPI fallback (`scraperapi.provider.js`)**: When direct fetching is blocked and `SCRAPER_API_KEY` is configured, fetches the same URL through ScraperAPI (`country_code=us` or `in`) and feeds the HTML through the same Cheerio parser (`parser.js`).
4. **Emergency Manual Fallback**: If both automated fetch paths are blocked (`FETCH_BLOCKED`), the UI surfaces a manual paste form and labels those saved runs `fetchSource: 'manual'`.

---

## 4. API Endpoints

| Method & Path | Purpose |
|---|---|
| `GET /api/health` | Service + in-memory storage check |
| `POST /api/optimizations` | Body `{ asin, marketplace, manualInput? }` — fetch, optimize, validate, store in memory |
| `GET /api/optimizations/:id` | Fetch one saved optimization run |
| `GET /api/products` | List all optimized ASINs in memory with run counts and latest run metadata |
| `GET /api/products/:asin/runs?marketplace=` | List version history for an ASIN, newest first |

---

## 5. Prototype Trade-offs

- **Ephemeral in-memory storage:** Runs and version history are stored in Node.js process memory (`memoryStore`), so restarting the backend clears stored runs.
- **No external database required:** Zero SQL or migration setup—ideal for quick prototyping and single-instance demos.
