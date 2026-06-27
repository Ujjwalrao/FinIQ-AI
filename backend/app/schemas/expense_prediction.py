"""
app/schemas/expense_prediction.py
"""

from pydantic import BaseModel, Field


class ExpensePredictionRequest(BaseModel):
    monthly_income: float = Field(..., gt=0, example=80000)
    family_size: int = Field(..., ge=1, le=15, example=4)
    city_tier: int = Field(..., ge=1, le=3, example=1, description="1=metro, 2=tier-2, 3=tier-3")
    month_index: int = Field(..., ge=0, le=11, example=9, description="0=Jan ... 11=Dec, used for seasonality")
    lag1_expense: float = Field(..., ge=0, example=52000, description="Last month's actual expense")
    lag2_expense: float = Field(..., ge=0, example=49000, description="Expense two months ago")


class ExpensePredictionResponse(BaseModel):
    predicted_monthly_expense: float
