"""
models/scripts/train_anomaly_detection.py

MODEL 5: Isolation Forest — Spending Anomaly Detection
===========================================================
Flags unusual transactions (unusually large amount for the category, or
spent at an unusual hour) without needing labeled fraud data — Isolation
Forest is unsupervised, isolating outliers by how few random partitions it
takes to separate them from the rest of the data.

We DO have ground-truth anomaly labels in our synthetic data (is_anomaly_true),
so we use them only for EVALUATION (precision/recall), never for training —
this mirrors how you'd deploy it in production, where you rarely have reliable
fraud/anomaly labels up front.

Run:
    python train_anomaly_detection.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd
import joblib
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import precision_score, recall_score, f1_score, confusion_matrix

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_transactions

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

NUMERIC_FEATURES = ["amount", "hour", "amount_pct_of_income"]


def train(contamination=0.025):
    df = generate_transactions(n_normal=4000, n_anomalies=100, monthly_income=80000)

    le = LabelEncoder()
    df["category_encoded"] = le.fit_transform(df["category"])
    feature_cols = NUMERIC_FEATURES + ["category_encoded"]

    X = df[feature_cols].values
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # contamination ~ expected proportion of anomalies; matches our injection rate
    iso_forest = IsolationForest(n_estimators=200, contamination=contamination, random_state=42)
    raw_pred = iso_forest.fit_predict(X_scaled)  # -1 = anomaly, 1 = normal
    df["predicted_anomaly"] = (raw_pred == -1).astype(int)

    anomaly_scores = -iso_forest.score_samples(X_scaled)  # higher = more anomalous
    df["anomaly_score"] = anomaly_scores

    precision = precision_score(df["is_anomaly_true"], df["predicted_anomaly"])
    recall = recall_score(df["is_anomaly_true"], df["predicted_anomaly"])
    f1 = f1_score(df["is_anomaly_true"], df["predicted_anomaly"])
    cm = confusion_matrix(df["is_anomaly_true"], df["predicted_anomaly"])

    print(f"Precision: {precision:.4f}  Recall: {recall:.4f}  F1: {f1:.4f}")
    print(f"Confusion matrix (rows=true, cols=pred) [Normal, Anomaly]:\n{cm}")

    print("\nTop 5 highest anomaly scores:")
    print(df.sort_values("anomaly_score", ascending=False)[["category", "amount", "hour", "is_anomaly_true", "anomaly_score"]].head())

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(iso_forest, os.path.join(MODEL_DIR, "anomaly_detection_model.pkl"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "anomaly_detection_scaler.pkl"))
    joblib.dump(le, os.path.join(MODEL_DIR, "anomaly_detection_category_encoder.pkl"))

    metadata = {
        "model": "IsolationForest",
        "contamination": contamination,
        "features": feature_cols,
        "categories": le.classes_.tolist(),
        "precision": round(float(precision), 4),
        "recall": round(float(recall), 4),
        "f1": round(float(f1), 4),
    }
    with open(os.path.join(MODEL_DIR, "anomaly_detection_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved model, scaler, encoder, and metadata to {MODEL_DIR}")
    return iso_forest, scaler, le


def predict_anomaly(transaction_dict, model=None, scaler=None, le=None):
    """
    transaction_dict keys: amount, hour, amount_pct_of_income, category
    """
    if model is None:
        model = joblib.load(os.path.join(MODEL_DIR, "anomaly_detection_model.pkl"))
    if scaler is None:
        scaler = joblib.load(os.path.join(MODEL_DIR, "anomaly_detection_scaler.pkl"))
    if le is None:
        le = joblib.load(os.path.join(MODEL_DIR, "anomaly_detection_category_encoder.pkl"))

    try:
        category_encoded = le.transform([transaction_dict["category"]])[0]
    except ValueError:
        category_encoded = 0  # unseen category, fall back to a default bucket

    X = np.array([[
        transaction_dict["amount"], transaction_dict["hour"],
        transaction_dict["amount_pct_of_income"], category_encoded,
    ]])
    X_scaled = scaler.transform(X)
    is_anomaly = model.predict(X_scaled)[0] == -1
    score = float(-model.score_samples(X_scaled)[0])
    return {"is_anomaly": bool(is_anomaly), "anomaly_score": round(score, 4)}


if __name__ == "__main__":
    train()

    sample_normal = {"amount": 2400, "hour": 14, "amount_pct_of_income": 3.0, "category": "groceries"}
    sample_anomalous = {"amount": 45000, "hour": 2, "amount_pct_of_income": 56.0, "category": "shopping"}
    print(f"\nNormal transaction: {predict_anomaly(sample_normal)}")
    print(f"Suspicious transaction: {predict_anomaly(sample_anomalous)}")
