"""
app/schemas/recommendation.py
"""

from pydantic import BaseModel, Field
from typing import Literal, List


class RecommendationRequest(BaseModel):
    user_id: int = Field(..., example=4, description="Existing user ID for personalization, or any new integer for cold-start")
    risk_profile: Literal["Conservative", "Moderate", "Aggressive"] = Field(..., example="Moderate")
    top_n: int = Field(5, ge=1, le=12, example=5)


class FundRecommendation(BaseModel):
    fund_id: str
    name: str
    category: str
    risk: str
    avg_cagr: float
    recommendation_score: float


class RecommendationResponse(BaseModel):
    recommendations: List[FundRecommendation]
