// src/lib/api.js
//
// Central client for the FinIQ FastAPI ML backend. Every function here maps
// 1:1 to a backend endpoint (see backend/app/routers/). All functions return
// the parsed JSON body, or throw an Error with a readable message on failure.
//
// Base URL is read from VITE_API_BASE_URL (set in .env / .env.local) and
// falls back to localhost:8000 for local dev, matching the backend's default
// `uvicorn app.main:app --port 8000`.

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new Error(
      `Could not reach the FinIQ ML backend at ${API_BASE}. Is it running? (npm/uvicorn both up?)`
    );
  }

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const errJson = await res.json();
      if (typeof errJson.detail === "string") {
        detail = errJson.detail;
      } else if (Array.isArray(errJson.detail)) {
        // FastAPI/Pydantic validation errors: a list of {loc, msg, type, ...}
        detail = errJson.detail
          .map((e) => {
            const field = Array.isArray(e.loc) ? e.loc[e.loc.length - 1] : "value";
            return `${field}: ${e.msg}`;
          })
          .join("; ");
      } else if (errJson.detail) {
        detail = JSON.stringify(errJson.detail);
      }
    } catch {
      /* response wasn't JSON, keep statusText */
    }
    throw new Error(`API error (${res.status}): ${detail}`);
  }

  return res.json();
}

// ---------------------------------------------------------------------------
// 1. Risk Profiling
// ---------------------------------------------------------------------------
export function predictRiskProfile({
  age,
  monthlyIncome,
  investmentHorizonYears,
  equityAllocationPct,
  monthlyInvestmentPctOfIncome,
  dependents,
}) {
  return request("/api/risk-profiling/predict", {
    method: "POST",
    body: {
      age,
      monthly_income: monthlyIncome,
      investment_horizon_years: investmentHorizonYears,
      equity_allocation_pct: equityAllocationPct,
      monthly_investment_pct_of_income: monthlyInvestmentPctOfIncome,
      dependents,
    },
  });
}

// ---------------------------------------------------------------------------
// 2. Credit Score
// ---------------------------------------------------------------------------
export function predictCreditScore({
  age,
  monthlyIncome,
  yearsEmployed,
  existingLoans,
  existingEmi,
  foir,
  paymentHistoryScore,
  creditUtilization,
  creditHistoryYears,
}) {
  return request("/api/credit-score/predict", {
    method: "POST",
    body: {
      age,
      monthly_income: monthlyIncome,
      years_employed: yearsEmployed,
      existing_loans: existingLoans,
      existing_emi: existingEmi,
      foir,
      payment_history_score: paymentHistoryScore,
      credit_utilization: creditUtilization,
      credit_history_years: creditHistoryYears,
    },
  });
}

// ---------------------------------------------------------------------------
// 3. Loan Approval
// ---------------------------------------------------------------------------
export function predictLoanApproval({
  age,
  monthlyIncome,
  yearsEmployed,
  existingLoans,
  existingEmi,
  requestedLoanAmount,
  loanTenureMonths,
  foir,
  paymentHistoryScore,
  creditUtilization,
  creditHistoryYears,
  creditScore,
  employmentType,
}) {
  return request("/api/loan-approval/predict", {
    method: "POST",
    body: {
      age,
      monthly_income: monthlyIncome,
      years_employed: yearsEmployed,
      existing_loans: existingLoans,
      existing_emi: existingEmi,
      requested_loan_amount: requestedLoanAmount,
      loan_tenure_months: loanTenureMonths,
      foir,
      payment_history_score: paymentHistoryScore,
      credit_utilization: creditUtilization,
      credit_history_years: creditHistoryYears,
      credit_score: creditScore,
      employment_type: employmentType,
    },
  });
}

// ---------------------------------------------------------------------------
// 4. Expense Prediction
// ---------------------------------------------------------------------------
export function predictExpense({
  monthlyIncome,
  familySize,
  cityTier,
  monthIndex,
  lag1Expense,
  lag2Expense,
}) {
  return request("/api/expense-prediction/predict", {
    method: "POST",
    body: {
      monthly_income: monthlyIncome,
      family_size: familySize,
      city_tier: cityTier,
      month_index: monthIndex,
      lag1_expense: lag1Expense,
      lag2_expense: lag2Expense,
    },
  });
}

// ---------------------------------------------------------------------------
// 5. Anomaly Detection
// ---------------------------------------------------------------------------
export function predictAnomaly({ amount, hour, amountPctOfIncome, category }) {
  return request("/api/anomaly-detection/predict", {
    method: "POST",
    body: { amount, hour, amount_pct_of_income: amountPctOfIncome, category },
  });
}

// ---------------------------------------------------------------------------
// 6. Sentiment Analysis
// ---------------------------------------------------------------------------
export function predictSentiment(headline) {
  return request("/api/sentiment/predict", { method: "POST", body: { headline } });
}

export function predictSentimentBatch(headlines) {
  return request("/api/sentiment/predict-batch", { method: "POST", body: { headlines } });
}

// ---------------------------------------------------------------------------
// 7. Investment Recommendations
// ---------------------------------------------------------------------------
export function getRecommendations({ userId, riskProfile, topN = 5 }) {
  return request("/api/recommendations/predict", {
    method: "POST",
    body: { user_id: userId, risk_profile: riskProfile, top_n: topN },
  });
}

// ---------------------------------------------------------------------------
// 8. Portfolio Optimization
// ---------------------------------------------------------------------------
export function optimizePortfolio({ objective = "max_sharpe", targetReturn, riskFreeRate = 0.065 }) {
  return request("/api/portfolio/optimize", {
    method: "POST",
    body: { objective, target_return: targetReturn, risk_free_rate: riskFreeRate },
  });
}

// ---------------------------------------------------------------------------
// 9. Forecasting
// ---------------------------------------------------------------------------
export function getForecast(forecastDays = 30) {
  return request(`/api/forecast/predict?forecast_days=${forecastDays}`);
}

// ---------------------------------------------------------------------------
// 10. NLP Assistant
// ---------------------------------------------------------------------------
export function parseNLPQuery(query) {
  return request("/api/nlp/parse", { method: "POST", body: { query } });
}

// ---------------------------------------------------------------------------
// Health check (used to show a "backend offline" banner gracefully)
// ---------------------------------------------------------------------------
export function checkHealth() {
  return request("/health");
}

export { API_BASE };
