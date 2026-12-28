"""/reports: saves the result of POST /analyze, lists the saved reports and deletes them.

These are prototype endpoints, like POST /analyze: no sign-in, no /v0 prefix, and a report keeps
the level, the evidence phrases and the analyzer version. They follow the planned contract
(api/openapi.yaml) where the data allows it: pages with `next_cursor`, newest first, 204 after a
delete and 404 in the Problem Details format. Sign-in, consent and findings with types and speakers
come with POST /analyses.

Nothing here logs a phrase, and validation errors do not repeat the request (see app/main.py).
"""

import base64
import binascii
import json
import uuid
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import and_, delete, or_, select
from sqlalchemy.orm import Session

from app.analysis import RiskLevel
from app.db import get_session
from app.models import EvidencePhrase, Report

router = APIRouter(prefix="/reports", tags=["reports"])

# A saved report keeps phrases, not the dialogue: each phrase is short and there are few of them
# (docs/07-architecture.md, RD-2).
MAX_PHRASE_LENGTH = 300
MAX_EVIDENCE = 50
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100


class Evidence(BaseModel):
    phrase: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_PHRASE_LENGTH),
        Field(description="A phrase from the text that supports the risk level"),
    ]


class ReportCreate(BaseModel):
    """The answer of POST /analyze that the user chose to save."""

    risk_level: RiskLevel
    evidence: Annotated[list[Evidence], Field(max_length=MAX_EVIDENCE)]
    model_version: Annotated[
        str,
        StringConstraints(strip_whitespace=True, min_length=1, max_length=64),
        Field(description="Analyzer that produced the result"),
    ]


class ReportSummary(BaseModel):
    id: uuid.UUID
    risk_level: RiskLevel
    model_version: str
    created_at: datetime


class ReportOut(ReportSummary):
    evidence: list[Evidence]


class ReportPage(BaseModel):
    items: list[ReportSummary]
    next_cursor: str | None = Field(description="Pass it as `cursor` to get the next page")


class Problem(BaseModel):
    type: str = "about:blank"
    title: str
    status: int
    code: str


NOT_FOUND = {
    404: {
        "description": "There is no report with this id",
        "model": Problem,
        "content": {"application/problem+json": {}},
    }
}

SessionDep = Annotated[Session, Depends(get_session)]


def not_found() -> JSONResponse:
    problem = Problem(title="Not found", status=404, code="not_found")
    return JSONResponse(
        status_code=404, content=problem.model_dump(), media_type="application/problem+json"
    )


def to_out(report: Report) -> ReportOut:
    return ReportOut(
        id=report.id,
        risk_level=RiskLevel(report.risk_level),
        model_version=report.model_version,
        created_at=report.created_at,
        evidence=[Evidence(phrase=item.phrase) for item in report.evidence],
    )


def encode_cursor(report: Report) -> str:
    raw = json.dumps([report.created_at.isoformat(), str(report.id)])
    return base64.urlsafe_b64encode(raw.encode()).decode()


def decode_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        created_at, report_id = json.loads(base64.urlsafe_b64decode(cursor.encode()))
        return datetime.fromisoformat(created_at), uuid.UUID(report_id)
    except binascii.Error, ValueError, TypeError, AttributeError:
        raise HTTPException(
            status_code=422,
            detail=[{"loc": ["query", "cursor"], "type": "value_error", "msg": "Invalid cursor"}],
        ) from None


@router.post("", status_code=201)
def create_report(body: ReportCreate, session: SessionDep) -> ReportOut:
    report = Report(
        risk_level=body.risk_level.value,
        model_version=body.model_version,
        evidence=[EvidencePhrase(phrase=item.phrase) for item in body.evidence],
    )
    session.add(report)
    session.commit()
    return to_out(report)


@router.get("")
def list_reports(
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = DEFAULT_PAGE_SIZE,
    cursor: Annotated[str | None, Query(description="`next_cursor` of the previous page")] = None,
) -> ReportPage:
    """Saved reports, newest first. The list has no phrases."""
    query = select(Report).order_by(Report.created_at.desc(), Report.id.desc()).limit(limit + 1)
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
                risk_level=RiskLevel(report.risk_level),
                model_version=report.model_version,
                created_at=report.created_at,
            )
            for report in page
        ],
        next_cursor=encode_cursor(page[-1]) if rest else None,
    )


@router.delete("", status_code=204)
def delete_all_reports(session: SessionDep) -> Response:
    """Deletes every report. The database deletes their phrases with them."""
    session.execute(delete(Report))
    session.commit()
    return Response(status_code=204)


@router.get("/{report_id}", responses=NOT_FOUND)
def get_report(report_id: uuid.UUID, session: SessionDep) -> ReportOut:
    report = session.get(Report, report_id)
    if report is None:
        return not_found()
    return to_out(report)


@router.delete("/{report_id}", status_code=204, responses=NOT_FOUND)
def delete_report(report_id: uuid.UUID, session: SessionDep) -> Response:
    result = session.execute(delete(Report).where(Report.id == report_id))
    session.commit()
    if result.rowcount == 0:
        return not_found()
    return Response(status_code=204)
