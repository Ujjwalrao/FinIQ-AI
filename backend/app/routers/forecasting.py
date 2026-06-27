"""
app/routers/forecasting.py

MODEL 9: Prophet + LSTM — Time-Series Forecasting (NAV / Stock Price)
"""

from fastapi import APIRouter, HTTPException, Query
from app.schemas.forecasting import ForecastResponse
from app.services import forecasting_service

router = APIRouter()


@router.get("/predict", response_model=ForecastResponse)
def get_forecast(forecast_days: int = Query(30, ge=1, le=90)):
    try:
        return forecasting_service.get_forecast(forecast_days)
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Forecast not generated yet. Run models/scripts/train_forecasting.py first.")
