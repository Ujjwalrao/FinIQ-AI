"""
app/routers/nlp_assistant.py

MODEL 10: spaCy / Hugging Face — NLP Assistant for Natural-Language Calculator Queries
"""

from fastapi import APIRouter, HTTPException
from app.schemas.nlp_assistant import NLPQueryRequest, NLPQueryResponse
from app.services import nlp_assistant_service

router = APIRouter()


@router.post("/parse", response_model=NLPQueryResponse)
def parse_nlp_query(payload: NLPQueryRequest):
    try:
        return nlp_assistant_service.parse_query(payload.query)
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="Lexicon not built yet. Run models/scripts/train_nlp_assistant.py first.")
