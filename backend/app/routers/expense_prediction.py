"""
app/routers/expense_prediction.py

MODEL 4: Regression — Monthly Expense Prediction
"""

from fastapi import APIRouter, HTTPException
from app.schemas.expense_prediction import ExpensePredictionRequest, ExpensePredictionResponse
from app.services import expense_prediction_service

router = APIRouter()


@router.post("/predict", response_model=ExpensePredictionResponse)
def predict_expense(payload: ExpensePredictionRequest):
    try:
        return expense_prediction_service.predict(payload.dict())
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_expense_prediction.py first.")
