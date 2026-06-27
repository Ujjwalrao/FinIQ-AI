"""
app/schemas/loan_approval.py
"""

from pydantic import BaseModel, Field
from typing import Literal


class LoanApprovalRequest(BaseModel):
    age: int = Field(..., ge=18, le=100, example=30)
    monthly_income: float = Field(..., gt=0, example=90000)
    years_employed: float = Field(..., ge=0, le=50, example=5)
    existing_loans: int = Field(..., ge=0, le=20, example=0)
    existing_emi: float = Field(..., ge=0, example=0)
    requested_loan_amount: float = Field(..., gt=0, example=2000000)
    loan_tenure_months: int = Field(..., gt=0, example=240)
    foir: float = Field(..., ge=0, le=3, example=0.3)
    payment_history_score: float = Field(..., ge=0, le=1, example=0.9)
    credit_utilization: float = Field(..., ge=0, le=1, example=0.25)
    credit_history_years: float = Field(..., ge=0, le=50, example=6)
    credit_score: int = Field(..., ge=300, le=900, example=720)
    employment_type: Literal["salaried", "self_employed", "business"] = "salaried"


class LoanApprovalResponse(BaseModel):
    approved: bool
    approval_probability: float
    rejection_probability: float
