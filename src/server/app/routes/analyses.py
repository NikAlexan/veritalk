"""POST /v0/analyses: analyses the utterances of a dialogue and, with storage consent, saves the
report (UC-9, FR-15).

The analysis still runs on the stub analyzer of app/analysis.py, which finds nothing. The checks
around it follow the contract (api/openapi.yaml) already: sign-in, analysis consent, the length
limit, at least two utterances and a supported language.

The text exists only in memory while this request runs. It is not written to the database or to
the logs, and it is not returned in error messages (NFR-7, see app/main.py). A saved report keeps
the findings with their phrases and speakers, but not their positions (RD-2).
"""

import logging
import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.orm import Session

from app.analysis import (
    PROTECTIVE_FACTOR_TYPES,
    RISK_INDICATOR_TYPES,
    TAXONOMY_VERSION,
    AnalysisResult,
    Analyzer,
    RiskLevel,
    get_analyzer,
)
from app.consent import AnalysisConsent, has_consent
from app.db import get_session
from app.languages import detect_languages
from app.models import Report, ReportFinding
from app.problems import V0_PREFIX, ProblemError, problem_doc
from app.routes.reports import MAX_PHRASE_LENGTH, Finding, Language, Speaker

logger = logging.getLogger(__name__)

router = APIRouter(prefix=V0_PREFIX + "/analyses", tags=["analysis"])

# Preliminary limits of the contract (P): FR-26 and FR-30.
MAX_TOTAL_LENGTH = 10_000
MIN_UTTERANCES = 2
MAX_UTTERANCES = 500

TEXT_TOO_SHORT = ProblemError(422, "text_too_short", "The text is too short")
UNSUPPORTED_LANGUAGE = ProblemError(422, "unsupported_language", "Unsupported language")
ANALYSIS_UNAVAILABLE = ProblemError(503, "analysis_unavailable", "Analysis is unavailable")


class Utterance(BaseModel):
    model_config = ConfigDict(extra="forbid")

    speaker: Speaker
    text: Annotated[str, Field(min_length=1)]

    @field_validator("text")
    @classmethod
    def not_blank(cls, text: str) -> str:
        # The text is kept as it is, so that positions point into the text the app sent.
        if not text.strip():
            raise ValueError("Must not be empty")
        return text


class AnalysisRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    utterances: Annotated[
        list[Utterance],
        Field(
            min_length=1,
            max_length=MAX_UTTERANCES,
            description="One utterance per line of the dialogue, in order, with its speaker",
        ),
    ]


class Position(BaseModel):
    """Where the phrase is: the index of the utterance and character offsets, end exclusive."""

    utterance: int
    start: int
    end: int


class PositionedFinding(Finding):
    position: Position


class AnalysisResponse(BaseModel):
    id: uuid.UUID | None = Field(description="Null if the report was not saved")
    saved: bool
    level: RiskLevel
    languages: list[Language]
    risk_indicators: list[PositionedFinding]
    protective_factors: list[PositionedFinding]
    model_version: str
    taxonomy_version: str
    created_at: datetime


class InvalidResult(Exception):
    """The analyzer gave a finding that the contract cannot describe."""


def _locate(
    result: AnalysisResult, utterances: list[Utterance]
) -> list[tuple[str, PositionedFinding]]:
    """Finds each phrase in the utterances, in order, to give its speaker and position.

    A phrase that occurs more than once takes its next occurrence. A phrase that is in no
    utterance, too long, or a finding with a code outside the taxonomy makes the result invalid,
    and no level is given (SR-4).
    """
    taken: set[tuple[int, int]] = set()
    located = []
    for finding in result.findings:
        if finding.type in RISK_INDICATOR_TYPES:
            kind = "risk"
        elif finding.type in PROTECTIVE_FACTOR_TYPES:
            kind = "protective"
        else:
            raise InvalidResult("unknown finding type")
        if not finding.phrase or len(finding.phrase) > MAX_PHRASE_LENGTH:
            raise InvalidResult("phrase length")

        position = None
        for index, utterance in enumerate(utterances):
            start = utterance.text.find(finding.phrase)
            while start != -1 and (index, start) in taken:
                start = utterance.text.find(finding.phrase, start + 1)
            if start != -1:
                taken.add((index, start))
                position = Position(utterance=index, start=start, end=start + len(finding.phrase))
                break
        if position is None:
            raise InvalidResult("phrase not in the text")

        located.append(
            (
                kind,
                PositionedFinding(
                    type=finding.type,
                    speaker=utterances[position.utterance].speaker,
                    phrase=finding.phrase,
                    unclear=finding.unclear,
                    recent=finding.recent if finding.type == "past_attempt" else None,
                    position=position,
                ),
            )
        )
    return located


@router.post(
    "",
    responses={
        401: problem_doc("The token is missing, malformed or expired"),
        403: problem_doc("Analysis consent is not given"),
        413: problem_doc("The text is longer than 10,000 characters"),
        422: problem_doc("The text cannot be analysed. No level is given"),
        503: problem_doc("The analysis failed. No level is given"),
    },
)
def analyse(
    body: AnalysisRequest,
    user: AnalysisConsent,
    session: Annotated[Session, Depends(get_session)],
    analyzer: Annotated[Analyzer, Depends(get_analyzer)],
) -> AnalysisResponse:
    texts = [utterance.text for utterance in body.utterances]
    if sum(len(text) for text in texts) > MAX_TOTAL_LENGTH:
        raise ProblemError(413, "text_too_long", "The text is too long", limit=MAX_TOTAL_LENGTH)
    if len(texts) < MIN_UTTERANCES:
        raise TEXT_TOO_SHORT
    languages = detect_languages(texts)
    if not languages:
        raise UNSUPPORTED_LANGUAGE

    try:
        # The analyzer takes one text, one utterance per line, as POST /analyze gives it.
        result = analyzer.analyze("\n".join(texts))
        located = _locate(result, body.utterances)
    except Exception as error:
        # The error message could quote the text, so only the type of the error is logged.
        logger.error("Analysis failed: %s", type(error).__name__)
        raise ANALYSIS_UNAVAILABLE from None

    report_id = None
    created_at = datetime.now(UTC)
    saved = has_consent(session, user.id, "storage")
    if saved:
        report = Report(
            user_id=user.id,
            level=result.level.value,
            languages=languages,
            model_version=result.model_version,
            taxonomy_version=TAXONOMY_VERSION,
            findings=[
                ReportFinding(
                    kind=kind,
                    type=finding.type,
                    speaker=finding.speaker,
                    phrase=finding.phrase,
                    unclear=finding.unclear,
                    recent=finding.recent,
                )
                for kind, finding in located
            ],
        )
        session.add(report)
        session.commit()
        report_id, created_at = report.id, report.created_at

    return AnalysisResponse(
        id=report_id,
        saved=saved,
        level=result.level,
        languages=languages,
        risk_indicators=[finding for kind, finding in located if kind == "risk"],
        protective_factors=[finding for kind, finding in located if kind == "protective"],
        model_version=result.model_version,
        taxonomy_version=TAXONOMY_VERSION,
        created_at=created_at,
    )
