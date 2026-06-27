"""
app/services/portfolio_optimization_service.py
"""

import os
from functools import lru_cache

import pandas as pd
from pypfopt import EfficientFrontier, risk_models, expected_returns

from app.core.config import MODELS_DIR


@lru_cache(maxsize=1)
def _load_price_panel():
    path = os.path.join(MODELS_DIR, "portfolio_price_panel.csv")
    return pd.read_csv(path, index_col=0, parse_dates=True)


def optimize(objective: str = "max_sharpe", target_return: float = None, risk_free_rate: float = 0.065) -> dict:
    price_df = _load_price_panel()
    mu = expected_returns.mean_historical_return(price_df, frequency=252)
    S = risk_models.sample_cov(price_df, frequency=252)
    ef = EfficientFrontier(mu, S, weight_bounds=(0, 1))

    if objective == "max_sharpe":
        ef.max_sharpe(risk_free_rate=risk_free_rate)
    elif objective == "min_volatility":
        ef.min_volatility()
    elif objective == "target_return":
        if target_return is None:
            raise ValueError("target_return is required when objective='target_return'")
        ef.efficient_return(target_return=target_return)
    else:
        raise ValueError(f"Unknown objective: {objective}")

    cleaned_weights = ef.clean_weights()
    perf = ef.portfolio_performance(risk_free_rate=risk_free_rate, verbose=False)

    return {
        "weights": {k: round(v, 4) for k, v in cleaned_weights.items() if v > 0.0001},
        "expected_annual_return": round(perf[0], 4),
        "annual_volatility": round(perf[1], 4),
        "sharpe_ratio": round(perf[2], 4),
    }
