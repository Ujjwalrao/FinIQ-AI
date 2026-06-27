"""
app/services/anomaly_detection_service.py
"""

import os
from functools import lru_cache

import numpy as np
import joblib

from app.core.config import MODELS_DIR


@lru_cache(maxsize=1)
def _load_artifacts():
    model = joblib.load(os.path.join(MODELS_DIR, "anomaly_detection_model.pkl"))
    scaler = joblib.load(os.path.join(MODELS_DIR, "anomaly_detection_scaler.pkl"))
    le = joblib.load(os.path.join(MODELS_DIR, "anomaly_detection_category_encoder.pkl"))
    return model, scaler, le


def predict(transaction: dict) -> dict:
    model, scaler, le = _load_artifacts()

    try:
        category_encoded = le.transform([transaction["category"]])[0]
    except ValueError:
        category_encoded = 0

    X = np.array([[
        transaction["amount"], transaction["hour"],
        transaction["amount_pct_of_income"], category_encoded,
    ]])
    X_scaled = scaler.transform(X)
    is_anomaly = model.predict(X_scaled)[0] == -1
    score = float(-model.score_samples(X_scaled)[0])
    return {"is_anomaly": bool(is_anomaly), "anomaly_score": round(score, 4)}
