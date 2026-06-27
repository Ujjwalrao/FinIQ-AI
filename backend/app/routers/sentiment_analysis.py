"""
app/routers/sentiment_analysis.py

MODEL 6: VADER — Market Sentiment Analysis on News Headlines
"""

from fastapi import APIRouter, HTTPException
from app.schemas.sentiment_analysis import (
    SentimentRequest, SentimentResponse, BatchSentimentRequest, BatchSentimentResponse,
)
from app.services import sentiment_analysis_service

router = APIRouter()


@router.post("/predict", response_model=SentimentResponse)
def predict_sentiment(payload: SentimentRequest):
    try:
        return sentiment_analysis_service.predict(payload.headline)
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_sentiment_analysis.py first.")


@router.post("/predict-batch", response_model=BatchSentimentResponse)
def predict_sentiment_batch(payload: BatchSentimentRequest):
    try:
        return sentiment_analysis_service.predict_batch(payload.headlines)
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_sentiment_analysis.py first.")
