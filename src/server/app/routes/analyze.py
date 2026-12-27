"""POST /analyze: finds signs of suicide risk in the text of a dialogue.

The text exists only in memory while this request runs. It is not written to the database or to
the logs, and it is not returned in error messages (see app/main.py).
"""

import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, StringConstraints

from app.analysis import Analyzer, RiskLevel, get_analyzer

logger = logging.getLogger(__name__)

router = APIRouter()

# A long chat fits easily; the limit protects the server from huge requests.
MAX_TEXT_LENGTH = 20_000


class AnalyzeRequest(BaseModel):
    text: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_TEXT_LENGTH),
        Field(description="Text of the dialogue. It is analysed and then discarded."),
    ]


class Evidence(BaseModel):
    phrase: str = Field(description="A phrase from the text that supports the risk level")


class AnalyzeResponse(BaseModel):
    risk_level: RiskLevel
    evidence: list[Evidence]
    model_version: str = Field(description="Analyzer that produced the result")


@router.post(
    "/analyze",
    tags=["analysis"],
    responses={
        422: {"description": "The text is missing, empty or longer than the limit"},
        503: {"description": "The analysis failed. No risk level is given"},
    },
)
def analyze(
    request: AnalyzeRequest, analyzer: Annotated[Analyzer, Depends(get_analyzer)]
) -> AnalyzeResponse:
    try:
        result = analyzer.analyze(request.text)
    except Exception as error:
        # The error message could quote the text, so only the type of the error is logged.
        logger.error("Analysis failed: %s", type(error).__name__)
        raise HTTPException(status_code=503, detail="analysis_failed") from None

    return AnalyzeResponse(
        risk_level=result.level,
        evidence=[Evidence(phrase=phrase) for phrase in result.evidence],
        model_version=result.model_version,
    )
