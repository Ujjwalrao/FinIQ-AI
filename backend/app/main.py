"""
app/main.py — FinIQ Backend (FastAPI)

Entry point. Wires up all 10 ML model routers + CORS for the React frontend.

Run locally:
    uvicorn app.main:app --reload --port 8000

Docs auto-generated at:
    http://localhost:8000/docs       (Swagger UI)
    http://localhost:8000/redoc      (ReDoc)
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routers import (
    risk_profiling,
    credit_score,
    loan_approval,
    expense_prediction,
    anomaly_detection,
    sentiment_analysis,
    recommendation,
    portfolio_optimization,
    forecasting,
    nlp_assistant,
    health,
)

app = FastAPI(
    title="FinIQ ML Backend",
    description="10 finance ML models (risk profiling, credit scoring, loan approval, "
                 "expense prediction, anomaly detection, sentiment analysis, recommendations, "
                 "portfolio optimization, forecasting, and an NLP calculator assistant) "
                 "exposed as REST endpoints for the FinIQ React frontend.",
    version="1.0.0",
)

# CORS origins: local dev ports are always allowed. For production, set the
# FRONTEND_URL env var to your deployed Vercel URL (e.g. https://finiq.vercel.app)
# and it's added automatically — see render.yaml / DEPLOYMENT.md.
# NOTE: allow_origins=["*"] together with allow_credentials=True is rejected by
# browsers per the CORS spec, so we always pass an explicit origin list instead.
DEFAULT_DEV_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]

extra_origins = []
frontend_url = os.environ.get("FRONTEND_URL")
if frontend_url:
    extra_origins.append(frontend_url.rstrip("/"))

# Comma-separated list for multiple allowed origins (e.g. preview deploys), optional.
extra_origins_csv = os.environ.get("EXTRA_ALLOWED_ORIGINS", "")
if extra_origins_csv:
    extra_origins.extend([o.strip().rstrip("/") for o in extra_origins_csv.split(",") if o.strip()])

ALLOWED_ORIGINS = DEFAULT_DEV_ORIGINS + extra_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, tags=["Health"])
app.include_router(risk_profiling.router, prefix="/api/risk-profiling", tags=["1. Risk Profiling"])
app.include_router(credit_score.router, prefix="/api/credit-score", tags=["2. Credit Score"])
app.include_router(loan_approval.router, prefix="/api/loan-approval", tags=["3. Loan Approval"])
app.include_router(expense_prediction.router, prefix="/api/expense-prediction", tags=["4. Expense Prediction"])
app.include_router(anomaly_detection.router, prefix="/api/anomaly-detection", tags=["5. Anomaly Detection"])
app.include_router(sentiment_analysis.router, prefix="/api/sentiment", tags=["6. Sentiment Analysis"])
app.include_router(recommendation.router, prefix="/api/recommendations", tags=["7. Recommendations"])
app.include_router(portfolio_optimization.router, prefix="/api/portfolio", tags=["8. Portfolio Optimization"])
app.include_router(forecasting.router, prefix="/api/forecast", tags=["9. Forecasting"])
app.include_router(nlp_assistant.router, prefix="/api/nlp", tags=["10. NLP Assistant"])


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "FinIQ ML Backend",
        "status": "running",
        "docs": "/docs",
        "models": [
            "risk-profiling", "credit-score", "loan-approval", "expense-prediction",
            "anomaly-detection", "sentiment", "recommendations", "portfolio",
            "forecast", "nlp",
        ],
    }
