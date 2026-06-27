"""
app/schemas/anomaly_detection.py
"""

from pydantic import BaseModel, Field


class AnomalyDetectionRequest(BaseModel):
    amount: float = Field(..., gt=0, example=45000)
    hour: int = Field(..., ge=0, le=23, example=2)
    amount_pct_of_income: float = Field(..., ge=0, example=56.0)
    category: str = Field(..., example="shopping")


class AnomalyDetectionResponse(BaseModel):
    is_anomaly: bool
    anomaly_score: float
