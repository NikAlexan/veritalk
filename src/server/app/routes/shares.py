"""Sharing a saved report with a relative, and the reports that others shared (UC-7, FR-19, FR-20).

The owner shares a report by the email address of the relative (assumption A1). The share is
stored by the email, not by an account, and the answer is the same whether or not an account has
this email, so that sharing does not reveal it (VRT-50). The server sends nothing to the relative
(SR-10, FR-37): the relative sees the report under "shared with me".

A share shows only for an account that has confirmed this email (`email_verified`), also one
registered and confirmed later, so that a person who registers with the relative's email cannot
read the report. Confirming the email is not built yet (open point 7 of docs/07), so for now no
account sees shared reports.

Closing access keeps the share with `revoked_at`: the relative then gets 403 `access_closed`.
Deleting the report deletes its shares, and the relative gets 404 (FR-17). Nothing here logs an
email address or a phrase.
"""

import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Query, Response
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import and_, or_, select
from sqlalchemy.exc import IntegrityError

from app.analysis import RiskLevel
from app.auth import CurrentUser
from app.models import Report, Share, User
from app.problems import NOT_FOUND, V0_PREFIX, ProblemError, problem_doc
from app.routes.auth import Email
from app.routes.reports import (
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
    NOT_FOUND_DOC,
    UNAUTHORIZED_DOC,
    Finding,
    Language,
    SessionDep,
    decode_cursor,
    encode_cursor,
    findings_of,
    own_report,
    parse_id,
)

router = APIRouter(prefix=V0_PREFIX + "/reports", tags=["sharing"])
shared_router = APIRouter(prefix=V0_PREFIX + "/shared-reports", tags=["sharing"])

ALREADY_SHARED = ProblemError(409, "already_shared", "Already shared")
CANNOT_SHARE_WITH_SELF = ProblemError(422, "cannot_share_with_self", "Cannot share with yourself")
ACCESS_CLOSED = ProblemError(403, "access_closed", "Access to this report was closed")


class ShareRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    recipient_email: Email = Field(description="Email of the relative's VeriTalk account")


class ShareOut(BaseModel):
    """A share as its owner sees it: only the email that the owner entered."""

    id: uuid.UUID
    recipient_email: str
    created_at: datetime


class ShareList(BaseModel):
    items: list[ShareOut]


class Person(BaseModel):
    """The owner of a shared report, as the relative sees them."""

    email: str
    display_name: str | None


class SharedReportOut(BaseModel):
    """A report as a relative sees it, read-only (FR-20). The owner's preview has the same shape."""

    share_id: uuid.UUID | None = Field(description="Null only in the owner's preview")
    owner: Person
    shared_at: datetime | None = Field(description="Null only in the owner's preview")
    level: RiskLevel
    languages: list[Language]
    risk_indicators: list[Finding]
    protective_factors: list[Finding]
    model_version: str
    taxonomy_version: str
    created_at: datetime


class SharedReportSummary(BaseModel):
    share_id: uuid.UUID
    owner: Person
    level: RiskLevel
    created_at: datetime
    shared_at: datetime


class SharedReportPage(BaseModel):
    items: list[SharedReportSummary]
    next_cursor: str | None = Field(description="Pass it as `cursor` to get the next page")


def share_out(share: Share) -> ShareOut:
    return ShareOut(id=share.id, recipient_email=share.recipient_email, created_at=share.created_at)


def person(user: User) -> Person:
    return Person(email=user.email, display_name=user.display_name)


def shared_report(
    report: Report, owner: User, share_id: uuid.UUID | None, shared_at: datetime | None
) -> SharedReportOut:
    return SharedReportOut(
        share_id=share_id,
        owner=person(owner),
        shared_at=shared_at,
        level=RiskLevel(report.level),
        languages=report.languages,
        risk_indicators=findings_of(report, "risk"),
        protective_factors=findings_of(report, "protective"),
        model_version=report.model_version,
        taxonomy_version=report.taxonomy_version,
        created_at=report.created_at,
    )


@router.get("/{report_id}/share-preview", responses=NOT_FOUND_DOC)
def preview_share(report_id: str, user: CurrentUser, session: SessionDep) -> SharedReportOut:
    """Exactly what a relative will see, with the owner shown as the current user (FR-19, SR-14)."""
    report = own_report(session, user.id, report_id)
    return shared_report(report, user, share_id=None, shared_at=None)


@router.get("/{report_id}/shares", responses=NOT_FOUND_DOC)
def list_shares(report_id: str, user: CurrentUser, session: SessionDep) -> ShareList:
    """The open shares of the report, oldest first. Closed shares are not listed."""
    report = own_report(session, user.id, report_id)
    shares = session.scalars(
        select(Share)
        .where(Share.report_id == report.id, Share.revoked_at.is_(None))
        .order_by(Share.created_at, Share.id)
    )
    return ShareList(items=[share_out(share) for share in shares])


@router.post(
    "/{report_id}/shares",
    status_code=201,
    responses={
        **NOT_FOUND_DOC,
        409: problem_doc("The report already has an open share with this email address"),
        422: problem_doc("The email is the user's own, or the request does not match the schema"),
    },
)
def share_report(
    report_id: str, body: ShareRequest, user: CurrentUser, session: SessionDep
) -> ShareOut:
    """Shares the report with the email. The answer is the same whether or not an account has
    this email: 409 and 422 depend only on the owner's own shares and email (VRT-50)."""
    report = own_report(session, user.id, report_id)
    if body.recipient_email == user.email:
        raise CANNOT_SHARE_WITH_SELF
    open_share = session.scalar(
        select(Share.id).where(
            Share.report_id == report.id,
            Share.recipient_email == body.recipient_email,
            Share.revoked_at.is_(None),
        )
    )
    if open_share is not None:
        raise ALREADY_SHARED

    share = Share(report_id=report.id, recipient_email=body.recipient_email)
    session.add(share)
    try:
        session.commit()
    except IntegrityError:
        # Two requests at once: the unique index on open shares lets only one of them through.
        session.rollback()
        raise ALREADY_SHARED from None
    session.refresh(share)
    return share_out(share)


@router.delete("/{report_id}/shares/{share_id}", status_code=204, responses=NOT_FOUND_DOC)
def close_share(report_id: str, share_id: str, user: CurrentUser, session: SessionDep) -> Response:
    """Closes the relative's access. The relative then gets 403 `access_closed` (FR-19). A share
    that is already closed is not listed any more, so closing it again gets 404."""
    report = own_report(session, user.id, report_id)
    share = session.scalar(
        select(Share).where(
            Share.id == parse_id(share_id),
            Share.report_id == report.id,
            Share.revoked_at.is_(None),
        )
    )
    if share is None:
        raise NOT_FOUND
    share.revoked_at = datetime.now(UTC)
    session.commit()
    return Response(status_code=204)


@shared_router.get(
    "",
    responses={**UNAUTHORIZED_DOC, 422: problem_doc("`limit` or `cursor` is not valid")},
)
def list_shared_reports(
    user: CurrentUser,
    session: SessionDep,
    limit: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = DEFAULT_PAGE_SIZE,
    cursor: Annotated[str | None, Query(description="`next_cursor` of the previous page")] = None,
) -> SharedReportPage:
    """Reports that others shared with the user's email, newest share first. Only open shares, and
    only when the user has confirmed the email; until then the list is empty."""
    if cursor is not None:
        # Checked even when the list is empty, so that a bad cursor always gets 422.
        shared_at, share_id = decode_cursor(cursor)
    if not user.email_verified:
        return SharedReportPage(items=[], next_cursor=None)

    query = (
        select(Share, Report, User)
        .join(Report, Share.report_id == Report.id)
        .join(User, Report.user_id == User.id)
        .where(Share.recipient_email == user.email, Share.revoked_at.is_(None))
        .order_by(Share.created_at.desc(), Share.id.desc())
        .limit(limit + 1)
    )
    if cursor is not None:
        query = query.where(
            or_(
                Share.created_at < shared_at,
                and_(Share.created_at == shared_at, Share.id < share_id),
            )
        )
    rows = session.execute(query).all()

    page, rest = rows[:limit], rows[limit:]
    last = page[-1][0] if page else None
    return SharedReportPage(
        items=[
            SharedReportSummary(
                share_id=share.id,
                owner=person(owner),
                level=RiskLevel(report.level),
                created_at=report.created_at,
                shared_at=share.created_at,
            )
            for share, report, owner in page
        ],
        next_cursor=encode_cursor(last.created_at, last.id) if rest and last else None,
    )


@shared_router.get(
    "/{share_id}",
    responses={
        401: problem_doc("The token is missing, malformed or expired"),
        403: problem_doc("The owner closed access to the report (FR-19)"),
        404: problem_doc("The report was deleted, or it was never shared with this user"),
    },
)
def get_shared_report(share_id: str, user: CurrentUser, session: SessionDep) -> SharedReportOut:
    """A report shared with the user, read-only (FR-20). Before the user has confirmed the email,
    every share gets 404, as one that was never shared with them."""
    if not user.email_verified:
        raise NOT_FOUND
    row = session.execute(
        select(Share, Report, User)
        .join(Report, Share.report_id == Report.id)
        .join(User, Report.user_id == User.id)
        .where(Share.id == parse_id(share_id), Share.recipient_email == user.email)
    ).first()
    if row is None:
        raise NOT_FOUND
    share, report, owner = row
    if share.revoked_at is not None:
        raise ACCESS_CLOSED
    return shared_report(report, owner, share_id=share.id, shared_at=share.created_at)
