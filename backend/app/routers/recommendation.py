"""
app/routers/recommendation.py

MODEL 7: Collaborative + Content-Based Filtering — Investment Recommendation
"""

from fastapi import APIRouter, HTTPException
from app.schemas.recommendation import RecommendationRequest, RecommendationResponse
from app.services import recommendation_service

router = APIRouter()


@router.post("/predict", response_model=RecommendationResponse)
def recommend_funds(payload: RecommendationRequest):
    try:
        return recommendation_service.get_recommendations(payload.user_id, payload.risk_profile, payload.top_n)
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Model not trained yet. Run models/scripts/train_recommendation.py first.")
