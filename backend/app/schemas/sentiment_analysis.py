"""
app/schemas/sentiment_analysis.py
"""

from pydantic import BaseModel, Field
from typing import Dict, List


class SentimentRequest(BaseModel):
    headline: str = Field(..., example="Sensex surges 800 points as IT stocks rally on strong earnings")


class SentimentResponse(BaseModel):
    sentiment: str
    compound_score: float
    scores: Dict[str, float]


class BatchSentimentRequest(BaseModel):
    headlines: List[str] = Field(..., example=[
        "Sensex surges 800 points as IT stocks rally on strong earnings",
        "Markets tumble as inflation fears grip investors",
    ])


class BatchSentimentResponse(BaseModel):
    results: List[SentimentResponse]
    overall_sentiment: str
    overall_score: float
