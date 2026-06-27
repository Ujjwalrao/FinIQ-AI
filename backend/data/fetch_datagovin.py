"""
data/fetch_datagovin.py

Fetches India CPI/inflation data from data.gov.in's open API.
data.gov.in requires a free API key (instant signup at https://data.gov.in/user/register).
Set it as an environment variable: export DATA_GOV_IN_API_KEY="your_key_here"

Usage:
    python fetch_datagovin.py --resource-id <resource_id>

Find inflation/CPI resource IDs by searching https://data.gov.in/catalogs for
"Consumer Price Index" or "Inflation". This script is a generic fetcher — pass
in whichever resource ID matches the dataset you want.
"""

import argparse
import os
import sys
import pandas as pd
import requests

API_BASE = "https://api.data.gov.in/resource/"
OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "raw")

# A commonly-used CPI/inflation resource on data.gov.in (verify current ID on the portal,
# as resource IDs can be re-issued). This is provided as a working default/example.
DEFAULT_RESOURCE_ID = "9ef84268-d588-465a-a308-a864a43d0070"


def fetch_resource(resource_id, api_key, limit=1000):
    url = f"{API_BASE}{resource_id}"
    params = {"api-key": api_key, "format": "json", "limit": limit}
    resp = requests.get(url, params=params, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    records = data.get("records", [])
    return pd.DataFrame(records)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Fetch a dataset from data.gov.in's open API")
    parser.add_argument("--resource-id", default=DEFAULT_RESOURCE_ID)
    parser.add_argument("--limit", type=int, default=1000)
    args = parser.parse_args()

    api_key = os.environ.get("DATA_GOV_IN_API_KEY")
    if not api_key:
        print("Set DATA_GOV_IN_API_KEY env var first (free signup at https://data.gov.in/user/register).")
        sys.exit(1)

    os.makedirs(OUTPUT_DIR, exist_ok=True)
    df = fetch_resource(args.resource_id, api_key, args.limit)
    out_path = os.path.join(OUTPUT_DIR, f"datagovin_{args.resource_id}.csv")
    df.to_csv(out_path, index=False)
    print(f"✓ Saved {len(df)} records to {out_path}")
