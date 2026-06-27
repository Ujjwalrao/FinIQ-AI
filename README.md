# FinIQ — Full Stack (Phase 3: Frontend ↔ Backend Integration)

This is the complete FinIQ app: 20 formula-based calculators (React) wired up to a
10-model FastAPI ML backend, with a natural-language search bar and a standalone
"AI Insights" dashboard.

## Running locally — both servers

You need two terminals.

**Terminal 1 — backend:**
```bash
cd backend
python3 -m venv venv && source venv/bin/activate    # Windows: venv\Scripts\activate
pip install -r requirements.txt
python models/scripts/train_all.py                  # ~1-2 minutes, trains all 10 models
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 — frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**. The frontend's API client defaults to
`http://localhost:8000` with no configuration needed — see `frontend/.env.example`
if your backend runs somewhere else (copy it to `.env.local` and edit
`VITE_API_BASE_URL`).

## What Phase 3 added

### 1. NLP search bar (top navbar, always visible)
Type a question in plain English — `"what's my EMI for 30 lakh at 8.5% for 20
years"` — and it parses your intent + numbers (via `/api/nlp/parse`) and jumps you
straight to the right calculator with those values pre-filled.

### 2. Inline "AI" widgets inside relevant calculators
A few calculators now have a navy/gold "AI Insight" panel embedded below their
chart, calling the backend live as you adjust inputs (debounced ~600ms so it
doesn't spam the API while you drag a slider):

| Calculator | Widget | Model used |
|---|---|---|
| EMI, Home Loan, Car Loan, Personal Loan | Loan Approval Estimate | Random Forest / XGBoost |
| SIP, Lumpsum, Goal-based Investment | AI Risk Profile | K-Means clustering |
| Net Worth | AI Spending Check | Isolation Forest |

### 3. Standalone "AI Insights" page (`/ai-insights`)
A dedicated dashboard — linked prominently from the home page and the sidebar —
where you can try the remaining 6 models directly, independent of any calculator:
Portfolio Optimizer, Price Forecasting, Market Sentiment, Fund Recommendations,
Credit Score Predictor, and Expense Forecaster.

## New frontend files (Phase 3)

```
frontend/src/
├── lib/
│   ├── api.js               # One function per backend endpoint (fetch wrapper)
│   ├── useMLPrediction.js   # Debounced hook used by every inline AI widget
│   └── useNLPPrefill.js     # Reads NLP search-bar results passed via router state
├── components/
│   ├── layout/NLPSearchBar.jsx
│   ├── ui/AIWidget.jsx       # Shared shell (loading/error states) for inline widgets
│   └── ai/
│       ├── LoanApprovalWidget.jsx
│       ├── RiskProfileWidget.jsx
│       ├── SpendingAnomalyWidget.jsx
│       └── tools/            # The 6 standalone AI Insights page tools
│           ├── PortfolioOptimizerTool.jsx
│           ├── ForecastingTool.jsx
│           ├── SentimentTool.jsx
│           ├── RecommendationTool.jsx
│           ├── CreditScoreTool.jsx
│           └── ExpensePredictionTool.jsx
└── pages/AIInsights.jsx
```

## Error handling

Every AI widget and tool degrades gracefully if the backend is offline or a
request fails — they show an inline error message with a "Try again" link rather
than crashing the page. The calculators' own formula-based math (Section A-E)
never depends on the backend at all, so the core 20 calculators keep working even
if you haven't started the backend.

## Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the full guide to deploying the
frontend to **Vercel** and the backend to **Render.com** (both free tiers),
including environment variable setup, CORS configuration, and troubleshooting.
