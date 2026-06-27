"""
data/fetch_market_data.py

Real data fetcher using yfinance (free, no API key).
Run this on your own machine (not inside a network-restricted sandbox) to pull
live NSE/BSE stock data for training/refreshing the ML models.

Usage:
    python fetch_market_data.py --tickers RELIANCE.NS TCS.NS INFY.NS HDFCBANK.NS --period 5y
"""

import argparse
import os
import sys
import pandas as pd

try:
    import yfinance as yf
except ImportError:
    print("yfinance not installed. Run: pip install yfinance")
    sys.exit(1)

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "raw")

DEFAULT_TICKERS = [
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
    "HINDUNILVR.NS", "ITC.NS", "SBIN.NS", "BHARTIARTL.NS", "KOTAKBANK.NS",
    "^NSEI",   # Nifty 50 index
    "^BSESN",  # Sensex
]


def fetch_and_save(tickers, period="5y", interval="1d"):
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    all_frames = {}
    for ticker in tickers:
        print(f"Fetching {ticker} ({period}, {interval})...")
        try:
            df = yf.download(ticker, period=period, interval=interval, progress=False)
            if df.empty:
                print(f"  ! No data returned for {ticker}, skipping.")
                continue
            df = df.reset_index()
            df.columns = [c if isinstance(c, str) else c[0] for c in df.columns]
            out_path = os.path.join(OUTPUT_DIR, f"{ticker.replace('^', 'INDEX_')}.csv")
            df.to_csv(out_path, index=False)
            all_frames[ticker] = df
            print(f"  ✓ Saved {len(df)} rows to {out_path}")
        except Exception as e:
            print(f"  ! Failed to fetch {ticker}: {e}")
    return all_frames


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fetch stock/index data via yfinance")
    parser.add_argument("--tickers", nargs="+", default=DEFAULT_TICKERS, help="Ticker symbols (NSE suffix .NS)")
    parser.add_argument("--period", default="5y", help="History period, e.g. 1y, 5y, max")
    parser.add_argument("--interval", default="1d", help="Bar interval, e.g. 1d, 1wk, 1mo")
    args = parser.parse_args()

    fetch_and_save(args.tickers, period=args.period, interval=args.interval)
