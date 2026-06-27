"""
app/schemas/credit_score.py
"""

from pydantic import BaseModel, Field
from typing import Dict


class CreditScoreRequest(BaseModel):
    age: int = Field(..., ge=18, le=100, example=32)
    monthly_income: float = Field(..., gt=0, example=75000)
    years_employed: float = Field(..., ge=0, le=50, example=6)
    existing_loans: int = Field(..., ge=0, le=20, example=1)
    existing_emi: float = Field(..., ge=0, example=12000)
    foir: float = Field(..., ge=0, le=3, example=0.25, description="Fixed obligations to income ratio")
    payment_history_score: float = Field(..., ge=0, le=1, example=0.92, description="Fraction of on-time payments, 0-1")
    credit_utilization: float = Field(..., ge=0, le=1, example=0.2)
    credit_history_years: float = Field(..., ge=0, le=50, example=8)


class CreditScoreResponse(BaseModel):
    predicted_band: str
    confidence: float
    class_probabilities: Dict[str, float]
