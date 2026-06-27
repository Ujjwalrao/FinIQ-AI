"""
models/scripts/train_expense_prediction.py

MODEL 4: Regression — Monthly Expense Prediction
=====================================================
Predicts next month's household expense from income, family size, city tier,
and recent spending trend (lag features). Compares Linear Regression (simple,
interpretable baseline) against Gradient Boosting Regressor (captures
nonlinearity/seasonality better) and keeps the stronger one by RMSE.

Run:
    python train_expense_prediction.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_household_expenses

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

FEATURES = ["monthly_income", "family_size", "city_tier", "month_index_sin", "month_index_cos", "lag1_expense", "lag2_expense"]


def add_lag_and_seasonal_features(df):
    df = df.sort_values(["household_id", "month_index"]).copy()
    df["lag1_expense"] = df.groupby("household_id")["monthly_expense"].shift(1)
    df["lag2_expense"] = df.groupby("household_id")["monthly_expense"].shift(2)
    df["month_index_sin"] = np.sin(2 * np.pi * df["month_index"] / 12)
    df["month_index_cos"] = np.cos(2 * np.pi * df["month_index"] / 12)
    df = df.dropna(subset=["lag1_expense", "lag2_expense"])
    return df


def train():
    raw = generate_household_expenses(n_households=400, n_months=24)
    df = add_lag_and_seasonal_features(raw)

    X = df[FEATURES].values
    y = df["monthly_expense"].values

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    linreg = LinearRegression()
    linreg.fit(X_train_scaled, y_train)
    lin_pred = linreg.predict(X_test_scaled)
    lin_rmse = np.sqrt(mean_squared_error(y_test, lin_pred))
    lin_mae = mean_absolute_error(y_test, lin_pred)
    lin_r2 = r2_score(y_test, lin_pred)

    gbr = GradientBoostingRegressor(n_estimators=200, max_depth=3, learning_rate=0.05, random_state=42)
    gbr.fit(X_train, y_train)  # tree-based, no scaling needed
    gbr_pred = gbr.predict(X_test)
    gbr_rmse = np.sqrt(mean_squared_error(y_test, gbr_pred))
    gbr_mae = mean_absolute_error(y_test, gbr_pred)
    gbr_r2 = r2_score(y_test, gbr_pred)

    print(f"Linear Regression        — RMSE: ₹{lin_rmse:,.0f}, MAE: ₹{lin_mae:,.0f}, R²: {lin_r2:.4f}")
    print(f"Gradient Boosting Regr.  — RMSE: ₹{gbr_rmse:,.0f}, MAE: ₹{gbr_mae:,.0f}, R²: {gbr_r2:.4f}")

    best_name = "gradient_boosting" if gbr_rmse <= lin_rmse else "linear_regression"
    best_model = gbr if gbr_rmse <= lin_rmse else linreg
    print(f"\nSelected best model: {best_name}")

    os.makedirs(MODEL_DIR, exist_ok=True)
    joblib.dump(best_model, os.path.join(MODEL_DIR, "expense_prediction_model.pkl"))
    joblib.dump(scaler, os.path.join(MODEL_DIR, "expense_prediction_scaler.pkl"))

    metadata = {
        "model": best_name,
        "uses_scaling": best_name == "linear_regression",
        "features": FEATURES,
        "linreg_rmse": round(float(lin_rmse), 2),
        "linreg_mae": round(float(lin_mae), 2),
        "linreg_r2": round(float(lin_r2), 4),
        "gbr_rmse": round(float(gbr_rmse), 2),
        "gbr_mae": round(float(gbr_mae), 2),
        "gbr_r2": round(float(gbr_r2), 4),
    }
    with open(os.path.join(MODEL_DIR, "expense_prediction_metadata.json"), "w") as f:
        json.dump(metadata, f, indent=2)

    print(f"\n✓ Saved model, scaler, and metadata to {MODEL_DIR}")
    return best_model, scaler, best_name


def predict_next_expense(features_dict, model=None, scaler=None, model_name=None):
    """
    features_dict keys: monthly_income, family_size, city_tier, month_index_sin,
    month_index_cos, lag1_expense, lag2_expense
    """
    if model is None:
        model = joblib.load(os.path.join(MODEL_DIR, "expense_prediction_model.pkl"))
    if scaler is None:
        scaler = joblib.load(os.path.join(MODEL_DIR, "expense_prediction_scaler.pkl"))
    if model_name is None:
        with open(os.path.join(MODEL_DIR, "expense_prediction_metadata.json")) as f:
            model_name = json.load(f)["model"]

    X = np.array([[features_dict[f] for f in FEATURES]])
    if model_name == "linear_regression":
        X = scaler.transform(X)
    pred = model.predict(X)[0]
    return {"predicted_monthly_expense": round(float(pred))}


if __name__ == "__main__":
    train()

    sample = {
        "monthly_income": 80000, "family_size": 4, "city_tier": 1,
        "month_index_sin": np.sin(2 * np.pi * 9 / 12), "month_index_cos": np.cos(2 * np.pi * 9 / 12),
        "lag1_expense": 52000, "lag2_expense": 49000,
    }
    print(f"\nSample prediction:")
    print(predict_next_expense(sample))
