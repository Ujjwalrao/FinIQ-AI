"""
app/services/credit_score_service.py
"""

import os
import json
from functools import lru_cache

import joblib
import numpy as np

from app.core.config import MODELS_DIR

FEATURES = [
    "age", "monthly_income", "years_employed", "existing_loans", "existing_emi",
    "foir", "payment_history_score", "credit_utilization", "credit_history_years",
]


@lru_cache(maxsize=1)
def _load_artifacts():
    model = joblib.load(os.path.join(MODELS_DIR, "credit_score_model.pkl"))
    scaler = joblib.load(os.path.join(MODELS_DIR, "credit_score_scaler.pkl"))
    le = joblib.load(os.path.join(MODELS_DIR, "credit_score_label_encoder.pkl"))
    with open(os.path.join(MODELS_DIR, "credit_score_metadata.json")) as f:
        meta = json.load(f)
    return model, scaler, le, meta["model"]


def predict(features: dict) -> dict:
    model, scaler, le, model_name = _load_artifacts()
    X = np.array([[features[f] for f in FEATURES]])
    if model_name == "logistic_regression":
        X = scaler.transform(X)
    proba = model.predict_proba(X)[0]
    pred_idx = int(np.argmax(proba))
    band = le.inverse_transform([pred_idx])[0]
    confidence = float(proba[pred_idx])
    return {
        "predicted_band": band,
        "confidence": round(confidence, 3),
        "class_probabilities": dict(zip(le.classes_, [round(float(p), 3) for p in proba])),
    }
