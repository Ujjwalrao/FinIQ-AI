"""
models/scripts/train_portfolio_optimization.py

MODEL 8: PyPortfolioOpt — Modern Portfolio Theory Optimization
====================================================================
Given a basket of assets (mutual funds / stocks here), finds the asset
allocation that maximizes the Sharpe ratio (best risk-adjusted return) on
the efficient frontier, using Markowitz mean-variance optimization.

Unlike the other 9 models, this isn't really "trained and saved" in the
classic ML sense — it's an optimizer that runs fresh on the latest price
history each time it's called. So this script's job is to:
  1. Build a realistic, internally-consistent multi-asset synthetic price
     panel (correlated returns across asset classes — equity/debt/gold behave
     differently, which is the whole point of diversification).
  2. Demonstrate the optimization pipeline end-to-end (returns, covariance,
     efficient frontier, max-Sharpe weights, discrete allocation).
  3. Save the synthetic price panel + computed expected-returns/covariance
     so the FastAPI service can reuse them without recomputing on every
     request, and refresh them when real yfinance data is wired in.

On your own machine with internet access, replace `generate_correlated_asset_prices`
with real adjusted-close price history pulled via data/fetch_market_data.py.

Run:
    python train_portfolio_optimization.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd
from pypfopt import EfficientFrontier, risk_models, expected_returns

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

ASSETS = {
    "Nifty50_Index":     {"annual_return": 0.125, "annual_vol": 0.18},
    "Bluechip_LargeCap": {"annual_return": 0.132, "annual_vol": 0.19},
    "MidCap_Fund":       {"annual_return": 0.178, "annual_vol": 0.25},
    "SmallCap_Fund":     {"annual_return": 0.195, "annual_vol": 0.30},
    "Corporate_Bond":    {"annual_return": 0.072, "annual_vol": 0.04},
    "Gold_ETF":          {"annual_return": 0.098, "annual_vol": 0.15},
    "US_Equity_Fund":    {"annual_return": 0.139, "annual_vol": 0.20},
}

# A realistic correlation structure: equities co-move; gold/bonds are diversifiers.
CORRELATION = pd.DataFrame(
    [
        [1.00, 0.92, 0.80, 0.70, -0.10, 0.05, 0.55],
        [0.92, 1.00, 0.78, 0.68, -0.08, 0.05, 0.52],
        [0.80, 0.78, 1.00, 0.82, -0.05, 0.02, 0.45],
        [0.70, 0.68, 0.82, 1.00, -0.05, 0.00, 0.40],
        [-0.10, -0.08, -0.05, -0.05, 1.00, 0.15, -0.05],
        [0.05, 0.05, 0.02, 0.00, 0.15, 1.00, 0.10],
        [0.55, 0.52, 0.45, 0.40, -0.05, 0.10, 1.00],
    ],
    index=ASSETS.keys(), columns=ASSETS.keys(),
)


def generate_correlated_asset_prices(n_days=1260, seed=42):
    """1260 trading days ≈ 5 years. Uses Cholesky decomposition for correlated GBM paths."""
    rng = np.random.default_rng(seed)
    names = list(ASSETS.keys())
    n_assets = len(names)
    dt = 1 / 252

    vols = np.array([ASSETS[n]["annual_vol"] for n in names])
    mus = np.array([ASSETS[n]["annual_return"] for n in names])

    cov_daily = np.outer(vols, vols) * CORRELATION.values * dt
    L = np.linalg.cholesky(cov_daily + 1e-10 * np.eye(n_assets))

    daily_mu = mus * dt
    z = rng.standard_normal((n_days, n_assets))
    correlated_shocks = z @ L.T
    log_returns = daily_mu + correlated_shocks

    log_prices = np.cumsum(log_returns, axis=0)
    start_prices = np.array([100, 250, 180, 90, 1200, 5500, 300])
    prices = start_prices * np.exp(log_prices)

    dates = pd.bdate_range(end=pd.Timestamp.today(), periods=n_days)
    return pd.DataFrame(prices, index=dates, columns=names)


def optimize_portfolio(price_df, risk_free_rate=0.065, weight_bounds=(0, 1)):
    mu = expected_returns.mean_historical_return(price_df, frequency=252)
    S = risk_models.sample_cov(price_df, frequency=252)

    ef = EfficientFrontier(mu, S, weight_bounds=weight_bounds)
    ef.max_sharpe(risk_free_rate=risk_free_rate)
    cleaned_weights = ef.clean_weights()
    perf = ef.portfolio_performance(risk_free_rate=risk_free_rate, verbose=False)

    return {
        "weights": {k: round(v, 4) for k, v in cleaned_weights.items() if v > 0.0001},
        "expected_annual_return": round(perf[0], 4),
        "annual_volatility": round(perf[1], 4),
        "sharpe_ratio": round(perf[2], 4),
    }


def optimize_min_volatility(price_df, weight_bounds=(0, 1)):
    mu = expected_returns.mean_historical_return(price_df, frequency=252)
    S = risk_models.sample_cov(price_df, frequency=252)
    ef = EfficientFrontier(mu, S, weight_bounds=weight_bounds)
    ef.min_volatility()
    cleaned_weights = ef.clean_weights()
    perf = ef.portfolio_performance(verbose=False)
    return {
        "weights": {k: round(v, 4) for k, v in cleaned_weights.items() if v > 0.0001},
        "expected_annual_return": round(perf[0], 4),
        "annual_volatility": round(perf[1], 4),
        "sharpe_ratio": round(perf[2], 4),
    }


def optimize_for_target_return(price_df, target_return, weight_bounds=(0, 1)):
    mu = expected_returns.mean_historical_return(price_df, frequency=252)
    S = risk_models.sample_cov(price_df, frequency=252)
    ef = EfficientFrontier(mu, S, weight_bounds=weight_bounds)
    ef.efficient_return(target_return=target_return)
    cleaned_weights = ef.clean_weights()
    perf = ef.portfolio_performance(verbose=False)
    return {
        "weights": {k: round(v, 4) for k, v in cleaned_weights.items() if v > 0.0001},
        "expected_annual_return": round(perf[0], 4),
        "annual_volatility": round(perf[1], 4),
        "sharpe_ratio": round(perf[2], 4),
    }


def train():
    price_df = generate_correlated_asset_prices()
    os.makedirs(MODEL_DIR, exist_ok=True)
    price_df.to_csv(os.path.join(MODEL_DIR, "portfolio_price_panel.csv"))

    max_sharpe_result = optimize_portfolio(price_df)
    min_vol_result = optimize_min_volatility(price_df)

    print("=== Max Sharpe Ratio Portfolio ===")
    print(json.dumps(max_sharpe_result, indent=2))
    print("\n=== Min Volatility Portfolio ===")
    print(json.dumps(min_vol_result, indent=2))

    mu = expected_returns.mean_historical_return(price_df, frequency=252)
    print("\nAnnualized expected returns by asset (from synthetic price history):")
    print(mu.round(4))

    metadata = {
        "model": "PyPortfolioOpt — mean-variance (Markowitz) optimization",
        "assets": list(ASSETS.keys()),
        "price_panel_days": len(price_df),
        "risk_free_rate_assumed": 0.065,
        "max_sharpe_example": max_sharpe_result,
        "min_volatility_example": min_vol_result,
    }
    with open(os.path.join(MODEL_DIR, "portfolio_optimization_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved price panel + metadata to {MODEL_DIR}")
    return price_df


if __name__ == "__main__":
    train()

    print("\n=== Target-return portfolio (10% p.a.) ===")
    price_df = pd.read_csv(os.path.join(MODEL_DIR, "portfolio_price_panel.csv"), index_col=0, parse_dates=True)
    print(json.dumps(optimize_for_target_return(price_df, target_return=0.10), indent=2))
