# FinIQ — Frontend (Phase 1: Calculators)

20 finance calculators across 5 categories, built with React + Vite + Tailwind CSS + Recharts.
This is **Phase 1** of the FinIQ project — the ML backend (FastAPI + scikit-learn/XGBoost/Prophet etc.)
will be added in Phase 2 and wired into this frontend afterward.

## What's inside

```
frontend/
├── src/
│   ├── lib/finance.js              # All financial formulas (pure functions, unit-testable)
│   ├── data/calculatorRegistry.js  # Single source of truth for nav + routing
│   ├── components/
│   │   ├── ui/                     # SliderInput, ResultCard, CalculatorShell (shared building blocks)
│   │   ├── layout/                 # Topbar, Sidebar
│   │   └── calculators/
│   │       ├── basic/              # EMI, SIP, Lumpsum, FD/RD, Compound Interest, Simple Interest
│   │       ├── loan/                # Home/Car/Personal Loan, Loan Eligibility, Prepayment
│   │       ├── investment/          # PPF, NPS, Retirement, Goal-based Investment, CAGR
│   │       ├── tax/                 # Income Tax (Old vs New), HRA, Capital Gains
│   │       └── other/               # Inflation, Net Worth, Currency Converter, Break-even
│   ├── pages/Home.jsx
│   └── App.jsx                     # Router wiring all 20 calculator routes
```

## Running locally

```bash
cd frontend
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

## Build for production

```bash
npm run build
npm run preview   # serve the built dist/ locally to sanity check
```

## Notes on specific calculators

- **Currency Converter** calls a free, no-API-key exchange rate service
  (`https://open.er-api.com/v6/latest/{BASE}`) directly from the browser. No backend or key needed.
  If your network blocks it, the UI shows a friendly fallback message rather than crashing.
- **Income Tax Calculator** uses FY 2024-25 slabs for both Old and New regimes, including the
  Section 87A rebate logic. Tax law changes yearly — treat this as a planning estimate.
- **Capital Gains Calculator** uses the post-2024-Budget LTCG equity rate (12.5%, ₹1.25L exemption)
  and standard short/long-term holding period thresholds for equity, property, and debt.
- All formulas live in `src/lib/finance.js` as pure, dependency-free functions — they have no React
  imports, so they can be unit tested directly or reused by the future ML backend for cross-checking.

## Design system

- **Colors:** deep navy (`#0B1F3A`) + steel blue + gold accent + growth green / loss red for
  positive/negative figures.
- **Type:** Fraunces (display/headings), Inter (UI/body), JetBrains Mono (all numeric results —
  tabular figures for a "precision instrument" feel).
- **Signature interaction:** result figures animate in with a quiet tick + a gold underline sweep
  whenever inputs change, reinforcing the idea of a calculator that's always live.

## What's next (Phase 2)

- FastAPI backend with 10 ML models (forecasting, risk profiling, portfolio optimization, NLP
  query assistant, loan approval classifier, expense prediction, anomaly detection, recommendation
  engine, sentiment analysis, credit score prediction).
- Real data ingestion from yfinance, AMFI NAV file, and data.gov.in.
- API integration layer connecting these calculators to live ML predictions (e.g., AI-suggested SIP
  step-up, risk-based portfolio allocation, NLP "calculate my EMI for 30 lakh at 8.5% for 20 years").
