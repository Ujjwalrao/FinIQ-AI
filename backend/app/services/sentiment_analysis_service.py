"""
app/services/sentiment_analysis_service.py
"""

import os
import json
import re
from functools import lru_cache

from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer

from app.core.config import MODELS_DIR


@lru_cache(maxsize=1)
def _load_artifacts():
    with open(os.path.join(MODELS_DIR, "sentiment_analysis_metadata.json")) as f:
        meta = json.load(f)
    analyzer = SentimentIntensityAnalyzer()
    analyzer.lexicon.update(meta["finance_lexicon_boost"])
    analyzer.lexicon.update(meta.get("phrase_token_scores", {}))
    phrase_patterns = [
        (re.compile(p["pattern"], re.IGNORECASE), p["token"])
        for p in meta.get("phrase_rewrite_patterns", [])
    ]
    return analyzer, meta["pos_threshold"], meta["neg_threshold"], phrase_patterns


def _preprocess_phrases(text, phrase_patterns):
    for pattern, token in phrase_patterns:
        text = pattern.sub(token, text)
    return text


def _score_to_label(compound, pos_threshold, neg_threshold):
    if compound >= pos_threshold:
        return "positive"
    elif compound <= neg_threshold:
        return "negative"
    return "neutral"


def predict(headline: str) -> dict:
    analyzer, pos_t, neg_t, phrase_patterns = _load_artifacts()
    processed = _preprocess_phrases(headline, phrase_patterns)
    vs = analyzer.polarity_scores(processed)
    label = _score_to_label(vs["compound"], pos_t, neg_t)
    return {
        "sentiment": label,
        "compound_score": round(vs["compound"], 4),
        "scores": {k: round(v, 4) for k, v in vs.items()},
    }


def predict_batch(headlines: list) -> dict:
    results = [predict(h) for h in headlines]
    avg_score = sum(r["compound_score"] for r in results) / len(results) if results else 0
    _, pos_t, neg_t, _ = _load_artifacts()
    overall = _score_to_label(avg_score, pos_t, neg_t)
    return {
        "results": results,
        "overall_sentiment": overall,
        "overall_score": round(avg_score, 4),
    }
