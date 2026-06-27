"""
app/services/nlp_assistant_service.py
"""

import os
import json
import re
from functools import lru_cache

from app.core.config import MODELS_DIR

INDIAN_UNIT_MULTIPLIERS = {
    "crore": 1e7, "crores": 1e7, "cr": 1e7,
    "lakh": 1e5, "lakhs": 1e5, "lac": 1e5, "lacs": 1e5,
    "thousand": 1e3, "k": 1e3,
}

AMOUNT_PATTERN = re.compile(
    r"(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(crore|crores|cr|lakh|lakhs|lac|lacs|thousand|k)?",
    re.IGNORECASE,
)
PERCENT_PATTERN = re.compile(r"([\d.]+)\s*(%|percent|per cent|pct)", re.IGNORECASE)
YEARS_PATTERN = re.compile(r"([\d.]+)\s*(years|year|yrs|yr)\b", re.IGNORECASE)
MONTHS_PATTERN = re.compile(r"([\d.]+)\s*(months|month|mos|mo)\b", re.IGNORECASE)

CALCULATOR_PATHS = {
    "emi": "/calculator/emi", "sip": "/calculator/sip", "lumpsum": "/calculator/lumpsum",
    "fd-rd": "/calculator/fd-rd", "compound-interest": "/calculator/compound-interest",
    "simple-interest": "/calculator/simple-interest", "home-loan": "/calculator/home-loan",
    "car-loan": "/calculator/car-loan", "personal-loan": "/calculator/personal-loan",
    "loan-eligibility": "/calculator/loan-eligibility", "prepayment": "/calculator/prepayment",
    "ppf": "/calculator/ppf", "nps": "/calculator/nps", "retirement": "/calculator/retirement",
    "goal-investment": "/calculator/goal-investment", "cagr": "/calculator/cagr",
    "income-tax": "/calculator/income-tax", "hra": "/calculator/hra",
    "capital-gains": "/calculator/capital-gains", "inflation": "/calculator/inflation",
    "net-worth": "/calculator/net-worth", "currency-converter": "/calculator/currency-converter",
    "break-even": "/calculator/break-even",
}


@lru_cache(maxsize=1)
def _load_lexicon():
    with open(os.path.join(MODELS_DIR, "nlp_assistant_lexicon.json")) as f:
        data = json.load(f)
    return data["intent_lexicon"], data["calculator_labels"]


def _extract_amounts(text):
    results = []
    for match in AMOUNT_PATTERN.finditer(text):
        raw_num, unit = match.groups()
        if not raw_num or not raw_num.strip():
            continue
        try:
            num = float(raw_num.replace(",", ""))
        except ValueError:
            continue
        if unit:
            num *= INDIAN_UNIT_MULTIPLIERS.get(unit.lower(), 1)
        results.append(num)
    return results


def _extract_percent(text):
    m = PERCENT_PATTERN.search(text)
    return float(m.group(1)) if m else None


def _extract_years(text):
    m = YEARS_PATTERN.search(text)
    if m:
        return float(m.group(1))
    m = MONTHS_PATTERN.search(text)
    if m:
        return float(m.group(1)) / 12
    return None


def _classify_intent(text, lexicon):
    text_lower = text.lower()
    scores = {}
    for intent, phrases in lexicon.items():
        matched = [p for p in phrases if p in text_lower]
        if matched:
            scores[intent] = sum(len(p) for p in matched)
    if not scores:
        return None, 0.0
    best_intent = max(scores, key=scores.get)
    total_score = sum(scores.values())
    confidence = scores[best_intent] / total_score if total_score > 0 else 0
    return best_intent, round(confidence, 3)


def parse_query(text: str) -> dict:
    lexicon, calculator_labels = _load_lexicon()
    intent, confidence = _classify_intent(text, lexicon)

    return {
        "query": text,
        "intent": intent,
        "calculator_label": calculator_labels.get(intent) if intent else None,
        "calculator_path": CALCULATOR_PATHS.get(intent) if intent else None,
        "confidence": confidence,
        "slots": {
            "amounts_detected": _extract_amounts(text),
            "rate_pct": _extract_percent(text),
            "years": _extract_years(text),
        },
    }
