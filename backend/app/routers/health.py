"""
app/routers/health.py — Simple health/status endpoint.
"""

import os
from fastapi import APIRouter
from app.core.config import MODELS_DIR

router = APIRouter()


@router.get("/health")
def health_check():
    model_files = os.listdir(MODELS_DIR) if os.path.isdir(MODELS_DIR) else []
    return {
        "status": "ok",
        "models_dir_exists": os.path.isdir(MODELS_DIR),
        "saved_model_artifact_count": len(model_files),
    }
