"""
models/scripts/train_loan_approval.py

MODEL 3: Random Forest / XGBoost — Loan Approval Classification
====================================================================
Binary classifier predicting whether a loan application would likely be
approved, based on applicant financials. Trains both a Random Forest and an
XGBoost classifier, compares them on held-out accuracy/F1/ROC-AUC, and keeps
the stronger one. Also reports feature importance so the prediction can be
explained back to the user ("your FOIR was the biggest factor").

Run:
    python train_loan_approval.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, roc_auc_score, classification_report
from xgboost import XGBClassifier

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_loan_applicants

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

NUMERIC_FEATURES = [
    "age", "monthly_income", "years_employed", "existing_loans", "existing_emi",
    "requested_loan_amount", "loan_tenure_months", "foir", "payment_history_score",
    "credit_utilization", "credit_history_years", "credit_score",
]
CATEGORICAL_FEATURES = ["employment_type"]


def prepare_features(df):
    df_encoded = pd.get_dummies(df, columns=CATEGORICAL_FEATURES, prefix="emp")
    feature_cols = NUMERIC_FEATURES + [c for c in df_encoded.columns if c.startswith("emp_")]
    return df_encoded, feature_cols


def train():
    df = generate_loan_applicants(n=6000)
    df_encoded, feature_cols = prepare_features(df)

    X = df_encoded[feature_cols].values
    y = df_encoded["loan_approved"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    rf = RandomForestClassifier(n_estimators=300, max_depth=8, random_state=42, class_weight="balanced")
    rf.fit(X_train, y_train)
    rf_pred = rf.predict(X_test)
    rf_proba = rf.predict_proba(X_test)[:, 1]
    rf_acc = accuracy_score(y_test, rf_pred)
    rf_f1 = f1_score(y_test, rf_pred)
    rf_auc = roc_auc_score(y_test, rf_proba)

    xgb = XGBClassifier(
        n_estimators=300, max_depth=5, learning_rate=0.05,
        subsample=0.8, colsample_bytree=0.8, eval_metric="logloss", random_state=42,
    )
    xgb.fit(X_train, y_train)
    xgb_pred = xgb.predict(X_test)
    xgb_proba = xgb.predict_proba(X_test)[:, 1]
    xgb_acc = accuracy_score(y_test, xgb_pred)
    xgb_f1 = f1_score(y_test, xgb_pred)
    xgb_auc = roc_auc_score(y_test, xgb_proba)

    print(f"Random Forest — accuracy: {rf_acc:.4f}, F1: {rf_f1:.4f}, ROC-AUC: {rf_auc:.4f}")
    print(f"XGBoost       — accuracy: {xgb_acc:.4f}, F1: {xgb_f1:.4f}, ROC-AUC: {xgb_auc:.4f}")

    best_name = "xgboost" if xgb_auc >= rf_auc else "random_forest"
    best_model = xgb if xgb_auc >= rf_auc else rf
    best_pred = xgb_pred if xgb_auc >= rf_auc else rf_pred

    print(f"\nSelected best model: {best_name}")
    print("\nClassification report:")
    print(classification_report(y_test, best_pred, target_names=["Rejected", "Approved"]))

    importances = dict(zip(feature_cols, best_model.feature_importances_.tolist()))
    importances = dict(sorted(importances.items(), key=lambda x: -x[1]))
    print("\nTop feature importances:")
    for k, v in list(importances.items())[:5]:
        print(f"  {k}: {v:.4f}")

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(best_model, os.path.join(MODEL_DIR, "loan_approval_model.pkl"))

    metadata = {
        "model": best_name,
        "feature_cols": feature_cols,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "employment_type_categories": sorted(df["employment_type"].unique().tolist()),
        "rf_accuracy": round(float(rf_acc), 4),
        "rf_f1": round(float(rf_f1), 4),
        "rf_auc": round(float(rf_auc), 4),
        "xgb_accuracy": round(float(xgb_acc), 4),
        "xgb_f1": round(float(xgb_f1), 4),
        "xgb_auc": round(float(xgb_auc), 4),
        "feature_importances": importances,
    }
    with open(os.path.join(MODEL_DIR, "loan_approval_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved model and metadata to {MODEL_DIR}")
    return best_model, feature_cols


def predict_loan_approval(applicant_dict, model=None, feature_cols=None):
    """
    applicant_dict must contain all NUMERIC_FEATURES plus employment_type
    (one of: salaried, self_employed, business).
    """
    if model is None:
        model = joblib.load(os.path.join(MODEL_DIR, "loan_approval_model.pkl"))
    if feature_cols is None:
        with open(os.path.join(MODEL_DIR, "loan_approval_metadata.json")) as f:
            meta = json.load(f)
        feature_cols = meta["feature_cols"]
        emp_categories = meta["employment_type_categories"]
    else:
        emp_categories = ["business", "salaried", "self_employed"]

    row = {f: applicant_dict.get(f, 0) for f in NUMERIC_FEATURES}
    for cat in emp_categories:
        row[f"emp_{cat}"] = 1 if applicant_dict.get("employment_type") == cat else 0

    X = np.array([[row.get(f, 0) for f in feature_cols]])
    proba = model.predict_proba(X)[0]
    approved = bool(model.predict(X)[0])
    return {
        "approved": approved,
        "approval_probability": round(float(proba[1]), 3),
        "rejection_probability": round(float(proba[0]), 3),
    }


if __name__ == "__main__":
    train()

    sample = {
        "age": 30, "monthly_income": 90000, "years_employed": 5, "existing_loans": 0,
        "existing_emi": 0, "requested_loan_amount": 2000000, "loan_tenure_months": 240,
        "foir": 0.3, "payment_history_score": 0.9, "credit_utilization": 0.25,
        "credit_history_years": 6, "credit_score": 720, "employment_type": "salaried",
    }
    print(f"\nSample prediction for {sample}:")
    print(predict_loan_approval(sample))
