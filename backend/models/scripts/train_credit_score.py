"""
models/scripts/train_credit_score.py

MODEL 2: Logistic Regression / Random Forest — Credit Score Band Prediction
==============================================================================
Predicts a credit score BAND (Poor / Fair / Good / Excellent) from financial
behavior features. We frame this as classification (bands) rather than raw
regression because (a) lenders act on bands, not exact scores, and (b) it's
easier to evaluate with accuracy/F1/confusion matrix.

A Random Forest is trained alongside Logistic Regression and we keep whichever
has better held-out accuracy (Random Forest usually wins on this kind of
tabular data, but Logistic Regression remains as a transparent baseline and is
exposed in the metadata for comparison).

Run:
    python train_credit_score.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_loan_applicants

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

FEATURES = [
    "age", "monthly_income", "years_employed", "existing_loans", "existing_emi",
    "foir", "payment_history_score", "credit_utilization", "credit_history_years",
]


def score_to_band(score):
    if score < 580:
        return "Poor"
    elif score < 670:
        return "Fair"
    elif score < 740:
        return "Good"
    else:
        return "Excellent"


def train():
    df = generate_loan_applicants(n=6000)
    df["credit_band"] = df["credit_score"].apply(score_to_band)

    X = df[FEATURES].values
    y_band = df["credit_band"].values

    le = LabelEncoder()
    y_encoded = le.fit_transform(y_band)

    X_train, X_test, y_train, y_test = train_test_split(X, y_encoded, test_size=0.2, random_state=42, stratify=y_encoded)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    # --- Logistic Regression baseline ---
    logreg = LogisticRegression(max_iter=1000)
    logreg.fit(X_train_scaled, y_train)
    logreg_pred = logreg.predict(X_test_scaled)
    logreg_acc = accuracy_score(y_test, logreg_pred)
    logreg_f1 = f1_score(y_test, logreg_pred, average="weighted")

    # --- Random Forest (usually stronger on tabular, nonlinear features) ---
    rf = RandomForestClassifier(n_estimators=200, max_depth=10, random_state=42, class_weight="balanced")
    rf.fit(X_train, y_train)  # RF doesn't need scaling
    rf_pred = rf.predict(X_test)
    rf_acc = accuracy_score(y_test, rf_pred)
    rf_f1 = f1_score(y_test, rf_pred, average="weighted")

    print(f"Logistic Regression — accuracy: {logreg_acc:.4f}, weighted F1: {logreg_f1:.4f}")
    print(f"Random Forest       — accuracy: {rf_acc:.4f}, weighted F1: {rf_f1:.4f}")

    best_name = "random_forest" if rf_f1 >= logreg_f1 else "logistic_regression"
    best_model = rf if rf_f1 >= logreg_f1 else logreg
    best_pred = rf_pred if rf_f1 >= logreg_f1 else logreg_pred
    best_X_input = X_test if rf_f1 >= logreg_f1 else X_test_scaled

    print(f"\nSelected best model: {best_name}")
    print("\nClassification report:")
    print(classification_report(y_test, best_pred, target_names=le.classes_))

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(best_model, os.path.join(MODEL_DIR, "credit_score_model.pkl"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "credit_score_scaler.pkl"))
    joblib.dump(le, os.path.join(MODEL_DIR, "credit_score_label_encoder.pkl"))

    metadata = {
        "model": best_name,
        "uses_scaling": best_name == "logistic_regression",
        "features": FEATURES,
        "classes": list(le.classes_),
        "logreg_accuracy": round(float(logreg_acc), 4),
        "logreg_f1": round(float(logreg_f1), 4),
        "rf_accuracy": round(float(rf_acc), 4),
        "rf_f1": round(float(rf_f1), 4),
        "confusion_matrix": confusion_matrix(y_test, best_pred).tolist(),
    }
    with open(os.path.join(MODEL_DIR, "credit_score_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved model, scaler, label encoder, and metadata to {MODEL_DIR}")
    return best_model, scaler, le, best_name


def predict_credit_band(features_dict, model=None, scaler=None, le=None, model_name=None):
    if model is None:
        model = joblib.load(os.path.join(MODEL_DIR, "credit_score_model.pkl"))
    if scaler is None:
        scaler = joblib.load(os.path.join(MODEL_DIR, "credit_score_scaler.pkl"))
    if le is None:
        le = joblib.load(os.path.join(MODEL_DIR, "credit_score_label_encoder.pkl"))
    if model_name is None:
        with open(os.path.join(MODEL_DIR, "credit_score_metadata.json")) as f:
            model_name = json.load(f)["model"]

    X = np.array([[features_dict[f] for f in FEATURES]])
    if model_name == "logistic_regression":
        X = scaler.transform(X)
        proba = model.predict_proba(X)[0]
    else:
        proba = model.predict_proba(X)[0]

    pred_idx = int(np.argmax(proba))
    band = le.inverse_transform([pred_idx])[0]
    confidence = float(proba[pred_idx])
    return {"predicted_band": band, "confidence": round(confidence, 3), "class_probabilities": dict(zip(le.classes_, [round(float(p), 3) for p in proba]))}


if __name__ == "__main__":
    train()

    sample = {
        "age": 32, "monthly_income": 75000, "years_employed": 6, "existing_loans": 1,
        "existing_emi": 12000, "foir": 0.25, "payment_history_score": 0.92,
        "credit_utilization": 0.2, "credit_history_years": 8,
    }
    print(f"\nSample prediction for {sample}:")
    print(predict_credit_band(sample))
