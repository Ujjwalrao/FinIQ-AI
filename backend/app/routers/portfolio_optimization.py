"""
app/routers/portfolio_optimization.py

MODEL 8: PyPortfolioOpt — Modern Portfolio Theory Optimization
"""

from fastapi import APIRouter, HTTPException
from app.schemas.portfolio_optimization import PortfolioOptimizationRequest, PortfolioOptimizationResponse
from app.services import portfolio_optimization_service

router = APIRouter()


@router.post("/optimize", response_model=PortfolioOptimizationResponse)
def optimize_portfolio(payload: PortfolioOptimizationRequest):
    try:
        return portfolio_optimization_service.optimize(
            objective=payload.objective,
            target_return=payload.target_return,
            risk_free_rate=payload.risk_free_rate,
        )
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Price panel not generated yet. Run models/scripts/train_portfolio_optimization.py first.")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
