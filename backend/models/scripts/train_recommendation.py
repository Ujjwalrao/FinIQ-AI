"""
models/scripts/train_recommendation.py

MODEL 7: Collaborative + Content-Based Filtering — Investment Recommendation
====================================================================================
Hybrid recommender for mutual funds:
  1. CONTENT-BASED: recommends funds matching the user's risk profile (using
     a simple risk-category similarity over the fund catalog's own features —
     no other users needed, works even for a brand-new user).
  2. COLLABORATIVE: builds a user-fund rating matrix and uses item-item
     cosine similarity (funds liked by similar users) to recommend funds the
     user hasn't tried yet — improves as more users rate more funds.
  3. HYBRID: blends both scores so cold-start users still get sensible
     recommendations, while active users get personalization beyond just
     their stated risk profile.

Run:
    python train_recommendation.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd
import joblib
from sklearn.metrics.pairwise import cosine_similarity

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_user_fund_interactions, FUND_CATALOG

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

RISK_ORDER = ["Very Low", "Low", "Moderate", "Moderately High", "High", "Very High"]
RISK_RANK = {r: i for i, r in enumerate(RISK_ORDER)}

RISK_PROFILE_TO_TARGET_RANK = {
    "Conservative": 1.0,   # targets Low-ish risk funds
    "Moderate": 2.5,       # targets Moderate-ish funds
    "Aggressive": 4.5,     # targets High-ish risk funds
}


def build_item_item_similarity(interactions_df, fund_df):
    """Build a user x fund rating matrix, then fund x fund cosine similarity."""
    pivot = interactions_df.pivot_table(index="user_id", columns="fund_id", values="rating", fill_value=0)
    for fid in fund_df["fund_id"]:
        if fid not in pivot.columns:
            pivot[fid] = 0
    pivot = pivot[sorted(pivot.columns)]
    sim_matrix = cosine_similarity(pivot.T)
    sim_df = pd.DataFrame(sim_matrix, index=pivot.columns, columns=pivot.columns)
    return pivot, sim_df


def content_based_scores(fund_df, risk_profile):
    target_rank = RISK_PROFILE_TO_TARGET_RANK.get(risk_profile, 2.5)
    fund_df = fund_df.copy()
    fund_df["risk_rank"] = fund_df["risk"].map(RISK_RANK)
    fund_df["content_score"] = 1 / (1 + np.abs(fund_df["risk_rank"] - target_rank))
    return fund_df.set_index("fund_id")["content_score"]


def collaborative_scores(user_id, pivot, sim_df, fund_df):
    """Score every fund for a user based on similarity to funds they already rated highly."""
    if user_id not in pivot.index:
        return pd.Series(0, index=fund_df["fund_id"])
    user_ratings = pivot.loc[user_id]
    rated_funds = user_ratings[user_ratings > 0]
    if rated_funds.empty:
        return pd.Series(0, index=fund_df["fund_id"])

    scores = pd.Series(0.0, index=fund_df["fund_id"])
    for fund_id in fund_df["fund_id"]:
        if fund_id in rated_funds.index:
            continue
        sim_scores = sim_df.loc[fund_id, rated_funds.index]
        weighted = (sim_scores * rated_funds).sum() / (sim_scores.abs().sum() + 1e-9)
        scores[fund_id] = weighted
    if scores.max() > 0:
        scores = scores / scores.max()
    return scores


def hybrid_recommend(user_id, risk_profile, pivot, sim_df, fund_df, top_n=5, content_weight=0.5):
    content_scores = content_based_scores(fund_df, risk_profile)
    collab_scores = collaborative_scores(user_id, pivot, sim_df, fund_df)

    combined = content_weight * content_scores + (1 - content_weight) * collab_scores

    if user_id in pivot.index:
        already_held = pivot.loc[user_id]
        combined = combined[~combined.index.isin(already_held[already_held > 0].index)]

    top_funds = combined.sort_values(ascending=False).head(top_n)
    result = fund_df.set_index("fund_id").loc[top_funds.index].copy()
    result["recommendation_score"] = top_funds.values
    return result.reset_index()[["fund_id", "name", "category", "risk", "avg_cagr", "recommendation_score"]]


def train():
    interactions, fund_df = generate_user_fund_interactions(n_users=500)
    pivot, sim_df = build_item_item_similarity(interactions, fund_df)

    print(f"Built rating matrix: {pivot.shape[0]} users x {pivot.shape[1]} funds")
    print(f"Total ratings: {len(interactions)}")
    sparsity = 1 - (interactions.shape[0] / (pivot.shape[0] * pivot.shape[1]))
    print(f"Matrix sparsity: {sparsity:.2%}")

    sample_user = interactions[interactions["risk_profile"] == "Conservative"]["user_id"].iloc[0]
    recs = hybrid_recommend(sample_user, "Conservative", pivot, sim_df, fund_df)
    print(f"\nSample recommendations for Conservative user {sample_user}:")
    print(recs.to_string(index=False))

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(pivot, os.path.join(MODEL_DIR, "recommendation_user_fund_matrix.pkl"))
    joblib.dump(sim_df, os.path.join(MODEL_DIR, "recommendation_fund_similarity.pkl"))
    fund_df.to_json(os.path.join(MODEL_DIR, "recommendation_fund_catalog.json"), orient="records", indent=2)

    metadata = {
        "model": "Hybrid (content-based + item-item collaborative filtering)",
        "n_users": int(pivot.shape[0]),
        "n_funds": int(pivot.shape[1]),
        "sparsity": round(float(sparsity), 4),
        "risk_profile_target_ranks": RISK_PROFILE_TO_TARGET_RANK,
    }
    with open(os.path.join(MODEL_DIR, "recommendation_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved rating matrix, similarity matrix, fund catalog, and metadata to {MODEL_DIR}")
    return pivot, sim_df, fund_df


def get_recommendations(user_id, risk_profile, top_n=5, pivot=None, sim_df=None, fund_df=None):
    if pivot is None:
        pivot = joblib.load(os.path.join(MODEL_DIR, "recommendation_user_fund_matrix.pkl"))
    if sim_df is None:
        sim_df = joblib.load(os.path.join(MODEL_DIR, "recommendation_fund_similarity.pkl"))
    if fund_df is None:
        fund_df = pd.read_json(os.path.join(MODEL_DIR, "recommendation_fund_catalog.json"))
    return hybrid_recommend(user_id, risk_profile, pivot, sim_df, fund_df, top_n=top_n)


if __name__ == "__main__":
    train()

    print("\nCold-start recommendation for a brand-new Aggressive user (no rating history):")
    recs = get_recommendations(user_id=999999, risk_profile="Aggressive", top_n=5)
    print(recs.to_string(index=False))
