"""
app/routers/credit_score.py

MODEL 2: Logistic Regression / Random Forest — Credit Score Band Prediction
"""

from fastapi import APIRouter, HTTPException
from app.schemas.credit_score import CreditScoreRequest, CreditScoreResponse
from app.services import credit_score_service

router = APIRouter()


@router.post("/predict", response_model=CreditScoreResponse)
def predict_credit_score(payload: CreditScoreRequest):
    try:
        return credit_score_service.predict(payload.dict())
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_credit_score.py first.")
