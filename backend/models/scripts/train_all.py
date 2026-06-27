"""
models/scripts/train_all.py

Runs all 10 training scripts in order (simple -> complex) and prints a final
summary. Use this after a fresh clone/install to populate models/saved/ in
one go.

Run:
    python train_all.py
"""

import subprocess
import sys
import os
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

SCRIPTS = [
    ("1. Risk Profiling (K-Means)", "train_risk_profiling.py"),
    ("2. Credit Score (LogReg/RF)", "train_credit_score.py"),
    ("3. Loan Approval (RF/XGBoost)", "train_loan_approval.py"),
    ("4. Expense Prediction (Regression)", "train_expense_prediction.py"),
    ("5. Anomaly Detection (Isolation Forest)", "train_anomaly_detection.py"),
    ("6. Sentiment Analysis (VADER)", "train_sentiment_analysis.py"),
    ("7. Investment Recommendation (Hybrid CF)", "train_recommendation.py"),
    ("8. Portfolio Optimization (PyPortfolioOpt)", "train_portfolio_optimization.py"),
    ("9. Time-Series Forecasting (Prophet/LSTM)", "train_forecasting.py"),
    ("10. NLP Assistant (spaCy/rule-based)", "train_nlp_assistant.py"),
]


def main():
    results = []
    for label, script in SCRIPTS:
        print(f"\n{'=' * 70}\nRunning {label} ...\n{'=' * 70}")
        start = time.time()
        proc = subprocess.run([sys.executable, os.path.join(SCRIPT_DIR, script)], capture_output=False)
        elapsed = time.time() - start
        status = "OK" if proc.returncode == 0 else f"FAILED (exit {proc.returncode})"
        results.append((label, status, round(elapsed, 1)))

    print(f"\n\n{'=' * 70}\nSUMMARY\n{'=' * 70}")
    for label, status, elapsed in results:
        print(f"{status:20s} {elapsed:6.1f}s   {label}")

    failed = [r for r in results if "FAILED" in r[1]]
    if failed:
        print(f"\n{len(failed)} script(s) failed. Check output above.")
        sys.exit(1)
    else:
        print(f"\nAll {len(results)} models trained successfully.")


if __name__ == "__main__":
    main()
