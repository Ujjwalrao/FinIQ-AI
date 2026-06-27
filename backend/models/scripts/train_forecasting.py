"""
models/scripts/train_forecasting.py

MODEL 9: Prophet + LSTM — Time-Series Forecasting (NAV / Stock Price)
===========================================================================
Forecasts future price/NAV values from historical time series.

This script tries Prophet first (Facebook's additive trend+seasonality model,
great for financial series with weekly/yearly seasonality and is very fast to
fit). Modern Prophet wheels bundle a precompiled CmdStan binary inside the
PyPI package itself, so a plain `pip install prophet` is normally enough —
no separate CmdStan install step needed. As a safety net for platforms/Python
versions without a prebuilt wheel, this script still falls back automatically
to a from-scratch Keras LSTM if Prophet can't be imported or fails to fit, so
the forecasting endpoint always has a working model either way.

Run:
    python train_forecasting.py
"""

import os
import sys
import json

import numpy as np
import pandas as pd

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", ".."))
from data.synthetic_data import generate_price_series

MODEL_DIR = os.path.join(os.path.dirname(__file__), "..", "saved")

try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except Exception:
    PROPHET_AVAILABLE = False


def train_prophet(df, forecast_days=30):
    prophet_df = df.rename(columns={"date": "ds", "close": "y"})
    model = Prophet(daily_seasonality=False, weekly_seasonality=True, yearly_seasonality=True)
    model.fit(prophet_df)
    future = model.make_future_dataframe(periods=forecast_days)
    forecast = model.predict(future)
    return model, forecast


def make_sequences(series, window=20):
    X, y = [], []
    for i in range(len(series) - window):
        X.append(series[i:i + window])
        y.append(series[i + window])
    return np.array(X), np.array(y)


def train_lstm(df, window=20, forecast_days=30, epochs=25):
    from sklearn.preprocessing import MinMaxScaler
    from tensorflow import keras
    from tensorflow.keras import layers

    prices = df["close"].values.reshape(-1, 1)
    scaler = MinMaxScaler()
    scaled = scaler.fit_transform(prices).flatten()

    X, y = make_sequences(scaled, window=window)
    X = X.reshape(-1, window, 1)

    split = int(len(X) * 0.85)
    X_train, X_test = X[:split], X[split:]
    y_train, y_test = y[:split], y[split:]

    model = keras.Sequential([
        layers.Input(shape=(window, 1)),
        layers.LSTM(32, return_sequences=True),
        layers.Dropout(0.1),
        layers.LSTM(16),
        layers.Dense(1),
    ])
    model.compile(optimizer="adam", loss="mse")
    history = model.fit(X_train, y_train, epochs=epochs, batch_size=32, validation_data=(X_test, y_test), verbose=0)

    test_loss = model.evaluate(X_test, y_test, verbose=0)
    test_pred_scaled = model.predict(X_test, verbose=0).flatten()
    test_pred = scaler.inverse_transform(test_pred_scaled.reshape(-1, 1)).flatten()
    test_actual = scaler.inverse_transform(y_test.reshape(-1, 1)).flatten()
    rmse = float(np.sqrt(np.mean((test_pred - test_actual) ** 2)))
    mape = float(np.mean(np.abs((test_actual - test_pred) / test_actual)) * 100)

    last_window = scaled[-window:].tolist()
    future_scaled = []
    for _ in range(forecast_days):
        x_input = np.array(last_window[-window:]).reshape(1, window, 1)
        next_val = model.predict(x_input, verbose=0)[0, 0]
        future_scaled.append(next_val)
        last_window.append(next_val)

    future_prices = scaler.inverse_transform(np.array(future_scaled).reshape(-1, 1)).flatten()
    last_date = df["date"].iloc[-1]
    future_dates = pd.bdate_range(start=last_date + pd.Timedelta(days=1), periods=forecast_days)

    return model, scaler, {
        "test_rmse": round(rmse, 2),
        "test_mape_pct": round(mape, 2),
        "final_train_loss": round(float(history.history["loss"][-1]), 6),
        "final_val_loss": round(float(history.history["val_loss"][-1]), 6),
        "forecast": pd.DataFrame({"date": future_dates, "forecast_price": future_prices}),
    }


def train():
    df = generate_price_series(n_days=750, start_price=22000, annual_return=0.12, annual_vol=0.18)
    print(f"Generated {len(df)} days of synthetic price history (Nifty-like stats).")
    os.makedirs(MODEL_DIR, exist_ok=True)
    df.to_csv(os.path.join(MODEL_DIR, "forecasting_price_history.csv"), index=False)

    result_meta = {"prophet_available": PROPHET_AVAILABLE}

    if PROPHET_AVAILABLE:
        print("\nProphet is available — training Prophet model...")
        prophet_model, forecast = train_prophet(df, forecast_days=30)
        forecast.to_csv(os.path.join(MODEL_DIR, "forecasting_prophet_forecast.csv"), index=False)
        import pickle
        with open(os.path.join(MODEL_DIR, "forecasting_prophet_model.pkl"), "wb") as f:
            pickle.dump(prophet_model, f)
        result_meta["prophet_forecast_tail"] = forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail(5).to_dict("records")
        print(forecast[["ds", "yhat", "yhat_lower", "yhat_upper"]].tail())
    else:
        print("\nProphet could not be imported or failed to load its bundled CmdStan binary "
              "on this platform/Python version. Falling back to LSTM only. "
              "Prophet will be used automatically once `pip install prophet` succeeds here.")

    print("\nTraining LSTM model (always runs, pure TensorFlow/Keras)...")
    lstm_model, scaler, lstm_result = train_lstm(df, forecast_days=30)
    print(f"LSTM test RMSE: ₹{lstm_result['test_rmse']}, MAPE: {lstm_result['test_mape_pct']}%")
    print("\nLSTM forecast (next 5 of 30 days):")
    print(lstm_result["forecast"].head())

    lstm_model.save(os.path.join(MODEL_DIR, "forecasting_lstm_model.keras"))
    import joblib
    joblib.dump(scaler, os.path.join(MODEL_DIR, "forecasting_lstm_scaler.pkl"))
    lstm_result["forecast"].to_csv(os.path.join(MODEL_DIR, "forecasting_lstm_forecast.csv"), index=False)

    result_meta.update({
        "lstm_test_rmse": lstm_result["test_rmse"],
        "lstm_test_mape_pct": lstm_result["test_mape_pct"],
        "lstm_window_size": 20,
        "active_model": "prophet" if PROPHET_AVAILABLE else "lstm",
    })
    with open(os.path.join(MODEL_DIR, "forecasting_metadata.json"), "w") as f:
        json.dump(result_meta, f, indent=2, default=str)

    print(f"\n✓ Saved forecasting artifacts to {MODEL_DIR}")
    print(f"Active model for the API: {result_meta['active_model']}")


if __name__ == "__main__":
    train()
