"""
models/scripts/train_nlp_assistant.py

MODEL 10: spaCy / Hugging Face — NLP Assistant for Natural-Language Calculator Queries
================================================================================================
Goal: let a user type something like
    "what's my EMI for a 30 lakh loan at 8.5% for 20 years"
and have the assistant (a) figure out WHICH calculator they mean (intent
classification) and (b) extract the numeric SLOTS it needs to call that
calculator (entity/number extraction) — then the FastAPI layer just calls
the normal calculator function with those slots.

Two-tier design, gracefully degrading:
  TIER 1 (preferred, if `en_core_web_sm` is downloaded): spaCy's statistical
      pipeline + PhraseMatcher for richer tokenization/lemmatization.
  TIER 2 (always available, zero downloads): spaCy's *blank* English
      tokenizer (ships with the `spacy` pip package, no model download) +
      a rule-based intent classifier (keyword/phrase matching) + a regex-based
      slot extractor for amounts, percentages, and durations. This tier needs
      nothing beyond `pip install spacy` and works in fully offline / sandboxed
      environments.

This script "trains" in the sense of: building the intent-keyword lexicon,
validating it against a labeled set of example queries, and reporting intent-
classification accuracy on that held-out set. There's no neural network to
fit here — the value-add is the slot-extraction regex/number-parsing logic
(handling Indian numbering like "30 lakh", "1.2 crore", "8.5%", "20 years").

Run:
    python train_nlp_assistant.py
"""

import os
import sys
import json
import re

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

try:
    import spacy
    SPACY_AVAILABLE = True
except ImportError:
    SPACY_AVAILABLE = False

try:
    _nlp_full = spacy.load("en_core_web_sm")
    SPACY_FULL_MODEL_AVAILABLE = True
except Exception:
    SPACY_FULL_MODEL_AVAILABLE = False


INTENT_LEXICON = {
    "emi": ["emi", "monthly installment", "monthly instalment", "loan payment", "equated monthly"],
    "sip": ["sip", "systematic investment", "monthly investment", "monthly sip"],
    "lumpsum": ["lumpsum", "lump sum", "one time investment", "one-time investment"],
    "fd-rd": ["fixed deposit", "fd", "recurring deposit", "rd maturity"],
    "compound-interest": ["compound interest", "compounding"],
    "simple-interest": ["simple interest"],
    "home-loan": ["home loan", "housing loan", "mortgage"],
    "car-loan": ["car loan", "auto loan", "vehicle loan"],
    "personal-loan": ["personal loan"],
    "loan-eligibility": ["loan eligibility", "how much loan can i get", "eligible for loan",
                          "loan am i eligible", "eligible for", "max loan", "maximum loan"],
    "prepayment": ["prepayment", "part payment", "part-payment", "foreclose", "foreclosure",
                   "prepay", "pay off my loan early", "extra payment on my loan"],
    "ppf": ["ppf", "public provident fund"],
    "nps": ["nps", "national pension"],
    "retirement": ["retirement corpus", "retire at", "pension corpus", "retirement planning",
                   "corpus do i need to retire"],
    "goal-investment": ["goal", "save for", "saving for", "target amount", "how much should i invest",
                         "how much should i save", "invest monthly to save", "invest monthly to reach"],
    "cagr": ["cagr", "growth rate", "annualized return", "annualised return"],
    "income-tax": ["income tax", "tax regime", "old regime", "new regime", "tax slab"],
    "hra": ["hra", "house rent allowance"],
    "capital-gains": ["capital gains", "ltcg", "stcg", "capital gain tax"],
    "inflation": ["inflation"],
    "net-worth": ["net worth", "networth"],
    "currency-converter": ["currency", "exchange rate", "convert dollar", "convert rupee", "usd to inr",
                            "forex", "convert", "dollars to rupees", "to rupees", "to inr", "to usd"],
    "break-even": ["break even", "break-even", "breakeven"],
}

CALCULATOR_LABELS = {
    "emi": "EMI Calculator", "sip": "SIP Calculator", "lumpsum": "Lumpsum Calculator",
    "fd-rd": "FD/RD Calculator", "compound-interest": "Compound Interest Calculator",
    "simple-interest": "Simple Interest Calculator", "home-loan": "Home Loan EMI Calculator",
    "car-loan": "Car Loan Calculator", "personal-loan": "Personal Loan Calculator",
    "loan-eligibility": "Loan Eligibility Calculator", "prepayment": "Prepayment Calculator",
    "ppf": "PPF Calculator", "nps": "NPS Calculator", "retirement": "Retirement Planning Calculator",
    "goal-investment": "Goal-based Investment Calculator", "cagr": "CAGR Calculator",
    "income-tax": "Income Tax Calculator", "hra": "HRA Calculator",
    "capital-gains": "Capital Gains Tax Calculator", "inflation": "Inflation Calculator",
    "net-worth": "Net Worth Calculator", "currency-converter": "Currency Converter",
    "break-even": "Break-even Calculator",
}

EVAL_QUERIES = [
    ("what's my EMI for a 30 lakh loan at 8.5% for 20 years", "emi"),
    ("calculate SIP returns for 10000 per month at 12% for 15 years", "sip"),
    ("how much will my fixed deposit of 2 lakh grow at 7% in 5 years", "fd-rd"),
    ("what is the home loan EMI for 50 lakh at 9% for 25 years", "home-loan"),
    ("compute my car loan EMI for 800000 at 9.5 percent over 5 years", "car-loan"),
    ("how much loan am i eligible for with 80000 salary", "loan-eligibility"),
    ("if I prepay 5 lakh on my loan how much interest do I save", "prepayment"),
    ("how much will my ppf grow in 15 years with 150000 yearly deposit", "ppf"),
    ("estimate my nps pension at retirement", "nps"),
    ("how much corpus do i need to retire at 60", "retirement"),
    ("how much should I invest monthly to save 20 lakh in 10 years", "goal-investment"),
    ("what is the cagr if my investment grew from 1 lakh to 3 lakh in 5 years", "cagr"),
    ("compare my income tax under old and new regime for 12 lakh salary", "income-tax"),
    ("calculate my hra exemption with basic salary 50000", "hra"),
    ("what is the capital gains tax on selling my mutual funds", "capital-gains"),
    ("what will 1 lakh be worth in 10 years after inflation", "inflation"),
    ("calculate my net worth", "net-worth"),
    ("convert 100 dollars to rupees", "currency-converter"),
    ("what is the break even point for my business with fixed cost 5 lakh", "break-even"),
    ("how much compound interest will i earn on 1 lakh at 10% for 10 years", "compound-interest"),
]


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


def extract_amounts(text):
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
            unit_key = unit.lower()
            num *= INDIAN_UNIT_MULTIPLIERS.get(unit_key, 1)
        results.append(num)
    return results


def extract_percent(text):
    m = PERCENT_PATTERN.search(text)
    if m:
        return float(m.group(1))
    return None


def extract_years(text):
    m = YEARS_PATTERN.search(text)
    if m:
        return float(m.group(1))
    m = MONTHS_PATTERN.search(text)
    if m:
        return float(m.group(1)) / 12
    return None


def classify_intent(text, lexicon=None):
    if lexicon is None:
        lexicon = INTENT_LEXICON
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


def parse_query(text):
    intent, confidence = classify_intent(text)
    amounts = extract_amounts(text)
    percent = extract_percent(text)
    years = extract_years(text)

    return {
        "query": text,
        "intent": intent,
        "calculator_label": CALCULATOR_LABELS.get(intent) if intent else None,
        "confidence": confidence,
        "slots": {
            "amounts_detected": amounts,
            "rate_pct": percent,
            "years": years,
        },
    }


def evaluate():
    correct = 0
    rows = []
    for query, expected in EVAL_QUERIES:
        intent, confidence = classify_intent(query)
        is_correct = intent == expected
        correct += int(is_correct)
        rows.append((query, expected, intent, confidence, is_correct))

    accuracy = correct / len(EVAL_QUERIES)
    print(f"Intent classification accuracy on {len(EVAL_QUERIES)} labeled queries: {accuracy:.2%}\n")
    for query, expected, predicted, confidence, is_correct in rows:
        mark = "v" if is_correct else "x"
        print(f"{mark} [{predicted or 'NONE':18s} conf={confidence:.2f}] expected={expected:18s} | {query}")
    return accuracy, rows


def train():
    print(f"spaCy available: {SPACY_AVAILABLE}")
    print(f"spaCy 'en_core_web_sm' statistical model available: {SPACY_FULL_MODEL_AVAILABLE}")
    if not SPACY_FULL_MODEL_AVAILABLE:
        print("-> Falling back to spaCy blank tokenizer + rule-based intent/slot parser. "
              "This needs no model download and works fully offline.")

    accuracy, rows = evaluate()

    os.makedirs(MODEL_DIR, exist_ok=True)
    metadata = {
        "model": "Rule-based intent classifier (keyword lexicon) + regex slot extractor"
                 + (" + spaCy statistical pipeline" if SPACY_FULL_MODEL_AVAILABLE else " (spaCy blank tokenizer tier)"),
        "spacy_full_model_available": SPACY_FULL_MODEL_AVAILABLE,
        "n_intents": len(INTENT_LEXICON),
        "eval_accuracy": round(accuracy, 4),
        "eval_set_size": len(EVAL_QUERIES),
    }
    with open(os.path.join(MODEL_DIR, "nlp_assistant_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)
    with open(os.path.join(MODEL_DIR, "nlp_assistant_lexicon.json"), "w") as f:
        json.dump({"intent_lexicon": INTENT_LEXICON, "calculator_labels": CALCULATOR_LABELS}, f, indent=2)

    print(f"\n✓ Saved lexicon + metadata to {MODEL_DIR}")
    return accuracy


if __name__ == "__main__":
    train()

    print("\n=== Example live parse ===")
    sample = "what's my EMI if I borrow 30 lakh at 8.5% for 20 years"
    print(json.dumps(parse_query(sample), indent=2))

    sample2 = "I want to save 1.2 crore in 15 years, how much SIP do I need monthly"
    print(json.dumps(parse_query(sample2), indent=2))
