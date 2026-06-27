"""
app/services/loan_approval_service.py
"""

import os
import json
from functools import lru_cache

import numpy as np
import joblib

from app.core.config import MODELS_DIR

NUMERIC_FEATURES = [
    "age", "monthly_income", "years_employed", "existing_loans", "existing_emi",
    "requested_loan_amount", "loan_tenure_months", "foir", "payment_history_score",
    "credit_utilization", "credit_history_years", "credit_score",
]


@lru_cache(maxsize=1)
def _load_artifacts():
    model = joblib.load(os.path.join(MODELS_DIR, "loan_approval_model.pkl"))
    with open(os.path.join(MODELS_DIR, "loan_approval_metadata.json")) as f:
        meta = json.load(f)
    return model, meta["feature_cols"], meta["employment_type_categories"]


def predict(applicant: dict) -> dict:
    model, feature_cols, emp_categories = _load_artifacts()

    row = {f: applicant.get(f, 0) for f in NUMERIC_FEATURES}
    for cat in emp_categories:
        row[f"emp_{cat}"] = 1 if applicant.get("employment_type") == cat else 0

    X = np.array([[row.get(f, 0) for f in feature_cols]])
    proba = model.predict_proba(X)[0]
    approved = bool(model.predict(X)[0])

    return {
        "approved": approved,
        "approval_probability": round(float(proba[1]), 3),
        "rejection_probability": round(float(proba[0]), 3),
    }
