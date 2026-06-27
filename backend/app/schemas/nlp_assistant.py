"""
app/schemas/nlp_assistant.py
"""

from pydantic import BaseModel, Field
from typing import Optional, List


class NLPQueryRequest(BaseModel):
    query: str = Field(..., example="what's my EMI for a 30 lakh loan at 8.5% for 20 years")


class NLPSlots(BaseModel):
    amounts_detected: List[float]
    rate_pct: Optional[float]
    years: Optional[float]


class NLPQueryResponse(BaseModel):
    query: str
    intent: Optional[str]
    calculator_label: Optional[str]
    calculator_path: Optional[str]
    confidence: float
    slots: NLPSlots
