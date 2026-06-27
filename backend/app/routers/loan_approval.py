"""
app/routers/loan_approval.py

MODEL 3: Random Forest / XGBoost — Loan Approval Classification
"""

from fastapi import APIRouter, HTTPException
from app.schemas.loan_approval import LoanApprovalRequest, LoanApprovalResponse
from app.services import loan_approval_service

router = APIRouter()


@router.post("/predict", response_model=LoanApprovalResponse)
def predict_loan_approval(payload: LoanApprovalRequest):
    try:
        return loan_approval_service.predict(payload.dict())
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_loan_approval.py first.")
