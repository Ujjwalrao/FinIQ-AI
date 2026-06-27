"""
models/scripts/train_risk_profiling.py

MODEL 1: K-Means Clustering — Investor Risk Profiling
========================================================
Clusters investors into risk buckets (e.g. Conservative / Moderate / Aggressive)
based on age, income, investment horizon, existing equity allocation, etc.
Unlike a hand-written if/else rulebook, K-Means discovers natural groupings in
the data and lets us label clusters by their characteristics after the fact.

Pipeline: load/generate data -> scale features -> fit K-Means -> label clusters
by their mean risk_score -> evaluate (silhouette score) -> save model + scaler.

Run:
    python train_risk_profiling.py                 # synthetic data (default)
    python train_risk_profiling.py --use-real-data  # placeholder for real data hook
"""

import argparse
import os
import sys
import json

import numpy as np
import pandas as pd
import joblib
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_investor_profiles

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")
FEATURES = [
    "age", "monthly_income", "investment_horizon_years",
    "equity_allocation_pct", "monthly_investment_pct_of_income", "dependents",
]


def load_data(use_real_data=False):
    if use_real_data:
        print("NOTE: real investor-profile data has no single free public source; "
              "wire this up to your own user database when available. Falling back to synthetic.")
    return generate_investor_profiles(n=2000)


def label_clusters(df, cluster_col="cluster"):
    """Rank clusters by mean risk_score and assign human-readable labels."""
    cluster_means = df.groupby(cluster_col)["risk_score"].mean().sort_values()
    ordered_labels = ["Conservative", "Moderate", "Aggressive"][: len(cluster_means)]
    label_map = {cluster_id: label for cluster_id, label in zip(cluster_means.index, ordered_labels)}
    return label_map


def train(n_clusters=3, use_real_data=False):
    df = load_data(use_real_data)
    X = df[FEATURES].values

    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
    df["cluster"] = kmeans.fit_predict(X_scaled)

    sil_score = silhouette_score(X_scaled, df["cluster"])
    print(f"Silhouette score: {sil_score:.4f} (closer to 1 is better separated clusters)")

    label_map = label_clusters(df)
    df["risk_profile"] = df["cluster"].map(label_map)

    print("\nCluster profile summary:")
    summary = df.groupby("risk_profile")[FEATURES + ["risk_score"]].mean().round(1)
    print(summary)

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(kmeans, os.path.join(MODEL_DIR, "risk_profiling_kmeans.pkl"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "risk_profiling_scaler.pkl"))

    metadata = {
        "model": "KMeans",
        "n_clusters": n_clusters,
        "features": FEATURES,
        "cluster_label_map": {str(k): v for k, v in label_map.items()},
        "silhouette_score": round(float(sil_score), 4),
        "cluster_centers_summary": summary.to_dict(),
    }
    with open(os.path.join(MODEL_DIR, "risk_profiling_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved model, scaler, and metadata to {MODEL_DIR}")
    return kmeans, scaler, label_map


def predict_risk_profile(features_dict, kmeans=None, scaler=None, label_map=None):
    """
    Predict risk profile for a single user.
    features_dict keys must match FEATURES order:
        age, monthly_income, investment_horizon_years, equity_allocation_pct,
        monthly_investment_pct_of_income, dependents
    """
    if kmeans is None:
        kmeans = joblib.load(os.path.join(MODEL_DIR, "risk_profiling_kmeans.pkl"))
    if scaler is None:
        scaler = joblib.load(os.path.join(MODEL_DIR, "risk_profiling_scaler.pkl"))
    if label_map is None:
        with open(os.path.join(MODEL_DIR, "risk_profiling_metadata.json")) as f:
            meta = json.load(f)
        label_map = {int(k): v for k, v in meta["cluster_label_map"].items()}

    X = np.array([[features_dict[f] for f in FEATURES]])
    X_scaled = scaler.transform(X)
    cluster = kmeans.predict(X_scaled)[0]
    return label_map[cluster]


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--use-real-data", action="store_true")
    parser.add_argument("--n-clusters", type=int, default=3)
    args = parser.parse_args()

    train(n_clusters=args.n_clusters, use_real_data=args.use_real_data)

    # quick sanity check prediction
    sample = {
        "age": 28, "monthly_income": 120000, "investment_horizon_years": 20,
        "equity_allocation_pct": 80, "monthly_investment_pct_of_income": 25, "dependents": 0,
    }
    print(f"\nSample prediction for {sample}:")
    print("->", predict_risk_profile(sample))
