"""
app/services/expense_prediction_service.py
"""

import os
import json
import math
from functools import lru_cache

import numpy as np
import joblib

from app.core.config import MODELS_DIR

FEATURES = ["monthly_income", "family_size", "city_tier", "month_index_sin", "month_index_cos", "lag1_expense", "lag2_expense"]


@lru_cache(maxsize=1)
def _load_artifacts():
    model = joblib.load(os.path.join(MODELS_DIR, "expense_prediction_model.pkl"))
    scaler = joblib.load(os.path.join(MODELS_DIR, "expense_prediction_scaler.pkl"))
    with open(os.path.join(MODELS_DIR, "expense_prediction_metadata.json")) as f:
        meta = json.load(f)
    return model, scaler, meta["model"]


def predict(payload: dict) -> dict:
    model, scaler, model_name = _load_artifacts()

    month_index = payload["month_index"]
    features = {
        "monthly_income": payload["monthly_income"],
        "family_size": payload["family_size"],
        "city_tier": payload["city_tier"],
        "month_index_sin": math.sin(2 * math.pi * month_index / 12),
        "month_index_cos": math.cos(2 * math.pi * month_index / 12),
        "lag1_expense": payload["lag1_expense"],
        "lag2_expense": payload["lag2_expense"],
    }

    X = np.array([[features[f] for f in FEATURES]])
    if model_name == "linear_regression":
        X = scaler.transform(X)
    pred = model.predict(X)[0]
    return {"predicted_monthly_expense": round(float(pred))}
