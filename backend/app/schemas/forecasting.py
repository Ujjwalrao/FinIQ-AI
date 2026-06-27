"""
app/schemas/forecasting.py
"""

from pydantic import BaseModel, Field
from typing import List


class ForecastRequest(BaseModel):
    forecast_days: int = Field(30, ge=1, le=90, example=30)


class ForecastPoint(BaseModel):
    date: str
    forecast_price: float


class ForecastResponse(BaseModel):
    model_used: str
    forecast: List[ForecastPoint]
    test_rmse: float
    test_mape_pct: float
