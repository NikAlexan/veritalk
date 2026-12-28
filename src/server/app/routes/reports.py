"""/v0/reports: the signed-in user's saved reports, opened and deleted (UC-5, UC-6, FR-16, FR-17).

POST /v0/analyses saves a report when the user gave storage consent. Each user sees only their own
reports: another user's report is answered with 404, as one that does not exist (FR-21).

A saved report keeps the findings with their phrases and speakers, not the dialogue and not the
positions of the phrases (RD-2). Nothing here logs a phrase.
"""

import base64
import binascii
import json
import uuid
from datetime import datetime
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Query, Response
from fastapi.exceptions import RequestValidationError
from pydantic import BaseModel, Field
from sqlalchemy import and_, delete, or_, select
from sqlalchemy.orm import Session

from app.analysis import RiskLevel
from app.auth import CurrentUser
from app.db import get_session
from app.models import Report
from app.problems import NOT_FOUND, V0_PREFIX, problem_doc

router = APIRouter(prefix=V0_PREFIX + "/reports", tags=["reports"])

# A finding keeps a short phrase, never its utterance (docs/07-architecture.md, RD-2).
MAX_PHRASE_LENGTH = 300
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100

Speaker = Literal["user", "other"]
Language = Literal["ru", "kk"]

SessionDep = Annotated[Session, Depends(get_session)]

UNAUTHORIZED_DOC = {401: problem_doc("The token is missing, malformed or expired")}
NOT_FOUND_DOC = {
    **UNAUTHORIZED_DOC,
    404: problem_doc("There is no report with this id, or it belongs to another user"),
}

# Sharing comes with VRT-56. Until then no report is shared with anyone.
SHARE_COUNT = 0


class Finding(BaseModel):
    """A risk indicator or a protective factor with its supporting phrase."""

    type: str = Field(description="Code from the taxonomy (docs/12-taxonomy.md)")
    speaker: Speaker
    phrase: str
    unclear: bool
    # Only for past_attempt; the field is left out for every other type.
    recent: bool | None = Field(default=None, exclude_if=lambda value: value is None)


class ReportOut(BaseModel):
    id: uuid.UUID
    level: RiskLevel
    languages: list[Language]
    risk_indicators: list[Finding]
    protective_factors: list[Finding]
    model_version: str
    taxonomy_version: str
    created_at: datetime
    share_count: int = Field(description="Number of relatives who can see the report now")


class ReportSummary(BaseModel):
    id: uuid.UUID
    level: RiskLevel
    languages: list[Language]
    created_at: datetime
    share_count: int


class ReportPage(BaseModel):
    items: list[ReportSummary]
    next_cursor: str | None = Field(description="Pass it as `cursor` to get the next page")


def to_out(report: Report) -> ReportOut:
    def findings(kind: str) -> list[Finding]:
        return [
            Finding(
                type=item.type,
                speaker=item.speaker,
                phrase=item.phrase,
                unclear=item.unclear,
                recent=item.recent,
            )
            for item in report.findings
            if item.kind == kind
        ]

    return ReportOut(
        id=report.id,
        level=RiskLevel(report.level),
        languages=report.languages,
        risk_indicators=findings("risk"),
        protective_factors=findings("protective"),
        model_version=report.model_version,
        taxonomy_version=report.taxonomy_version,
        created_at=report.created_at,
        share_count=SHARE_COUNT,
    )


def encode_cursor(report: Report) -> str:
    raw = json.dumps([report.created_at.isoformat(), str(report.id)])
    return base64.urlsafe_b64encode(raw.encode()).decode()


def decode_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        created_at, report_id = json.loads(base64.urlsafe_b64decode(cursor.encode()))
        return datetime.fromisoformat(created_at), uuid.UUID(report_id)
    except binascii.Error, ValueError, TypeError, AttributeError:
        # app/main.py answers it as 422 validation_error in the Problem Details format.
        raise RequestValidationError(
            [{"loc": ("query", "cursor"), "type": "value_error", "msg": "Invalid cursor"}]
        ) from None


def parse_id(report_id: str) -> uuid.UUID:
    """A malformed id is answered like a report that is not there, with 404."""
    try:
        return uuid.UUID(report_id)
    except ValueError:
        raise NOT_FOUND from None


def own_report(session: Session, user_id: uuid.UUID, report_id: str) -> Report:
    """The user's report with this id. Another user's report gets 404, as a missing one."""
    report = session.scalar(
        select(Report).where(Report.id == parse_id(report_id), Report.user_id == user_id)
    )
    if report is None:
        raise NOT_FOUND
    return report


@router.get(
    "",
    responses={**UNAUTHORIZED_DOC, 422: problem_doc("`limit` or `cursor` is not valid")},
)
def list_reports(
    user: CurrentUser,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = DEFAULT_PAGE_SIZE,
    cursor: Annotated[str | None, Query(description="`next_cursor` of the previous page")] = None,
) -> ReportPage:
    """The user's reports, newest first. The list has no findings and no phrases (FR-16)."""
    query = (
        select(Report)
        .where(Report.user_id == user.id)
        .order_by(Report.created_at.desc(), Report.id.desc())
        .limit(limit + 1)
    )
    if cursor is not None:
        created_at, report_id = decode_cursor(cursor)
        query = query.where(
            or_(
                Report.created_at < created_at,
                and_(Report.created_at == created_at, Report.id < report_id),
            )
        )
    reports = list(session.scalars(query))

    page, rest = reports[:limit], reports[limit:]
    return ReportPage(
        items=[
            ReportSummary(
                id=report.id,
                level=RiskLevel(report.level),
                languages=report.languages,
                created_at=report.created_at,
                share_count=SHARE_COUNT,
            )
            for report in page
        ],
        next_cursor=encode_cursor(page[-1]) if rest else None,
    )


@router.delete("", status_code=204, responses=UNAUTHORIZED_DOC)
def delete_all_reports(user: CurrentUser, session: SessionDep) -> Response:
    """Deletes every report of the user. The database deletes their findings with them."""
    session.execute(delete(Report).where(Report.user_id == user.id))
    session.commit()
    return Response(status_code=204)


@router.get("/{report_id}", responses=NOT_FOUND_DOC)
def get_report(report_id: str, user: CurrentUser, session: SessionDep) -> ReportOut:
    return to_out(own_report(session, user.id, report_id))


@router.delete("/{report_id}", status_code=204, responses=NOT_FOUND_DOC)
def delete_report(report_id: str, user: CurrentUser, session: SessionDep) -> Response:
    """Deletes the report. The database deletes its findings with it."""
    result = session.execute(
        delete(Report).where(Report.id == parse_id(report_id), Report.user_id == user.id)
    )
    session.commit()
    if result.rowcount == 0:
        raise NOT_FOUND
    return Response(status_code=204)
