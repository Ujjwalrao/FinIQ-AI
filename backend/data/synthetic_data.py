"""
data/synthetic_data.py

Generates realistic synthetic datasets for training, calibrated to real-world
Indian financial statistics (historical Nifty/Sensex returns, RBI repo rate
history, CIBIL score distributions, typical EMI/income ratios, etc.).

This exists so every ML model in this project trains on *something* even when
real-data APIs (yfinance, AMFI, data.gov.in) are unreachable from a given
environment (e.g. a network-sandboxed CI/build box). When you run this on your
own machine with full internet access, swap these generators out for the real
fetchers in fetch_market_data.py / fetch_amfi_nav.py / fetch_datagovin.py —
every training script in models/scripts/ accepts a --use-real-data flag that
does exactly that.

All distributions below are anchored to publicly known figures, e.g.:
- Nifty 50 long-run CAGR ~12-13% (NSE historical data, 1996-2024)
- Nifty 50 annualized volatility ~18-20%
- RBI repo rate history: roughly 4%-8.5% over the last decade
- CIBIL score range 300-900, "good" credit typically 700+
- Indian urban household debt-to-income commonly cited in 30-45% range (RBI/CRISIL reports)
"""

import numpy as np
import pandas as pd

RNG = np.random.default_rng(42)


# ---------------------------------------------------------------------------
# 1. Synthetic price history (for forecasting models)
# ---------------------------------------------------------------------------
def generate_price_series(n_days=1500, start_price=18000, annual_return=0.12, annual_vol=0.19, start_date="2020-01-01"):
    """Geometric Brownian Motion calibrated to Nifty-like long-run stats."""
    dt = 1 / 252
    daily_mu = annual_return * dt
    daily_sigma = annual_vol * np.sqrt(dt)
    shocks = RNG.normal(daily_mu, daily_sigma, n_days)
    log_returns = np.cumsum(shocks)
    prices = start_price * np.exp(log_returns)
    dates = pd.bdate_range(start=start_date, periods=n_days)
    df = pd.DataFrame({"date": dates, "close": prices})
    # add mild weekly seasonality + occasional volatility clusters for realism
    df["close"] = df["close"] * (1 + 0.002 * np.sin(np.arange(n_days) * 2 * np.pi / 5))
    return df


# ---------------------------------------------------------------------------
# 2. Investor profiles (for K-Means risk profiling)
# ---------------------------------------------------------------------------
def generate_investor_profiles(n=2000):
    age = RNG.integers(21, 65, n)
    income = np.round(RNG.lognormal(mean=10.8, sigma=0.55, size=n) / 1000) * 1000  # skewed monthly income (INR)
    income = np.clip(income, 15000, 1500000)

    # Younger + higher income -> generally higher risk appetite (with noise)
    risk_appetite_raw = (
        (65 - age) / 44 * 0.4
        + np.log(income) / np.log(1500000) * 0.35
        + RNG.normal(0, 0.25, n)
    )
    risk_score = np.clip(risk_appetite_raw * 100, 0, 100)

    investment_horizon_years = np.clip(RNG.normal(10, 6, n), 1, 35)
    equity_allocation_pct = np.clip(risk_score * 0.8 + RNG.normal(0, 8, n), 0, 100)
    monthly_investment_pct_of_income = np.clip(RNG.normal(15, 8, n), 2, 50)
    existing_dependents = RNG.integers(0, 4, n)
    has_emergency_fund = RNG.binomial(1, np.clip(0.3 + income / 2000000, 0, 0.9), n)

    df = pd.DataFrame({
        "age": age,
        "monthly_income": income.astype(int),
        "risk_score": np.round(risk_score, 1),
        "investment_horizon_years": np.round(investment_horizon_years, 1),
        "equity_allocation_pct": np.round(equity_allocation_pct, 1),
        "monthly_investment_pct_of_income": np.round(monthly_investment_pct_of_income, 1),
        "dependents": existing_dependents,
        "has_emergency_fund": has_emergency_fund,
    })
    return df


# ---------------------------------------------------------------------------
# 3. Loan applicants (for Loan Approval Classification + Credit Score Prediction)
# ---------------------------------------------------------------------------
def generate_loan_applicants(n=5000):
    age = RNG.integers(21, 65, n)
    monthly_income = np.clip(np.round(RNG.lognormal(10.7, 0.5, n) / 500) * 500, 15000, 1000000)
    employment_type = RNG.choice(["salaried", "self_employed", "business"], size=n, p=[0.6, 0.25, 0.15])
    years_employed = np.clip(RNG.normal(6, 4, n), 0, 35)
    existing_loans = RNG.poisson(0.8, n)
    existing_emi = np.clip(monthly_income * RNG.uniform(0, 0.4, n) * (existing_loans > 0), 0, None)

    requested_loan_amount = np.round(RNG.lognormal(13, 0.8, n) / 10000) * 10000
    requested_loan_amount = np.clip(requested_loan_amount, 50000, 10000000)
    loan_tenure_months = RNG.choice([12, 24, 36, 60, 120, 180, 240, 360], size=n)

    # Credit score: built from a weighted combination of "good" financial behaviors
    foir = (existing_emi + (requested_loan_amount / loan_tenure_months) * 1.05) / monthly_income
    payment_history_score = np.clip(RNG.normal(0.85, 0.15, n), 0, 1)  # fraction of on-time payments
    credit_utilization = np.clip(RNG.beta(2, 5, n), 0, 1)  # lower is better
    credit_history_years = np.clip(RNG.normal(7, 5, n), 0, 30)

    credit_score = (
        300
        + payment_history_score * 300
        + (1 - credit_utilization) * 150
        + np.clip(credit_history_years / 30, 0, 1) * 100
        - np.clip(foir, 0, 2) * 50
        + RNG.normal(0, 20, n)
    )
    credit_score = np.clip(credit_score, 300, 900).astype(int)

    # Loan approval: realistic multi-factor logistic-ish rule + noise
    approval_logit = (
        (credit_score - 650) / 100
        + (0.5 - foir) * 2
        - (employment_type == "self_employed").astype(float) * 0.3
        + (years_employed / 10) * 0.4
        + RNG.normal(0, 0.6, n)
    )
    approval_prob = 1 / (1 + np.exp(-approval_logit))
    loan_approved = RNG.binomial(1, approval_prob)

    df = pd.DataFrame({
        "age": age,
        "monthly_income": monthly_income.astype(int),
        "employment_type": employment_type,
        "years_employed": np.round(years_employed, 1),
        "existing_loans": existing_loans,
        "existing_emi": np.round(existing_emi).astype(int),
        "requested_loan_amount": requested_loan_amount.astype(int),
        "loan_tenure_months": loan_tenure_months,
        "foir": np.round(np.clip(foir, 0, 3), 3),
        "payment_history_score": np.round(payment_history_score, 3),
        "credit_utilization": np.round(credit_utilization, 3),
        "credit_history_years": np.round(credit_history_years, 1),
        "credit_score": credit_score,
        "loan_approved": loan_approved,
    })
    return df


# ---------------------------------------------------------------------------
# 4. Household monthly expenses (for Expense Prediction regression)
# ---------------------------------------------------------------------------
def generate_household_expenses(n_households=400, n_months=24):
    rows = []
    for hh in range(n_households):
        income = np.clip(RNG.lognormal(10.7, 0.5), 15000, 800000)
        family_size = RNG.integers(1, 6)
        city_tier = RNG.choice([1, 2, 3], p=[0.4, 0.35, 0.25])
        base_expense = income * RNG.uniform(0.45, 0.75) * (1 + 0.08 * (city_tier == 1)) * (1 + 0.05 * family_size)
        for m in range(n_months):
            seasonal = 1 + 0.15 * np.sin(2 * np.pi * m / 12) + (0.25 if m % 12 in (9, 10) else 0)  # festive months
            noise = RNG.normal(1, 0.07)
            monthly_expense = base_expense * seasonal * noise
            rows.append({
                "household_id": hh,
                "month_index": m,
                "monthly_income": round(income),
                "family_size": family_size,
                "city_tier": city_tier,
                "monthly_expense": round(monthly_expense),
            })
    return pd.DataFrame(rows)


# ---------------------------------------------------------------------------
# 5. Transaction stream with injected anomalies (for Isolation Forest)
# ---------------------------------------------------------------------------
def generate_transactions(n_normal=3000, n_anomalies=80, monthly_income=80000):
    categories = ["groceries", "dining", "shopping", "utilities", "travel", "entertainment", "healthcare", "rent"]
    cat_typical_amount = {
        "groceries": 2500, "dining": 800, "shopping": 3000, "utilities": 2000,
        "travel": 5000, "entertainment": 1200, "healthcare": 1500, "rent": 18000,
    }
    rows = []
    for _ in range(n_normal):
        cat = RNG.choice(categories, p=[0.22, 0.18, 0.15, 0.12, 0.08, 0.1, 0.07, 0.08])
        amount = max(50, RNG.normal(cat_typical_amount[cat], cat_typical_amount[cat] * 0.35))
        rows.append({"category": cat, "amount": round(amount), "hour": RNG.integers(7, 23), "is_anomaly_true": 0})

    for _ in range(n_anomalies):
        cat = RNG.choice(categories)
        # anomalies: unusually large amount, or unusual hour (late night)
        if RNG.random() < 0.7:
            amount = cat_typical_amount[cat] * RNG.uniform(6, 20)
        else:
            amount = max(50, RNG.normal(cat_typical_amount[cat], cat_typical_amount[cat] * 0.3))
        hour = RNG.integers(0, 5) if RNG.random() < 0.5 else RNG.integers(7, 23)
        rows.append({"category": cat, "amount": round(amount), "hour": int(hour), "is_anomaly_true": 1})

    df = pd.DataFrame(rows).sample(frac=1, random_state=42).reset_index(drop=True)
    df["amount_pct_of_income"] = round(df["amount"] / monthly_income * 100, 2)
    return df


# ---------------------------------------------------------------------------
# 6. User-fund interaction matrix (for recommendation system)
# ---------------------------------------------------------------------------
FUND_CATALOG = [
    {"fund_id": "F001", "name": "Nifty 50 Index Fund", "category": "Large Cap Index", "risk": "Moderate", "avg_cagr": 12.5},
    {"fund_id": "F002", "name": "Bluechip Large Cap Fund", "category": "Large Cap", "risk": "Moderate", "avg_cagr": 13.2},
    {"fund_id": "F003", "name": "Flexi Cap Growth Fund", "category": "Flexi Cap", "risk": "Moderately High", "avg_cagr": 15.1},
    {"fund_id": "F004", "name": "Mid Cap Opportunities Fund", "category": "Mid Cap", "risk": "High", "avg_cagr": 17.8},
    {"fund_id": "F005", "name": "Small Cap Discovery Fund", "category": "Small Cap", "risk": "Very High", "avg_cagr": 19.5},
    {"fund_id": "F006", "name": "Corporate Bond Fund", "category": "Debt", "risk": "Low", "avg_cagr": 7.2},
    {"fund_id": "F007", "name": "Liquid Fund", "category": "Debt", "risk": "Very Low", "avg_cagr": 6.5},
    {"fund_id": "F008", "name": "Balanced Hybrid Fund", "category": "Hybrid", "risk": "Moderate", "avg_cagr": 11.0},
    {"fund_id": "F009", "name": "ELSS Tax Saver Fund", "category": "ELSS", "risk": "Moderately High", "avg_cagr": 14.3},
    {"fund_id": "F010", "name": "Gold ETF Fund", "category": "Commodity", "risk": "Moderate", "avg_cagr": 9.8},
    {"fund_id": "F011", "name": "International Equity Fund (US)", "category": "International", "risk": "High", "avg_cagr": 13.9},
    {"fund_id": "F012", "name": "PSU Banking & Financial Fund", "category": "Sectoral", "risk": "Very High", "avg_cagr": 16.2},
]


def generate_user_fund_interactions(n_users=500):
    rng = RNG
    risk_profiles = rng.choice(["Conservative", "Moderate", "Aggressive"], size=n_users, p=[0.3, 0.45, 0.25])
    fund_df = pd.DataFrame(FUND_CATALOG)
    risk_to_funds = {
        "Conservative": ["F006", "F007", "F008", "F010"],
        "Moderate": ["F001", "F002", "F008", "F009", "F010"],
        "Aggressive": ["F003", "F004", "F005", "F011", "F012"],
    }
    rows = []
    for uid in range(n_users):
        profile = risk_profiles[uid]
        preferred = risk_to_funds[profile]
        n_holdings = rng.integers(2, 6)
        held_funds = rng.choice(fund_df["fund_id"], size=min(n_holdings, len(fund_df)), replace=False)
        for fid in held_funds:
            is_preferred = fid in preferred
            rating = np.clip(rng.normal(4.2 if is_preferred else 3.0, 0.8), 1, 5)
            rows.append({"user_id": uid, "risk_profile": profile, "fund_id": fid, "rating": round(rating, 1)})
    return pd.DataFrame(rows), fund_df


# ---------------------------------------------------------------------------
# 7. News headlines for sentiment analysis (label samples for evaluation)
# ---------------------------------------------------------------------------
SAMPLE_HEADLINES = [
    ("Sensex surges 800 points as IT stocks rally on strong earnings", "positive"),
    ("RBI keeps repo rate unchanged, markets cheer policy stability", "positive"),
    ("Nifty hits fresh record high amid strong FII inflows", "positive"),
    ("Rupee strengthens against dollar on improved trade data", "positive"),
    ("Banking stocks jump after RBI eases lending norms", "positive"),
    ("Markets tumble as inflation fears grip investors", "negative"),
    ("Sensex crashes 1200 points amid global recession worries", "negative"),
    ("Rupee hits all-time low against dollar, RBI intervenes", "negative"),
    ("IT sector under pressure as US tech spending slows", "negative"),
    ("Crude oil price spike triggers sell-off in auto stocks", "negative"),
    ("Markets trade flat ahead of quarterly results season", "neutral"),
    ("Nifty consolidates near record highs in range-bound session", "neutral"),
    ("RBI monetary policy committee to meet next week", "neutral"),
    ("Mutual fund inflows steady in latest monthly data", "neutral"),
    ("Quarterly GDP growth numbers due for release tomorrow", "neutral"),
]


def generate_headline_dataset():
    return pd.DataFrame(SAMPLE_HEADLINES, columns=["headline", "true_sentiment"])
