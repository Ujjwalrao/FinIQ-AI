"""
app/routers/anomaly_detection.py

MODEL 5: Isolation Forest — Spending Anomaly Detection
"""

from fastapi import APIRouter, HTTPException
from app.schemas.anomaly_detection import AnomalyDetectionRequest, AnomalyDetectionResponse
from app.services import anomaly_detection_service

router = APIRouter()


@router.post("/predict", response_model=AnomalyDetectionResponse)
def predict_anomaly(payload: AnomalyDetectionRequest):
    try:
        return anomaly_detection_service.predict(payload.dict())
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_anomaly_detection.py first.")
