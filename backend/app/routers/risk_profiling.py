"""
app/routers/risk_profiling.py

MODEL 1: K-Means Clustering — Investor Risk Profiling
"""

from fastapi import APIRouter, HTTPException
from app.schemas.risk_profiling import RiskProfilingRequest, RiskProfilingResponse
from app.services import risk_profiling_service

router = APIRouter()


@router.post("/predict", response_model=RiskProfilingResponse)
def predict_risk_profile(payload: RiskProfilingRequest):
    try:
        result = risk_profiling_service.predict(payload.dict())
        return result
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_risk_profiling.py first.")
