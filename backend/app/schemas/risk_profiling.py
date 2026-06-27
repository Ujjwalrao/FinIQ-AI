"""
app/schemas/risk_profiling.py
"""

from pydantic import BaseModel, Field


class RiskProfilingRequest(BaseModel):
    age: int = Field(..., ge=18, le=100, example=28)
    monthly_income: float = Field(..., gt=0, example=120000)
    investment_horizon_years: float = Field(..., ge=0, le=60, example=20)
    equity_allocation_pct: float = Field(..., ge=0, le=100, example=80)
    monthly_investment_pct_of_income: float = Field(..., ge=0, le=100, example=25)
    dependents: int = Field(..., ge=0, le=10, example=0)


class RiskProfilingResponse(BaseModel):
    risk_profile: str
    input_features: dict
