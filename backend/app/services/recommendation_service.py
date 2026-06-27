"""
app/services/recommendation_service.py
"""

import os
from functools import lru_cache

import numpy as np
import pandas as pd
import joblib

from app.core.config import MODELS_DIR

RISK_ORDER = ["Very Low", "Low", "Moderate", "Moderately High", "High", "Very High"]
RISK_RANK = {r: i for i, r in enumerate(RISK_ORDER)}
RISK_PROFILE_TO_TARGET_RANK = {"Conservative": 1.0, "Moderate": 2.5, "Aggressive": 4.5}


@lru_cache(maxsize=1)
def _load_artifacts():
    pivot = joblib.load(os.path.join(MODELS_DIR, "recommendation_user_fund_matrix.pkl"))
    sim_df = joblib.load(os.path.join(MODELS_DIR, "recommendation_fund_similarity.pkl"))
    fund_df = pd.read_json(os.path.join(MODELS_DIR, "recommendation_fund_catalog.json"))
    return pivot, sim_df, fund_df


def _content_based_scores(fund_df, risk_profile):
    target_rank = RISK_PROFILE_TO_TARGET_RANK.get(risk_profile, 2.5)
    fund_df = fund_df.copy()
    fund_df["risk_rank"] = fund_df["risk"].map(RISK_RANK)
    fund_df["content_score"] = 1 / (1 + np.abs(fund_df["risk_rank"] - target_rank))
    return fund_df.set_index("fund_id")["content_score"]


def _collaborative_scores(user_id, pivot, sim_df, fund_df):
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


def get_recommendations(user_id: int, risk_profile: str, top_n: int = 5) -> dict:
    pivot, sim_df, fund_df = _load_artifacts()

    content_scores = _content_based_scores(fund_df, risk_profile)
    collab_scores = _collaborative_scores(user_id, pivot, sim_df, fund_df)
    combined = 0.5 * content_scores + 0.5 * collab_scores

    if user_id in pivot.index:
        already_held = pivot.loc[user_id]
        combined = combined[~combined.index.isin(already_held[already_held > 0].index)]

    top_funds = combined.sort_values(ascending=False).head(top_n)
    result = fund_df.set_index("fund_id").loc[top_funds.index].copy()
    result["recommendation_score"] = top_funds.values
    result = result.reset_index()[["fund_id", "name", "category", "risk", "avg_cagr", "recommendation_score"]]
    result["recommendation_score"] = result["recommendation_score"].round(4)

    return {"recommendations": result.to_dict("records")}
