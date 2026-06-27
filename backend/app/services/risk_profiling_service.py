"""
app/services/risk_profiling_service.py

Thin service layer: loads the trained K-Means model + scaler ONCE (module-level
cache via functools.lru_cache) and exposes a predict function the router calls.
"""

import os
import json
from functools import lru_cache

import joblib
import numpy as np

from app.core.config import MODELS_DIR

FEATURES = [
    "age", "monthly_income", "investment_horizon_years",
    "equity_allocation_pct", "monthly_investment_pct_of_income", "dependents",
]


@lru_cache(maxsize=1)
def _load_artifacts():
    kmeans = joblib.load(os.path.join(MODELS_DIR, "risk_profiling_kmeans.pkl"))
    scaler = joblib.load(os.path.join(MODELS_DIR, "risk_profiling_scaler.pkl"))
    with open(os.path.join(MODELS_DIR, "risk_profiling_metadata.json")) as f:
        meta = json.load(f)
    label_map = {int(k): v for k, v in meta["cluster_label_map"].items()}
    return kmeans, scaler, label_map


def predict(features: dict) -> dict:
    kmeans, scaler, label_map = _load_artifacts()
    X = np.array([[features[f] for f in FEATURES]])
    X_scaled = scaler.transform(X)
    cluster = int(kmeans.predict(X_scaled)[0])
    return {
        "risk_profile": label_map[cluster],
        "input_features": features,
    }
