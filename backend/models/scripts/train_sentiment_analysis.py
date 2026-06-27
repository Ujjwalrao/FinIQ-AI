"""
models/scripts/train_sentiment_analysis.py

MODEL 6: VADER — Market Sentiment Analysis on News Headlines
==================================================================
VADER (Valence Aware Dictionary and sEntiment Reasoner) is a lexicon + rule
based sentiment model — it needs no training data at all, which makes it a
great zero-setup baseline for finance headlines. We DO, however, calibrate
the positive/negative/neutral thresholds against a small labeled sample of
real-style headlines and report accuracy, since VADER's default thresholds
were tuned for social media text, not financial news (financial headlines
are far more measured in tone — "stocks fall 2%" is negative news delivered
in neutral language, so an off-the-shelf threshold can under-call negativity).

This script also adds a small finance-specific lexicon boost (e.g. "rally",
"crash", "plunge", "surge") since VADER's general lexicon under-weights
finance jargon.

Run:
    python train_sentiment_analysis.py
"""

import os
import sys
import json
import re

import pandas as pd
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from sklearn.metrics import accuracy_score, classification_report

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_headline_dataset

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

# Finance-specific lexicon additions — VADER's general-purpose lexicon
# under-rates words common in market headlines.
FINANCE_LEXICON_BOOST = {
    "rally": 2.5, "rallies": 2.5, "rallied": 2.5, "rallying": 2.5,
    "surge": 2.7, "surges": 2.7, "surged": 2.7, "surging": 2.7,
    "soar": 2.8, "soars": 2.8, "soared": 2.8, "soaring": 2.8,
    "jump": 1.8, "jumps": 1.8, "jumped": 1.8, "jumping": 1.8,
    "gain": 1.5, "gains": 1.5, "gained": 1.5, "gaining": 1.5,
    "rebound": 1.8, "rebounds": 1.8, "rebounded": 1.8, "rebounding": 1.8,
    "outperform": 2.0, "outperforms": 2.0, "outperformed": 2.0,
    "beat": 1.5, "beats": 1.5, "beating": 1.5,
    "upgrade": 1.8, "upgrades": 1.8, "upgraded": 1.8,
    "bullish": 2.2,
    "crash": -3.0, "crashes": -3.0, "crashed": -3.0, "crashing": -3.0,
    "plunge": -2.8, "plunges": -2.8, "plunged": -2.8, "plunging": -2.8,
    "tumble": -2.3, "tumbles": -2.3, "tumbled": -2.3, "tumbling": -2.3,
    "slump": -2.2, "slumps": -2.2, "slumped": -2.2, "slumping": -2.2,
    "slide": -1.5, "slides": -1.5, "slid": -1.5, "sliding": -1.5,
    "tank": -2.5, "tanks": -2.5, "tanked": -2.5, "tanking": -2.5,
    "sell-off": -2.2, "selloff": -2.2, "sell-offs": -2.2,
    "bearish": -2.2,
    "downgrade": -1.8, "downgrades": -1.8, "downgraded": -1.8,
    "default": -2.5, "defaults": -2.5, "defaulted": -2.5,
    "recession": -2.0, "inflation": -0.8, "volatility": -0.5,
    "stable": 0.8, "steady": 0.5,
    # NOTE: "record high" / "all-time low" style two-word phrases are intentionally NOT
    # in this lexicon. VADER does single-token lookups only — it never checks multi-word
    # spans — so a key like "record high" would silently never match. Adding "record" as
    # a standalone positive token would be wrong too, since "record low" should be negative.
    # Phrases like this need a small pre-processing pass (e.g. a regex that maps
    # "record high"/"all-time high" -> a synthetic positive token, and "record low"/
    # "all-time low" -> a synthetic negative token, before handing text to VADER) rather
    # than a lexicon entry. Left as a documented follow-up rather than papered over here.
}


def build_analyzer():
    analyzer = SentimentIntensityAnalyzer()
    analyzer.lexicon.update(FINANCE_LEXICON_BOOST)
    analyzer.lexicon.update(PHRASE_TOKEN_SCORES)
    return analyzer


# VADER tokenizes and looks up single words only, so multi-word financial idioms
# ("record high", "all-time low", "fresh high") would silently never match if simply
# added as dict keys. Fix: rewrite them into single synthetic tokens BEFORE handing
# text to VADER, then give those synthetic tokens lexicon scores.
PHRASE_REWRITES = [
    (re.compile(r"\brecord\s+high\b", re.IGNORECASE), "recordhigh_pos"),
    (re.compile(r"\bfresh\s+high\b", re.IGNORECASE), "recordhigh_pos"),
    (re.compile(r"\ball[- ]time\s+high\b", re.IGNORECASE), "recordhigh_pos"),
    (re.compile(r"\brecord\s+low\b", re.IGNORECASE), "recordlow_neg"),
    (re.compile(r"\ball[- ]time\s+low\b", re.IGNORECASE), "recordlow_neg"),
    (re.compile(r"\bfresh\s+low\b", re.IGNORECASE), "recordlow_neg"),
]
PHRASE_TOKEN_SCORES = {"recordhigh_pos": 2.5, "recordlow_neg": -2.5}


def preprocess_phrases(text: str) -> str:
    for pattern, token in PHRASE_REWRITES:
        text = pattern.sub(token, text)
    return text


def score_to_label(compound, pos_threshold=0.05, neg_threshold=-0.05):
    if compound >= pos_threshold:
        return "positive"
    elif compound <= neg_threshold:
        return "negative"
    return "neutral"


def evaluate(analyzer, df, pos_threshold=0.05, neg_threshold=-0.05):
    preds = []
    scores = []
    for headline in df["headline"]:
        vs = analyzer.polarity_scores(preprocess_phrases(headline))
        scores.append(vs["compound"])
        preds.append(score_to_label(vs["compound"], pos_threshold, neg_threshold))
    df = df.copy()
    df["compound_score"] = scores
    df["predicted_sentiment"] = preds
    acc = accuracy_score(df["true_sentiment"], df["predicted_sentiment"])
    return df, acc


def calibrate_thresholds(analyzer, df):
    """Grid-search small threshold adjustments to maximize accuracy on the labeled sample."""
    best_acc = -1
    best_thresholds = (0.05, -0.05)
    for pos_t in [0.02, 0.05, 0.08, 0.1, 0.15]:
        for neg_t in [-0.02, -0.05, -0.08, -0.1, -0.15]:
            _, acc = evaluate(analyzer, df, pos_t, neg_t)
            if acc > best_acc:
                best_acc = acc
                best_thresholds = (pos_t, neg_t)
    return best_thresholds, best_acc


def train():
    analyzer = build_analyzer()
    df = generate_headline_dataset()

    default_result, default_acc = evaluate(analyzer, df)
    print(f"Default thresholds (0.05 / -0.05) — accuracy: {default_acc:.4f}")

    (pos_t, neg_t), best_acc = calibrate_thresholds(analyzer, df)
    print(f"Calibrated thresholds ({pos_t} / {neg_t}) — accuracy: {best_acc:.4f}")

    final_result, final_acc = evaluate(analyzer, df, pos_t, neg_t)
    print("\nClassification report (calibrated):")
    print(classification_report(final_result["true_sentiment"], final_result["predicted_sentiment"]))
    print("\nSample predictions:")
    print(final_result[["headline", "compound_score", "predicted_sentiment", "true_sentiment"]].to_string(index=False))

    os.makedirs(MODEL_DIR, exist_ok=True)
    # VADER itself needs no serialized "model" — we save the lexicon boost + calibrated
    # thresholds so the FastAPI service reproduces the exact same analyzer at inference time.
    metadata = {
        "model": "VADER + finance lexicon boost + multi-word phrase preprocessing",
        "pos_threshold": pos_t,
        "neg_threshold": neg_t,
        "accuracy_on_sample": round(float(final_acc), 4),
        "finance_lexicon_boost": FINANCE_LEXICON_BOOST,
        "phrase_token_scores": PHRASE_TOKEN_SCORES,
        "phrase_rewrite_patterns": [
            {"pattern": p.pattern, "token": t} for p, t in PHRASE_REWRITES
        ],
    }
    with open(os.path.join(MODEL_DIR, "sentiment_analysis_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved calibrated thresholds + lexicon boost to {MODEL_DIR}")
    return analyzer, pos_t, neg_t


def predict_sentiment(headline, analyzer=None, pos_threshold=None, neg_threshold=None):
    if analyzer is None:
        analyzer = build_analyzer()
    if pos_threshold is None or neg_threshold is None:
        with open(os.path.join(MODEL_DIR, "sentiment_analysis_metadata.json")) as f:
            meta = json.load(f)
        pos_threshold = meta["pos_threshold"]
        neg_threshold = meta["neg_threshold"]

    vs = analyzer.polarity_scores(preprocess_phrases(headline))
    label = score_to_label(vs["compound"], pos_threshold, neg_threshold)
    return {"sentiment": label, "compound_score": round(vs["compound"], 4), "scores": {k: round(v, 4) for k, v in vs.items()}}


if __name__ == "__main__":
    train()

    print("\nNew headline test:")
    print(predict_sentiment("Nifty plunges 600 points as global markets crash on recession fears"))
    print(predict_sentiment("Mutual fund SIP inflows hit record high in latest AMFI data"))
