"""
data/fetch_amfi_nav.py

Fetches the free, daily-updated AMFI NAV file for all Indian mutual funds.
No API key needed. Run on your own machine:

    python fetch_amfi_nav.py

This produces data/raw/amfi_nav_<date>.csv with columns:
    scheme_code, isin_growth, isin_dividend, scheme_name, nav, repurchase_price, sale_price, date
"""

import os
import re
from datetime import datetime

import requests

AMFI_URL = "https://www.amfiindia.com/spages/NAVAll.txt"
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "raw")


def fetch_amfi_nav():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    print(f"Fetching AMFI NAV file from {AMFI_URL} ...")
    resp = requests.get(AMFI_URL, timeout=30)
    resp.raise_for_status()
    lines = resp.text.splitlines()

    rows = []
    current_fund_house = None
    current_scheme_type = None

    for line in lines:
        line = line.strip()
        if not line:
            continue
        if ";" not in line:
            # Section headers: fund house name or scheme type, no semicolons
            if "Schemes" in line or "Scheme" in line:
                current_scheme_type = line
            else:
                current_fund_house = line
            continue

        parts = line.split(";")
        if len(parts) < 6:
            continue
        scheme_code, isin_growth, isin_dividend, scheme_name, nav, date_str = parts[:6]
        if not re.match(r"^\d+(\.\d+)?$", nav.strip()):
            continue  # skip header row / malformed NAV

        rows.append({
            "scheme_code": scheme_code.strip(),
            "isin_growth": isin_growth.strip(),
            "isin_dividend": isin_dividend.strip(),
            "scheme_name": scheme_name.strip(),
            "nav": float(nav.strip()),
            "date": date_str.strip(),
            "fund_house": current_fund_house,
            "scheme_type": current_scheme_type,
        })

    out_path = os.path.join(OUTPUT_DIR, f"amfi_nav_{datetime.now().strftime('%Y%m%d')}.csv")
    import pandas as pd
    df = pd.DataFrame(rows)
    df.to_csv(out_path, index=False)
    print(f"✓ Parsed {len(df)} schemes. Saved to {out_path}")
    return df


if __name__ == "__main__":
    fetch_amfi_nav()
