"""
app/schemas/portfolio_optimization.py
"""

from pydantic import BaseModel, Field
from typing import Literal, Optional, Dict


class PortfolioOptimizationRequest(BaseModel):
    objective: Literal["max_sharpe", "min_volatility", "target_return"] = Field("max_sharpe", example="max_sharpe")
    target_return: Optional[float] = Field(None, example=0.10, description="Required only when objective='target_return' (decimal, e.g. 0.10 = 10%)")
    risk_free_rate: float = Field(0.065, ge=0, le=0.2, example=0.065)


class PortfolioOptimizationResponse(BaseModel):
    weights: Dict[str, float]
    expected_annual_return: float
    annual_volatility: float
    sharpe_ratio: float
