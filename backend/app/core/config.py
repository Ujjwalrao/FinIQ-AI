"""
app/core/config.py — Centralized paths and settings.
"""

import os

BACKEND_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MODELS_DIR = os.path.join(BACKEND_ROOT, "models", "saved")
DATA_DIR = os.path.join(BACKEND_ROOT, "data")


def model_path(filename: str) -> str:
    return os.path.join(MODELS_DIR, filename)
